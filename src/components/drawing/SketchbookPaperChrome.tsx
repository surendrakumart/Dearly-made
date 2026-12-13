import type { CSSProperties } from 'react';
import type { DrawingPageStyle } from '../../utils/drawing';

const SPIRAL_RINGS = Array.from({ length: 11 }, (_, i) => i);

export function getSketchbookPageBackgroundStyle(
  pageStyle: DrawingPageStyle
): CSSProperties {
  switch (pageStyle) {
    case 'dotted-journal':
      return {
        backgroundColor: '#FFFDF8',
        backgroundImage:
          'radial-gradient(rgba(168, 146, 118, 0.42) 1.25px, transparent 1.25px)',
        backgroundSize: '22px 22px',
        backgroundPosition: '11px 11px',
      };
    case 'warm-lined':
      return {
        backgroundColor: '#FFFDF8',
        backgroundImage:
          'linear-gradient(90deg, transparent 42px, rgba(230, 143, 163, 0.35) 42px, rgba(230, 143, 163, 0.35) 43.5px, transparent 43.5px), repeating-linear-gradient(to bottom, transparent 0px, transparent 31px, rgba(196, 174, 145, 0.38) 31px, rgba(196, 174, 145, 0.38) 32px)',
        backgroundPosition: '0 24px',
      };
    case 'cream-sketch':
    default:
      return {
        backgroundColor: '#FFFDF8',
        backgroundImage:
          'radial-gradient(ellipse at 18% 12%, rgba(247, 237, 219, 0.55) 0%, rgba(255, 253, 248, 0) 58%), radial-gradient(ellipse at 85% 88%, rgba(239, 226, 204, 0.45) 0%, rgba(255, 253, 248, 0) 60%)',
      };
  }
}

export function SpiralBindingHeader() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative z-20 flex w-full items-end justify-between px-5 sm:px-7"
      style={{ height: 26, marginBottom: -12 }}
    >
      {SPIRAL_RINGS.map((idx) => (
        <div key={idx} className="relative flex flex-col items-center">
          {/* Metallic silver wire coil */}
          <svg
            viewBox="0 0 22 30"
            fill="none"
            className="h-7 w-5 drop-shadow-[0_1px_1.5px_rgba(44,38,39,0.28)]"
          >
            <path
              d="M6 25C3.2 19 3.6 7.5 9.2 4C14.8 0.5 18.8 7.5 16.5 16.5C15.5 20.5 13.8 23.2 12.2 25"
              stroke="#7E8690"
              strokeWidth="2.9"
              strokeLinecap="round"
            />
            <path
              d="M6.4 24.4C4.2 19 4.5 8.5 9.4 5C14.1 1.7 17.6 7.8 15.6 16"
              stroke="#ECEFF3"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </svg>
          {/* Punched spiral hole on paper edge */}
          <span className="-mt-2.5 h-2.5 w-2.5 rounded-full border border-[#CFC7BC] bg-[#DDD7CE] shadow-inner" />
        </div>
      ))}
    </div>
  );
}
