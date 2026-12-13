import { Link } from 'react-router-dom';
import { BrandMark, WaxSealOrnament } from './BrandMark';

export function Footer() {
  return (
    <footer className="relative mt-auto border-t border-[#D8C39E]/75 bg-[#F5F0E6]/96">
      {/* Subtle ribbon-and-wax centerline ornament */}
      <div
        className="pointer-events-none absolute -top-3.5 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#C5D1C6] px-3 py-0.5"
        aria-hidden="true"
      >
        <span className="h-px w-8 bg-gold/75" />
        <WaxSealOrnament tone="gold" size="sm" className="h-6 w-6" />
        <span className="h-px w-8 bg-gold/75" />
      </div>

      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 py-10 text-center sm:px-6 md:flex-row md:text-left lg:px-8">
        <div className="flex flex-col items-center gap-1.5 md:items-start">
          <Link to="/" className="inline-flex items-center gap-2.5 whitespace-nowrap">
            <BrandMark className="h-7 w-8" />
            <span className="font-serif text-xl font-semibold text-ink">
              Dearly Made
            </span>
          </Link>
          <p className="font-hand text-xl font-medium text-gold-deep">
            Made with love. Made for you.
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center justify-center gap-6 text-sm font-medium text-ink-muted"
        >
          <Link
            to="/"
            className="min-h-[44px] inline-flex items-center transition-colors hover:text-ink whitespace-nowrap"
          >
            Home
          </Link>
          <Link
            to="/dashboard"
            className="min-h-[44px] inline-flex items-center transition-colors hover:text-ink whitespace-nowrap"
          >
            My Gifts
          </Link>
          <Link
            to="/create"
            className="min-h-[44px] inline-flex items-center transition-colors hover:text-ink whitespace-nowrap"
          >
            Create a Gift
          </Link>
          <Link
            to="/login"
            className="min-h-[44px] inline-flex items-center transition-colors hover:text-ink whitespace-nowrap"
          >
            Sign In
          </Link>
        </nav>

        <p className="text-xs text-ink-subtle">
          &copy; {new Date().getFullYear()} Dearly Made Stationery Studio
        </p>
      </div>
    </footer>
  );
}
