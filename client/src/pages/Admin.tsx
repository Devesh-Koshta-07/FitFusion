import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  CalendarClock,
  LineChart,
  LogOut,
  Package2,
  ShieldCheck,
  Users,
} from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { GradientMesh } from '../components/GradientMesh';
import { SiteHeader } from '../components/SiteHeader';

interface DashboardData {
  totalMembers: number;
  newSignups: number;
  activeMembers: number;
  todayAttendance: number;
  shopRevenue: number;
  expiringMemberships: number;
  lowStockProducts: Array<{ _id: string; name?: string; stock?: number }>;
}

interface Plan {
  _id: string;
  name: string;
  priceMonthly: number;
  priceAnnual: number;
}

interface ChurnPrediction {
  riskScore: number;
  riskLabel: 'low' | 'medium' | 'high';
  confidence: number;
  recommendedAction: string;
  primaryDrivers: string[];
  snapshot: {
    membershipStatus: string;
    daysUntilRenewal: number | null;
    daysSinceLastCheckIn: number | null;
    checkInsLast30: number;
    paidOrdersLast90: number;
    lifetimeValue: number;
    profileStrength: number;
  };
}

interface Member {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  createdAt: string;
  lifetimeValue?: number;
  membership?: {
    _id: string;
    status: string;
    planName: string | null;
    endDate: string;
  };
  churnPrediction?: ChurnPrediction;
}

interface Product {
  _id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  shortDescription: string;
  isActive: boolean;
}

interface Order {
  _id: string;
  total: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
  user?: { firstName: string; lastName: string; email: string } | null;
  items: Array<{ name: string; quantity: number }>;
}

interface AttendanceRecord {
  _id: string;
  checkedInAt: string;
  method: string;
  user?: { firstName: string; lastName: string; email: string } | null;
  isFlagged: boolean;
}

interface Analytics {
  peakHours: Array<{ _id: { hour: number; day: number }; count: number }>;
}

function errorMessage(error: unknown, fallback: string) {
  if (typeof error === 'object' && error !== null) {
    const axiosError = error as { message?: string; response?: { data?: { error?: { message?: string } } } };
    return axiosError.response?.data?.error?.message || axiosError.message || fallback;
  }

  return fallback;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function peakHourLabel(hour: number) {
  const normalized = hour % 24;
  const suffix = normalized >= 12 ? 'PM' : 'AM';
  return `${normalized % 12 || 12}:00 ${suffix}`;
}

function riskTone(label?: ChurnPrediction['riskLabel']) {
  if (label === 'high') return 'border-rose-400/30 bg-rose-400/10 text-rose-200';
  if (label === 'medium') return 'border-amber-400/30 bg-amber-400/10 text-amber-200';
  return 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200';
}

export default function Admin() {
  const [, setLocation] = useLocation();
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const [pageLoading, setPageLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [memberPlans, setMemberPlans] = useState<Record<string, string>>({});
  const [busyAction, setBusyAction] = useState('');
  const [productForm, setProductForm] = useState({
    name: '',
    shortDescription: '',
    category: 'supplements',
    price: '0',
    stock: '0',
  });

  const loadAdmin = useCallback(async () => {
    setPageLoading(true);
    setError('');

    try {
      const [dashboardRes, membersRes, analyticsRes, productsRes, ordersRes, attendanceRes, plansRes] =
        await Promise.all([
          api.get<DashboardData>('/admin/dashboard'),
          api.get<{ members: Member[] }>('/admin/members', { params: { limit: 100 } }),
          api.get<Analytics>('/admin/analytics'),
          api.get<{ products: Product[] }>('/admin/products'),
          api.get<{ orders: Order[] }>('/admin/orders'),
          api.get<{ recentAttendance: AttendanceRecord[] }>('/attendance/admin'),
          api.get<{ plans: Plan[] }>('/membership/plans'),
        ]);

      setDashboard(dashboardRes.data);
      setMembers(membersRes.data.members || []);
      setAnalytics(analyticsRes.data);
      setProducts(productsRes.data.products || []);
      setOrders(ordersRes.data.orders || []);
      setAttendance(attendanceRes.data.recentAttendance || []);
      setPlans(plansRes.data.plans || []);
      setMemberPlans((current) => {
        const next = { ...current };
        for (const member of membersRes.data.members || []) {
          if (!next[member._id] && plansRes.data.plans?.[0]?._id) {
            next[member._id] = plansRes.data.plans[0]._id;
          }
        }
        return next;
      });
    } catch (loadError) {
      setError(errorMessage(loadError, 'Failed to load the admin panel.'));
    } finally {
      setPageLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      setLocation('/login');
    }

    if (!isLoading && isAuthenticated && user?.role !== 'admin') {
      setLocation('/dashboard');
    }
  }, [isAuthenticated, isLoading, setLocation, user?.role]);

  useEffect(() => {
    if (!isLoading && isAuthenticated && user?.role === 'admin') {
      void loadAdmin();
    }
  }, [isAuthenticated, isLoading, loadAdmin, user?.role]);

  const handleLogout = async () => {
    await logout();
    setLocation('/');
  };

  const updateMembership = async (memberId: string, action: 'grant' | 'revoke') => {
    setBusyAction(`${action}-${memberId}`);
    setError('');
    setNotice('');

    try {
      await api.patch(`/admin/members/${memberId}/membership`, {
        action,
        planId: memberPlans[memberId],
        billingCycle: 'monthly',
      });
      setNotice(action === 'grant' ? 'Membership granted.' : 'Membership revoked.');
      await loadAdmin();
    } catch (actionError) {
      setError(errorMessage(actionError, 'Membership update failed.'));
    } finally {
      setBusyAction('');
    }
  };

  const createProduct = async () => {
    setBusyAction('product');
    setError('');
    setNotice('');

    try {
      await api.post('/shop/products', {
        name: productForm.name,
        shortDescription: productForm.shortDescription,
        description: productForm.shortDescription,
        category: productForm.category,
        price: Number(productForm.price),
        stock: Number(productForm.stock),
        isActive: true,
      });
      setProductForm({ name: '', shortDescription: '', category: 'supplements', price: '0', stock: '0' });
      setNotice('Product added to the storefront.');
      await loadAdmin();
    } catch (productError) {
      setError(errorMessage(productError, 'Product save failed.'));
    } finally {
      setBusyAction('');
    }
  };

  const markDelivered = async (orderId: string) => {
    setBusyAction(`order-${orderId}`);
    setError('');
    setNotice('');

    try {
      await api.patch(`/shop/orders/${orderId}/status`, { status: 'delivered' });
      setNotice('Order marked as delivered.');
      await loadAdmin();
    } catch (orderError) {
      setError(errorMessage(orderError, 'Order update failed.'));
    } finally {
      setBusyAction('');
    }
  };

  const churnSummary = useMemo(() => {
    const ranked = [...members]
      .filter((member) => member.churnPrediction)
      .sort((left, right) => (right.churnPrediction?.riskScore || 0) - (left.churnPrediction?.riskScore || 0));

    const highRisk = ranked.filter((member) => member.churnPrediction?.riskLabel === 'high');
    const mediumRisk = ranked.filter((member) => member.churnPrediction?.riskLabel === 'medium');
    const averageRisk = ranked.length
      ? ranked.reduce((sum, member) => sum + (member.churnPrediction?.riskScore || 0), 0) / ranked.length
      : 0;

    return {
      ranked,
      highRisk,
      mediumRisk,
      averageRisk,
    };
  }, [members]);

  if (isLoading || (isAuthenticated && user?.role === 'admin' && pageLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#CCFF00]/20 border-t-[#CCFF00] rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated || !user || user.role !== 'admin') {
    return null;
  }

  const cards = dashboard
    ? [
        {
          label: 'Total Members',
          value: dashboard.totalMembers.toString(),
          icon: <Users className="w-4 h-4 text-[#CCFF00]" />,
        },
        {
          label: 'New Signups',
          value: dashboard.newSignups.toString(),
          icon: <ShieldCheck className="w-4 h-4 text-emerald-400" />,
        },
        {
          label: 'Attendance Today',
          value: dashboard.todayAttendance.toString(),
          icon: <Activity className="w-4 h-4 text-sky-400" />,
        },
        {
          label: 'Revenue',
          value: formatCurrency(dashboard.shopRevenue),
          icon: <LineChart className="w-4 h-4 text-amber-400" />,
        },
        {
          label: 'High Churn Risk',
          value: churnSummary.highRisk.length.toString(),
          icon: <AlertTriangle className="w-4 h-4 text-rose-300" />,
        },
      ]
    : [];

  return (
    <div className="min-h-screen relative">
      <GradientMesh variant="subtle" />
      <SiteHeader />

      <main className="container relative z-10 pb-12 pt-28">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex flex-col gap-4 md:flex-row md:items-start md:justify-between"
        >
          <div>
            <p className="text-sm uppercase tracking-[0.25em] text-[#CCFF00]/70 mb-3">Command Center</p>
            <h1 className="text-3xl md:text-4xl font-bold text-white font-[Space_Grotesk] mb-2">
              Welcome back, <span className="gradient-text">{user.firstName}</span>
            </h1>
            <p className="text-white/40 max-w-2xl">
              Memberships, products, attendance, sales, and churn risk now feed this panel directly.
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm text-white/65 transition hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </motion.div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}
        {notice && (
          <div className="mb-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
            {notice}
          </div>
        )}

        <section className="grid grid-cols-1 gap-4 mb-8 sm:grid-cols-2 xl:grid-cols-5">
          {cards.map((card) => (
            <div key={card.label} className="glass-card p-5">
              <div className="flex items-center gap-2 mb-3">
                {card.icon}
                <span className="text-xs uppercase tracking-[0.2em] text-white/35">{card.label}</span>
              </div>
              <p className="text-2xl font-bold text-white font-[Space_Grotesk]">{card.value}</p>
            </div>
          ))}
        </section>

        <section className="grid grid-cols-1 gap-6 mb-8 xl:grid-cols-[1.3fr_0.9fr]">
          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-5">
              <Users className="w-4 h-4 text-[#CCFF00]" />
              <h2 className="text-lg font-semibold text-white font-[Space_Grotesk]">Members & Memberships</h2>
            </div>

            <div className="space-y-3 max-h-[540px] overflow-auto">
              {members.map((member) => (
                <div key={member._id} className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-white">
                          {member.firstName} {member.lastName}
                        </p>
                        {member.churnPrediction && (
                          <span
                            className={`rounded-full border px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] ${riskTone(member.churnPrediction.riskLabel)}`}
                          >
                            {member.churnPrediction.riskLabel} risk
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-white/35">{member.email}</p>
                      <p className="mt-1 text-xs text-white/35">
                        {member.membership?.planName || 'No membership'} · {member.membership?.status || 'inactive'}
                      </p>
                      {member.churnPrediction && (
                        <div className="mt-3 rounded-2xl border border-white/8 bg-black/20 px-3 py-2">
                          <p className="text-xs uppercase tracking-[0.18em] text-white/35">
                            Risk {(member.churnPrediction.riskScore * 100).toFixed(0)}% · confidence{' '}
                            {(member.churnPrediction.confidence * 100).toFixed(0)}%
                          </p>
                          <p className="mt-2 text-xs text-white/65">
                            {member.churnPrediction.primaryDrivers[0] || member.churnPrediction.recommendedAction}
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="text-left lg:text-right">
                      <p className="text-sm font-semibold text-white">{formatCurrency(member.lifetimeValue || 0)}</p>
                      <p className="text-xs text-white/35">
                        {new Date(member.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 mt-4 sm:flex-row">
                    <select
                      value={memberPlans[member._id] || plans[0]?._id || ''}
                      onChange={(event) =>
                        setMemberPlans((current) => ({ ...current, [member._id]: event.target.value }))
                      }
                      className="glass-input px-4 py-3 text-sm text-white"
                    >
                      <option value="">Select plan</option>
                      {plans.map((plan) => (
                        <option key={plan._id} value={plan._id}>
                          {plan.name}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => updateMembership(member._id, 'grant')}
                      disabled={!memberPlans[member._id] || busyAction === `grant-${member._id}`}
                      className="btn-primary disabled:opacity-60"
                    >
                      {busyAction === `grant-${member._id}` ? 'Saving...' : 'Grant / Refresh'}
                    </button>
                    <button
                      onClick={() => updateMembership(member._id, 'revoke')}
                      disabled={busyAction === `revoke-${member._id}`}
                      className="btn-ghost disabled:opacity-60"
                    >
                      {busyAction === `revoke-${member._id}` ? 'Saving...' : 'Revoke'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-5">
              <CalendarClock className="w-4 h-4 text-amber-300" />
              <h2 className="text-lg font-semibold text-white font-[Space_Grotesk]">Alerts & Peak Hours</h2>
            </div>

            <div className="rounded-2xl border border-amber-400/15 bg-amber-400/8 p-4 mb-4">
              <p className="text-sm font-semibold text-amber-200">Expiring Memberships</p>
              <p className="mt-2 text-2xl font-bold text-white">{dashboard?.expiringMemberships ?? 0}</p>
            </div>

            <div className="rounded-2xl border border-rose-400/15 bg-rose-400/8 p-4 mb-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="w-4 h-4 text-rose-300" />
                <p className="text-sm font-semibold text-rose-200">Top Churn Risk</p>
              </div>
              <p className="text-xs uppercase tracking-[0.18em] text-white/40">
                Avg risk {(churnSummary.averageRisk * 100).toFixed(0)}% · {churnSummary.mediumRisk.length} medium /{' '}
                {churnSummary.highRisk.length} high
              </p>
              <div className="space-y-2 mt-3">
                {churnSummary.ranked.slice(0, 4).map((member) => (
                  <div key={member._id} className="rounded-xl border border-white/8 bg-black/20 px-3 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm text-white">
                        {member.firstName} {member.lastName}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-1 text-[10px] uppercase tracking-[0.18em] ${riskTone(member.churnPrediction?.riskLabel)}`}
                      >
                        {((member.churnPrediction?.riskScore || 0) * 100).toFixed(0)}%
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-white/55">
                      {member.churnPrediction?.primaryDrivers[0] || member.churnPrediction?.recommendedAction}
                    </p>
                  </div>
                ))}
                {churnSummary.ranked.length === 0 && (
                  <p className="text-xs text-white/50">Churn model is waiting for member engagement data.</p>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-rose-400/15 bg-rose-400/8 p-4 mb-4">
              <div className="flex items-center gap-2 mb-2">
                <Package2 className="w-4 h-4 text-rose-300" />
                <p className="text-sm font-semibold text-rose-200">Low Stock Products</p>
              </div>
              <div className="space-y-2">
                {(dashboard?.lowStockProducts || []).slice(0, 4).map((product) => (
                  <div key={product._id} className="flex items-center justify-between text-xs text-white/70">
                    <span>{product.name}</span>
                    <span>{product.stock} left</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {(analytics?.peakHours || []).slice(0, 5).map((entry) => (
                <div
                  key={`${entry._id.day}-${entry._id.hour}`}
                  className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3"
                >
                  <span className="text-sm text-white/70">{peakHourLabel(entry._id.hour)}</span>
                  <span className="text-sm font-semibold text-white">{entry.count} check-ins</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-6 mb-8 xl:grid-cols-[0.9fr_1.1fr]">
          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-5">
              <Package2 className="w-4 h-4 text-[#CCFF00]" />
              <h2 className="text-lg font-semibold text-white font-[Space_Grotesk]">Add Product</h2>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <input
                value={productForm.name}
                onChange={(event) => setProductForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="Product name"
                className="glass-input px-4 py-3 text-sm text-white placeholder-white/25"
              />
              <textarea
                value={productForm.shortDescription}
                onChange={(event) =>
                  setProductForm((current) => ({ ...current, shortDescription: event.target.value }))
                }
                placeholder="Short description"
                className="glass-input px-4 py-3 text-sm text-white placeholder-white/25 min-h-[110px]"
              />
              <div className="grid grid-cols-3 gap-3">
                <select
                  value={productForm.category}
                  onChange={(event) => setProductForm((current) => ({ ...current, category: event.target.value }))}
                  className="glass-input px-4 py-3 text-sm text-white"
                >
                  <option value="supplements">Supplements</option>
                  <option value="apparel">Apparel</option>
                  <option value="equipment">Equipment</option>
                  <option value="accessories">Accessories</option>
                </select>
                <input
                  value={productForm.price}
                  onChange={(event) => setProductForm((current) => ({ ...current, price: event.target.value }))}
                  placeholder="Price"
                  className="glass-input px-4 py-3 text-sm text-white placeholder-white/25"
                />
                <input
                  value={productForm.stock}
                  onChange={(event) => setProductForm((current) => ({ ...current, stock: event.target.value }))}
                  placeholder="Stock"
                  className="glass-input px-4 py-3 text-sm text-white placeholder-white/25"
                />
              </div>
              <button onClick={createProduct} disabled={busyAction === 'product'} className="btn-primary disabled:opacity-60">
                {busyAction === 'product' ? 'Saving product...' : 'Publish product'}
              </button>
            </div>

            <div className="mt-5 space-y-3 max-h-[360px] overflow-auto">
              {products.slice(0, 8).map((product) => (
                <div
                  key={product._id}
                  className="rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{product.name}</p>
                    <p className="text-xs text-white/35">
                      {product.category} · {product.stock} in stock
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-[#CCFF00]">{formatCurrency(product.price)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-5">
              <LineChart className="w-4 h-4 text-sky-400" />
              <h2 className="text-lg font-semibold text-white font-[Space_Grotesk]">Orders</h2>
            </div>

            <div className="space-y-3 max-h-[520px] overflow-auto">
              {orders.map((order) => (
                <div key={order._id} className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {order.user ? `${order.user.firstName} ${order.user.lastName}` : 'Member order'}
                      </p>
                      <p className="text-xs text-white/35">{order.user?.email}</p>
                      <p className="mt-1 text-xs text-white/35">
                        {order.items.map((item) => `${item.name} x${item.quantity}`).join(', ')}
                      </p>
                    </div>
                    <div className="text-left md:text-right">
                      <p className="text-sm font-semibold text-white">{formatCurrency(order.total)}</p>
                      <p className="text-xs uppercase tracking-[0.18em] text-white/35">
                        {order.status} · {order.paymentStatus}
                      </p>
                    </div>
                  </div>

                  {order.status !== 'delivered' && (
                    <button
                      onClick={() => markDelivered(order._id)}
                      disabled={busyAction === `order-${order._id}`}
                      className="btn-ghost mt-3 disabled:opacity-60"
                    >
                      {busyAction === `order-${order._id}` ? 'Updating...' : 'Mark delivered'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="glass-card p-6">
          <div className="flex items-center gap-2 mb-5">
            <Activity className="w-4 h-4 text-emerald-300" />
            <h2 className="text-lg font-semibold text-white font-[Space_Grotesk]">Attendance Feed</h2>
          </div>

          <div className="space-y-3 max-h-[360px] overflow-auto">
            {attendance.map((entry) => (
              <div
                key={entry._id}
                className="rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-white">
                    {entry.user ? `${entry.user.firstName} ${entry.user.lastName}` : 'Member'}
                  </p>
                  <p className="text-xs text-white/35">{entry.user?.email}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-white">{new Date(entry.checkedInAt).toLocaleString('en-IN')}</p>
                  <p
                    className={`text-xs uppercase tracking-[0.18em] ${
                      entry.isFlagged ? 'text-rose-300' : 'text-white/35'
                    }`}
                  >
                    {entry.isFlagged ? 'Flagged' : entry.method}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
