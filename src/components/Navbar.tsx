import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { LogOut, Menu, X } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { HelpTopBarButton } from './onboarding/HelpButtonAndPanel';
import { useSavedGiftsCount } from '../hooks/useSavedGiftsCount';
import { useAuth } from '../lib/auth';
import {
  getUserAvatarUrl,
  getUserDisplayName,
  getUserInitials,
} from '../lib/authHelpers';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const savedGiftsCount = useSavedGiftsCount();
  const { user, isAnonymous, signOut } = useAuth();
  const isSignedInAccount = Boolean(user && !isAnonymous);

  const userDisplayName = getUserDisplayName(user);
  const userInitials = getUserInitials(user);
  const userAvatarUrl = getUserAvatarUrl(user);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      setMobileOpen(false);
      if (location.pathname === '/login') {
        navigate('/');
      }
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#D8C39E]/75 bg-[#FAF7F0]/96 shadow-[0_2px_14px_-6px_rgba(25,39,30,0.12)] backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:h-[72px] sm:px-6 lg:px-8">
        {/* Zone 1: Brand mark + single-line wordmark */}
        <Link
          to="/"
          className="group inline-flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-lg py-1 whitespace-nowrap"
        >
          <BrandMark className="h-8 w-9 transition-transform duration-200 group-hover:-rotate-3 sm:h-9 sm:w-10" />
          <span className="font-serif text-2xl font-semibold tracking-tight text-ink sm:text-[1.65rem]">
            Adorelet
          </span>
        </Link>

        {/* Zone 2: Desktop Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 md:flex"
        >
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-200 ${
                isActive
                  ? 'text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-[1.5px] after:bg-gold'
                  : 'text-ink-muted hover:text-ink'
              }`
            }
          >
            Home
          </NavLink>

          <NavLink
            to="/dashboard"
            data-testid="navbar-my-gifts-link"
            className={({ isActive }) =>
              `relative inline-flex items-center gap-1.5 py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-200 ${
                isActive
                  ? 'text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-[1.5px] after:bg-gold'
                  : 'text-ink-muted hover:text-ink'
              }`
            }
          >
            <span>My Gifts</span>
            <span
              data-testid="navbar-gifts-count"
              aria-label={`${savedGiftsCount} saved ${savedGiftsCount === 1 ? 'gift' : 'gifts'}`}
              className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full border border-[#D8C39E]/75 bg-[#F3ECDC] px-1.5 text-[11px] font-semibold text-gold-deep tabular-nums"
            >
              {savedGiftsCount}
            </span>
          </NavLink>
        </nav>

        {/* Zone 3: Auth controls + Primary CTA on desktop + Menu toggle on mobile */}
        <div className="flex shrink-0 items-center gap-2.5">
          {isSignedInAccount && user ? (
            <div className="hidden items-center gap-2 md:flex">
              <Link
                to="/dashboard"
                title={userDisplayName}
                data-testid="navbar-user-chip"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-hairline bg-[#FCF9F2] pl-1.5 pr-3 py-1 text-xs font-semibold text-ink transition-colors hover:border-[#D8C39E] whitespace-nowrap"
              >
                {userAvatarUrl ? (
                  <img
                    src={userAvatarUrl}
                    alt={userDisplayName}
                    width={28}
                    height={28}
                    loading="lazy"
                    decoding="async"
                    className="h-7 w-7 rounded-full object-cover border border-[#D8C39E]/70"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-teal text-[11px] font-semibold text-ivory"
                  >
                    {userInitials}
                  </span>
                )}
                <span className="max-w-[110px] truncate">{userDisplayName}</span>
              </Link>

              <button
                type="button"
                data-testid="navbar-signout-btn"
                disabled={signingOut}
                onClick={() => void handleSignOut()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-hairline bg-[#FCF9F2] px-3.5 py-2 text-xs font-semibold text-ink-muted transition-colors hover:border-[#D8C39E] hover:text-ink disabled:opacity-60 whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              data-testid="navbar-signin-link"
              className="hidden min-h-[42px] items-center justify-center rounded-full border border-hairline bg-[#FCF9F2] px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-[#D8C39E] hover:bg-ivory whitespace-nowrap shrink-0 md:inline-flex"
            >
              Sign In
            </Link>
          )}

          <Link
            to="/create"
            className="hidden min-h-[42px] items-center justify-center rounded-full bg-teal px-5 py-2 text-sm font-semibold text-ivory shadow-sm transition-all duration-200 hover:bg-teal-dark active:scale-[0.98] whitespace-nowrap shrink-0 md:inline-flex"
          >
            Create a Gift
          </Link>

          <HelpTopBarButton />

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-hairline bg-[#FCF9F2] text-ink transition-colors hover:border-[#D8C39E] hover:bg-gold-soft/40 md:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile collapsible stationery menu */}
      <AnimatePresence initial={false}>
        {mobileOpen && (
          <motion.div
            id="mobile-nav-menu"
            key="mobile-menu"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.18,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="border-t border-[#D8C39E]/75 bg-[#FAF7F0]/98 shadow-[var(--shadow-card)] md:hidden"
          >
            <nav
              aria-label="Mobile navigation"
              className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 sm:px-6"
            >
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center justify-between rounded-xl px-3.5 text-base font-medium transition-colors ${
                    isActive
                      ? 'bg-teal-soft text-teal'
                      : 'text-ink hover:bg-teal-soft/55'
                  }`
                }
              >
                <span>Home</span>
                <span
                  className="h-1.5 w-6 rounded-full bg-gold/55"
                  aria-hidden="true"
                />
              </NavLink>

              <NavLink
                to="/dashboard"
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center justify-between rounded-xl px-3.5 text-base font-medium transition-colors ${
                    isActive
                      ? 'bg-teal-soft text-teal'
                      : 'text-ink hover:bg-teal-soft/55'
                  }`
                }
              >
                <span>My Gifts</span>
                <span className="inline-flex h-5 min-w-[22px] items-center justify-center rounded-full border border-[#D8C39E]/75 bg-[#F3ECDC] px-2 text-xs font-semibold text-gold-deep tabular-nums">
                  {savedGiftsCount}
                </span>
              </NavLink>

              {isSignedInAccount && user ? (
                <div className="mt-1 flex items-center justify-between gap-2 rounded-xl border border-hairline bg-[#FCF9F2] px-3.5 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {userAvatarUrl ? (
                      <img
                        src={userAvatarUrl}
                        alt={userDisplayName}
                        width={32}
                        height={32}
                        loading="lazy"
                        decoding="async"
                        className="h-8 w-8 shrink-0 rounded-full object-cover border border-[#D8C39E]/70"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal text-xs font-semibold text-ivory"
                      >
                        {userInitials}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {userDisplayName}
                      </p>
                      {user.email && (
                        <p className="truncate text-[11px] text-ink-muted">
                          {user.email}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={() => void handleSignOut()}
                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-full border border-hairline bg-ivory px-3 py-1 text-xs font-semibold text-ink hover:border-[#D8C39E]"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              ) : (
                <NavLink
                  to="/login"
                  data-testid="mobile-signin-link"
                  className={({ isActive }) =>
                    `flex min-h-[44px] items-center justify-between rounded-xl px-3.5 text-base font-medium transition-colors ${
                      isActive
                        ? 'bg-teal-soft text-teal'
                        : 'text-ink hover:bg-teal-soft/55'
                    }`
                  }
                >
                  <span>Sign In</span>
                  <span className="text-xs font-medium text-ink-muted">
                    Sync across devices
                  </span>
                </NavLink>
              )}

              <div className="mt-3 border-t border-hairline/80 pt-3">
                <Link
                  to="/create"
                  className="flex min-h-[48px] w-full items-center justify-center rounded-full bg-teal px-5 py-3 text-sm font-semibold text-ivory shadow-sm transition-colors hover:bg-teal-dark active:scale-[0.99]"
                >
                  Create a Gift
                </Link>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
