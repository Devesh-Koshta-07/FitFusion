import { useCallback, useEffect, useState } from 'react';
import api from '@/lib/api';
import type { AttendanceEntry, Membership, MembershipPlan, Order } from '@/lib/storefront';

export interface AttendanceSnapshot {
  history: AttendanceEntry[];
  streak: number;
  totalThisMonth: number;
}

export interface MemberSnapshot {
  membership: Membership | null;
  plans: MembershipPlan[];
  orders: Order[];
  attendance: AttendanceSnapshot;
}

const EMPTY_ATTENDANCE: AttendanceSnapshot = {
  history: [],
  streak: 0,
  totalThisMonth: 0,
};

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error === 'object' && error !== null) {
    const axiosError = error as { message?: string; response?: { data?: { error?: { message?: string } } } };
    return axiosError.response?.data?.error?.message || axiosError.message || fallback;
  }
  return fallback;
}

export function useMemberSnapshot(autoload = true) {
  const [snapshot, setSnapshot] = useState<MemberSnapshot>({
    membership: null,
    plans: [],
    orders: [],
    attendance: EMPTY_ATTENDANCE,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [membershipRes, plansRes, ordersRes, attendanceRes] = await Promise.all([
        api.get<{ membership: Membership | null }>('/membership/mine'),
        api.get<{ plans: MembershipPlan[] }>('/membership/plans'),
        api.get<{ orders: Order[] }>('/shop/orders'),
        api.get<{ history: AttendanceEntry[]; streak: number; totalThisMonth: number }>('/attendance/history'),
      ]);

      setSnapshot({
        membership: membershipRes.data.membership,
        plans: plansRes.data.plans || [],
        orders: ordersRes.data.orders || [],
        attendance: {
          history: attendanceRes.data.history || [],
          streak: attendanceRes.data.streak || 0,
          totalThisMonth: attendanceRes.data.totalThisMonth || 0,
        },
      });
    } catch (loadError) {
      setError(getErrorMessage(loadError, 'Failed to load your dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!autoload) {
      return;
    }
    void reload();
  }, [autoload, reload]);

  return { snapshot, loading, error, setError, reload };
}
