interface BrandMarkProps {
  className?: string;
}

/**
 * Custom vintage stationery logo: a folded cream envelope sealed with a rose-pink wax heart.
 */
export function BrandMark({ className = 'h-9 w-10' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 44 38"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Envelope body */}
      <rect
        x="2"
        y="6"
        width="40"
        height="28"
        rx="4.5"
        fill="#FAF7F0"
        stroke="#C4A468"
        strokeWidth="1.5"
      />
      {/* Soft inner shadow fold */}
      <path
        d="M3.5 32.5L17.2 21.2M40.5 32.5L26.8 21.2"
        stroke="#D8C39E"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      {/* Top envelope flap */}
      <path
        d="M3.2 7.5L20.1 21.1C21.2 22 22.8 22 23.9 21.1L40.8 7.5"
        fill="#F5F0E6"
        stroke="#C4A468"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Organic antique-gold wax seal rim */}
      <path
        d="M22 14.5C24.7 14.3 27.6 15.8 28.4 18.6C29.1 21.2 28.1 24.4 25.7 25.8C23.5 27.1 20.1 27.2 18 25.6C15.8 23.9 15.1 20.8 16.1 18.2C17 15.8 19.6 14.7 22 14.5Z"
        fill="#C4A468"
        stroke="#9F8046"
        strokeWidth="0.9"
      />
      {/* Wax seal highlight ring */}
      <circle
        cx="22"
        cy="20.6"
        r="4.7"
        stroke="#EAD8B4"
        strokeWidth="0.7"
        strokeOpacity="0.85"
      />
      {/* Embossed heart inside wax seal */}
      <path
        d="M22 23.5C22 23.5 19.1 21.6 19.1 19.8C19.1 18.9 19.8 18.2 20.6 18.2C21.2 18.2 21.7 18.5 22 19C22.3 18.5 22.8 18.2 23.4 18.2C24.2 18.2 24.9 18.9 24.9 19.8C24.9 21.6 22 23.5 22 23.5Z"
        fill="#FCF9F2"
      />
    </svg>
  );
}

interface WaxSealBadgeProps {
  tone?: 'rose' | 'gold' | 'teal';
  size?: 'sm' | 'md';
  className?: string;
}

const SEAL_PALETTE = {
  rose: { outer: '#C87D89', rim: '#9C5462', sheen: '#EBC3CA', heart: '#FCF9F2' },
  gold: { outer: '#C4A468', rim: '#9E7F46', sheen: '#E7D5AE', heart: '#FCF9F2' },
  teal: { outer: '#233529', rim: '#16231A', sheen: '#6F8B78', heart: '#FAF7F0' },
};

/**
 * Tiny organic wax-seal detail used on cards and section dividers.
 */
export function WaxSealOrnament({
  tone = 'rose',
  size = 'sm',
  className = '',
}: WaxSealBadgeProps) {
  const colors = SEAL_PALETTE[tone];
  const dims = size === 'sm' ? 'h-7 w-7' : 'h-10 w-10';

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${dims} shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path
        d="M18.4 3.2C24.1 2.9 29.7 5.8 31.8 11.4C33.8 16.7 32.1 24.2 27.2 28.4C22.4 32.5 14.3 33.1 9.1 29.1C3.9 25.1 2.3 17.5 4.9 11.3C7.2 5.9 13 3.5 18.4 3.2Z"
        fill={colors.outer}
        stroke={colors.rim}
        strokeWidth="1.2"
      />
      <circle
        cx="18"
        cy="18"
        r="10.8"
        stroke={colors.sheen}
        strokeWidth="1"
        strokeOpacity="0.85"
      />
      <path
        d="M18 23.6C18 23.6 12.6 20.1 12.6 16.6C12.6 14.9 13.9 13.6 15.5 13.6C16.6 13.6 17.5 14.2 18 15.1C18.5 14.2 19.4 13.6 20.5 13.6C22.1 13.6 23.4 14.9 23.4 16.6C23.4 20.1 18 23.6 18 23.6Z"
        fill={colors.heart}
      />
    </svg>
  );
}
