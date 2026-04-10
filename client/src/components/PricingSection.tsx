import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { Check, Crown, Sparkles } from 'lucide-react';
import { Link } from 'wouter';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency, type Membership, type MembershipPlan } from '@/lib/storefront';

const guestPlans = [
  {
    name: 'Basic',
    monthlyPrice: 999,
    annualPrice: 9990,
    description: 'Perfect for getting started with your fitness journey.',
    features: [
      'Access to gym equipment',
      'Basic workout plans',
      'QR check-in attendance',
      'Community challenges',
      'Food logging',
    ],
    notIncluded: ['AI Form Coach', 'Dream Physique AI', 'PT Sessions', 'Custom meal plans'],
    isFeatured: false,
  },
  {
    name: 'Pro',
    monthlyPrice: 1999,
    annualPrice: 19990,
    description: 'For serious athletes who want AI-powered results.',
    features: [
      'Everything in Basic',
      'AI-generated workout plans',
      'AI meal plans (Indian food DB)',
      'AI Form Coach (camera)',
      'Progress photo tracking',
      'Supplement tracker',
      '2 PT sessions/month',
    ],
    notIncluded: ['Dream Physique AI', 'Unlimited PT sessions'],
    isFeatured: true,
  },
  {
    name: 'Elite',
    monthlyPrice: 3999,
    annualPrice: 39990,
    description: 'The ultimate premium fitness experience.',
    features: [
      'Everything in Pro',
      'Dream Physique AI planner',
      'Unlimited PT sessions',
      'Priority class booking',
      'Exclusive shop discounts',
      'Body composition analysis',
      'Personal nutrition coaching',
      'VIP locker & amenities',
    ],
    notIncluded: [],
    isFeatured: false,
  },
];

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error === 'object' && error !== null) {
    const axiosError = error as { message?: string; response?: { data?: { error?: { message?: string } } } };
    return axiosError.response?.data?.error?.message || axiosError.message || fallback;
  }
  return fallback;
}

function planValue(plan: MembershipPlan) {
  return Math.max(plan.priceMonthly || 0, Math.round((plan.priceAnnual || 0) / 12));
}

export const PricingSection: React.FC = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });
  const { isAuthenticated } = useAuth();
  const [isAnnual, setIsAnnual] = useState(false);
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [membership, setMembership] = useState<Membership | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated) {
      setMembership(null);
      setPlans([]);
      setError('');
      setLoading(false);
      return;
    }

    let mounted = true;
    setLoading(true);
    setError('');

    void Promise.all([
      api.get<{ membership: Membership | null }>('/membership/mine'),
      api.get<{ plans: MembershipPlan[] }>('/membership/plans'),
    ])
      .then(([membershipRes, plansRes]) => {
        if (!mounted) {
          return;
        }
        setMembership(membershipRes.data.membership || null);
        setPlans(plansRes.data.plans || []);
      })
      .catch((loadError) => {
        if (!mounted) {
          return;
        }
        setError(getErrorMessage(loadError, 'Could not load your membership details right now.'));
      })
      .finally(() => {
        if (mounted) {
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [isAuthenticated]);

  const membershipPlans = useMemo(() => {
    return [...plans].sort((a, b) => planValue(a) - planValue(b));
  }, [plans]);

  const activePlanId = membership?.plan?._id || null;
  const activePlanName = membership?.planName || membership?.plan?.name || '';

  const activePlan = useMemo(() => {
    if (!activePlanId && !activePlanName) {
      return null;
    }

    return (
      membershipPlans.find((plan) => plan._id === activePlanId) ||
      membershipPlans.find((plan) => plan.name.toLowerCase() === activePlanName.toLowerCase()) ||
      null
    );
  }, [activePlanId, activePlanName, membershipPlans]);

  const activePlanIndex = activePlan
    ? membershipPlans.findIndex((plan) => plan._id === activePlan._id)
    : -1;
  const upgradePlans =
    activePlanIndex >= 0 ? membershipPlans.slice(activePlanIndex + 1) : membershipPlans;
  const hasHigherPlan = upgradePlans.length > 0;

  if (!isAuthenticated) {
    return (
      <section id="pricing" className="relative overflow-hidden py-24 lg:py-32">
        <div className="pointer-events-none absolute bottom-1/4 left-0 h-[30rem] w-[30rem] rounded-full bg-[#CCFF00]/[0.02] blur-[100px]" />

        <div className="container relative z-10">
          <motion.div
            ref={ref}
            initial={{ opacity: 0, y: 40 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.7 }}
            className="mb-16 text-center lg:mb-20"
          >
            <span className="pill pill-lime mb-4 inline-block">Pricing</span>
            <h2 className="section-heading mb-4">
              <span className="text-white">Simple, Transparent</span>
              <br />
              <span className="gradient-text">Pricing.</span>
            </h2>
            <p className="section-subheading mx-auto mb-8">No hidden fees. Cancel anytime. Start with a free trial.</p>

            <div className="flex items-center justify-center gap-4">
              <span className={`text-sm font-medium ${!isAnnual ? 'text-white' : 'text-white/40'}`}>Monthly</span>
              <button
                type="button"
                onClick={() => setIsAnnual(!isAnnual)}
                className={`relative h-7 w-14 rounded-full transition-colors duration-300 ${
                  isAnnual ? 'bg-[#CCFF00]' : 'bg-white/10'
                }`}
              >
                <div
                  className={`absolute top-1 h-5 w-5 rounded-full transition-all duration-300 ${
                    isAnnual ? 'left-8 bg-black' : 'left-1 bg-white'
                  }`}
                />
              </button>
              <span className={`text-sm font-medium ${isAnnual ? 'text-white' : 'text-white/40'}`}>Annual</span>
              {isAnnual && (
                <motion.span initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="pill pill-active text-xs">
                  Save 17%
                </motion.span>
              )}
            </div>
          </motion.div>

          <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-3">
            {guestPlans.map((plan, i) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 30 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.5, delay: i * 0.15 }}
                className="relative"
              >
                {plan.isFeatured && (
                  <div className="absolute -top-3 left-1/2 z-10 -translate-x-1/2">
                    <span className="pill pill-lime flex items-center gap-1">
                      <Sparkles className="h-3 w-3" />
                      Most Popular
                    </span>
                  </div>
                )}

                <div
                  className={`glass-card relative flex h-full flex-col overflow-hidden p-6 ${
                    plan.isFeatured ? 'border-[#CCFF00]/20 shadow-[0_0_40px_rgba(204,255,0,0.06)]' : ''
                  }`}
                >
                  {plan.isFeatured && (
                    <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-[#CCFF00]/50 to-transparent" />
                  )}

                  <h3 className="mb-1 text-lg font-bold text-white font-[Space_Grotesk]">{plan.name}</h3>
                  <p className="mb-5 text-xs text-white/30">{plan.description}</p>

                  <div className="mb-6">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-bold text-white font-[Space_Grotesk]">
                        {formatCurrency(isAnnual ? Math.round(plan.annualPrice / 12) : plan.monthlyPrice)}
                      </span>
                      <span className="text-sm text-white/30">/month</span>
                    </div>
                    {isAnnual && (
                      <p className="mt-1 text-xs text-[#CCFF00]/60">
                        {formatCurrency(plan.annualPrice)} billed annually
                      </p>
                    )}
                  </div>

                  <div className="mb-6 flex-grow space-y-3">
                    {plan.features.map((feature) => (
                      <div key={`${plan.name}-feature-${feature}`} className="flex items-start gap-2 text-sm">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#CCFF00]" />
                        <span className="text-white/50">{feature}</span>
                      </div>
                    ))}
                    {plan.notIncluded.map((feature) => (
                      <div key={`${plan.name}-locked-${feature}`} className="flex items-start gap-2 text-sm opacity-30">
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center text-white/20">x</span>
                        <span className="text-white/30 line-through">{feature}</span>
                      </div>
                    ))}
                  </div>

                  <Link
                    href="/register"
                    className={`block w-full rounded-xl py-3 text-center text-sm font-semibold font-[Space_Grotesk] transition-all duration-300 ${
                      plan.isFeatured
                        ? 'bg-[#CCFF00] text-black hover:shadow-[0_8px_30px_rgba(204,255,0,0.3)]'
                        : 'border border-white/[0.08] bg-white/[0.04] text-white hover:border-[#CCFF00] hover:bg-[#CCFF00] hover:text-black'
                    }`}
                  >
                    Start Free Trial
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="pricing" className="relative overflow-hidden py-24 lg:py-32">
      <div className="pointer-events-none absolute right-0 top-1/3 h-[28rem] w-[28rem] rounded-full bg-[#CCFF00]/[0.03] blur-[110px]" />
      <div className="container relative z-10">
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 40 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
          className="mb-10"
        >
          <span className="pill pill-lime mb-4 inline-block">Membership</span>
          <h2 className="section-heading mb-4">
            <span className="text-white">Your Active Plan</span>
            <br />
            <span className="gradient-text">And Smart Upgrades.</span>
          </h2>
          <p className="section-subheading">
            We only show your active membership when you are logged in. Upgrade options appear only if a higher tier
            exists.
          </p>
        </motion.div>

        {loading && (
          <div className="grid gap-5 md:grid-cols-2">
            <div className="glass-card h-[230px] animate-pulse" />
            <div className="glass-card h-[230px] animate-pulse" />
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>
        )}

        {!loading && !error && (
          <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
            <article className="rounded-[30px] border border-[#CCFF00]/20 bg-[#CCFF00]/10 p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]">Active membership</p>
                  <h3 className="mt-3 text-3xl font-bold text-white font-[Space_Grotesk]">
                    {activePlan?.name || membership?.planName || 'Membership active'}
                  </h3>
                  <p className="mt-2 text-sm text-white/60">
                    {membership
                      ? `${membership.status} - ${membership.daysRemaining} days remaining - ${
                          membership.billingCycle
                        } billing`
                      : 'Membership detected on your account.'}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-right">
                  <p className="text-xs uppercase tracking-[0.22em] text-white/45">Paid</p>
                  <p className="mt-1 text-lg font-semibold text-white">
                    {formatCurrency(membership?.amountPaid || activePlan?.priceMonthly || 0)}
                  </p>
                </div>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {(activePlan?.features || membership?.plan?.features || []).slice(0, 8).map((feature) => (
                  <div key={feature} className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white/70">
                    {feature}
                  </div>
                ))}
              </div>
            </article>

            <article className="glass-card p-6">
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-[#CCFF00]" />
                <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/80">Upgrade options</p>
              </div>

              {!hasHigherPlan ? (
                <div className="mt-5 rounded-2xl border border-white/8 bg-white/[0.03] p-5">
                  <p className="text-lg font-semibold text-white font-[Space_Grotesk]">You already have the highest plan.</p>
                  <p className="mt-2 text-sm leading-7 text-white/50">
                    No upgrade shown because your current membership is already at the top tier.
                  </p>
                </div>
              ) : (
                <div className="mt-5 space-y-3">
                  {upgradePlans.map((plan) => (
                    <div key={plan._id} className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-lg font-semibold text-white font-[Space_Grotesk]">{plan.name}</p>
                          <p className="mt-1 text-sm text-white/45">{plan.features.slice(0, 2).join(' - ')}</p>
                        </div>
                        <p className="text-sm font-semibold text-[#CCFF00]">{formatCurrency(plan.priceMonthly)}/mo</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <Link href="/dashboard/membership" className="btn-primary mt-6 block w-full text-center text-sm">
                {hasHigherPlan ? 'Upgrade in Dashboard' : 'Manage Membership'}
              </Link>
            </article>
          </div>
        )}
      </div>
    </section>
  );
};
