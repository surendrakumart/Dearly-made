import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { applyRouteSeoToDocument } from '../utils/seo';

export function Layout() {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [pathname, hash]);

  useEffect(() => {
    applyRouteSeoToDocument(pathname, { search });
  }, [pathname, search]);

  const isGiftOrPreview =
    pathname === '/gift' ||
    pathname.startsWith('/gift/') ||
    pathname === '/preview' ||
    pathname.startsWith('/preview/');
  const hideNavbar =
    pathname === '/create' || pathname === '/login' || isGiftOrPreview;
  const hideFooter = hideNavbar || isGiftOrPreview;

  return (
    <div className="paper-texture flex min-h-screen flex-col overflow-x-clip text-ink">
      {!hideNavbar && <Navbar />}
      <main className="flex-1">
        <Outlet />
      </main>
      {!hideFooter && <Footer />}
    </div>
  );
}
