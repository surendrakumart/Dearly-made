import { useEffect, useRef, useState } from 'react';

interface WrapPictureProps {
  src: string;
  alt?: string;
  className?: string;
  imgClassName?: string;
  imgTestId?: string;
  ariaHidden?: boolean;
  onAssetSettled?: (src: string) => void;
}

function buildRetrySrc(src: string, retryCount: number): string {
  if (retryCount <= 0 || !src) return src;
  if (src.startsWith('data:') || src.startsWith('blob:')) return src;
  return src.includes('?') ? `${src}&retry=${retryCount}` : `${src}?retry=${retryCount}`;
}

/**
 * Renders a bouquet wrap WebP image, retries once with a cache-busting parameter
 * if the first load fails, and notifies observers once settled.
 */
export function WrapPicture({
  src,
  alt = '',
  className = 'block h-full w-full',
  imgClassName = 'h-full w-full object-contain',
  imgTestId,
  ariaHidden = true,
  onAssetSettled,
}: WrapPictureProps) {
  const [retryState, setRetryState] = useState<{ src: string; count: number }>({
    src,
    count: 0,
  });
  const activeRetryCount = retryState.src === src ? retryState.count : 0;
  const displaySrc = buildRetrySrc(src, activeRetryCount);

  const imgRef = useRef<HTMLImageElement | null>(null);
  const onAssetSettledRef = useRef(onAssetSettled);
  onAssetSettledRef.current = onAssetSettled;

  useEffect(() => {
    if (!src) {
      onAssetSettledRef.current?.(src);
      return;
    }
    const img = imgRef.current;
    if (!img || !img.complete) return;
    if (img.naturalWidth > 0) {
      onAssetSettledRef.current?.(src);
      return;
    }
    if (
      activeRetryCount === 0 &&
      !src.startsWith('data:') &&
      !src.startsWith('blob:')
    ) {
      setRetryState({ src, count: 1 });
    } else {
      onAssetSettledRef.current?.(src);
    }
  }, [src, activeRetryCount]);

  return (
    <span className={className}>
      <img
        ref={imgRef}
        src={displaySrc}
        alt={alt}
        aria-hidden={ariaHidden || undefined}
        decoding="async"
        draggable={false}
        data-testid={imgTestId}
        onLoad={() => onAssetSettledRef.current?.(src)}
        onError={() => {
          if (
            activeRetryCount === 0 &&
            src &&
            !src.startsWith('data:') &&
            !src.startsWith('blob:')
          ) {
            setRetryState({ src, count: 1 });
            return;
          }
          onAssetSettledRef.current?.(src);
        }}
        className={imgClassName}
      />
    </span>
  );
}
