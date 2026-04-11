import React, { useState } from 'react';
import api from '@/lib/api';
import { DashboardShell } from '../../components/DashboardShell';
import { useMemberSnapshot } from '@/hooks/useMemberSnapshot';
import { formatDate } from '@/lib/storefront';

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error === 'object' && error !== null) {
    const axiosError = error as { message?: string; response?: { data?: { error?: { message?: string } } } };
    return axiosError.response?.data?.error?.message || axiosError.message || fallback;
  }
  return fallback;
}

export default function DashboardAttendance() {
  const { snapshot, loading, error, setError, reload } = useMemberSnapshot(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const markAttendance = async () => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await api.post('/attendance/manual');
      setNotice('Attendance recorded successfully.');
      await reload();
    } catch (attendanceError) {
      setError(getErrorMessage(attendanceError, 'Could not record attendance.'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <DashboardShell
        eyebrow="Attendance"
        title="Check-in history"
        description="Track your consistency and record today’s gym visit."
      >
        <div className="h-[360px] animate-pulse rounded-[30px] border border-white/8 bg-white/[0.03]" />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      eyebrow="Attendance"
      title="Check-in history"
      description="Attendance now has its own page with streaks and visit logs, instead of sharing space with shopping or AI tools."
    >
      {(error || notice) && (
        <div className={`rounded-2xl px-4 py-3 text-sm ${error ? 'border border-red-500/20 bg-red-500/10 text-red-200' : 'border border-emerald-500/20 bg-emerald-500/10 text-emerald-100'}`}>
          {error || notice}
        </div>
      )}

      <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <article className="rounded-[30px] border border-white/8 bg-white/[0.035] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
          <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">Consistency</p>
          <h2 className="mt-3 text-3xl font-bold text-white font-[Space_Grotesk]">{snapshot.attendance.streak} day streak</h2>
          <p className="mt-2 text-sm text-white/50">{snapshot.attendance.totalThisMonth} visits this month</p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-white/35">Total visits</p>
              <p className="mt-2 text-2xl font-semibold text-white">{snapshot.attendance.history.length}</p>
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-white/35">Access</p>
              <p className="mt-2 text-2xl font-semibold text-white">{snapshot.membership?.status || 'inactive'}</p>
            </div>
          </div>

          <button type="button" onClick={markAttendance} disabled={busy} className="btn-primary mt-6 w-full disabled:opacity-60">
            {busy ? 'Recording...' : "Record today's visit"}
          </button>
        </article>

        <article className="rounded-[30px] border border-white/8 bg-white/[0.035] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
          <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">Visit history</p>
          <h2 className="mt-3 text-2xl font-bold text-white font-[Space_Grotesk]">Recent check-ins</h2>
          <div className="mt-5 space-y-3">
            {snapshot.attendance.history.length === 0 ? (
              <p className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-5 text-sm text-white/45">
                No check-ins yet.
              </p>
            ) : (
              snapshot.attendance.history.slice(0, 24).map((entry) => (
                <div key={entry._id} className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-white">{formatDate(entry.checkedInAt)}</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.2em] text-white/35">{entry.method}</p>
                    </div>
                    <p className="text-xs text-white/35">{new Date(entry.checkedInAt).toLocaleTimeString('en-IN')}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </article>
      </section>
    </DashboardShell>
  );
}
