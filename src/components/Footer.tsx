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
        className={`mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 px-4 text-xs font-medium sm:px-6 lg:px-8 ${
          isFloating
            ? 'text-[#233329]/80'
            : 'py-5 text-ink-muted'
        }`}
      >
        <span className="whitespace-nowrap">
          &copy; {COPYRIGHT_YEAR} {SITE_NAME}
        </span>

        <span aria-hidden="true" className="text-[#8E9B90]">
          &middot;
        </span>

        <Link
          to="/privacy"
          data-testid="footer-privacy-link"
          className="inline-flex min-h-[44px] items-center whitespace-nowrap transition-colors hover:text-[#233329] hover:underline hover:underline-offset-4"
        >
          Privacy Policy
        </Link>

        <span aria-hidden="true" className="text-[#8E9B90]">
          &middot;
        </span>

        <Link
          to="/terms"
          data-testid="footer-terms-link"
          className="inline-flex min-h-[44px] items-center whitespace-nowrap transition-colors hover:text-[#233329] hover:underline hover:underline-offset-4"
        >
          Terms of Use
        </Link>

        <span aria-hidden="true" className="text-[#8E9B90]">
          &middot;
        </span>

        <Link
          to="/support"
          data-testid="footer-contact-link"
          className="inline-flex min-h-[44px] items-center whitespace-nowrap transition-colors hover:text-[#233329] hover:underline hover:underline-offset-4"
        >
          Support &amp; Contact
        </Link>
      </div>
    </footer>
  );
}
