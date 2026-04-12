import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import {
  Calendar,
  CreditCard,
  Droplets,
  Dumbbell,
  Flame,
  LogOut,
  Package,
  ShoppingBag,
  Sparkles,
  TimerReset,
  TrendingUp,
  Trophy,
  Utensils,
  Zap,
} from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { GradientMesh } from '../components/GradientMesh';
import {
  DASHBOARD_CHALLENGES,
  DASHBOARD_FEATURES,
  DASHBOARD_PROGRAMS,
  buildDreamPhysiquePlan,
  calculateMacroTargets,
  createId,
  createSampleMealPlan,
  evaluateFormCoach,
  getBadgeHighlights,
  getDefaultWorkspaceState,
  loadMemberWorkspace,
  saveMemberWorkspace,
  type DashboardFeatureId,
  type MemberWorkspaceState,
} from '@/lib/memberWorkspace';

interface MembershipPlan {
  _id: string;
  name: string;
  priceMonthly: number;
  priceAnnual: number;
  features: string[];
  colorAccent: string;
  isFeatured: boolean;
}

interface Membership {
  _id: string;
  status: string;
  billingCycle: 'monthly' | 'annual';
  endDate: string;
  planName: string | null;
  daysRemaining: number;
  amountPaid: number;
  plan?: MembershipPlan | null;
}

interface Product {
  _id: string;
  name: string;
  shortDescription: string;
  category: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
}

interface Order {
  _id: string;
  total: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
  items: Array<{ name: string; quantity: number }>;
}

interface AttendanceEntry {
  _id: string;
  checkedInAt: string;
  method: string;
}

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error === 'object' && error !== null) {
    const axiosError = error as { message?: string; response?: { data?: { error?: { message?: string } } } };
    const message = axiosError.response?.data?.error?.message || axiosError.message || fallback;
    if (/ssl|tls|fetch failed|network/i.test(message)) {
      return 'The server hit a network issue. FiTusion will keep working locally, but Google sign-in may be temporarily unavailable.';
    }
    if (message === 'Network Error') {
      return 'Cannot reach the server. Start the app with npm run dev so the client and API are both running.';
    }
    return message;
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

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('en-IN');
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString('en-IN');
}

function getInitialFeature() {
  if (typeof window === 'undefined') {
    return { feature: 'attendance' as DashboardFeatureId, program: DASHBOARD_PROGRAMS[0]?.slug || 'strength-build', fromSearch: false };
  }
  const params = new URLSearchParams(window.location.search);
  const feature = (DASHBOARD_FEATURES.find((item) => item.id === params.get('feature'))?.id || 'attendance') as DashboardFeatureId;
  const program = DASHBOARD_PROGRAMS.find((item) => item.slug === params.get('program'))?.slug || DASHBOARD_PROGRAMS[0]?.slug || 'strength-build';
  return { feature, program, fromSearch: params.has('feature') || params.has('program') };
}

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
    <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
      <div className="flex items-center gap-2 mb-2 text-xs uppercase tracking-[0.18em] text-white/35">
        {icon}
        <span>{label}</span>
      </div>
      <p className="text-2xl font-bold text-white font-[Space_Grotesk]">{value}</p>
      <p className="text-sm text-white/40 mt-2">{note}</p>
    </div>
  );
}

function ProgressBar({ value }: { value: number }) {
  return (
    <div className="w-full h-2 rounded-full bg-white/[0.06] overflow-hidden">
      <div className="h-full rounded-full bg-[#CCFF00]" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export default function Dashboard() {
  const initialTarget = useMemo(() => getInitialFeature(), []);
  const [, setLocation] = useLocation();
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const workspaceRef = useRef<HTMLElement | null>(null);

  const [pageLoading, setPageLoading] = useState(true);
  const [workspaceLoaded, setWorkspaceLoaded] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [membership, setMembership] = useState<Membership | null>(null);
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [attendance, setAttendance] = useState<AttendanceEntry[]>([]);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [shipping, setShipping] = useState({ line1: '', city: '', state: '', pincode: '' });
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [busyAction, setBusyAction] = useState('');
  const [activeFeature, setActiveFeature] = useState<DashboardFeatureId>(initialTarget.feature);
  const [selectedProgramSlug, setSelectedProgramSlug] = useState(initialTarget.program);
  const [workspace, setWorkspace] = useState<MemberWorkspaceState>(getDefaultWorkspaceState());
  const [formCoachInput, setFormCoachInput] = useState({ exercise: 'Squat', reps: 8, depth: 7, stability: 7, tempo: 7, pain: 0 });
  const [mealForm, setMealForm] = useState({ name: '', calories: '', protein: '', carbs: '', fat: '' });
  const [progressForm, setProgressForm] = useState({ weightKg: '', bodyFatPercentage: '', waistCm: '', chestCm: '', notes: '' });
  const [dreamForm, setDreamForm] = useState({ description: 'Athletic, lean, and strong with visible definition.', currentBodyFat: '20', targetBodyFat: '12' });

  const loadData = useCallback(async () => {
    setPageLoading(true);
    setError('');
    try {
      const [membershipRes, plansRes, productsRes, ordersRes, attendanceRes] = await Promise.all([
        api.get<{ membership: Membership | null }>('/membership/mine'),
        api.get<{ plans: MembershipPlan[] }>('/membership/plans'),
        api.get<{ products: Product[] }>('/shop/products', { params: { limit: 20 } }),
        api.get<{ orders: Order[] }>('/shop/orders'),
        api.get<{ history: AttendanceEntry[] }>('/attendance/history'),
      ]);
      setMembership(membershipRes.data.membership);
      setPlans(plansRes.data.plans || []);
      setProducts(productsRes.data.products || []);
      setOrders(ordersRes.data.orders || []);
      setAttendance(attendanceRes.data.history || []);
      setSelectedPlanId((current) => current || plansRes.data.plans?.[0]?._id || '');
    } catch (loadError) {
      setError(getErrorMessage(loadError, 'Failed to load your dashboard.'));
    } finally {
      setPageLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) setLocation('/login');
    if (!isLoading && isAuthenticated && user?.role === 'admin') setLocation('/admin');
  }, [isAuthenticated, isLoading, setLocation, user?.role]);

  useEffect(() => {
    if (!isLoading && isAuthenticated && user?.role !== 'admin') {
      void loadData();
    }
  }, [isAuthenticated, isLoading, loadData, user?.role]);

  useEffect(() => {
    if (!user?.id) return;
    const loaded = loadMemberWorkspace(user.id);
    setWorkspace(loaded);
    setSelectedProgramSlug(loaded.activeProgramSlug || initialTarget.program);
    setWorkspaceLoaded(true);
  }, [initialTarget.program, user?.id]);

  useEffect(() => {
    if (!user?.id || !workspaceLoaded) return;
    saveMemberWorkspace(user.id, workspace);
  }, [user?.id, workspace, workspaceLoaded]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    params.set('feature', activeFeature);
    if (activeFeature === 'programs') params.set('program', selectedProgramSlug);
    window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}`);
  }, [activeFeature, selectedProgramSlug]);

  useEffect(() => {
    if (!initialTarget.fromSearch || pageLoading) return;
    const timer = window.setTimeout(() => workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
    return () => window.clearTimeout(timer);
  }, [initialTarget.fromSearch, pageLoading]);

  const handleLogout = async () => {
    await logout();
    setLocation('/');
  };

  const needsMembership = !membership || !['active', 'trial'].includes(membership.status);
  const selectedPlan = plans.find((plan) => plan._id === selectedPlanId) || plans[0];
  const selectedProgram = DASHBOARD_PROGRAMS.find((program) => program.slug === selectedProgramSlug) || DASHBOARD_PROGRAMS[0];
  const macroTargets = useMemo(() => calculateMacroTargets(workspace.nutritionProfile), [workspace.nutritionProfile]);
  const sampleMealPlan = useMemo(() => createSampleMealPlan(workspace.nutritionProfile, macroTargets), [macroTargets, workspace.nutritionProfile]);
  const todayMealLogs = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return workspace.mealLogs.filter((item) => item.loggedAt.slice(0, 10) === today);
  }, [workspace.mealLogs]);
  const mealTotals = useMemo(() => todayMealLogs.reduce((acc, item) => ({
    calories: acc.calories + item.calories,
    protein: acc.protein + item.protein,
    carbs: acc.carbs + item.carbs,
    fat: acc.fat + item.fat,
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 }), [todayMealLogs]);
  const latestFormCheck = workspace.formChecks[0];
  const latestProgress = workspace.progressEntries[0];
  const previousProgress = workspace.progressEntries[1];
  const latestDreamPlan = workspace.dreamPlans[0];
  const activeProgramProgress = selectedProgram ? workspace.programProgress[selectedProgram.slug] : undefined;
  const challengeCounts = {
    'attendance-sprint': attendance.length,
    'hydration-hero': workspace.waterGlasses,
    'program-finisher': Math.max(0, ...Object.values(workspace.programProgress).map((item) => item.completedWeeks)),
  };
  const badges = getBadgeHighlights(workspace, attendance.length);

  const openFeature = (feature: DashboardFeatureId, programSlug?: string) => {
    setActiveFeature(feature);
    if (programSlug) setSelectedProgramSlug(programSlug);
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const buyMembership = async () => {
    if (!selectedPlan) return;
    setBusyAction('membership');
    setError('');
    setNotice('');
    try {
      await api.post('/membership/renew', { planId: selectedPlan._id, billingCycle, paymentId: `membership_${Date.now()}` });
      setNotice('Membership activated. Your access starts right away.');
      await loadData();
    } catch (purchaseError) {
      setError(getErrorMessage(purchaseError, 'Membership activation failed.'));
    } finally {
      setBusyAction('');
    }
  };

  const recordAttendance = async () => {
    setBusyAction('attendance');
    setError('');
    setNotice('');
    try {
      await api.post('/attendance/manual');
      setNotice('Attendance recorded for today.');
      await loadData();
    } catch (attendanceError) {
      setError(getErrorMessage(attendanceError, 'Could not record attendance.'));
    } finally {
      setBusyAction('');
    }
  };

  const buyProduct = async (product: Product) => {
    const quantity = Math.max(1, quantities[product._id] || 1);
    if (!shipping.line1 || !shipping.city || !shipping.state || !shipping.pincode) {
      setError('Fill in the shipping address before placing an order.');
      return;
    }
    setBusyAction(product._id);
    setError('');
    setNotice('');
    try {
      await api.post('/shop/orders', {
        items: [{ productId: product._id, quantity }],
        shippingAddress: shipping,
        paymentId: `order_${Date.now()}`,
      });
      setNotice(`${product.name} purchased successfully.`);
      await loadData();
    } catch (orderError) {
      setError(getErrorMessage(orderError, 'Order failed.'));
    } finally {
      setBusyAction('');
    }
  };

  const runFormCoach = () => {
    const result = evaluateFormCoach(formCoachInput);
    setWorkspace((current) => ({
      ...current,
      formChecks: [
        {
          id: createId('form'),
          exercise: formCoachInput.exercise,
          reps: formCoachInput.reps,
          score: result.score,
          verdict: result.verdict,
          cues: result.cues,
          createdAt: new Date().toISOString(),
        },
        ...current.formChecks,
      ].slice(0, 8),
    }));
    setNotice(`${formCoachInput.exercise} scored ${result.score}/100.`);
  };

  const addMealLog = () => {
    if (!mealForm.name || !mealForm.calories) {
      setError('Add a meal name and calories before saving the log.');
      return;
    }
    setWorkspace((current) => ({
      ...current,
      mealLogs: [
        {
          id: createId('meal'),
          name: mealForm.name,
          calories: Number(mealForm.calories) || 0,
          protein: Number(mealForm.protein) || 0,
          carbs: Number(mealForm.carbs) || 0,
          fat: Number(mealForm.fat) || 0,
          loggedAt: new Date().toISOString(),
        },
        ...current.mealLogs,
      ].slice(0, 30),
    }));
    setMealForm({ name: '', calories: '', protein: '', carbs: '', fat: '' });
    setError('');
    setNotice('Meal logged.');
  };

  const removeMealLog = (id: string) => {
    setWorkspace((current) => ({ ...current, mealLogs: current.mealLogs.filter((item) => item.id !== id) }));
  };

  const updateWater = (increment: number) => {
    setWorkspace((current) => ({
      ...current,
      waterGlasses: Math.max(0, current.waterGlasses + increment),
      hydrationDate: new Date().toISOString().slice(0, 10),
    }));
  };

  const addProgressEntry = () => {
    if (!progressForm.weightKg) {
      setError('Log at least your weight to save a progress entry.');
      return;
    }
    setWorkspace((current) => ({
      ...current,
      progressEntries: [
        {
          id: createId('progress'),
          loggedAt: new Date().toISOString(),
          weightKg: Number(progressForm.weightKg),
          bodyFatPercentage: progressForm.bodyFatPercentage ? Number(progressForm.bodyFatPercentage) : undefined,
          waistCm: progressForm.waistCm ? Number(progressForm.waistCm) : undefined,
          chestCm: progressForm.chestCm ? Number(progressForm.chestCm) : undefined,
          notes: progressForm.notes || undefined,
        },
        ...current.progressEntries,
      ].slice(0, 24),
    }));
    setProgressForm({ weightKg: '', bodyFatPercentage: '', waistCm: '', chestCm: '', notes: '' });
    setError('');
    setNotice('Progress entry saved.');
  };

  const generateDreamPlan = () => {
    if (!dreamForm.description.trim()) {
      setError('Describe your goal physique before generating a plan.');
      return;
    }
    const plan = buildDreamPhysiquePlan({
      description: dreamForm.description.trim(),
      currentBodyFat: Number(dreamForm.currentBodyFat) || 20,
      targetBodyFat: Number(dreamForm.targetBodyFat) || 12,
      weightKg: latestProgress?.weightKg || workspace.nutritionProfile.weightKg,
    });
    setWorkspace((current) => ({ ...current, dreamPlans: [plan, ...current.dreamPlans].slice(0, 5) }));
    setError('');
    setNotice('Dream Physique plan generated.');
  };

  const joinChallenge = (slug: string) => {
    setWorkspace((current) => ({
      ...current,
      challenges: {
        ...current.challenges,
        [slug]: current.challenges[slug] || { joinedAt: new Date().toISOString(), progress: 0 },
      },
    }));
    setNotice('Challenge joined.');
  };

  const startProgram = (slug: string) => {
    setSelectedProgramSlug(slug);
    setActiveFeature('programs');
    setWorkspace((current) => ({
      ...current,
      activeProgramSlug: slug,
      programProgress: {
        ...current.programProgress,
        [slug]: current.programProgress[slug] || {
          startedAt: new Date().toISOString(),
          completedWeeks: 0,
          completedSessions: 0,
          notes: '',
        },
      },
    }));
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const logProgramSession = () => {
    if (!selectedProgram) return;
    setWorkspace((current) => {
      const existing = current.programProgress[selectedProgram.slug] || {
        startedAt: new Date().toISOString(),
        completedWeeks: 0,
        completedSessions: 0,
        notes: '',
      };
      return {
        ...current,
        activeProgramSlug: selectedProgram.slug,
        programProgress: {
          ...current.programProgress,
          [selectedProgram.slug]: { ...existing, completedSessions: existing.completedSessions + 1 },
        },
      };
    });
    setNotice('Program session logged.');
  };

  const completeProgramWeek = () => {
    if (!selectedProgram) return;
    setWorkspace((current) => {
      const existing = current.programProgress[selectedProgram.slug] || {
        startedAt: new Date().toISOString(),
        completedWeeks: 0,
        completedSessions: 0,
        notes: '',
      };
      return {
        ...current,
        activeProgramSlug: selectedProgram.slug,
        programProgress: {
          ...current.programProgress,
          [selectedProgram.slug]: { ...existing, completedWeeks: existing.completedWeeks + 1 },
        },
      };
    });
    setNotice('Program week marked complete.');
  };

  const updateProgramNotes = (notes: string) => {
    if (!selectedProgram) return;
    setWorkspace((current) => {
      const existing = current.programProgress[selectedProgram.slug] || {
        startedAt: new Date().toISOString(),
        completedWeeks: 0,
        completedSessions: 0,
        notes: '',
      };
      return {
        ...current,
        activeProgramSlug: selectedProgram.slug,
        programProgress: {
          ...current.programProgress,
          [selectedProgram.slug]: { ...existing, notes },
        },
      };
    });
  };

  const featurePanel = (() => {
    switch (activeFeature) {
      case 'attendance':
        return (
          <div className="grid grid-cols-1 xl:grid-cols-[0.9fr_1.1fr] gap-6">
            <div>
              <h3 className="text-2xl font-bold text-white font-[Space_Grotesk] mb-2">Attendance is working now</h3>
              <p className="text-sm text-white/45 mb-5">Use quick check-in when you arrive. Each visit updates your history and the admin attendance feed.</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                <StatCard label="Visits" value={attendance.length.toString()} note={attendance[0] ? `Last visit ${formatDate(attendance[0].checkedInAt)}` : 'No check-ins yet'} icon={<Calendar className="w-3.5 h-3.5 text-[#CCFF00]" />} />
                <StatCard label="Access" value={membership?.status || 'pending'} note={membership?.planName || 'Choose a membership to unlock access'} icon={<CreditCard className="w-3.5 h-3.5 text-emerald-300" />} />
                <StatCard label="Streak" value={(attendance.length > 0 ? Math.min(attendance.length, 30) : 0).toString()} note="Use this as your monthly consistency tracker." icon={<Trophy className="w-3.5 h-3.5 text-amber-300" />} />
              </div>
              <button onClick={recordAttendance} disabled={busyAction === 'attendance' || needsMembership} className="btn-primary disabled:opacity-60">{busyAction === 'attendance' ? 'Recording visit...' : "Record today's visit"}</button>
              {needsMembership && <p className="text-sm text-amber-200/80 mt-3">Activate a membership first. Attendance unlocks immediately after payment.</p>}
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5">
              <h4 className="text-lg font-semibold text-white font-[Space_Grotesk] mb-4">Recent check-ins</h4>
              <div className="space-y-3">
                {attendance.length === 0 ? <p className="text-sm text-white/40">No visits recorded yet.</p> : attendance.slice(0, 6).map((entry) => (
                  <div key={entry._id} className="rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3 flex items-center justify-between">
                    <div><p className="text-sm font-semibold text-white">{formatDate(entry.checkedInAt)}</p><p className="text-xs text-white/35">{formatDateTime(entry.checkedInAt)}</p></div>
                    <span className="text-xs uppercase tracking-[0.18em] text-white/35">{entry.method}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      case 'form-coach':
        return (
          <div className="grid grid-cols-1 xl:grid-cols-[0.9fr_1.1fr] gap-6">
            <div className="space-y-4">
              <input value={formCoachInput.exercise} onChange={(event) => setFormCoachInput((current) => ({ ...current, exercise: event.target.value }))} className="glass-input w-full px-4 py-3 text-sm text-white" placeholder="Exercise name" />
              <div className="grid grid-cols-2 gap-4">
                <input type="number" min={1} max={20} value={formCoachInput.reps} onChange={(event) => setFormCoachInput((current) => ({ ...current, reps: Number(event.target.value) || 1 }))} className="glass-input px-4 py-3 text-sm text-white" placeholder="Reps" />
                <div className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3 text-sm text-white/45">Score depth, stability, tempo, and pain level to get quick coaching cues.</div>
              </div>
              {[
                { key: 'depth', label: 'Depth' },
                { key: 'stability', label: 'Stability' },
                { key: 'tempo', label: 'Tempo' },
                { key: 'pain', label: 'Pain level' },
              ].map((field) => (
                <div key={field.key}>
                  <div className="flex items-center justify-between mb-2"><span className="text-xs uppercase tracking-[0.18em] text-white/35">{field.label}</span><span className="text-sm text-white/55">{formCoachInput[field.key as keyof typeof formCoachInput]}</span></div>
                  <input type="range" min={field.key === 'pain' ? 0 : 1} max={10} value={formCoachInput[field.key as keyof typeof formCoachInput] as number} onChange={(event) => setFormCoachInput((current) => ({ ...current, [field.key]: Number(event.target.value) }))} className="w-full accent-[#CCFF00]" />
                </div>
              ))}
              <button onClick={runFormCoach} className="btn-primary">Run Form Check</button>
            </div>
            <div className="space-y-4">
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5">
                <div className="flex items-center justify-between mb-3"><h4 className="text-lg font-semibold text-white font-[Space_Grotesk]">Latest result</h4><span className="pill pill-lime">{latestFormCheck ? `${latestFormCheck.score}/100` : 'Ready'}</span></div>
                {latestFormCheck ? (
                  <>
                    <p className="text-sm text-white/55 mb-2">{latestFormCheck.exercise} for {latestFormCheck.reps} reps</p>
                    <p className="text-xl font-bold text-white font-[Space_Grotesk] mb-3">{latestFormCheck.verdict}</p>
                    <div className="space-y-2">{latestFormCheck.cues.map((cue) => <div key={cue} className="rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3 text-sm text-white/55">{cue}</div>)}</div>
                  </>
                ) : <p className="text-sm text-white/40">Run your first check to get a score and movement cues.</p>}
              </div>
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5">
                <h4 className="text-lg font-semibold text-white font-[Space_Grotesk] mb-4">Recent checks</h4>
                <div className="space-y-3">{workspace.formChecks.length === 0 ? <p className="text-sm text-white/40">No form sessions recorded yet.</p> : workspace.formChecks.slice(0, 5).map((entry) => <div key={entry.id} className="rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3 flex items-center justify-between"><div><p className="text-sm font-semibold text-white">{entry.exercise}</p><p className="text-xs text-white/35">{formatDateTime(entry.createdAt)}</p></div><span className="text-sm font-semibold text-[#CCFF00]">{entry.score}/100</span></div>)}</div>
              </div>
            </div>
          </div>
        );
      case 'nutrition':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 xl:grid-cols-[1fr_0.95fr] gap-6">
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5">
                <h4 className="text-lg font-semibold text-white font-[Space_Grotesk] mb-4">Nutrition profile</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <input type="number" value={workspace.nutritionProfile.age} onChange={(event) => setWorkspace((current) => ({ ...current, nutritionProfile: { ...current.nutritionProfile, age: Number(event.target.value) || 0 } }))} className="glass-input px-4 py-3 text-sm text-white" placeholder="Age" />
                  <input type="number" value={workspace.nutritionProfile.heightCm} onChange={(event) => setWorkspace((current) => ({ ...current, nutritionProfile: { ...current.nutritionProfile, heightCm: Number(event.target.value) || 0 } }))} className="glass-input px-4 py-3 text-sm text-white" placeholder="Height cm" />
                  <input type="number" value={workspace.nutritionProfile.weightKg} onChange={(event) => setWorkspace((current) => ({ ...current, nutritionProfile: { ...current.nutritionProfile, weightKg: Number(event.target.value) || 0 } }))} className="glass-input px-4 py-3 text-sm text-white" placeholder="Weight kg" />
                  <select value={workspace.nutritionProfile.gender} onChange={(event) => setWorkspace((current) => ({ ...current, nutritionProfile: { ...current.nutritionProfile, gender: event.target.value as MemberWorkspaceState['nutritionProfile']['gender'] } }))} className="glass-input px-4 py-3 text-sm text-white bg-[#121212]"><option value="male">Male</option><option value="female">Female</option></select>
                  <select value={workspace.nutritionProfile.activityLevel} onChange={(event) => setWorkspace((current) => ({ ...current, nutritionProfile: { ...current.nutritionProfile, activityLevel: event.target.value as MemberWorkspaceState['nutritionProfile']['activityLevel'] } }))} className="glass-input px-4 py-3 text-sm text-white bg-[#121212]"><option value="sedentary">Sedentary</option><option value="lightly_active">Lightly active</option><option value="moderately_active">Moderately active</option><option value="very_active">Very active</option></select>
                  <select value={workspace.nutritionProfile.goal} onChange={(event) => setWorkspace((current) => ({ ...current, nutritionProfile: { ...current.nutritionProfile, goal: event.target.value as MemberWorkspaceState['nutritionProfile']['goal'] } }))} className="glass-input px-4 py-3 text-sm text-white bg-[#121212]"><option value="cut">Cut</option><option value="maintain">Maintain</option><option value="bulk">Bulk</option></select>
                  <select value={workspace.nutritionProfile.dietaryPreference} onChange={(event) => setWorkspace((current) => ({ ...current, nutritionProfile: { ...current.nutritionProfile, dietaryPreference: event.target.value as MemberWorkspaceState['nutritionProfile']['dietaryPreference'] } }))} className="glass-input px-4 py-3 text-sm text-white bg-[#121212]"><option value="non_vegetarian">Non-vegetarian</option><option value="vegetarian">Vegetarian</option><option value="vegan">Vegan</option><option value="jain">Jain</option></select>
                  <input type="number" min={3} max={6} value={workspace.nutritionProfile.mealsPerDay} onChange={(event) => setWorkspace((current) => ({ ...current, nutritionProfile: { ...current.nutritionProfile, mealsPerDay: Math.min(6, Math.max(3, Number(event.target.value) || 4)) } }))} className="glass-input px-4 py-3 text-sm text-white" placeholder="Meals per day" />
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5">
                  <StatCard label="Calories" value={macroTargets.dailyCalories.toString()} note={`BMR ${macroTargets.bmr}`} icon={<Zap className="w-3.5 h-3.5 text-[#CCFF00]" />} />
                  <StatCard label="Protein" value={`${macroTargets.proteinG}g`} note="Daily target" icon={<Flame className="w-3.5 h-3.5 text-rose-300" />} />
                  <StatCard label="Carbs" value={`${macroTargets.carbsG}g`} note="Training fuel" icon={<Utensils className="w-3.5 h-3.5 text-cyan-300" />} />
                  <StatCard label="Fat" value={`${macroTargets.fatG}g`} note="Recovery" icon={<Droplets className="w-3.5 h-3.5 text-sky-300" />} />
                </div>
              </div>
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5">
                <div className="flex items-center justify-between mb-4"><h4 className="text-lg font-semibold text-white font-[Space_Grotesk]">Hydration + totals</h4><span className="pill pill-lime">{workspace.waterGlasses} glasses</span></div>
                <div className="grid grid-cols-2 gap-3 mb-4"><button onClick={() => updateWater(1)} className="btn-primary">Add 1 glass</button><button onClick={() => updateWater(-1)} className="btn-ghost">Remove 1 glass</button></div>
                <div className="space-y-3">
                  <StatCard label="Logged calories" value={mealTotals.calories.toString()} note={`${todayMealLogs.length} meals today`} icon={<Utensils className="w-3.5 h-3.5 text-[#CCFF00]" />} />
                  <StatCard label="Protein today" value={`${mealTotals.protein}g`} note={`${mealTotals.carbs}g carbs / ${mealTotals.fat}g fat`} icon={<Flame className="w-3.5 h-3.5 text-rose-300" />} />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 xl:grid-cols-[1fr_0.95fr] gap-6">
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5">
                <h4 className="text-lg font-semibold text-white font-[Space_Grotesk] mb-4">Sample meal plan</h4>
                <div className="space-y-3">{sampleMealPlan.map((meal, index) => <div key={`${meal.mealType}-${index}`} className="rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3"><div className="flex items-center justify-between gap-3"><div><p className="text-sm font-semibold text-white">{meal.mealType}</p><p className="text-sm text-white/55">{meal.meal}</p></div><div className="text-right text-xs text-white/35"><p>{meal.calories} kcal</p><p>{meal.protein}P / {meal.carbs}C / {meal.fat}F</p></div></div></div>)}</div>
              </div>
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5">
                <h4 className="text-lg font-semibold text-white font-[Space_Grotesk] mb-4">Meal logger</h4>
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <input value={mealForm.name} onChange={(event) => setMealForm((current) => ({ ...current, name: event.target.value }))} placeholder="Meal name" className="glass-input px-4 py-3 text-sm text-white col-span-2" />
                  <input value={mealForm.calories} onChange={(event) => setMealForm((current) => ({ ...current, calories: event.target.value }))} placeholder="Calories" className="glass-input px-4 py-3 text-sm text-white" />
                  <input value={mealForm.protein} onChange={(event) => setMealForm((current) => ({ ...current, protein: event.target.value }))} placeholder="Protein" className="glass-input px-4 py-3 text-sm text-white" />
                  <input value={mealForm.carbs} onChange={(event) => setMealForm((current) => ({ ...current, carbs: event.target.value }))} placeholder="Carbs" className="glass-input px-4 py-3 text-sm text-white" />
                  <input value={mealForm.fat} onChange={(event) => setMealForm((current) => ({ ...current, fat: event.target.value }))} placeholder="Fat" className="glass-input px-4 py-3 text-sm text-white" />
                </div>
                <button onClick={addMealLog} className="btn-primary mb-4">Save meal</button>
                <div className="space-y-3">{todayMealLogs.length === 0 ? <p className="text-sm text-white/40">No meals logged yet today.</p> : todayMealLogs.map((entry) => <div key={entry.id} className="rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3 flex items-center justify-between gap-3"><div><p className="text-sm font-semibold text-white">{entry.name}</p><p className="text-xs text-white/35">{entry.calories} kcal - {entry.protein}P / {entry.carbs}C / {entry.fat}F</p></div><button onClick={() => removeMealLog(entry.id)} className="text-xs text-white/35 hover:text-white">Remove</button></div>)}</div>
              </div>
            </div>
          </div>
        );
      case 'progress':
        return (
          <div className="grid grid-cols-1 xl:grid-cols-[0.9fr_1.1fr] gap-6">
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5">
              <h4 className="text-lg font-semibold text-white font-[Space_Grotesk] mb-4">Log a progress entry</h4>
              <div className="grid grid-cols-2 gap-3">
                <input value={progressForm.weightKg} onChange={(event) => setProgressForm((current) => ({ ...current, weightKg: event.target.value }))} placeholder="Weight kg" className="glass-input px-4 py-3 text-sm text-white" />
                <input value={progressForm.bodyFatPercentage} onChange={(event) => setProgressForm((current) => ({ ...current, bodyFatPercentage: event.target.value }))} placeholder="Body fat %" className="glass-input px-4 py-3 text-sm text-white" />
                <input value={progressForm.waistCm} onChange={(event) => setProgressForm((current) => ({ ...current, waistCm: event.target.value }))} placeholder="Waist cm" className="glass-input px-4 py-3 text-sm text-white" />
                <input value={progressForm.chestCm} onChange={(event) => setProgressForm((current) => ({ ...current, chestCm: event.target.value }))} placeholder="Chest cm" className="glass-input px-4 py-3 text-sm text-white" />
                <textarea value={progressForm.notes} onChange={(event) => setProgressForm((current) => ({ ...current, notes: event.target.value }))} placeholder="Notes for this check-in" className="glass-input px-4 py-3 text-sm text-white min-h-[120px] col-span-2" />
              </div>
              <button onClick={addProgressEntry} className="btn-primary mt-4">Save progress</button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <StatCard label="Weight" value={latestProgress ? `${latestProgress.weightKg} kg` : '--'} note={latestProgress && previousProgress ? `${(latestProgress.weightKg - previousProgress.weightKg).toFixed(1)} kg vs last` : 'Log your first entry'} icon={<TrendingUp className="w-3.5 h-3.5 text-[#CCFF00]" />} />
                <StatCard label="Body fat" value={latestProgress?.bodyFatPercentage !== undefined ? `${latestProgress.bodyFatPercentage}%` : '--'} note="Optional but useful" icon={<Sparkles className="w-3.5 h-3.5 text-cyan-300" />} />
                <StatCard label="Waist" value={latestProgress?.waistCm !== undefined ? `${latestProgress.waistCm} cm` : '--'} note="Measure 1-2 times a week" icon={<Calendar className="w-3.5 h-3.5 text-amber-300" />} />
              </div>
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5">
                <h4 className="text-lg font-semibold text-white font-[Space_Grotesk] mb-4">Recent entries</h4>
                <div className="space-y-3">{workspace.progressEntries.length === 0 ? <p className="text-sm text-white/40">No progress entries yet.</p> : workspace.progressEntries.slice(0, 6).map((entry) => <div key={entry.id} className="rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3"><div className="flex items-center justify-between gap-3"><div><p className="text-sm font-semibold text-white">{entry.weightKg} kg</p><p className="text-xs text-white/35">{formatDate(entry.loggedAt)}</p></div><div className="text-right text-xs text-white/35"><p>{entry.bodyFatPercentage !== undefined ? `${entry.bodyFatPercentage}% body fat` : 'No body fat'}</p><p>{entry.waistCm !== undefined ? `${entry.waistCm} cm waist` : 'No waist logged'}</p></div></div>{entry.notes && <p className="text-sm text-white/45 mt-3">{entry.notes}</p>}</div>)}</div>
              </div>
            </div>
          </div>
        );
      case 'dream-physique':
        return (
          <div className="grid grid-cols-1 xl:grid-cols-[0.9fr_1.1fr] gap-6">
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5">
              <h4 className="text-lg font-semibold text-white font-[Space_Grotesk] mb-4">Goal builder</h4>
              <textarea value={dreamForm.description} onChange={(event) => setDreamForm((current) => ({ ...current, description: event.target.value }))} className="glass-input w-full px-4 py-3 text-sm text-white min-h-[140px] mb-4" placeholder="Describe the physique and performance level you want." />
              <div className="grid grid-cols-2 gap-3">
                <input value={dreamForm.currentBodyFat} onChange={(event) => setDreamForm((current) => ({ ...current, currentBodyFat: event.target.value }))} className="glass-input px-4 py-3 text-sm text-white" placeholder="Current body fat %" />
                <input value={dreamForm.targetBodyFat} onChange={(event) => setDreamForm((current) => ({ ...current, targetBodyFat: event.target.value }))} className="glass-input px-4 py-3 text-sm text-white" placeholder="Target body fat %" />
              </div>
              <button onClick={generateDreamPlan} className="btn-primary mt-4">Generate Dream Physique Plan</button>
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5">
              <div className="flex items-center justify-between mb-4"><h4 className="text-lg font-semibold text-white font-[Space_Grotesk]">Latest plan</h4><span className="pill pill-lime">{latestDreamPlan ? `${latestDreamPlan.estimatedMonths} months` : 'No plan yet'}</span></div>
              {latestDreamPlan ? (
                <div className="space-y-4">
                  <p className="text-white">{latestDreamPlan.description}</p>
                  <div className="grid grid-cols-2 gap-3">
                    <StatCard label="Current" value={`${latestDreamPlan.currentBodyFat}%`} note="Current body fat" icon={<Sparkles className="w-3.5 h-3.5 text-cyan-300" />} />
                    <StatCard label="Target" value={`${latestDreamPlan.targetBodyFat}%`} note={`${latestDreamPlan.estimatedWeeks} week estimate`} icon={<Trophy className="w-3.5 h-3.5 text-amber-300" />} />
                  </div>
                  <div className="space-y-3">{latestDreamPlan.phases.map((phase) => <div key={phase.name} className="rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3"><div className="flex items-center justify-between gap-3 mb-2"><p className="text-sm font-semibold text-white">{phase.name}</p><span className="text-xs uppercase tracking-[0.18em] text-white/35">{phase.durationWeeks} weeks</span></div><p className="text-sm text-white/50 mb-2">{phase.focus}</p><p className="text-xs text-white/35">{phase.calorieTarget}</p><p className="text-xs text-white/35 mt-1">{phase.checkpoint}</p></div>)}</div>
                </div>
              ) : <p className="text-sm text-white/40">Generate a plan to see your phased roadmap here.</p>}
            </div>
          </div>
        );
      case 'community':
        return (
          <div className="grid grid-cols-1 xl:grid-cols-[1fr_0.95fr] gap-6">
            <div className="space-y-4">{DASHBOARD_CHALLENGES.map((challenge) => { const joined = workspace.challenges[challenge.slug]; const progress = challengeCounts[challenge.slug as keyof typeof challengeCounts] || 0; const completed = progress >= challenge.target; return <div key={challenge.slug} className="rounded-2xl border border-white/8 bg-white/[0.03] p-5"><div className="flex items-center justify-between gap-3 mb-3"><div><h4 className="text-lg font-semibold text-white font-[Space_Grotesk]">{challenge.title}</h4><p className="text-sm text-white/45">{challenge.description}</p></div><span className={`pill ${completed ? 'pill-active' : 'pill-lime'}`}>{progress}/{challenge.target} {challenge.unit}</span></div><ProgressBar value={(progress / challenge.target) * 100} /><div className="flex items-center justify-between gap-3 mt-4"><p className="text-sm text-white/45">Reward: {challenge.reward}</p>{!joined ? <button onClick={() => joinChallenge(challenge.slug)} className="btn-primary">Join challenge</button> : <span className={`text-sm font-semibold ${completed ? 'text-emerald-300' : 'text-[#CCFF00]'}`}>{completed ? 'Completed' : 'Joined'}</span>}</div></div>; })}</div>
            <div className="space-y-4">
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5"><h4 className="text-lg font-semibold text-white font-[Space_Grotesk] mb-4">Momentum badges</h4><div className="space-y-3">{badges.map((badge) => <div key={badge.title} className={`rounded-xl border px-4 py-3 ${badge.unlocked ? 'border-[#CCFF00]/25 bg-[#CCFF00]/10' : 'border-white/8 bg-white/[0.03]'}`}><div className="flex items-center justify-between gap-3"><p className="text-sm font-semibold text-white">{badge.title}</p><span className={`text-xs uppercase tracking-[0.18em] ${badge.unlocked ? 'text-[#CCFF00]' : 'text-white/35'}`}>{badge.unlocked ? 'Unlocked' : 'In progress'}</span></div><p className="text-sm text-white/45 mt-2">{badge.detail}</p></div>)}</div></div>
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5 text-sm text-white/50"><p className="mb-3">Attendance Sprint pulls from real attendance history.</p><p className="mb-3">Hydration Hero updates from Smart Nutrition.</p><p>Program Finisher advances as you complete program weeks.</p></div>
            </div>
          </div>
        );
      case 'programs':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">{DASHBOARD_PROGRAMS.map((program) => { const current = workspace.programProgress[program.slug]; const active = workspace.activeProgramSlug === program.slug; return <button key={program.slug} onClick={() => setSelectedProgramSlug(program.slug)} className={`rounded-2xl border p-5 text-left transition-all ${selectedProgram.slug === program.slug ? 'border-[#CCFF00]/35 bg-[#CCFF00]/10' : 'border-white/8 bg-white/[0.03]'}`}><div className="flex items-center justify-between gap-3 mb-3"><span className="pill pill-lime">{program.level}</span><span className="text-xs text-white/35">{program.duration}</span></div><h4 className="text-lg font-semibold text-white font-[Space_Grotesk] mb-2">{program.title}</h4><p className="text-sm text-white/45 mb-4">{program.description}</p><p className="text-xs text-white/35">{current ? `${current.completedWeeks} weeks complete` : 'Not started yet'}</p>{active && <p className="text-xs text-[#CCFF00] mt-2">Currently active</p>}</button>; })}</div>
            <div className="grid grid-cols-1 xl:grid-cols-[0.9fr_1.1fr] gap-6">
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5">
                <div className="flex items-center justify-between gap-3 mb-4"><div><h4 className="text-2xl font-bold text-white font-[Space_Grotesk]">{selectedProgram.title}</h4><p className="text-sm text-white/45">{selectedProgram.duration} - {selectedProgram.level}</p></div><button onClick={() => startProgram(selectedProgram.slug)} className="btn-primary">{workspace.activeProgramSlug === selectedProgram.slug ? 'Continue program' : 'Start program'}</button></div>
                <div className="grid grid-cols-2 gap-3 mb-4"><StatCard label="Weeks done" value={(activeProgramProgress?.completedWeeks || 0).toString()} note={selectedProgram.milestone} icon={<Calendar className="w-3.5 h-3.5 text-[#CCFF00]" />} /><StatCard label="Sessions" value={(activeProgramProgress?.completedSessions || 0).toString()} note="Log after each workout." icon={<Zap className="w-3.5 h-3.5 text-cyan-300" />} /></div>
                <div className="space-y-2 mb-5">{selectedProgram.weeklySplit.map((item) => <div key={item} className="rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3 text-sm text-white/55">{item}</div>)}</div>
                <div className="flex flex-wrap gap-3"><button onClick={logProgramSession} className="btn-primary">Log session</button><button onClick={completeProgramWeek} className="btn-ghost">Complete week</button></div>
              </div>
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5">
                <h4 className="text-lg font-semibold text-white font-[Space_Grotesk] mb-4">Program notes</h4>
                <textarea value={activeProgramProgress?.notes || ''} onChange={(event) => updateProgramNotes(event.target.value)} className="glass-input w-full px-4 py-3 text-sm text-white min-h-[160px]" placeholder="Track recovery, working weights, or what changed this week." />
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">{selectedProgram.benefits.map((benefit) => <div key={benefit} className="rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3 text-sm text-white/55">{benefit}</div>)}</div>
              </div>
            </div>
          </div>
        );
      default:
        return <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5 text-sm text-white/45">Loading tools...</div>;
    }
  })();

  if (isLoading || (isAuthenticated && user?.role !== 'admin' && pageLoading)) {
    return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-2 border-[#CCFF00]/20 border-t-[#CCFF00] rounded-full animate-spin" /></div>;
  }
  if (!isAuthenticated || !user || user.role === 'admin') return null;

  return (
    <div className="min-h-screen relative">
      <GradientMesh variant="subtle" />
      <header className="glass-nav fixed top-0 left-0 right-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <Dumbbell className="w-6 h-6 text-[#CCFF00]" />
            <span className="text-lg font-bold font-[Space_Grotesk]"><span className="text-white">Fi</span><span className="text-[#CCFF00]">Tusion</span></span>
          </div>
          <button onClick={handleLogout} className="p-2 rounded-lg hover:bg-white/5 text-white/40 hover:text-white/70 transition-all" aria-label="Logout"><LogOut className="w-4 h-4" /></button>
        </div>
      </header>

      <main className="container pt-24 pb-12 relative z-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <p className="text-sm uppercase tracking-[0.25em] text-[#CCFF00]/70 mb-3">Member Dashboard</p>
          <h1 className="text-3xl md:text-4xl font-bold text-white font-[Space_Grotesk] mb-2">Welcome back, <span className="gradient-text">{user.firstName}</span></h1>
          <p className="text-white/40 max-w-2xl">Your membership, attendance, shopping, and feature workspace now live together here.</p>
        </motion.div>

        {error && <div className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}
        {notice && <div className="mb-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">{notice}</div>}

        {needsMembership && (
          <div className="glass-card p-6 mb-8 border border-[#CCFF00]/30">
            <div className="flex items-center gap-3 mb-4">
              <CreditCard className="w-5 h-5 text-[#CCFF00]" />
              <div>
                <h2 className="text-xl font-bold text-white font-[Space_Grotesk]">Choose a membership to unlock the gym</h2>
                <p className="text-sm text-white/45">New members must pick a plan and complete payment before access starts.</p>
              </div>
            </div>
            <div className="flex gap-3 mb-4">
              {(['monthly', 'annual'] as const).map((cycle) => (
                <button key={cycle} onClick={() => setBillingCycle(cycle)} className={`rounded-xl px-4 py-2 text-sm font-semibold border ${billingCycle === cycle ? 'border-[#CCFF00]/50 bg-[#CCFF00]/10 text-[#CCFF00]' : 'border-white/10 text-white/60 hover:text-white'}`}>{cycle === 'monthly' ? 'Monthly billing' : 'Annual billing'}</button>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
              {plans.map((plan) => (
                <button key={plan._id} onClick={() => setSelectedPlanId(plan._id)} className={`text-left rounded-2xl border p-5 transition-all ${selectedPlanId === plan._id || (!selectedPlanId && plan.isFeatured) ? 'border-[#CCFF00]/40 bg-[#CCFF00]/10' : 'border-white/10 bg-white/[0.03]'}`}>
                  <p className="text-xs uppercase tracking-[0.2em] text-white/35 mb-2">{plan.name}</p>
                  <p className="text-3xl font-bold text-white font-[Space_Grotesk]">{formatCurrency(billingCycle === 'annual' ? plan.priceAnnual : plan.priceMonthly)}</p>
                  <div className="mt-3 space-y-2 text-sm text-white/55">{plan.features.slice(0, 3).map((feature) => <p key={feature}>{feature}</p>)}</div>
                </button>
              ))}
            </div>
            <button onClick={buyMembership} disabled={!selectedPlan || busyAction === 'membership'} className="btn-primary disabled:opacity-60">{busyAction === 'membership' ? 'Processing payment...' : `Pay ${formatCurrency(selectedPlan ? (billingCycle === 'annual' ? selectedPlan.priceAnnual : selectedPlan.priceMonthly) : 0)} and activate`}</button>
          </div>
        )}

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="glass-card p-5"><div className="flex items-center gap-2 mb-3"><Calendar className="w-4 h-4 text-[#CCFF00]" /><span className="text-xs uppercase tracking-[0.2em] text-white/35">Membership</span></div><p className="text-2xl font-bold text-white font-[Space_Grotesk]">{membership?.planName || 'Pending setup'}</p><p className="text-sm text-white/45 mt-2">{membership ? `${membership.status} - ${membership.daysRemaining} days left` : 'Activate a plan to start your access'}</p></div>
          <div className="glass-card p-5"><div className="flex items-center gap-2 mb-3"><TimerReset className="w-4 h-4 text-sky-400" /><span className="text-xs uppercase tracking-[0.2em] text-white/35">Attendance</span></div><p className="text-2xl font-bold text-white font-[Space_Grotesk]">{attendance.length}</p><p className="text-sm text-white/45 mt-2">{attendance[0] ? `Last visit ${formatDate(attendance[0].checkedInAt)}` : 'No visits recorded yet'}</p></div>
          <div className="glass-card p-5"><div className="flex items-center gap-2 mb-3"><Package className="w-4 h-4 text-amber-300" /><span className="text-xs uppercase tracking-[0.2em] text-white/35">Orders</span></div><p className="text-2xl font-bold text-white font-[Space_Grotesk]">{orders.length}</p><p className="text-sm text-white/45 mt-2">{orders[0] ? `Latest payment ${orders[0].paymentStatus}` : 'Your store orders will appear here'}</p></div>
        </section>

        <section ref={workspaceRef} className="glass-card p-6 mb-8">
          <div className="flex items-start justify-between gap-4 flex-wrap mb-5">
            <div>
              <p className="text-sm uppercase tracking-[0.22em] text-[#CCFF00]/70 mb-2">Member Workspace</p>
              <h2 className="text-2xl font-bold text-white font-[Space_Grotesk] mb-2">Every feature is live from here</h2>
              <p className="text-sm text-white/45 max-w-2xl">Open a tool, save your data locally, and keep using the app even while the backend is in local-fallback mode.</p>
            </div>
            <button onClick={() => openFeature('programs', workspace.activeProgramSlug || selectedProgram.slug)} className="btn-ghost">{workspace.activeProgramSlug ? 'Open active program' : 'Browse programs'}</button>
          </div>
          <div className="flex flex-wrap gap-3 mb-6">
            {DASHBOARD_FEATURES.map((feature) => (
              <button key={feature.id} onClick={() => openFeature(feature.id)} className={`rounded-xl px-4 py-3 border text-left transition-all ${activeFeature === feature.id ? 'border-[#CCFF00]/40 bg-[#CCFF00]/10 text-white' : 'border-white/10 bg-white/[0.03] text-white/65 hover:text-white'}`}>
                <p className="text-sm font-semibold font-[Space_Grotesk] mb-1">{feature.title}</p>
                <p className="text-xs text-white/40 max-w-[220px]">{feature.summary}</p>
              </button>
            ))}
          </div>
          {featurePanel}
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-[1.15fr_0.85fr] gap-6 mb-8">
          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-4"><ShoppingBag className="w-4 h-4 text-[#CCFF00]" /><h2 className="text-lg font-semibold text-white font-[Space_Grotesk]">Shop</h2></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
              <input value={shipping.line1} onChange={(event) => setShipping((current) => ({ ...current, line1: event.target.value }))} placeholder="Address line" className="glass-input px-4 py-3 text-sm text-white placeholder-white/25" />
              <input value={shipping.city} onChange={(event) => setShipping((current) => ({ ...current, city: event.target.value }))} placeholder="City" className="glass-input px-4 py-3 text-sm text-white placeholder-white/25" />
              <input value={shipping.state} onChange={(event) => setShipping((current) => ({ ...current, state: event.target.value }))} placeholder="State" className="glass-input px-4 py-3 text-sm text-white placeholder-white/25" />
              <input value={shipping.pincode} onChange={(event) => setShipping((current) => ({ ...current, pincode: event.target.value }))} placeholder="Pincode" className="glass-input px-4 py-3 text-sm text-white placeholder-white/25" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {products.map((product) => (
                <div key={product._id} className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-white/35 mb-2">{product.category}</p>
                  <h3 className="text-lg font-semibold text-white font-[Space_Grotesk]">{product.name}</h3>
                  <p className="text-sm text-white/45 mt-2 min-h-[40px]">{product.shortDescription}</p>
                  <div className="flex items-center justify-between mt-4"><div><p className="text-xl font-bold text-white">{formatCurrency(product.price)}</p><p className="text-xs text-white/35">{product.stock} in stock</p></div><input type="number" min={1} max={product.stock} value={quantities[product._id] || 1} onChange={(event) => setQuantities((current) => ({ ...current, [product._id]: Number(event.target.value) || 1 }))} className="w-20 glass-input px-3 py-2 text-sm text-white" /></div>
                  <button onClick={() => buyProduct(product)} disabled={busyAction === product._id || needsMembership || product.stock <= 0} className="btn-primary mt-4 w-full disabled:opacity-60">{busyAction === product._id ? 'Placing order...' : `Buy now for ${formatCurrency(product.price * (quantities[product._id] || 1))}`}</button>
                </div>
              ))}
            </div>
          </div>
          <div className="glass-card p-6">
            <h2 className="text-lg font-semibold text-white font-[Space_Grotesk] mb-4">Quick actions</h2>
            <div className="space-y-3">
              <button onClick={() => openFeature('attendance')} className="btn-ghost w-full text-left">Open attendance tool</button>
              <button onClick={() => openFeature('nutrition')} className="btn-ghost w-full text-left">Open nutrition planner</button>
              <button onClick={() => openFeature('progress')} className="btn-ghost w-full text-left">Log body measurements</button>
              <button onClick={() => openFeature('programs')} className="btn-ghost w-full text-left">Continue programs</button>
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5 mt-5">
              <p className="text-sm text-white/45 mb-2">Active program</p>
              <p className="text-2xl font-bold text-white font-[Space_Grotesk]">{workspace.activeProgramSlug ? DASHBOARD_PROGRAMS.find((program) => program.slug === workspace.activeProgramSlug)?.title : 'No program active'}</p>
              <p className="text-sm text-white/45 mt-2">{workspace.activeProgramSlug ? `${workspace.programProgress[workspace.activeProgramSlug]?.completedWeeks || 0} weeks completed` : 'Start a program from the workspace to track progress.'}</p>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="glass-card p-6">
            <h2 className="text-lg font-semibold text-white font-[Space_Grotesk] mb-4">Recent Orders</h2>
            <div className="space-y-3">{orders.length === 0 ? <p className="text-sm text-white/40">No orders yet.</p> : orders.slice(0, 6).map((order) => <div key={order._id} className="rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3 flex items-center justify-between gap-3"><div><p className="text-sm font-semibold text-white">{order.items.map((item) => `${item.name} x${item.quantity}`).join(', ')}</p><p className="text-xs text-white/35">{formatDate(order.createdAt)}</p></div><div className="text-right"><p className="text-sm font-semibold text-white">{formatCurrency(order.total)}</p><p className="text-xs uppercase tracking-[0.18em] text-white/35">{order.status}</p></div></div>)}</div>
          </div>
          <div className="glass-card p-6">
            <h2 className="text-lg font-semibold text-white font-[Space_Grotesk] mb-4">Membership Status</h2>
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5"><p className="text-sm text-white/45 mb-2">Current plan</p><p className="text-2xl font-bold text-white font-[Space_Grotesk]">{membership?.planName || 'Not active yet'}</p><p className="text-sm text-white/45 mt-2">{membership ? `${membership.daysRemaining} days remaining - ${formatCurrency(membership.amountPaid)} paid` : 'Complete the payment step to activate access.'}</p></div>
            <div className="mt-4 space-y-3">{plans.slice(0, 3).map((plan) => <div key={plan._id} className="rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3 flex items-center justify-between"><div><p className="text-sm font-semibold text-white">{plan.name}</p><p className="text-xs text-white/35">{plan.features[0] || 'Gym access included'}</p></div><p className="text-sm font-semibold text-[#CCFF00]">{formatCurrency(plan.priceMonthly)}</p></div>)}</div>
          </div>
        </section>
      </main>
    </div>
  );
}
