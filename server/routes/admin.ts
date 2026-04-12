import { Router, Response } from 'express';
import User from '../models/User';
import MembershipPlan, { Membership } from '../models/Membership';
import Attendance from '../models/Attendance';
import { Order, Product } from '../models/Shop';
import { WorkoutSession } from '../models/Workout';
import { AuditLog } from '../models/Others';
import { isDatabaseAvailable } from '../config/db';
import { findUserById as findLocalUserById, listMembers as listDevStoreMembers } from '../services/devStore';
import {
  applyAdminMembershipAction as applyLocalAdminMembershipAction,
  getAdminAnalyticsData as getLocalAdminAnalyticsData,
  getAdminDashboardData as getLocalAdminDashboardData,
  getLocalDataSnapshot,
  getMembershipForUser as getLocalMembershipForUser,
  listAdminOrders as listLocalAdminOrders,
  listOrders as listLocalOrders,
  listProducts as listLocalProducts,
} from '../services/localData';
import { resolveMembershipPlanSelection } from '../services/membershipPlans';
import { AuthRequest, authenticate, authorize } from '../middleware/auth';
import { predictMemberChurn } from '../services/ml';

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
    colorAccent: plan.colorAccent,
    features: Array.isArray(plan.features) ? plan.features : [],
  };
}

function formatMembership(membership: any) {
  if (!membership) {
    return null;
  }

  const plan = membership.plan || membership.planId;
  return {
    _id: String(membership._id),
    userId: String(membership.userId),
    status: membership.status,
    startDate: membership.startDate instanceof Date ? membership.startDate.toISOString() : membership.startDate,
    endDate: membership.endDate instanceof Date ? membership.endDate.toISOString() : membership.endDate,
    billingCycle: membership.billingCycle,
    paymentId: membership.paymentId,
    plan: formatPlan(plan),
    planName: membership.planName || plan?.name || null,
    daysRemaining: membership.daysRemaining,
  };
}

function formatOrder(order: any) {
  if (!order) {
    return null;
  }

  return {
    _id: String(order._id),
    userId: String(order.userId),
    total: order.total,
    subtotal: order.subtotal,
    discount: order.discount,
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentId: order.paymentId,
    items: Array.isArray(order.items) ? order.items : [],
    shippingAddress: order.shippingAddress,
    createdAt: order.createdAt instanceof Date ? order.createdAt.toISOString() : order.createdAt,
    user:
      order.user ||
      (typeof order.userId === 'object'
        ? {
            id: String(order.userId._id || order.userId.id),
            firstName: order.userId.firstName,
            lastName: order.userId.lastName,
            email: order.userId.email,
          }
        : null),
  };
}

function formatProduct(product: any) {
  if (!product) {
    return null;
  }

  return {
    _id: String(product._id),
    name: product.name,
    category: product.category,
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    stock: product.stock,
    sku: product.sku,
    isActive: Boolean(product.isActive),
    shortDescription: product.shortDescription,
    createdAt: product.createdAt instanceof Date ? product.createdAt.toISOString() : product.createdAt,
  };
}

function resolveMembershipStatus(membership: any) {
  if (!membership?.status) {
    return 'none';
  }

  const endDate = membership.endDate ? new Date(membership.endDate) : null;
  if (membership.status === 'active' && endDate && endDate.getTime() < Date.now()) {
    return 'expired';
  }

  return membership.status;
}

function buildLocalMembershipSnapshot(membership: any, plan: any) {
  if (!membership) {
    return null;
  }

  const endDate = membership.endDate ? new Date(membership.endDate) : null;

  return {
    ...membership,
    status: resolveMembershipStatus(membership),
    plan,
    planName: plan?.name || null,
    amountPaid: plan ? (membership.billingCycle === 'annual' ? plan.priceAnnual : plan.priceMonthly) : 0,
    daysRemaining: endDate ? Math.max(0, Math.ceil((endDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))) : 0,
  };
}

async function recordAuditLog(entry: {
  adminId: string;
  action: string;
  targetUserId?: string;
  details?: string;
}) {
  try {
    await AuditLog.create(entry);
  } catch (error) {
    console.error('Audit log error:', error);
  }
}

// GET /api/v1/admin/dashboard
router.get('/dashboard', authenticate, authorize('admin'), async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!isDatabaseAvailable()) {
      const localMembers = await listDevStoreMembers({ page: 1, limit: 1000 });
      const analytics = await getLocalAdminDashboardData();
      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);
      const newSignups = localMembers.members.filter((member) => new Date(member.createdAt) >= monthStart).length;

      res.json({
        totalMembers: localMembers.total,
        newSignups,
        activeMembers: analytics.activeMembers,
        todayAttendance: analytics.todayAttendance,
        shopRevenue: analytics.shopRevenue,
        expiringMemberships: analytics.expiringMemberships,
        lowStockProducts: analytics.lowStockProducts,
      });
      return;
    }

    const totalMembers = await User.countDocuments({ role: 'member', isActive: true });
    const thisMonth = new Date();
    thisMonth.setDate(1);
    thisMonth.setHours(0, 0, 0, 0);
    const newSignups = await User.countDocuments({ role: 'member', createdAt: { $gte: thisMonth } });
    const activeMembers = await Membership.countDocuments({ status: 'active' });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayAttendance = await Attendance.countDocuments({ checkedInAt: { $gte: today } });

    const monthOrders = await Order.find({ createdAt: { $gte: thisMonth }, paymentStatus: 'paid' });
    const shopRevenue = monthOrders.reduce((sum, order) => sum + order.total, 0);

    const thirtyDays = new Date();
    thirtyDays.setDate(thirtyDays.getDate() + 30);
    const expiringMemberships = await Membership.countDocuments({
      status: 'active',
      endDate: { $lte: thirtyDays, $gte: new Date() },
    });

    const lowStock = await Product.find({ stock: { $lt: 5 }, isActive: true });

    res.json({
      totalMembers,
      newSignups,
      activeMembers,
      todayAttendance,
      shopRevenue,
      expiringMemberships,
      lowStockProducts: lowStock.map((product) => formatProduct(product)),
    });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } });
  }
});

// GET /api/v1/admin/members
router.get('/members', authenticate, authorize('admin'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { search, page = '1', limit = '20' } = req.query;

    if (!isDatabaseAvailable()) {
      const snapshot = await getLocalDataSnapshot();
      const localMembers = await listDevStoreMembers({
        search: typeof search === 'string' ? search : undefined,
        page: parseInt(page as string, 10),
        limit: parseInt(limit as string, 10),
      });

      const plansById = new Map(snapshot.membershipPlans.map((plan) => [plan._id, plan]));
      const latestMembershipByUser = new Map<string, any>();
      for (const membership of [...snapshot.memberships].sort((left, right) => right.createdAt.localeCompare(left.createdAt))) {
        if (!latestMembershipByUser.has(membership.userId)) {
          latestMembershipByUser.set(membership.userId, membership);
        }
      }

      const ordersByUser = new Map<string, any[]>();
      for (const order of snapshot.orders) {
        const bucket = ordersByUser.get(order.userId) || [];
        bucket.push(order);
        ordersByUser.set(order.userId, bucket);
      }

      const attendanceByUser = new Map<string, any[]>();
      for (const record of snapshot.attendance) {
        const bucket = attendanceByUser.get(record.userId) || [];
        bucket.push(record);
        attendanceByUser.set(record.userId, bucket);
      }

      const members = localMembers.members.map((member) => {
        const membershipRecord = latestMembershipByUser.get(member._id) || null;
        const plan = membershipRecord ? plansById.get(membershipRecord.planId) || null : null;
        const membership = buildLocalMembershipSnapshot(membershipRecord, plan);
        const orders = ordersByUser.get(member._id) || [];
        const attendance = attendanceByUser.get(member._id) || [];
        const lifetimeValue = orders
            .filter((order) => order.paymentStatus === 'paid')
            .reduce((sum, order) => sum + order.total, 0);

        return {
          ...member,
          membership: formatMembership(membership),
          lifetimeValue,
          churnPrediction: predictMemberChurn({
            memberId: member._id,
            firstName: member.firstName,
            lastName: member.lastName,
            email: member.email,
            createdAt: member.createdAt,
            onboardingCompleted: member.onboardingCompleted,
            activityLevel: member.activityLevel,
            trainingDaysPerWeek: member.trainingDaysPerWeek,
            fitnessGoal: member.fitnessGoal,
            membership: membership
              ? {
                  status: membership.status,
                  startDate: membership.startDate,
                  endDate: membership.endDate,
                  billingCycle: membership.billingCycle,
                  autoRenew: membership.autoRenew,
                  freezeDaysUsed: membership.freezeDaysUsed,
                  maxFreezeDays: plan?.maxFreezeDays,
                  planName: membership.planName,
                }
              : null,
            attendance: attendance.map((entry) => ({
              checkedInAt: entry.checkedInAt,
              isFlagged: entry.isFlagged,
            })),
            orders: orders.map((order) => ({
              total: order.total,
              paymentStatus: order.paymentStatus,
              status: order.status,
              createdAt: order.createdAt,
            })),
          }),
        };
      });

      res.json({ ...localMembers, members });
      return;
    }

    const query: Record<string, unknown> = { role: 'member' };
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page as string, 10) - 1) * parseInt(limit as string, 10);
    const members = await User.find(query).skip(skip).limit(parseInt(limit as string, 10)).sort({ createdAt: -1 });
    const total = await User.countDocuments(query);
    const memberIds = members.map((member) => member._id);
    const [memberships, orders, attendanceRecords] = await Promise.all([
      Membership.find({ userId: { $in: memberIds } }).populate('planId').sort({ createdAt: -1 }),
      Order.find({ userId: { $in: memberIds } }).sort({ createdAt: -1 }),
      Attendance.find({ userId: { $in: memberIds } }).sort({ checkedInAt: -1 }),
    ]);

    const membershipsByUser = new Map<string, any>();
    for (const membership of memberships) {
      const userId = String(membership.userId);
      if (!membershipsByUser.has(userId)) {
        membershipsByUser.set(userId, membership);
      }
    }

    const ordersByUser = new Map<string, any[]>();
    for (const order of orders) {
      const userId = String(order.userId);
      const bucket = ordersByUser.get(userId) || [];
      bucket.push(order);
      ordersByUser.set(userId, bucket);
    }

    const attendanceByUser = new Map<string, any[]>();
    for (const record of attendanceRecords) {
      const userId = String(record.userId);
      const bucket = attendanceByUser.get(userId) || [];
      bucket.push(record);
      attendanceByUser.set(userId, bucket);
    }

    const enrichedMembers = members.map((member) => {
      const membership = membershipsByUser.get(String(member._id)) || null;
      const memberOrders = ordersByUser.get(String(member._id)) || [];
      const attendance = attendanceByUser.get(String(member._id)) || [];
      const lifetimeValue = memberOrders
        .filter((order) => order.paymentStatus === 'paid')
        .reduce((sum, order) => sum + order.total, 0);
      const plan = membership?.planId || null;
      const membershipView = membership
        ? {
            ...(typeof membership.toObject === 'function' ? membership.toObject() : membership),
            status: resolveMembershipStatus(membership),
            plan,
            planName: plan?.name || null,
            daysRemaining: membership.endDate
              ? Math.max(0, Math.ceil((new Date(membership.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
              : 0,
          }
        : null;

      return {
        _id: String(member._id),
        firstName: member.firstName,
        lastName: member.lastName,
        email: member.email,
        role: member.role,
        createdAt: member.createdAt,
        membership: formatMembership(membershipView),
        lifetimeValue,
        churnPrediction: predictMemberChurn({
          memberId: String(member._id),
          firstName: member.firstName,
          lastName: member.lastName,
          email: member.email,
          createdAt: member.createdAt,
          onboardingCompleted: member.onboardingCompleted,
          activityLevel: member.activityLevel,
          trainingDaysPerWeek: member.trainingDaysPerWeek,
          fitnessGoal: member.fitnessGoal,
          membership: membershipView
            ? {
                status: membershipView.status,
                startDate: membershipView.startDate,
                endDate: membershipView.endDate,
                billingCycle: membershipView.billingCycle,
                autoRenew: membershipView.autoRenew,
                freezeDaysUsed: membershipView.freezeDaysUsed,
                maxFreezeDays: plan?.maxFreezeDays,
                planName: membershipView.planName,
              }
            : null,
          attendance: attendance.map((entry) => ({
            checkedInAt: entry.checkedInAt,
            isFlagged: entry.isFlagged,
          })),
          orders: memberOrders.map((order) => ({
            total: order.total,
            paymentStatus: order.paymentStatus,
            status: order.status,
            createdAt: order.createdAt,
          })),
        }),
      };
    });

    res.json({
      members: enrichedMembers,
      total,
      page: parseInt(page as string, 10),
      totalPages: Math.ceil(total / parseInt(limit as string, 10)),
    });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } });
  }
});

// GET /api/v1/admin/members/:id
router.get('/members/:id', authenticate, authorize('admin'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!isDatabaseAvailable()) {
      const member = await findLocalUserById(req.params.id);
      if (!member) {
        res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Member not found', status: 404 } });
        return;
      }

      const membership = await getLocalMembershipForUser(req.params.id);
      const orders = await listLocalOrders({ userId: req.params.id, page: 1, limit: 50 });
      res.json({ member, membership: formatMembership(membership.membership), orders: orders.orders.map((order) => formatOrder(order)) });
      return;
    }

    const member = await User.findById(req.params.id);
    const membership = await Membership.findOne({ userId: req.params.id }).populate('planId').sort({ createdAt: -1 });
    const recentWorkouts = await WorkoutSession.find({ userId: req.params.id }).sort({ startedAt: -1 }).limit(10);
    const recentAttendance = await Attendance.find({ userId: req.params.id }).sort({ checkedInAt: -1 }).limit(30);
    const orders = await Order.find({ userId: req.params.id }).sort({ createdAt: -1 }).limit(20);

    await AuditLog.create({ adminId: req.user!.id, action: 'view_member_detail', targetUserId: req.params.id });

    res.json({
      member,
      membership: formatMembership(membership),
      recentWorkouts,
      recentAttendance,
      orders: orders.map((order) => formatOrder(order)),
    });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } });
  }
});

// PATCH /api/v1/admin/members/:id/membership
router.patch('/members/:id/membership', authenticate, authorize('admin'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { action, planId, endDate, billingCycle, reason } = req.body;
    const normalizedBillingCycle = billingCycle === 'annual' ? 'annual' : 'monthly';

    if (!['grant', 'revoke', 'extend', 'change_plan'].includes(action)) {
      res.status(400).json({ error: { code: 'INVALID_ACTION', message: 'Unsupported membership action.', status: 400 } });
      return;
    }

    if (!isDatabaseAvailable()) {
      const membership = await applyLocalAdminMembershipAction(req.params.id, {
        action,
        planId,
        endDate,
        billingCycle,
        reason,
      });
      res.json({ message: 'Membership updated', membership: formatMembership(membership) });
      return;
    }

    const targetMember = await User.findOne({ _id: req.params.id, role: 'member' }).select('_id');
    if (!targetMember) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Member not found', status: 404 } });
      return;
    }

    const currentMembership = await Membership.findOne({ userId: req.params.id }).sort({ createdAt: -1 });

    if (action === 'revoke') {
      if (!currentMembership) {
        res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Membership not found', status: 404 } });
        return;
      }

      currentMembership.status = 'cancelled';
      currentMembership.cancelledAt = new Date();
      currentMembership.cancelReason = reason || 'Revoked by admin';
      await currentMembership.save();
    } else if (action === 'extend') {
      if (!currentMembership || !endDate) {
        res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Membership not found', status: 404 } });
        return;
      }

      currentMembership.status = 'active';
      currentMembership.endDate = new Date(endDate);
      await currentMembership.save();
    } else {
      if (!planId) {
        res.status(400).json({ error: { code: 'PLAN_REQUIRED', message: 'Select a membership plan first.', status: 400 } });
        return;
      }

      const plan = await resolveMembershipPlanSelection(String(planId));
      if (!plan) {
        res.status(404).json({ error: { code: 'PLAN_NOT_FOUND', message: 'Selected membership plan was not found.', status: 404 } });
        return;
      }

      await Membership.updateMany(
        { userId: req.params.id, status: { $in: ['active', 'trial', 'frozen'] } },
        { status: 'expired' },
      );

      const startDate = new Date();
      const computedEndDate = endDate
        ? new Date(endDate)
        : (() => {
            const next = new Date(startDate);
            if (billingCycle === 'annual') {
              next.setFullYear(next.getFullYear() + 1);
            } else {
              next.setMonth(next.getMonth() + 1);
            }
            return next;
          })();

      await Membership.create({
        userId: req.params.id,
        planId: plan._id,
        status: 'active',
        startDate,
        endDate: computedEndDate,
        billingCycle: normalizedBillingCycle,
        paymentId: `admin_grant_${Date.now()}`,
      });
    }

    await recordAuditLog({
      adminId: req.user!.id,
      action: `membership_${action}`,
      targetUserId: req.params.id,
      details: JSON.stringify(req.body),
    });

    const latestMembership = await Membership.findOne({ userId: req.params.id }).populate('planId').sort({ createdAt: -1 });
    res.json({ message: 'Membership updated', membership: formatMembership(latestMembership) });
  } catch (error) {
    console.error('Admin membership update error:', error);

    if (error instanceof Error && error.name === 'CastError') {
      res.status(400).json({
        error: {
          code: 'INVALID_ID',
          message: 'Member or plan ID is invalid.',
          status: 400,
        },
      });
      return;
    }

    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Membership update failed', status: 500 } });
  }
});

// GET /api/v1/admin/products
router.get('/products', authenticate, authorize('admin'), async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!isDatabaseAvailable()) {
      const products = await listLocalProducts({ includeInactive: true, page: 1, limit: 200 });
      res.json({ products: products.products.map((product) => formatProduct(product)) });
      return;
    }

    const products = await Product.find({}).sort({ createdAt: -1 });
    res.json({ products: products.map((product) => formatProduct(product)) });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } });
  }
});

// GET /api/v1/admin/orders
router.get('/orders', authenticate, authorize('admin'), async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!isDatabaseAvailable()) {
      const localMembers = await listDevStoreMembers({ page: 1, limit: 1000 });
      const users = localMembers.members.map((member) => ({
        _id: member._id,
        firstName: member.firstName,
        lastName: member.lastName,
        email: member.email,
      }));
      res.json({ orders: (await listLocalAdminOrders(users, 100)).map((order) => formatOrder(order)) });
      return;
    }

    const orders = await Order.find({}).populate('userId', 'firstName lastName email').sort({ createdAt: -1 }).limit(100);
    res.json({ orders: orders.map((order) => formatOrder(order)) });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } });
  }
});

// GET /api/v1/admin/analytics
router.get('/analytics', authenticate, authorize('admin'), async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!isDatabaseAvailable()) {
      res.json(await getLocalAdminAnalyticsData());
      return;
    }

    const workoutStats = await WorkoutSession.aggregate([
      { $group: { _id: '$workoutName', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    const shopStats = await Order.aggregate([
      {
        $match: { paymentStatus: 'paid' },
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$total' },
          totalOrders: { $sum: 1 },
          avgOrderValue: { $avg: '$total' },
        },
      },
    ]);

    const peakHours = await Attendance.aggregate([
      { $project: { hour: { $hour: '$checkedInAt' }, dayOfWeek: { $dayOfWeek: '$checkedInAt' } } },
      { $group: { _id: { hour: '$hour', day: '$dayOfWeek' }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    res.json({ workoutPopularity: workoutStats, shopAnalytics: shopStats[0] || {}, peakHours });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } });
  }
});

void MembershipPlan;

export default router;
