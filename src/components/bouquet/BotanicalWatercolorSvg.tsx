import { useState } from 'react';

interface BotanicalImageProps {
  src: string;
  alt: string;
  kind?: 'flower' | 'filler' | 'greenery' | 'bow' | 'thread';
  itemId?: string;
  hex?: string;
  className?: string;
  draggable?: boolean;
  loading?: 'lazy' | 'eager';
}

/**
 * Renders verified watercolor PNG from /flowers/... and falls back gracefully to
 * a lineless painterly watercolor SVG if the asset fails to load, ensuring zero
 * raw broken alt-text ever appears on the bouquet stage or picker.
 */
export function BotanicalImage({
  src,
  alt,
  kind = 'flower',
  itemId = 'rose',
  hex = '#E68FA3',
  className = '',
  draggable = false,
  loading = 'lazy',
}: BotanicalImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <BotanicalFallbackSvg
        kind={kind}
        itemId={itemId}
        hex={hex}
        className={className}
        ariaLabel={alt}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      draggable={draggable}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

function BotanicalFallbackSvg({
  kind,
  itemId,
  hex,
  className,
  ariaLabel,
}: {
  kind: 'flower' | 'filler' | 'greenery' | 'bow' | 'thread';
  itemId: string;
  hex: string;
  className: string;
  ariaLabel: string;
}) {
  if (kind === 'greenery') {
    return (
      <svg viewBox="0 0 120 200" aria-label={ariaLabel} className={className}>
        <path
          d="M60 194 C58 140 56 84 62 20"
          fill="none"
          stroke="#6A836E"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {[
          [42, 134, -32, 15, 11],
          [78, 122, 28, 15, 11],
          [38, 96, -28, 16, 12],
          [82, 86, 26, 15, 11],
          [44, 62, -22, 14, 10],
          [76, 52, 22, 14, 10],
          [60, 26, 0, 12, 14],
        ].map(([cx, cy, rot, rx, ry], i) => (
          <ellipse
            key={i}
            cx={cx}
            cy={cy}
            rx={rx}
            ry={ry}
            transform={`rotate(${rot} ${cx} ${cy})`}
            fill={i % 2 === 0 ? '#8FA995' : '#799580'}
            opacity="0.88"
          />
        ))}
      </svg>
    );
  }

  if (kind === 'filler') {
    return (
      <svg viewBox="0 0 120 200" aria-label={ariaLabel} className={className}>
        <path
          d="M60 194 C58 135 55 95 60 44 M58 108 C42 84 32 66 28 46 M60 100 C78 78 88 60 92 42"
          fill="none"
          stroke="#758C74"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {[
          [28, 46],
          [38, 62],
          [50, 40],
          [62, 30],
          [74, 46],
          [92, 42],
          [80, 66],
          [46, 78],
          [64, 58],
        ].map(([bx, by], i) => (
          <g key={i}>
            <circle cx={bx} cy={by} r="7.5" fill={hex} opacity="0.92" />
            <circle cx={bx} cy={by} r="2.2" fill="#E8CF8E" />
          </g>
        ))}
      </svg>
    );
  }

  if (kind === 'bow' || kind === 'thread') {
    return (
      <svg viewBox="0 0 120 80" aria-label={ariaLabel} className={className}>
        <circle cx="60" cy="40" r="10" fill={hex} opacity="0.85" />
      </svg>
    );
  }

  // Painterly watercolor bloom fallback
  const isLavender = itemId.includes('lavender');
  return (
    <svg viewBox="0 0 120 200" aria-label={ariaLabel} className={className}>
      <path
        d="M60 194 C59 145 58 106 60 66"
        fill="none"
        stroke="#6B8568"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <ellipse cx="47" cy="128" rx="13" ry="6" transform="rotate(-28 47 128)" fill="#7E997B" opacity="0.85" />
      <ellipse cx="73" cy="116" rx="12" ry="5.5" transform="rotate(26 73 116)" fill="#708C6E" opacity="0.85" />
      {isLavender ? (
        <g>
          {[32, 44, 56, 68, 80].map((y, idx) => (
            <g key={idx}>
              <ellipse cx={54} cy={y} rx="6" ry="9" fill={hex} opacity="0.82" />
              <ellipse cx={66} cy={y + 3} rx="6" ry="9" fill={hex} opacity="0.92" />
            </g>
          ))}
        </g>
      ) : (
        <g>
          <circle cx="46" cy="54" r="20" fill={hex} opacity="0.72" />
          <circle cx="74" cy="54" r="20" fill={hex} opacity="0.72" />
          <circle cx="60" cy="40" r="21" fill={hex} opacity="0.8" />
          <circle cx="60" cy="64" r="21" fill={hex} opacity="0.82" />
          <circle cx="60" cy="52" r="15" fill={hex} opacity="0.95" />
          <circle cx="60" cy="52" r="6" fill="#E9C97E" opacity="0.85" />
        </g>
      )}
    </svg>
  );
}
