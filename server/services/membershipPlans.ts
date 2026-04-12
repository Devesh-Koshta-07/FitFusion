import MembershipPlan, { type IMembershipPlan } from '../models/Membership';
import { listMembershipPlans as listLocalMembershipPlans } from './localData';

const ACTIVE_PLAN_SORT = { isFeatured: -1, createdAt: 1 } as const;

function buildSeedPayload(plan: Awaited<ReturnType<typeof listLocalMembershipPlans>>[number]) {
  return {
    name: plan.name,
    priceMonthly: plan.priceMonthly,
    priceAnnual: plan.priceAnnual,
    features: plan.features,
    colorAccent: plan.colorAccent,
    trialDays: plan.trialDays,
    maxFreezeDays: plan.maxFreezeDays,
    isFeatured: plan.isFeatured,
    isActive: plan.isActive,
  };
}

export async function listDatabaseMembershipPlans() {
  let plans = await MembershipPlan.find({ isActive: true }).sort(ACTIVE_PLAN_SORT);
  if (plans.length > 0) {
    return plans;
  }

  const fallbackPlans = await listLocalMembershipPlans();
  for (const plan of fallbackPlans) {
    await MembershipPlan.updateOne(
      { name: plan.name },
      { $setOnInsert: buildSeedPayload(plan) },
      { upsert: true },
    );
  }

  plans = await MembershipPlan.find({ isActive: true }).sort(ACTIVE_PLAN_SORT);
  return plans;
}

export async function resolveMembershipPlanSelection(selectedPlanId: string): Promise<IMembershipPlan | null> {
  const normalizedSelection = String(selectedPlanId || '').trim();
  if (!normalizedSelection) {
    return null;
  }

  const plans = await listDatabaseMembershipPlans();
  const exactMatch = plans.find((plan) => String(plan._id) === normalizedSelection);
  if (exactMatch) {
    return exactMatch;
  }

  const fallbackPlans = await listLocalMembershipPlans();
  const fallbackMatch = fallbackPlans.find(
    (plan) =>
      plan._id === normalizedSelection ||
      plan.name === normalizedSelection ||
      plan.name.toLowerCase() === normalizedSelection.toLowerCase(),
  );

  if (!fallbackMatch) {
    return null;
  }

  return (
    plans.find(
      (plan) =>
        plan.name === fallbackMatch.name ||
        plan.name.toLowerCase() === fallbackMatch.name.toLowerCase(),
    ) || null
  );
}
