import { Router, Response } from 'express';
import MembershipPlan, { Membership } from '../models/Membership';
import { isDatabaseAvailable } from '../config/db';
import {
  createMembershipPlan as createLocalMembershipPlan,
  getMembershipForUser as getLocalMembershipForUser,
  listMembershipPlans as listLocalMembershipPlans,
  purchaseMembership as purchaseLocalMembership,
} from '../services/localData';
import { listDatabaseMembershipPlans, resolveMembershipPlanSelection } from '../services/membershipPlans';
import { AuthRequest, authenticate, authorize } from '../middleware/auth';

const router = Router();

function formatPlan(plan: any) {
  if (!plan) {
    return null;
  }

  return {
    _id: String(plan._id),
    name: plan.name,
    priceMonthly: plan.priceMonthly,
    priceAnnual: plan.priceAnnual,
    features: Array.isArray(plan.features) ? plan.features : [],
    colorAccent: plan.colorAccent,
    trialDays: plan.trialDays,
    maxFreezeDays: plan.maxFreezeDays,
    isFeatured: Boolean(plan.isFeatured),
    isActive: Boolean(plan.isActive),
    createdAt: plan.createdAt instanceof Date ? plan.createdAt.toISOString() : plan.createdAt,
    updatedAt: plan.updatedAt instanceof Date ? plan.updatedAt.toISOString() : plan.updatedAt,
  };
}

function formatMembership(membership: any) {
  if (!membership) {
    return null;
  }

  const plan = membership.plan || membership.planId;
  const endDate = new Date(membership.endDate);

  return {
    _id: String(membership._id),
    userId: String(membership.userId),
    status: membership.status,
    startDate: membership.startDate instanceof Date ? membership.startDate.toISOString() : membership.startDate,
    endDate: membership.endDate instanceof Date ? membership.endDate.toISOString() : membership.endDate,
    billingCycle: membership.billingCycle,
    autoRenew: Boolean(membership.autoRenew),
    paymentId: membership.paymentId,
    plan: formatPlan(plan),
    planName: membership.planName || plan?.name || null,
    amountPaid:
      typeof membership.amountPaid === 'number'
        ? membership.amountPaid
        : plan
          ? (membership.billingCycle === 'annual' ? plan.priceAnnual : plan.priceMonthly)
          : 0,
    daysRemaining:
      typeof membership.daysRemaining === 'number'
        ? membership.daysRemaining
        : Math.max(0, Math.ceil((endDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))),
  };
}

function getKnownMembershipRouteError(error: unknown) {
  if (!(error instanceof Error)) {
    return null;
  }

  if (error.message === 'PLAN_NOT_FOUND') {
    return {
      status: 404,
      body: { error: { code: 'PLAN_NOT_FOUND', message: 'Selected membership plan was not found.', status: 404 } },
    };
  }

  if (error.name === 'CastError') {
    return {
      status: 400,
      body: { error: { code: 'INVALID_PLAN_ID', message: 'The selected membership plan is invalid.', status: 400 } },
    };
  }

  return null;
}

// GET /api/v1/membership/plans
router.get('/plans', async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!isDatabaseAvailable()) {
      res.json({ plans: await listLocalMembershipPlans() });
      return;
    }

    const plans = await listDatabaseMembershipPlans();
    res.json({ plans: plans.map((plan) => formatPlan(plan)) });
  } catch (error) {
    console.error('Fetch membership plans error:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch plans', status: 500 } });
  }
});

// POST /api/v1/membership/plans (Admin)
router.post('/plans', authenticate, authorize('admin'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!isDatabaseAvailable()) {
      res.status(201).json({ plan: await createLocalMembershipPlan(req.body) });
      return;
    }

    const plan = await MembershipPlan.create(req.body);
    res.status(201).json({ plan: formatPlan(plan) });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to create plan', status: 500 } });
  }
});

// GET /api/v1/membership/mine
router.get('/mine', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!isDatabaseAvailable()) {
      const result = await getLocalMembershipForUser(req.user!.id);
      res.json({ membership: formatMembership(result.membership), daysRemaining: result.daysRemaining });
      return;
    }

    const membership = await Membership.findOne({ userId: req.user!.id }).populate('planId').sort({ createdAt: -1 });
    if (!membership) {
      res.json({ membership: null, daysRemaining: 0 });
      return;
    }

    if (membership.status === 'active' && new Date() > membership.endDate) {
      membership.status = 'expired';
      await membership.save();
    }

    const daysRemaining = Math.max(
      0,
      Math.ceil((membership.endDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
    );

    res.json({ membership: formatMembership({ ...membership.toObject(), daysRemaining }), daysRemaining });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch membership', status: 500 } });
  }
});

// POST /api/v1/membership/renew
router.post('/renew', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { planId, billingCycle, paymentId } = req.body;
    const normalizedBillingCycle = billingCycle === 'annual' ? 'annual' : 'monthly';

    if (!planId) {
      res.status(400).json({ error: { code: 'PLAN_REQUIRED', message: 'Select a membership plan first.', status: 400 } });
      return;
    }

    if (!isDatabaseAvailable()) {
      const result = await purchaseLocalMembership(req.user!.id, {
        planId,
        billingCycle,
        paymentId,
      });
      res.status(201).json({ membership: formatMembership(result.membership), message: result.message });
      return;
    }

    const plan = await resolveMembershipPlanSelection(String(planId));
    if (!plan) {
      res.status(404).json({ error: { code: 'PLAN_NOT_FOUND', message: 'Selected membership plan was not found.', status: 404 } });
      return;
    }

    const startDate = new Date();
    const endDate = new Date();
    if (normalizedBillingCycle === 'annual') {
      endDate.setFullYear(endDate.getFullYear() + 1);
    } else {
      endDate.setMonth(endDate.getMonth() + 1);
    }

    await Membership.updateMany(
      { userId: req.user!.id, status: { $in: ['active', 'trial', 'frozen'] } },
      { status: 'expired' },
    );

    const membership = await Membership.create({
      userId: req.user!.id,
      planId: plan._id,
      status: 'active',
      startDate,
      endDate,
      billingCycle: normalizedBillingCycle,
      paymentId: paymentId || `membership_${Date.now()}`,
    });

    const hydratedMembership = await Membership.findById(membership._id).populate('planId');
    res.status(201).json({
      membership: formatMembership(hydratedMembership),
      message: 'Membership activated successfully',
    });
  } catch (error) {
    const knownError = getKnownMembershipRouteError(error);
    if (knownError) {
      res.status(knownError.status).json(knownError.body);
      return;
    }

    console.error('Renew membership error:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Membership activation failed', status: 500 } });
  }
});

// POST /api/v1/membership/freeze
router.post('/freeze', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!isDatabaseAvailable()) {
      res.status(503).json({
        error: {
          code: 'DATABASE_UNAVAILABLE',
          message: 'Freeze controls are only available when MongoDB is connected.',
          status: 503,
        },
      });
      return;
    }

    const { freezeStartDate, freezeEndDate } = req.body;
    const membership = await Membership.findOne({ userId: req.user!.id, status: 'active' }).populate('planId');
    if (!membership) {
      res.status(404).json({ error: { code: 'NO_ACTIVE_MEMBERSHIP', message: 'No active membership found', status: 404 } });
      return;
    }

    const freezeDays = Math.ceil(
      (new Date(freezeEndDate).getTime() - new Date(freezeStartDate).getTime()) / (1000 * 60 * 60 * 24),
    );
    const plan = membership.planId as any;
    const remainingFreeze = plan.maxFreezeDays - membership.freezeDaysUsed;

    if (freezeDays > remainingFreeze) {
      res.status(400).json({
        error: { code: 'FREEZE_LIMIT', message: `Only ${remainingFreeze} freeze days remaining`, status: 400 },
      });
      return;
    }

    membership.status = 'frozen';
    membership.freezeStartDate = new Date(freezeStartDate);
    membership.freezeEndDate = new Date(freezeEndDate);
    membership.freezeDaysUsed += freezeDays;
    membership.endDate = new Date(membership.endDate.getTime() + freezeDays * 24 * 60 * 60 * 1000);
    await membership.save();

    res.json({ membership: formatMembership(membership), message: 'Membership frozen successfully' });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Freeze failed', status: 500 } });
  }
});

// POST /api/v1/membership/cancel
router.post('/cancel', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!isDatabaseAvailable()) {
      res.status(503).json({
        error: {
          code: 'DATABASE_UNAVAILABLE',
          message: 'Cancellation sync is only available when MongoDB is connected.',
          status: 503,
        },
      });
      return;
    }

    const { reason } = req.body;
    const membership = await Membership.findOne({ userId: req.user!.id, status: { $in: ['active', 'frozen'] } });
    if (!membership) {
      res.status(404).json({ error: { code: 'NO_ACTIVE_MEMBERSHIP', message: 'No active membership', status: 404 } });
      return;
    }

    membership.status = 'cancelled';
    membership.cancelledAt = new Date();
    membership.cancelReason = reason;
    await membership.save();

    res.json({ message: 'Membership cancelled successfully. We are sorry to see you go.' });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Cancellation failed', status: 500 } });
  }
});

export default router;
