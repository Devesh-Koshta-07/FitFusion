import React, { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { ChevronLeft, TrendingUp } from 'lucide-react';
import { DashboardShell } from '../../components/DashboardShell';
import { ExerciseMovementAnimation } from '../../components/ExerciseMovementAnimation';
import { useAuth } from '@/contexts/AuthContext';
import { useMemberWorkspace } from '@/hooks/useMemberWorkspace';
import {
  createDreamPlanProgress,
  createId,
} from '@/lib/memberWorkspace';

interface DashboardDreamPhaseProps {
  planId: string;
  phaseSlug: string;
}

export default function DashboardDreamPhase({ planId, phaseSlug }: DashboardDreamPhaseProps) {
  const { user } = useAuth();
  const { workspace, setWorkspace } = useMemberWorkspace(user?.id);
  const [notice, setNotice] = useState('');
  const [phaseNotes, setPhaseNotes] = useState('');
  const [metrics, setMetrics] = useState({
    weightKg: '',
    bodyFatPercentage: '',
    waistCm: '',
  });

  const plan = workspace.dreamPlans.find((entry) => entry.id === planId) || null;
  const progress = plan ? workspace.dreamPlanProgress[plan.id] || createDreamPlanProgress(plan) : null;
  const phaseIndex = plan ? plan.phases.findIndex((entry) => entry.slug === phaseSlug) : -1;
  const phase = plan && phaseIndex >= 0 ? plan.phases[phaseIndex] : null;

  useEffect(() => {
    if (!plan || !progress || !phase) {
      return;
    }

    const latestEntry = workspace.progressEntries[0];
    setMetrics({
      weightKg: latestEntry?.weightKg ? String(latestEntry.weightKg) : '',
      bodyFatPercentage:
        typeof latestEntry?.bodyFatPercentage === 'number' ? String(latestEntry.bodyFatPercentage) : '',
      waistCm: typeof latestEntry?.waistCm === 'number' ? String(latestEntry.waistCm) : '',
    });
    setPhaseNotes(progress.phaseNotes[phase.slug] || '');
  }, [phase, plan, progress, workspace.progressEntries]);

  if (!plan || !progress || !phase) {
    return (
      <DashboardShell
        eyebrow="Programs"
        title="Dream phase not found"
        description="The requested phase could not be loaded. Generate a roadmap again from AI Studio if needed."
      >
        <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-6 text-sm text-white/55">
          <Link href="/dashboard/programs" className="text-[#CCFF00]">
            Back to Programs
          </Link>
        </div>
      </DashboardShell>
    );
  }

  const isActivePhase = progress.currentPhaseIndex === phaseIndex;
  const isCompleted = progress.completedPhaseSlugs.includes(phase.slug);
  const isLastPhase = phaseIndex === plan.phases.length - 1;

  const savePhysiqueCheckpoint = () => {
    setWorkspace((current) => {
      const currentPlanProgress = current.dreamPlanProgress[plan.id] || createDreamPlanProgress(plan);
      const nextEntry = {
        id: createId('progress'),
        loggedAt: new Date().toISOString(),
        weightKg: Number(metrics.weightKg) || 0,
        bodyFatPercentage:
          metrics.bodyFatPercentage.trim().length > 0 ? Number(metrics.bodyFatPercentage) : undefined,
        waistCm: metrics.waistCm.trim().length > 0 ? Number(metrics.waistCm) : undefined,
        notes: phaseNotes.trim() || `${phase.name} checkpoint`,
      };

      return {
        ...current,
        progressEntries: [nextEntry, ...current.progressEntries].slice(0, 30),
        dreamPlanProgress: {
          ...current.dreamPlanProgress,
          [plan.id]: {
            ...currentPlanProgress,
            phaseNotes: {
              ...currentPlanProgress.phaseNotes,
              [phase.slug]: phaseNotes,
            },
            lastCheckInAt: nextEntry.loggedAt,
          },
        },
      };
    });
    setNotice('Physique checkpoint saved for this phase.');
  };

  const advancePhase = () => {
    setWorkspace((current) => {
      const currentPlanProgress = current.dreamPlanProgress[plan.id] || createDreamPlanProgress(plan);
      const completedPhaseSlugs = currentPlanProgress.completedPhaseSlugs.includes(phase.slug)
        ? currentPlanProgress.completedPhaseSlugs
        : [...currentPlanProgress.completedPhaseSlugs, phase.slug];

      return {
        ...current,
        dreamPlanProgress: {
          ...current.dreamPlanProgress,
          [plan.id]: {
            ...currentPlanProgress,
            completedPhaseSlugs,
            currentPhaseIndex: Math.min(plan.phases.length - 1, phaseIndex + 1),
            phaseNotes: {
              ...currentPlanProgress.phaseNotes,
              [phase.slug]: phaseNotes,
            },
          },
        },
      };
    });
    setNotice(isLastPhase ? 'Roadmap marked complete.' : 'Phase completed. Next phase unlocked.');
  };

  return (
    <DashboardShell
      eyebrow="Programs"
      title={phase.name}
      description="Open each dream physique phase as its own execution page with training detail, movement demos, and physique checkpoints."
    >
      <div className="flex flex-wrap items-center gap-4">
        <Link href="/dashboard/programs" className="inline-flex items-center gap-2 text-sm text-white/60 transition hover:text-white">
          <ChevronLeft className="h-4 w-4" />
          Back to Programs
        </Link>
        {notice && <div className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-100">{notice}</div>}
      </div>

      <section className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <article className="rounded-[30px] border border-white/8 bg-white/[0.035] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">Phase detail</p>
              <h2 className="mt-3 text-3xl font-bold text-white font-[Space_Grotesk]">{phase.name}</h2>
              <p className="mt-3 text-sm leading-7 text-white/55">{phase.detail}</p>
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3 text-right">
              <p className="text-xs uppercase tracking-[0.2em] text-white/35">Status</p>
              <p className="mt-2 text-sm font-semibold text-white">
                {isCompleted ? 'Completed' : isActivePhase ? 'Active now' : 'Upcoming'}
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-white/35">Duration</p>
              <p className="mt-2 text-lg font-semibold text-white">{phase.durationWeeks} weeks</p>
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-white/35">Calories</p>
              <p className="mt-2 text-lg font-semibold text-white">{phase.calorieTarget}</p>
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-white/35">Success marker</p>
              <p className="mt-2 text-sm font-semibold text-white">{phase.successMarker}</p>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-white/35">Focus</p>
              <p className="mt-2 text-sm text-white/60">{phase.focus}</p>
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-white/35">Checkpoint</p>
              <p className="mt-2 text-sm text-white/60">{phase.checkpoint}</p>
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-white/35">Progression rule</p>
              <p className="mt-2 text-sm text-white/60">{phase.progressionRule}</p>
            </div>
          </div>
        </article>

        <article className="rounded-[30px] border border-[#CCFF00]/20 bg-[#CCFF00]/10 p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
          <div className="flex items-center gap-2 text-[#CCFF00]">
            <TrendingUp className="h-4 w-4" />
            <p className="text-sm uppercase tracking-[0.24em]">Physique tracking</p>
          </div>
          <div className="mt-5 grid gap-3">
            <input
              value={metrics.weightKg}
              onChange={(event) => setMetrics((current) => ({ ...current, weightKg: event.target.value }))}
              placeholder="Current weight (kg)"
              className="glass-input px-4 py-3 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                value={metrics.bodyFatPercentage}
                onChange={(event) => setMetrics((current) => ({ ...current, bodyFatPercentage: event.target.value }))}
                placeholder="Body fat %"
                className="glass-input px-4 py-3 text-sm text-white"
              />
              <input
                value={metrics.waistCm}
                onChange={(event) => setMetrics((current) => ({ ...current, waistCm: event.target.value }))}
                placeholder="Waist (cm)"
                className="glass-input px-4 py-3 text-sm text-white"
              />
            </div>
            <textarea
              value={phaseNotes}
              onChange={(event) => setPhaseNotes(event.target.value)}
              placeholder="How did this phase feel? Energy, strength, recovery, and physique changes."
              className="glass-input min-h-[120px] px-4 py-3 text-sm text-white placeholder-white/25"
            />
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={savePhysiqueCheckpoint} className="btn-ghost !px-4 !py-3 text-sm">
              Save checkpoint
            </button>
            <button type="button" onClick={advancePhase} className="btn-primary !px-4 !py-3 text-sm">
              {isLastPhase ? 'Complete roadmap' : 'Advance phase'}
            </button>
          </div>

          <div className="mt-5 rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-white/65">
            Advancing the phase updates the Programs page so the next block becomes the active one.
          </div>
        </article>
      </section>

      <section className="rounded-[30px] border border-white/8 bg-white/[0.035] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">Exercises</p>
            <h2 className="mt-3 text-2xl font-bold text-white font-[Space_Grotesk]">What to train in this phase</h2>
          </div>
          <div className="rounded-full border border-white/8 bg-white/[0.03] px-4 py-2 text-xs uppercase tracking-[0.18em] text-white/35">
            {phase.exercises.length} movements
          </div>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {phase.exercises.map((exercise) => (
            <article key={exercise.id} className="rounded-2xl border border-white/8 bg-black/20 p-4">
              <ExerciseMovementAnimation pattern={exercise.movementPattern} />
              <h3 className="mt-4 text-lg font-semibold text-white font-[Space_Grotesk]">{exercise.name}</h3>
              <p className="mt-2 text-sm text-white/55">{exercise.focus}</p>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-white/65">
                <div className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2">
                  {exercise.sets} sets
                </div>
                <div className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2">
                  {exercise.reps}
                </div>
                <div className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2">
                  {exercise.restSeconds}s rest
                </div>
                <div className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2">
                  Tempo {exercise.tempo}
                </div>
              </div>
              <p className="mt-3 text-sm text-white/65">
                <span className="text-[#CCFF00]">Form cue:</span> {exercise.formCue}
              </p>
              <p className="mt-2 text-xs uppercase tracking-[0.18em] text-white/35">{exercise.whyItHelps}</p>
            </article>
          ))}
        </div>
      </section>
    </DashboardShell>
  );
}
