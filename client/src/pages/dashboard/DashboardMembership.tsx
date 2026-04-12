import React, { useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import api from '@/lib/api';
import { DashboardShell } from '../../components/DashboardShell';
import { useMemberSnapshot } from '@/hooks/useMemberSnapshot';
import { formatCurrency } from '@/lib/storefront';
import { useAuth } from '@/contexts/AuthContext';

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error === 'object' && error !== null) {
    const axiosError = error as { message?: string; response?: { data?: { error?: { message?: string } } } };
    return axiosError.response?.data?.error?.message || axiosError.message || fallback;
  }
  return fallback;
}

export default function DashboardMembership() {
  const [, setLocation] = useLocation();
  const { hasActiveMembership, refreshMembershipAccess } = useAuth();
  const { snapshot, loading, error, setError, reload } = useMemberSnapshot(true);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const requestedRedirect = useMemo(() => {
    if (typeof window === 'undefined') {
      return '/dashboard';
    }

    const redirect = new URLSearchParams(window.location.search).get('redirect') || '/dashboard';
    return redirect.startsWith('/') ? redirect : '/dashboard';
  }, []);

  const selectedPlan = useMemo(
    () => snapshot.plans.find((plan) => plan._id === selectedPlanId) || snapshot.plans[0] || null,
    [selectedPlanId, snapshot.plans],
  );

  const renewMembership = async () => {
    if (!selectedPlan) {
      setError('Select a plan first.');
      return;
    }

    setBusy(true);
    setError('');
    setNotice('');
    try {
      const hadActiveMembership =
        Boolean(snapshot.membership) && ['active', 'trial'].includes(snapshot.membership?.status || '');

      await api.post('/membership/renew', {
        planId: selectedPlan._id,
        billingCycle,
        paymentId: `membership_${Date.now()}`,
      });

      const membershipAccess = await refreshMembershipAccess();
      await reload();

      if (!hadActiveMembership && membershipAccess) {
        const nextPath =
          requestedRedirect.startsWith('/dashboard/membership') ? '/dashboard' : requestedRedirect;
        setLocation(nextPath);
        return;
      }

      setNotice('Membership activated successfully.');
    } catch (renewError) {
      setError(getErrorMessage(renewError, 'Could not activate this membership.'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <DashboardShell
        eyebrow="Membership"
        title="Plan and billing"
        description="Choose or renew your membership without leaving the member portal."
      >
        <div className="h-[360px] animate-pulse rounded-[30px] border border-white/8 bg-white/[0.03]" />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      eyebrow="Membership"
      title="Plan and billing"
      description="Membership controls are now isolated on this page, so checkout and shopping can stay in the storefront flow."
    >
      {!hasActiveMembership && (
        <div className="rounded-2xl border border-[#CCFF00]/20 bg-[#CCFF00]/10 px-4 py-3 text-sm text-white/80">
          Complete your membership purchase first. Once payment is activated, the rest of the dashboard unlocks automatically.
        </div>
      )}

      {(error || notice) && (
        <div className={`rounded-2xl px-4 py-3 text-sm ${error ? 'border border-red-500/20 bg-red-500/10 text-red-200' : 'border border-emerald-500/20 bg-emerald-500/10 text-emerald-100'}`}>
          {error || notice}
        </div>
      )}

      <section className="grid gap-6 xl:grid-cols-[1fr_0.95fr]">
        <article className="rounded-[30px] border border-white/8 bg-white/[0.035] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
          <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">Current plan</p>
          <h2 className="mt-3 text-3xl font-bold text-white font-[Space_Grotesk]">{snapshot.membership?.planName || 'No active membership'}</h2>
          <p className="mt-3 text-sm text-white/55">
            {snapshot.membership
              ? `${snapshot.membership.status} • ${snapshot.membership.daysRemaining} days remaining`
              : 'Activate a plan to unlock attendance and full member access.'}
          </p>

          {snapshot.membership && (
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-white/35">Cycle</p>
                <p className="mt-2 text-lg font-semibold text-white">{snapshot.membership.billingCycle}</p>
              </div>
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-white/35">Amount paid</p>
                <p className="mt-2 text-lg font-semibold text-white">{formatCurrency(snapshot.membership.amountPaid)}</p>
              </div>
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-white/35">Status</p>
                <p className="mt-2 text-lg font-semibold text-white">{snapshot.membership.status}</p>
              </div>
            </div>
          )}
        </article>

        <article className="rounded-[30px] border border-white/8 bg-white/[0.035] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
          <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">Renew membership</p>
          <h2 className="mt-3 text-2xl font-bold text-white font-[Space_Grotesk]">Choose billing cycle</h2>
          <div className="mt-5 flex gap-3">
            {(['monthly', 'annual'] as const).map((cycle) => (
              <button
                key={cycle}
                type="button"
                onClick={() => setBillingCycle(cycle)}
                className={`rounded-full px-4 py-2 text-sm ${billingCycle === cycle ? 'bg-[#CCFF00] text-black' : 'bg-white/[0.04] text-white/65'}`}
              >
                {cycle === 'monthly' ? 'Monthly' : 'Annual'}
              </button>
            ))}
          </div>

          <div className="mt-5 space-y-3">
            {snapshot.plans.map((plan) => (
              <button
                key={plan._id}
                type="button"
                onClick={() => setSelectedPlanId(plan._id)}
                className={`w-full rounded-2xl border p-4 text-left ${
                  selectedPlan?._id === plan._id ? 'border-[#CCFF00]/35 bg-[#CCFF00]/10' : 'border-white/8 bg-white/[0.03]'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-white font-[Space_Grotesk]">{plan.name}</p>
                    <p className="mt-1 text-xs text-white/35">{plan.features.slice(0, 2).join(' • ')}</p>
                  </div>
                  <p className="text-lg font-semibold text-white">
                    {formatCurrency(billingCycle === 'annual' ? plan.priceAnnual : plan.priceMonthly)}
                  </p>
                </div>
              </button>
            ))}
          </div>

          <button type="button" onClick={renewMembership} disabled={busy || !selectedPlan} className="btn-primary mt-6 w-full disabled:opacity-60">
            {busy ? 'Processing...' : `Pay ${formatCurrency(selectedPlan ? (billingCycle === 'annual' ? selectedPlan.priceAnnual : selectedPlan.priceMonthly) : 0)} and activate`}
          </button>
        </article>
      </section>
    </DashboardShell>
  );
}
