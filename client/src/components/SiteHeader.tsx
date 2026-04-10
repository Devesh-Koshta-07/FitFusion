import React, { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { AnimatePresence, motion } from 'framer-motion';
import { Dumbbell, Menu, ShoppingCart, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useStore } from '@/contexts/StoreContext';

const links = [
  { href: '/', label: 'Home' },
  { href: '/experiences', label: 'Experiences' },
  { href: '/store', label: 'Store' },
];

function isActiveLink(currentPath: string, href: string) {
  if (href === '/') {
    return currentPath === '/';
  }
  return currentPath === href || currentPath.startsWith(`${href}/`);
}

export function SiteHeader() {
  const [location] = useLocation();
  const { isAuthenticated, user } = useAuth();
  const { cartCount } = useStore();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const accountHref = user?.role === 'admin' ? '/admin' : '/dashboard';

  return (
    <>
      <header className="glass-nav fixed inset-x-0 top-0 z-50 border-b border-white/8">
        <div className="container flex min-h-[72px] items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]">
              <Dumbbell className="h-5 w-5 text-[#CCFF00]" />
            </div>
            <div>
              <p className="text-lg font-bold text-white font-[Space_Grotesk]">
                Fi<span className="text-[#CCFF00]">Tusion</span>
              </p>
              <p className="text-[11px] uppercase tracking-[0.26em] text-white/35">Market + Wellness</p>
            </div>
          </Link>

          <nav className="hidden items-center gap-2 md:flex">
            {links.map((link) => {
              const active = isActiveLink(location, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-full px-4 py-2 text-sm transition-colors ${
                    active ? 'bg-white/10 text-white' : 'text-white/55 hover:text-white'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            {isAuthenticated && user?.role !== 'admin' && (
              <Link
                href="/dashboard/ai"
                className={`rounded-full px-4 py-2 text-sm transition-colors ${
                  isActiveLink(location, '/dashboard')
                    ? 'bg-white/10 text-white'
                    : 'text-white/55 hover:text-white'
                }`}
              >
                Dashboard
              </Link>
            )}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <Link
              href="/store"
              className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white/70 transition hover:text-white"
              aria-label="Open cart"
            >
              <ShoppingCart className="h-4 w-4" />
              {cartCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#CCFF00] px-1 text-[10px] font-bold text-black">
                  {cartCount}
                </span>
              )}
            </Link>
            {isAuthenticated ? (
              <Link href={accountHref} className="btn-primary !px-5 !py-2.5 text-sm">
                {user?.role === 'admin' ? 'Admin Panel' : 'My Dashboard'}
              </Link>
            ) : (
              <>
                <Link href="/login" className="text-sm text-white/65 transition hover:text-white">
                  Sign In
                </Link>
                <Link href="/register" className="btn-primary !px-5 !py-2.5 text-sm">
                  Join Now
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white md:hidden"
            onClick={() => setIsMobileOpen((current) => !current)}
            aria-label="Toggle menu"
          >
            {isMobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {isMobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed inset-x-4 top-20 z-40 rounded-[28px] border border-white/10 bg-[#0c1314]/95 p-5 shadow-[0_30px_120px_rgba(0,0,0,0.55)] backdrop-blur-xl md:hidden"
          >
            <div className="space-y-3">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="block rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3 text-sm text-white/75"
                  onClick={() => setIsMobileOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/store"
                className="flex items-center justify-between rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3 text-sm text-white/75"
                onClick={() => setIsMobileOpen(false)}
              >
                <span>Cart</span>
                <span className="rounded-full bg-[#CCFF00] px-2 py-0.5 text-xs font-semibold text-black">{cartCount}</span>
              </Link>
              {isAuthenticated ? (
                <Link
                  href={accountHref}
                  className="btn-primary block text-center"
                  onClick={() => setIsMobileOpen(false)}
                >
                  {user?.role === 'admin' ? 'Admin Panel' : 'My Dashboard'}
                </Link>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Link href="/login" className="btn-ghost block text-center" onClick={() => setIsMobileOpen(false)}>
                    Sign In
                  </Link>
                  <Link href="/register" className="btn-primary block text-center" onClick={() => setIsMobileOpen(false)}>
                    Join Now
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
