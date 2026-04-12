import React, { useEffect } from 'react';
import { Link, useLocation } from 'wouter';
import { CalendarCheck2, CreditCard, LogOut, Package, Sparkles, Store, Trophy } from 'lucide-react';
import { GradientMesh } from './GradientMesh';
import { useAuth } from '../contexts/AuthContext';
import { SiteHeader } from './SiteHeader';

const dashboardNav = [
  { href: '/dashboard', label: 'Overview', icon: Trophy },
  { href: '/dashboard/membership', label: 'Membership', icon: CreditCard },
  { href: '/dashboard/attendance', label: 'Attendance', icon: CalendarCheck2 },
  { href: '/dashboard/orders', label: 'Orders', icon: Package },
  { href: '/dashboard/ai', label: 'AI Studio', icon: Sparkles },
  { href: '/dashboard/programs', label: 'Programs', icon: Store },
] as const;

function isActivePath(currentPath: string, href: string) {
  if (href === '/dashboard') {
    return currentPath === href;
  }
  return currentPath === href || currentPath.startsWith(`${href}/`);
}

interface DashboardShellProps {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
}

export function DashboardShell({ eyebrow, title, description, children }: DashboardShellProps) {
  const [location, setLocation] = useLocation();
  const { user, isAuthenticated, isLoading, logout, hasActiveMembership, membershipResolved } = useAuth();

  useEffect(() => {
    if (isLoading) {
      return;
    }

    if (!isAuthenticated) {
      setLocation(`/login?redirect=${encodeURIComponent(location)}`);
      return;
    }

    if (user?.role === 'admin') {
      setLocation('/admin');
      return;
    }

    if (
      user?.role === 'member' &&
      membershipResolved &&
      !hasActiveMembership &&
      !location.startsWith('/dashboard/membership')
    ) {
      setLocation(`/dashboard/membership?redirect=${encodeURIComponent(location)}`);
    }
  }, [hasActiveMembership, isAuthenticated, isLoading, location, membershipResolved, setLocation, user?.role]);

  if (isLoading || (isAuthenticated && user?.role === 'member' && !membershipResolved)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#071113]">
        <div className="h-9 w-9 rounded-full border-2 border-[#CCFF00]/20 border-t-[#CCFF00] animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated || !user || user.role === 'admin') {
    return null;
  }

  const handleLogout = async () => {
    await logout();
    setLocation('/');
  };

  return (
    <div className="relative min-h-screen bg-[#071113]">
      <GradientMesh variant="subtle" />
      <SiteHeader />

      <main className="container relative z-10 grid gap-6 pb-12 pt-28 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="h-fit rounded-[28px] border border-white/8 bg-white/[0.035] p-4 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
          <p className="px-3 pb-3 text-xs uppercase tracking-[0.24em] text-white/35">Sections</p>
          <div className="space-y-2">
            {dashboardNav.map((item) => {
              const Icon = item.icon;
              const active = isActivePath(location, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-2xl px-3 py-3 text-sm transition ${
                    active
                      ? 'border border-[#CCFF00]/25 bg-[#CCFF00]/10 text-white'
                      : 'border border-transparent text-white/60 hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-[#CCFF00]' : 'text-white/40'}`} />
                  {item.label}
                </Link>
              );
            })}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-4 flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-3 text-sm text-white/60 transition hover:text-white"
          >
            <LogOut className="h-4 w-4 text-white/45" />
            Sign out
          </button>
        </aside>

        <section className="space-y-6">
          <div className="rounded-[32px] border border-white/8 bg-white/[0.035] p-7 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
            <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">{eyebrow}</p>
            <h1 className="mt-3 text-3xl font-bold text-white font-[Space_Grotesk] md:text-4xl">{title}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-white/50">{description}</p>
          </div>
          {children}
        </section>
      </main>
    </div>
  );
}
