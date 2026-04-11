import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'wouter';
import { CalendarCheck2, Zap } from 'lucide-react';
import { DashboardShell } from '../../components/DashboardShell';
import { useAuth } from '@/contexts/AuthContext';
import {
  DASHBOARD_PROGRAMS,
  createDreamPlanProgress,
} from '@/lib/memberWorkspace';
import { useMemberWorkspace } from '@/hooks/useMemberWorkspace';

function createProgramState() {
  return {
    startedAt: new Date().toISOString(),
    completedWeeks: 0,
    completedSessions: 0,
    notes: '',
  };
}

export default function DashboardPrograms() {
  const { user } = useAuth();
  const { workspace, setWorkspace } = useMemberWorkspace(user?.id);
  const [notice, setNotice] = useState('');
  const [selectedProgramSlug, setSelectedProgramSlug] = useState(DASHBOARD_PROGRAMS[0]?.slug || '');

  useEffect(() => {
    if (workspace.activeProgramSlug) {
      setSelectedProgramSlug(workspace.activeProgramSlug);
    }
  }, [workspace.activeProgramSlug]);

  const selectedProgram = useMemo(
    () => DASHBOARD_PROGRAMS.find((program) => program.slug === selectedProgramSlug) || DASHBOARD_PROGRAMS[0],
    [selectedProgramSlug],
  );
  const selectedProgress = selectedProgram ? workspace.programProgress[selectedProgram.slug] : undefined;
  const latestDreamPlan = workspace.dreamPlans[0] || null;
  const latestDreamPlanProgress = latestDreamPlan
    ? workspace.dreamPlanProgress[latestDreamPlan.id] || createDreamPlanProgress(latestDreamPlan)
    : null;
  const currentDreamPhase =
    latestDreamPlan && latestDreamPlanProgress
      ? latestDreamPlan.phases[Math.min(latestDreamPlanProgress.currentPhaseIndex, latestDreamPlan.phases.length - 1)]
      : null;

  const startProgram = (slug: string) => {
    setWorkspace((current) => ({
      ...current,
      activeProgramSlug: slug,
      programProgress: {
        ...current.programProgress,
        [slug]: current.programProgress[slug] || createProgramState(),
      },
    }));
    setSelectedProgramSlug(slug);
    setNotice('Program activated.');
  };

  const logSession = () => {
    if (!selectedProgram) {
      return;
    }

    setWorkspace((current) => {
      const existing = current.programProgress[selectedProgram.slug] || createProgramState();
      return {
        ...current,
        activeProgramSlug: selectedProgram.slug,
        programProgress: {
          ...current.programProgress,
          [selectedProgram.slug]: {
            ...existing,
            completedSessions: existing.completedSessions + 1,
          },
        },
      };
    });
    setNotice('Session logged.');
  };

  const completeWeek = () => {
    if (!selectedProgram) {
      return;
    }

    setWorkspace((current) => {
      const existing = current.programProgress[selectedProgram.slug] || createProgramState();
      return {
        ...current,
        activeProgramSlug: selectedProgram.slug,
        programProgress: {
          ...current.programProgress,
          [selectedProgram.slug]: {
            ...existing,
            completedWeeks: existing.completedWeeks + 1,
          },
        },
      };
    });
    setNotice('Week completed.');
  };

  const updateNotes = (notes: string) => {
    if (!selectedProgram) {
      return;
    }

    setWorkspace((current) => {
      const existing = current.programProgress[selectedProgram.slug] || createProgramState();
      return {
        ...current,
        activeProgramSlug: selectedProgram.slug,
        programProgress: {
          ...current.programProgress,
          [selectedProgram.slug]: {
            ...existing,
            notes,
          },
        },
      };
    });
  };

  return (
    <DashboardShell
      eyebrow="Programs"
      title="Training blocks"
      description="Program tracking now includes your dream physique roadmap, phase progress, and persistent member-side updates."
    >
      {notice && <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">{notice}</div>}

      {latestDreamPlan && latestDreamPlanProgress && (
        <section className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <article className="rounded-[30px] border border-[#CCFF00]/20 bg-[#CCFF00]/10 p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
            <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]">Dream roadmap</p>
            <h2 className="mt-3 text-2xl font-bold text-white font-[Space_Grotesk]">{latestDreamPlan.description}</h2>
            <p className="mt-3 text-sm leading-7 text-white/60">
              Current phase: {currentDreamPhase?.name || 'Not started'}.
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-white/35">Current phase</p>
                <p className="mt-2 text-lg font-semibold text-white">{(latestDreamPlanProgress.currentPhaseIndex || 0) + 1}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-white/35">Completed</p>
                <p className="mt-2 text-lg font-semibold text-white">{latestDreamPlanProgress.completedPhaseSlugs.length}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-white/35">Timeline</p>
                <p className="mt-2 text-lg font-semibold text-white">{latestDreamPlan.estimatedMonths} months</p>
              </div>
            </div>
          </article>

          <article className="rounded-[30px] border border-white/8 bg-white/[0.035] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
            <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">Phases</p>
            <div className="mt-5 space-y-3">
              {latestDreamPlan.phases.map((phase, index) => {
                const completed = latestDreamPlanProgress.completedPhaseSlugs.includes(phase.slug);
                const active = latestDreamPlanProgress.currentPhaseIndex === index;
                return (
                  <Link
                    key={phase.slug}
                    href={`/dashboard/programs/dream/${latestDreamPlan.id}/${phase.slug}`}
                    className={`block rounded-2xl border p-4 transition ${
                      active
                        ? 'border-[#CCFF00]/35 bg-[#CCFF00]/10'
                        : completed
                          ? 'border-emerald-400/20 bg-emerald-400/10'
                          : 'border-white/8 bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold text-white">{phase.name}</p>
                      <span className="text-xs uppercase tracking-[0.18em] text-white/35">
                        {completed ? 'Completed' : active ? 'Active' : `Phase ${index + 1}`}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-white/55">{phase.focus}</p>
                    <p className="mt-2 text-xs text-white/40">{phase.exercises.length} exercises with demos</p>
                  </Link>
                );
              })}
            </div>
          </article>
        </section>
      )}

      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <article className="rounded-[30px] border border-white/8 bg-white/[0.035] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
          <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">Program library</p>
          <h2 className="mt-3 text-2xl font-bold text-white font-[Space_Grotesk]">Choose your block</h2>

          <div className="mt-5 grid gap-3">
            {DASHBOARD_PROGRAMS.map((program) => {
              const active = workspace.activeProgramSlug === program.slug;
              const progress = workspace.programProgress[program.slug];
              return (
                <button
                  key={program.slug}
                  type="button"
                  onClick={() => setSelectedProgramSlug(program.slug)}
                  className={`rounded-2xl border p-4 text-left ${
                    selectedProgram?.slug === program.slug ? 'border-[#CCFF00]/35 bg-[#CCFF00]/10' : 'border-white/8 bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-white font-[Space_Grotesk]">{program.title}</p>
                      <p className="mt-1 text-xs text-white/35">{program.duration} • {program.level}</p>
                    </div>
                    {active && <span className="rounded-full bg-[#CCFF00] px-3 py-1 text-xs font-semibold text-black">Active</span>}
                  </div>
                  <p className="mt-3 text-sm text-white/55">{program.description}</p>
                  {progress && (
                    <p className="mt-3 text-xs uppercase tracking-[0.18em] text-white/35">
                      {progress.completedWeeks} weeks • {progress.completedSessions} sessions
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </article>

        <article className="rounded-[30px] border border-white/8 bg-white/[0.035] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
          <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">Current program</p>
          <h2 className="mt-3 text-2xl font-bold text-white font-[Space_Grotesk]">{selectedProgram?.title}</h2>
          <p className="mt-2 text-sm text-white/55">{selectedProgram?.milestone}</p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
              <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-white/35">
                <CalendarCheck2 className="h-4 w-4 text-[#CCFF00]" />
                Weeks done
              </p>
              <p className="mt-2 text-2xl font-semibold text-white">{selectedProgress?.completedWeeks || 0}</p>
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
              <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-white/35">
                <Zap className="h-4 w-4 text-sky-300" />
                Sessions
              </p>
              <p className="mt-2 text-2xl font-semibold text-white">{selectedProgress?.completedSessions || 0}</p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={() => selectedProgram && startProgram(selectedProgram.slug)} className="btn-primary !px-5 !py-3 text-sm">
              {workspace.activeProgramSlug === selectedProgram?.slug ? 'Continue program' : 'Start program'}
            </button>
            <button type="button" onClick={logSession} className="btn-ghost !px-5 !py-3 text-sm">
              Log session
            </button>
            <button type="button" onClick={completeWeek} className="btn-ghost !px-5 !py-3 text-sm">
              Complete week
            </button>
          </div>

          <div className="mt-6 grid gap-3">
            {selectedProgram?.weeklySplit.map((item) => (
              <div key={item} className="rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3 text-sm text-white/60">
                {item}
              </div>
            ))}
          </div>

          <div className="mt-6">
            <p className="text-xs uppercase tracking-[0.2em] text-white/35">Program notes</p>
            <textarea
              value={selectedProgress?.notes || ''}
              onChange={(event) => updateNotes(event.target.value)}
              className="glass-input mt-3 min-h-[130px] w-full px-4 py-3 text-sm text-white placeholder-white/25"
              placeholder="Track loads, recovery quality, and key adjustments."
            />
          </div>
        </article>
      </section>
    </DashboardShell>
  );
}
