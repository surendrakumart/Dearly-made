import type { OpeningVariantOption } from '../../utils/giftProject';

export function WrapMiniArt({ id }: { id: OpeningVariantOption['id'] }) {
  switch (id) {
    case 'gift_box_3tap':
      return (
        <svg viewBox="0 0 64 42" fill="none" aria-hidden="true" className="h-10 w-16">
          {/* Bow loops */}
          <path d="M32 10 C27 4, 21 5, 22 9 C23 11, 28 11, 32 10 Z" fill="#D86F87" />
          <path d="M32 10 C37 4, 43 5, 42 9 C41 11, 36 11, 32 10 Z" fill="#D86F87" />
          {/* Fitted lid */}
          <rect x="11" y="10" width="42" height="7" rx="2" fill="#FBF5EA" stroke="#CBB89A" strokeWidth="1.1" />
          {/* Linen box base */}
          <rect x="13" y="17" width="38" height="20" rx="2.5" fill="#F4ECDD" stroke="#CBB89A" strokeWidth="1.1" />
          {/* Satin cross ribbon */}
          <rect x="29" y="10" width="6" height="27" fill="#E17D94" />
          <rect x="11" y="12.5" width="42" height="2.5" fill="#E17D94" fillOpacity="0.85" />
        </svg>
      );
    case 'keepsake_book':
      return (
        <svg viewBox="0 0 64 42" fill="none" aria-hidden="true" className="h-10 w-16">
          <rect x="16" y="6" width="32" height="30" rx="3" fill="#2B6F71" stroke="#1E5254" strokeWidth="1.2" />
          <rect x="16" y="6" width="6" height="30" rx="1" fill="#1E5254" />
          <rect x="25" y="10" width="19" height="22" rx="1.5" stroke="#E9C985" strokeWidth="1" strokeOpacity="0.8" />
          <line x1="29" y1="18" x2="40" y2="18" stroke="#E9C985" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="31" y1="22" x2="38" y2="22" stroke="#FFFDF8" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'vintage_mailer':
      return (
        <svg viewBox="0 0 64 42" fill="none" aria-hidden="true" className="h-10 w-16">
          <rect x="9" y="8" width="46" height="27" rx="4" fill="#E8D4B4" stroke="#B69B74" strokeWidth="1.2" />
          <path d="M9 16 L15 14 L21 17 L27 14 L33 17 L39 14 L45 17 L51 14 L55 16" stroke="#A6895E" strokeWidth="1.2" strokeDasharray="2 2" />
          <rect x="42" y="19" width="8" height="9" rx="1" fill="#2B6F71" fillOpacity="0.85" />
          <rect x="15" y="21" width="21" height="8" rx="1.5" fill="#FFFDF8" stroke="#D2BFA2" strokeWidth="0.9" />
        </svg>
      );
    case 'embossed_seal':
      return (
        <svg viewBox="0 0 64 42" fill="none" aria-hidden="true" className="h-10 w-16">
          <rect x="8" y="7" width="48" height="28" rx="4" fill="#FCF8EE" stroke="#DFD2BC" strokeWidth="1.2" />
          <path d="M10 9L32 23L54 9" fill="#FAF2E2" stroke="#D4AF6A" strokeWidth="1.1" />
          <circle cx="32" cy="22" r="8" stroke="#D4AF6A" strokeWidth="1.3" strokeDasharray="32 10" />
          <circle cx="32" cy="22" r="5.5" fill="#9E2D45" />
        </svg>
      );
  }
}
