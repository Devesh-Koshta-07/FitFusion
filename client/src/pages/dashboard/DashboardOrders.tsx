import React from 'react';
import { Link } from 'wouter';
import { DashboardShell } from '../../components/DashboardShell';
import { useMemberSnapshot } from '@/hooks/useMemberSnapshot';
import { formatCurrency, formatDate } from '@/lib/storefront';

export default function DashboardOrders() {
  const { snapshot, loading, error } = useMemberSnapshot(true);

  if (loading) {
    return (
      <DashboardShell
        eyebrow="Orders"
        title="Purchase history"
        description="Track payments and delivery status for all storefront orders."
      >
        <div className="h-[360px] animate-pulse rounded-[30px] border border-white/8 bg-white/[0.03]" />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      eyebrow="Orders"
      title="Purchase history"
      description="All order details now live on this page so your dashboard overview stays clean."
    >
      {error && <div className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>}

      <section className="rounded-[30px] border border-white/8 bg-white/[0.035] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">Orders</p>
            <h2 className="mt-2 text-3xl font-bold text-white font-[Space_Grotesk]">{snapshot.orders.length} total</h2>
          </div>
          <Link href="/store" className="btn-primary !px-5 !py-3 text-sm">
            Continue shopping
          </Link>
        </div>

        <div className="mt-6 space-y-3">
          {snapshot.orders.length === 0 ? (
            <p className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-5 text-sm text-white/45">
              No orders yet. Start from the storefront and your purchases will appear here.
            </p>
          ) : (
            snapshot.orders.map((order) => (
              <article key={order._id} className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <p className="text-sm font-semibold text-white">{order.items.map((item) => `${item.name} x${item.quantity}`).join(', ')}</p>
                    <p className="mt-1 text-xs uppercase tracking-[0.2em] text-white/35">{order.status} • {order.paymentStatus}</p>
                    <p className="mt-2 text-xs text-white/35">{formatDate(order.createdAt)}</p>
                    {order.estimatedDelivery && (
                      <p className="mt-1 text-xs text-white/35">Estimated delivery: {formatDate(order.estimatedDelivery)}</p>
                    )}
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-xl font-bold text-white font-[Space_Grotesk]">{formatCurrency(order.total)}</p>
                    {order.shippingAddress && (
                      <p className="mt-1 max-w-[250px] text-xs text-white/35">
                        {order.shippingAddress.line1}, {order.shippingAddress.city}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </DashboardShell>
  );
}
