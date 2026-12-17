import { useEffect, useState } from 'react';
import { toWebpAssetPath } from '../../utils/preloadAssets';

interface WrapPictureProps {
  src: string;
  alt?: string;
  className?: string;
  imgClassName?: string;
  imgTestId?: string;
  ariaHidden?: boolean;
}

/**
 * Renders a bouquet wrap using `<picture>` with a modern transparent WebP source
 * and automatic PNG fallback if WebP fails to load or is unsupported.
 */
export function WrapPicture({
  src,
  alt = '',
  className = 'block h-full w-full',
  imgClassName = 'h-full w-full object-contain',
  imgTestId,
  ariaHidden = true,
}: WrapPictureProps) {
  const [webpFailed, setWebpFailed] = useState(false);

  useEffect(() => {
    setWebpFailed(false);
  }, [src]);

  const webpSrc = toWebpAssetPath(src);
  const canUseWebp = !webpFailed && webpSrc !== src;

  return (
    <picture className={className}>
      {canUseWebp && <source srcSet={webpSrc} type="image/webp" />}
      <img
        src={src}
        alt={alt}
        aria-hidden={ariaHidden || undefined}
        decoding="async"
        draggable={false}
        data-testid={imgTestId}
        onError={() => {
          if (!webpFailed) {
            setWebpFailed(true);
          }
        }}
        className={imgClassName}
      />
    </picture>
  );
}
