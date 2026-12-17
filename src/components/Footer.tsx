import { Link } from 'react-router-dom';
import { COPYRIGHT_YEAR, SITE_NAME } from '../config/legal';

interface FooterProps {
  /** Use 'floating' on full-bleed collage pages like /login so the footer sits unobtrusively on the sage canvas */
  variant?: 'default' | 'floating';
}

export function Footer({ variant = 'default' }: FooterProps) {
  const isFloating = variant === 'floating';

  return (
    <footer
      data-testid="site-footer"
      className={
        isFloating
          ? 'relative z-10 mt-auto w-full py-4 text-center'
          : 'relative mt-auto border-t border-[#D8C39E]/65 bg-[#FAF7F0]/90'
      }
    >
      <div
        className={`mx-auto flex max-w-6xl flex-col items-center justify-center gap-y-0.5 px-4 text-xs font-medium sm:flex-row sm:gap-x-3 sm:px-6 lg:px-8 ${
          isFloating
            ? 'text-[#233329]/80'
            : 'pb-16 pt-4 text-ink-muted sm:py-5'
        }`}
      >
        <span className="whitespace-nowrap">
          &copy; {COPYRIGHT_YEAR} {SITE_NAME}
        </span>

        <span aria-hidden="true" className="hidden text-[#8E9B90] sm:inline">
          &middot;
        </span>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center justify-center gap-x-2.5 sm:gap-x-3"
        >
          <Link
            to="/terms"
            data-testid="footer-terms-link"
            className="inline-flex min-h-[44px] items-center whitespace-nowrap transition-colors hover:text-[#233329] hover:underline hover:underline-offset-4"
          >
            Terms
          </Link>

          <span aria-hidden="true" className="text-[#8E9B90]">
            &middot;
          </span>

          <Link
            to="/privacy"
            data-testid="footer-privacy-link"
            className="inline-flex min-h-[44px] items-center whitespace-nowrap transition-colors hover:text-[#233329] hover:underline hover:underline-offset-4"
          >
            Privacy
          </Link>

          <span aria-hidden="true" className="text-[#8E9B90]">
            &middot;
          </span>

          <Link
            to="/refunds"
            data-testid="footer-refunds-link"
            className="inline-flex min-h-[44px] items-center whitespace-nowrap transition-colors hover:text-[#233329] hover:underline hover:underline-offset-4"
          >
            Refunds
          </Link>

          <span aria-hidden="true" className="text-[#8E9B90]">
            &middot;
          </span>

          <Link
            to="/contact"
            data-testid="footer-contact-link"
            className="inline-flex min-h-[44px] items-center whitespace-nowrap transition-colors hover:text-[#233329] hover:underline hover:underline-offset-4"
          >
            Contact
          </Link>
        </nav>
      </div>
    </footer>
  );
}
