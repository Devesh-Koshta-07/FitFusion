import React from 'react';
import { Link } from 'wouter';
import { CalendarClock, CreditCard, Package, Sparkles, Store } from 'lucide-react';
import { DashboardShell } from '../../components/DashboardShell';
import { useMemberSnapshot } from '@/hooks/useMemberSnapshot';
import { formatCurrency, formatDate } from '@/lib/storefront';

function StatCard({
  label,
  value,
  note,
  icon,
}: {
  label: string;
  value: string;
  note: string;
  icon: React.ReactNode;
}) {
  return (
    <article className="rounded-[28px] border border-white/8 bg-white/[0.035] p-5">
      <div className="mb-3 flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-white/35">
        {icon}
        <span>{label}</span>
      </div>
      <p className="text-3xl font-bold text-white font-[Space_Grotesk]">{value}</p>
      <p className="mt-3 text-sm text-white/45">{note}</p>
    </article>
  );
}

export default function DashboardOverview() {
  const { snapshot, loading, error } = useMemberSnapshot(true);

  if (loading) {
    return (
      <DashboardShell
        eyebrow="Overview"
        title="Member dashboard"
        description="One clean place for membership, attendance, orders, and AI tools."
      >
        <div className="h-[320px] animate-pulse rounded-[30px] border border-white/8 bg-white/[0.03]" />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      eyebrow="Overview"
      title="Member dashboard"
      description="This is now the overview page only, while shopping lives in the storefront and each dashboard capability has its own dedicated route."
    >
      {error && <div className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Membership"
          value={snapshot.membership?.planName || 'Not active'}
          note={
            snapshot.membership
              ? `${snapshot.membership.status} • ${snapshot.membership.daysRemaining} days left`
              : 'Pick a plan to unlock check-ins.'
          }
          icon={<CreditCard className="h-4 w-4 text-[#CCFF00]" />}
        />
        <StatCard
          label="Attendance"
          value={String(snapshot.attendance.history.length)}
          note={`Current streak: ${snapshot.attendance.streak} days`}
          icon={<CalendarClock className="h-4 w-4 text-sky-300" />}
        />
        <StatCard
          label="Orders"
          value={String(snapshot.orders.length)}
          note={snapshot.orders[0] ? `Latest: ${formatDate(snapshot.orders[0].createdAt)}` : 'No orders yet'}
          icon={<Package className="h-4 w-4 text-amber-300" />}
        />
        <StatCard
          label="Spend"
          value={formatCurrency(snapshot.orders.reduce((sum, order) => sum + order.total, 0))}
          note="Total paid orders in your account"
          icon={<Store className="h-4 w-4 text-emerald-300" />}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <article className="rounded-[30px] border border-white/8 bg-white/[0.035] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
          <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">Recent orders</p>
          <h2 className="mt-3 text-2xl font-bold text-white font-[Space_Grotesk]">Latest shopping activity</h2>
          <div className="mt-5 space-y-3">
            {snapshot.orders.length === 0 ? (
              <p className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-5 text-sm text-white/45">
                No orders yet. Open the store and add your first basket.
              </p>
            ) : (
              snapshot.orders.slice(0, 6).map((order) => (
                <div key={order._id} className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-white">{order.items.map((item) => `${item.name} x${item.quantity}`).join(', ')}</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.2em] text-white/35">{order.status} • {order.paymentStatus}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-white">{formatCurrency(order.total)}</p>
                      <p className="mt-1 text-xs text-white/35">{formatDate(order.createdAt)}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </article>

        <article className="rounded-[30px] border border-white/8 bg-white/[0.035] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
          <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">Quick actions</p>
          <h2 className="mt-3 text-2xl font-bold text-white font-[Space_Grotesk]">Open a dedicated page</h2>
          <div className="mt-5 space-y-3">
            {[
              { href: '/store', label: 'Browse storefront' },
              { href: '/dashboard/membership', label: 'Manage membership' },
              { href: '/dashboard/attendance', label: 'Record attendance' },
              { href: '/dashboard/ai', label: 'Generate AI plans' },
              { href: '/dashboard/programs', label: 'Track programs' },
            ].map((action) => (
              <Link key={action.href} href={action.href} className="block rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3 text-sm text-white/65 transition hover:text-white">
                {action.label}
              </Link>
            ))}
          </div>
          <div className="mt-6 rounded-2xl border border-[#CCFF00]/20 bg-[#CCFF00]/10 p-4 text-sm leading-7 text-white/70">
            <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#CCFF00]">
              <Sparkles className="h-3.5 w-3.5" />
              Experience update
            </p>
            <p className="mt-2">
              Shopping, checkout, and product discovery now happen in the store experience, keeping this dashboard uncluttered and premium.
            </p>
          </div>
        </article>
      </section>
    </DashboardShell>
  );
}
