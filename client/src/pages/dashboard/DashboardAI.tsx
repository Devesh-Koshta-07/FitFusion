import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import api from "@/lib/api";
import { DashboardShell } from "../../components/DashboardShell";
import {
  ExerciseMovementAnimation,
  type MovementPattern,
} from "../../components/ExerciseMovementAnimation";
import { formatCurrency } from "@/lib/storefront";
import { useAuth } from "@/contexts/AuthContext";
import { useMemberWorkspace } from "@/hooks/useMemberWorkspace";
import {
  buildDreamPhaseSlug,
  createDreamPlanProgress,
  createId,
  normalizeDreamPlan,
  type DreamPhaseExercise,
  type DreamPhysiquePlan,
} from "@/lib/memberWorkspace";

interface MealPlanResponse {
  macros: {
    dailyCalories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  };
  coachNote?: string;
  shoppingList?: string[];
  provider?: "groq" | "nvidia" | "fallback";
  mealPlan?: {
    planData?: Array<{
      day: number;
      meals: Array<{
        mealType: string;
        name: string;
        prepTimeMin?: number;
        macros?: {
          calories: number;
          protein: number;
          carbs: number;
          fat: number;
        };
      }>;
    }>;
  };
}

interface DreamExerciseDemo {
  name: string;
  focus: string;
  formCue: string;
  movementPattern: MovementPattern;
  whyItHelps: string;
}

interface DreamPlanResponse {
  provider?: "groq" | "nvidia" | "fallback";
  summary: string;
  timeline: {
    estimatedWeeks: number;
    estimatedMonths: number;
    range: string;
  };
  phases: Array<{
    name: string;
    durationWeeks: number;
    calorieTarget: string;
    focus: string;
    checkpoint: string;
  }>;
  trainingPriorities: string[];
  nutritionPriorities: string[];
  exerciseDemos: DreamExerciseDemo[];
}

interface ChatReplyResponse {
  provider: "groq" | "nvidia" | "fallback";
  reply: string;
  timestamp: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

function buildExercisePrescription(pattern: MovementPattern) {
  const defaults: Record<
    MovementPattern,
    Pick<DreamPhaseExercise, "sets" | "reps" | "restSeconds" | "tempo">
  > = {
    squat: { sets: 4, reps: "8-10", restSeconds: 90, tempo: "3-1-1" },
    hinge: { sets: 4, reps: "6-8", restSeconds: 120, tempo: "3-1-1" },
    push: { sets: 3, reps: "8-12", restSeconds: 90, tempo: "2-1-1" },
    pull: { sets: 3, reps: "8-12", restSeconds: 90, tempo: "2-1-1" },
    lunge: { sets: 3, reps: "10 each side", restSeconds: 75, tempo: "2-1-1" },
    core: { sets: 3, reps: "12-16", restSeconds: 45, tempo: "2-0-2" },
  };

  return defaults[pattern] || defaults.squat;
}

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null) {
    const axiosError = error as {
      message?: string;
      response?: { data?: { error?: { message?: string } } };
    };
    return (
      axiosError.response?.data?.error?.message ||
      axiosError.message ||
      fallback
    );
  }
  return fallback;
}

function getProviderBadge(provider?: "groq" | "nvidia" | "fallback") {
  if (!provider) {
    return null;
  }

  const label =
    provider === "groq"
      ? "Groq"
      : provider === "nvidia"
        ? "NVIDIA"
        : "Fallback";
  const className =
    provider === "groq"
      ? "border-[#CCFF00]/25 bg-[#CCFF00]/10 text-[#CCFF00]"
      : provider === "nvidia"
        ? "border-cyan-400/20 bg-cyan-400/10 text-cyan-200"
        : "border-amber-400/20 bg-amber-400/10 text-amber-200";

  return (
    <span
      className={`rounded-full border px-3 py-1 text-xs uppercase tracking-[0.22em] ${className}`}
    >
      {label}
    </span>
  );
}

export default function DashboardAI() {
  const { user } = useAuth();
  const { workspace, setWorkspace } = useMemberWorkspace(user?.id);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: "intro",
      role: "assistant",
      content:
        "I am your FiTusion coach. Tell me your current goal, training days, and meal constraints, and I will build a practical plan.",
    },
  ]);

  const [mealForm, setMealForm] = useState({
    goal: "maintain",
    dietaryPreference: "non_vegetarian",
    mealsPerDay: "4",
    cuisinePreference: "indian",
  });
  const [dreamForm, setDreamForm] = useState({
    description: "Lean athletic body with visible abs and stronger posture.",
    currentBodyFat: "20",
    targetBodyFat: "12",
    trainingExperience: "intermediate",
    referenceImageNote: "",
  });

  const [dreamImagePreview, setDreamImagePreview] = useState("");
  const [dreamImageName, setDreamImageName] = useState("");

  const [mealLoading, setMealLoading] = useState(false);
  const [dreamLoading, setDreamLoading] = useState(false);
  const [mealPlan, setMealPlan] = useState<MealPlanResponse | null>(null);
  const [dreamPlan, setDreamPlan] = useState<DreamPlanResponse | null>(null);
  const [latestSavedDreamPlan, setLatestSavedDreamPlan] =
    useState<DreamPhysiquePlan | null>(null);

  useEffect(() => {
    if (workspace.dreamPlans[0]) {
      setLatestSavedDreamPlan(workspace.dreamPlans[0]);
    }
  }, [workspace.dreamPlans]);

  useEffect(() => {
    const container = chatScrollRef.current;
    if (!container) {
      return;
    }

    container.scrollTop = container.scrollHeight;
  }, [chatLoading, chatMessages]);

  const buildWorkspaceDreamPlan = (response: DreamPlanResponse) => {
    const planId = createId("dream");
    const phaseCount = Math.max(1, response.phases.length);
    const demos = response.exerciseDemos || [];

    return normalizeDreamPlan({
      id: planId,
      createdAt: new Date().toISOString(),
      description: dreamForm.description,
      currentBodyFat: Number(dreamForm.currentBodyFat) || 20,
      targetBodyFat: Number(dreamForm.targetBodyFat) || 12,
      estimatedWeeks: response.timeline.estimatedWeeks,
      estimatedMonths: response.timeline.estimatedMonths,
      trainingPriorities: response.trainingPriorities,
      nutritionPriorities: response.nutritionPriorities,
      referenceImageNote: dreamForm.referenceImageNote || undefined,
      phases: response.phases.map((phase, phaseIndex) => {
        const localDemos =
          demos.length > 0
            ? Array.from({ length: Math.min(4, demos.length) }).map(
                (_, demoIndex) => {
                  const source =
                    demos[(phaseIndex * 2 + demoIndex) % demos.length];
                  const prescription = buildExercisePrescription(
                    source.movementPattern
                  );
                  return {
                    id: `${phaseIndex}-${demoIndex}`,
                    name: source.name,
                    focus: source.focus,
                    formCue: source.formCue,
                    movementPattern: source.movementPattern,
                    whyItHelps: source.whyItHelps,
                    ...prescription,
                  } as DreamPhaseExercise;
                }
              )
            : [];

        return {
          slug: buildDreamPhaseSlug(phase.name, phaseIndex),
          name: phase.name,
          durationWeeks: phase.durationWeeks,
          calorieTarget: phase.calorieTarget,
          focus: phase.focus,
          checkpoint: phase.checkpoint,
          detail: `${phase.focus} Track session quality, recovery, and weekly physique trend before advancing.`,
          progressionRule:
            phaseIndex < phaseCount - 1
              ? "Advance when sets stay strong and physique metrics are on target for this phase."
              : "Keep this final phase stable for at least two consistent weeks.",
          successMarker:
            phaseIndex < phaseCount - 1
              ? "Strength, recovery, and physique trend all move in the right direction."
              : "Body composition and performance stay stable with repeatable habits.",
          exercises: localDemos,
        };
      }),
    });
  };

  const macroCards = useMemo(() => {
    if (!mealPlan?.macros) {
      return [];
    }

    return [
      { label: "Calories", value: `${mealPlan.macros.dailyCalories} kcal` },
      { label: "Protein", value: `${mealPlan.macros.proteinG} g` },
      { label: "Carbs", value: `${mealPlan.macros.carbsG} g` },
      { label: "Fat", value: `${mealPlan.macros.fatG} g` },
    ];
  }, [mealPlan]);

  const quickPrompts = [
    "Build a 4-day beginner fat-loss training split.",
    "Give me a high-protein vegetarian day plan under 2200 kcal.",
    "How should I structure progressive overload for the next 6 weeks?",
    "I trained legs yesterday. What should today look like?",
  ];

  const sendChatMessage = async () => {
    const trimmed = chatInput.trim();
    if (!trimmed || chatLoading) {
      return;
    }

    setChatLoading(true);
    setError("");
    setNotice("");

    const nextUserMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const nextMessages = [...chatMessages, nextUserMessage];
    setChatMessages(nextMessages);
    setChatInput("");

    try {
      const response = await api.post<ChatReplyResponse>("/ai/chat", {
        messages: nextMessages.map(message => ({
          role: message.role,
          content: message.content,
        })),
      });

      setChatMessages(current => [
        ...current,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: response.data.reply,
        },
      ]);
      setNotice(`Coach reply ready (${response.data.provider} provider).`);
    } catch (chatError) {
      setError(getErrorMessage(chatError, "Could not get a coach response."));
    } finally {
      setChatLoading(false);
    }
  };

  const generateMealPlan = async () => {
    setMealLoading(true);
    setError("");
    setNotice("");
    try {
      const response = await api.post<MealPlanResponse>("/ai/meal-plan", {
        goal: mealForm.goal,
        dietaryPreference: mealForm.dietaryPreference,
        mealsPerDay: Number(mealForm.mealsPerDay) || 4,
        cuisinePreference: mealForm.cuisinePreference,
      });
      setMealPlan(response.data);
      setNotice(
        `Meal plan generated (${response.data.provider || "fallback"} provider).`
      );
    } catch (mealError) {
      setError(getErrorMessage(mealError, "Could not generate meal plan."));
    } finally {
      setMealLoading(false);
    }
  };

  const handleDreamImageUpload = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) {
      setDreamImagePreview("");
      setDreamImageName("");
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError(
        "Please upload a valid image file for dream physique reference."
      );
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      setError("Dream physique image should be under 4MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setDreamImagePreview(
        typeof reader.result === "string" ? reader.result : ""
      );
      setDreamImageName(file.name);
      setDreamForm(current => ({
        ...current,
        referenceImageNote:
          current.referenceImageNote ||
          `Reference image uploaded: ${file.name}. Target this aesthetic direction.`,
      }));
      setError("");
    };
    reader.readAsDataURL(file);
  };

  const generateDreamPlan = async () => {
    setDreamLoading(true);
    setError("");
    setNotice("");

    const referenceImageNote = dreamImageName
      ? `${dreamForm.referenceImageNote || ""}`.trim() ||
        `Reference image uploaded: ${dreamImageName}`
      : dreamForm.referenceImageNote.trim();

    try {
      const response = await api.post<DreamPlanResponse>("/ai/dream-physique", {
        description: dreamForm.description,
        currentBodyFat: Number(dreamForm.currentBodyFat) || 20,
        targetBodyFat: Number(dreamForm.targetBodyFat) || 12,
        trainingExperience: dreamForm.trainingExperience,
        referenceImageNote,
      });
      setDreamPlan(response.data);
      const workspacePlan = buildWorkspaceDreamPlan(response.data);
      setLatestSavedDreamPlan(workspacePlan);
      setWorkspace(current => ({
        ...current,
        dreamPlans: [workspacePlan, ...current.dreamPlans].slice(0, 8),
        dreamPlanProgress: {
          ...current.dreamPlanProgress,
          [workspacePlan.id]: createDreamPlanProgress(workspacePlan),
        },
      }));
      setNotice(
        `Dream physique roadmap generated (${response.data.provider || "fallback"} provider) and added to Programs.`
      );
    } catch (dreamError) {
      setError(
        getErrorMessage(
          dreamError,
          "Could not generate dream physique roadmap."
        )
      );
    } finally {
      setDreamLoading(false);
    }
  };

  return (
    <DashboardShell
      eyebrow="AI Studio"
      title="Interactive AI coach + dream physique engine"
      description="Chat with your coach in real time, generate structured meal plans, upload dream-body references, and get exercise-level motion demos for execution."
    >
      {(error || notice) && (
        <div
          className={`rounded-2xl px-4 py-3 text-sm ${
            error
              ? "border border-red-500/20 bg-red-500/10 text-red-200"
              : "border border-emerald-500/20 bg-emerald-500/10 text-emerald-100"
          }`}
        >
          {error || notice}
        </div>
      )}

      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <article className="rounded-[30px] border border-white/8 bg-white/[0.035] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">
                Coach chat
              </p>
              <h2 className="mt-2 text-2xl font-bold text-white font-[Space_Grotesk]">
                Talk to your AI trainer
              </h2>
            </div>
            <span className="rounded-full border border-[#CCFF00]/25 bg-[#CCFF00]/10 px-3 py-1 text-xs uppercase tracking-[0.22em] text-[#CCFF00]">
              Live
            </span>
          </div>

          <div
            ref={chatScrollRef}
            className="mt-5 max-h-[400px] space-y-3 overflow-auto rounded-2xl border border-white/8 bg-black/20 p-4"
          >
            {chatMessages.map(message => (
              <div
                key={message.id}
                className={`max-w-[92%] rounded-2xl border px-4 py-3 text-sm leading-7 ${
                  message.role === "assistant"
                    ? "border-white/8 bg-white/[0.04] text-white/75"
                    : "ml-auto border-[#CCFF00]/25 bg-[#CCFF00]/10 text-white"
                }`}
              >
                {message.content}
              </div>
            ))}
            {chatLoading && (
              <div className="max-w-[92%] rounded-2xl border border-white/8 bg-white/[0.04] px-4 py-3 text-sm text-white/55">
                Coach is thinking...
              </div>
            )}
          </div>

          <div className="mt-4 grid gap-3">
            <div className="flex flex-wrap gap-2">
              {quickPrompts.map(prompt => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => setChatInput(prompt)}
                  className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-white/55 transition hover:text-white"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <div className="flex gap-3">
              <textarea
                value={chatInput}
                onChange={event => setChatInput(event.target.value)}
                onKeyDown={event => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void sendChatMessage();
                  }
                }}
                placeholder="Ask for workout changes, meal alternatives, progression strategy, or recovery advice..."
                className="glass-input min-h-[86px] flex-1 px-4 py-3 text-sm text-white placeholder-white/25"
              />
              <button
                type="button"
                onClick={sendChatMessage}
                disabled={chatLoading || !chatInput.trim()}
                className="btn-primary self-end !px-5 !py-3 text-sm disabled:opacity-60"
              >
                Send
              </button>
            </div>
          </div>
        </article>

        <article className="rounded-[30px] border border-white/8 bg-white/[0.035] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">
                Meal planner
              </p>
              <h2 className="mt-3 text-2xl font-bold text-white font-[Space_Grotesk]">
                Generate a 7-day plan
              </h2>
            </div>
            {getProviderBadge(mealPlan?.provider)}
          </div>

          <div className="mt-5 grid gap-3">
            <select
              value={mealForm.goal}
              onChange={event =>
                setMealForm(current => ({
                  ...current,
                  goal: event.target.value,
                }))
              }
              className="glass-input px-4 py-3 text-sm text-white"
            >
              <option value="cut">Cut</option>
              <option value="maintain">Maintain</option>
              <option value="bulk">Bulk</option>
            </select>
            <select
              value={mealForm.dietaryPreference}
              onChange={event =>
                setMealForm(current => ({
                  ...current,
                  dietaryPreference: event.target.value,
                }))
              }
              className="glass-input px-4 py-3 text-sm text-white"
            >
              <option value="non_vegetarian">Non vegetarian</option>
              <option value="vegetarian">Vegetarian</option>
              <option value="vegan">Vegan</option>
              <option value="jain">Jain</option>
            </select>
            <div className="grid grid-cols-2 gap-3">
              <input
                value={mealForm.mealsPerDay}
                onChange={event =>
                  setMealForm(current => ({
                    ...current,
                    mealsPerDay: event.target.value,
                  }))
                }
                className="glass-input px-4 py-3 text-sm text-white"
                placeholder="Meals per day"
              />
              <input
                value={mealForm.cuisinePreference}
                onChange={event =>
                  setMealForm(current => ({
                    ...current,
                    cuisinePreference: event.target.value,
                  }))
                }
                className="glass-input px-4 py-3 text-sm text-white"
                placeholder="Cuisine"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={generateMealPlan}
            disabled={mealLoading}
            className="btn-primary mt-6 w-full disabled:opacity-60"
          >
            {mealLoading ? "Generating meal plan..." : "Generate meal plan"}
          </button>

          {mealPlan && (
            <div className="mt-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {macroCards.map(item => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-white/8 bg-white/[0.03] p-3"
                  >
                    <p className="text-xs uppercase tracking-[0.2em] text-white/35">
                      {item.label}
                    </p>
                    <p className="mt-2 text-lg font-semibold text-white">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
              {mealPlan.coachNote && (
                <p className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3 text-sm leading-7 text-white/55">
                  {mealPlan.coachNote}
                </p>
              )}
              {mealPlan.shoppingList && mealPlan.shoppingList.length > 0 && (
                <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-white/35">
                    Shopping list
                  </p>
                  <p className="mt-2 text-sm text-white/60">
                    {mealPlan.shoppingList.join(", ")}
                  </p>
                </div>
              )}
            </div>
          )}
        </article>
      </section>

      <section className="rounded-[30px] border border-white/8 bg-white/[0.035] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">
              Dream physique
            </p>
            <h2 className="mt-3 text-2xl font-bold text-white font-[Space_Grotesk]">
              Upload reference and build a phased roadmap
            </h2>
          </div>
          {getProviderBadge(dreamPlan?.provider)}
        </div>

        <div className="mt-5 grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="space-y-4">
            <textarea
              value={dreamForm.description}
              onChange={event =>
                setDreamForm(current => ({
                  ...current,
                  description: event.target.value,
                }))
              }
              className="glass-input min-h-[130px] px-4 py-3 text-sm text-white placeholder-white/25"
            />

            <div className="grid grid-cols-2 gap-3">
              <input
                value={dreamForm.currentBodyFat}
                onChange={event =>
                  setDreamForm(current => ({
                    ...current,
                    currentBodyFat: event.target.value,
                  }))
                }
                className="glass-input px-4 py-3 text-sm text-white"
                placeholder="Current body fat %"
              />
              <input
                value={dreamForm.targetBodyFat}
                onChange={event =>
                  setDreamForm(current => ({
                    ...current,
                    targetBodyFat: event.target.value,
                  }))
                }
                className="glass-input px-4 py-3 text-sm text-white"
                placeholder="Target body fat %"
              />
            </div>

            <input
              value={dreamForm.trainingExperience}
              onChange={event =>
                setDreamForm(current => ({
                  ...current,
                  trainingExperience: event.target.value,
                }))
              }
              className="glass-input px-4 py-3 text-sm text-white"
              placeholder="Training experience"
            />

            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-white/35">
                Dream physique image
              </p>
              <input
                type="file"
                accept="image/*"
                onChange={handleDreamImageUpload}
                className="mt-3 block w-full text-sm text-white/65 file:mr-4 file:rounded-xl file:border-0 file:bg-[#CCFF00] file:px-4 file:py-2 file:text-sm file:font-semibold file:text-black"
              />
              <textarea
                value={dreamForm.referenceImageNote}
                onChange={event =>
                  setDreamForm(current => ({
                    ...current,
                    referenceImageNote: event.target.value,
                  }))
                }
                placeholder="Describe what exactly you want to replicate from this image."
                className="glass-input mt-3 min-h-[96px] w-full px-4 py-3 text-sm text-white placeholder-white/25"
              />
            </div>

            <button
              type="button"
              onClick={generateDreamPlan}
              disabled={dreamLoading}
              className="btn-primary w-full disabled:opacity-60"
            >
              {dreamLoading ? "Generating roadmap..." : "Generate roadmap"}
            </button>
          </div>

          <div className="space-y-4">
            {dreamImagePreview ? (
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-black/20">
                <img
                  src={dreamImagePreview}
                  alt="Dream physique reference"
                  className="h-[260px] w-full object-cover"
                />
                <div className="border-t border-white/10 px-4 py-3 text-xs text-white/50">
                  {dreamImageName}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-white/15 bg-black/15 px-6 py-14 text-center text-sm text-white/40">
                Upload a reference image to anchor your aesthetic direction.
              </div>
            )}

            {dreamPlan && (
              <>
                <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                  <p className="text-sm font-semibold text-white">
                    {dreamPlan.summary}
                  </p>
                  <p className="mt-2 text-xs uppercase tracking-[0.2em] text-white/35">
                    Timeline: {dreamPlan.timeline.range} (
                    {dreamPlan.timeline.estimatedWeeks} weeks)
                  </p>
                </div>

                <div className="space-y-3">
                  {dreamPlan.phases.map((phase, index) => {
                    const phaseSlug = buildDreamPhaseSlug(phase.name, index);
                    const linkedPhase =
                      latestSavedDreamPlan?.phases.find(
                        entry => entry.slug === phaseSlug
                      ) || latestSavedDreamPlan?.phases[index];
                    const phaseCard = (
                      <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4 transition hover:border-[#CCFF00]/25">
                        <p className="text-sm font-semibold text-white">
                          {phase.name}
                        </p>
                        <p className="mt-1 text-xs uppercase tracking-[0.2em] text-white/35">
                          {phase.durationWeeks} weeks - {phase.calorieTarget}
                        </p>
                        <p className="mt-2 text-sm text-white/55">
                          {phase.focus}
                        </p>
                        <p className="mt-1 text-sm text-white/45">
                          Checkpoint: {phase.checkpoint}
                        </p>
                        {linkedPhase && (
                          <p className="mt-2 text-xs uppercase tracking-[0.2em] text-[#CCFF00]">
                            Tap to open phase detail
                          </p>
                        )}
                      </div>
                    );

                    if (!latestSavedDreamPlan || !linkedPhase) {
                      return <div key={phaseSlug}>{phaseCard}</div>;
                    }

                    return (
                      <Link
                        key={phaseSlug}
                        href={`/dashboard/programs/dream/${latestSavedDreamPlan.id}/${linkedPhase.slug}`}
                        className="block"
                      >
                        {phaseCard}
                      </Link>
                    );
                  })}
                </div>
                {latestSavedDreamPlan && (
                  <Link
                    href="/dashboard/programs"
                    className="btn-ghost mt-3 inline-flex !px-4 !py-2 text-xs"
                  >
                    Open full roadmap in Programs
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {dreamPlan?.exerciseDemos && dreamPlan.exerciseDemos.length > 0 && (
        <section className="rounded-[30px] border border-white/8 bg-white/[0.035] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
          <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">
            Exercise animations
          </p>
          <h2 className="mt-3 text-2xl font-bold text-white font-[Space_Grotesk]">
            Movement demos for your generated plan
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-white/50">
            Each recommendation includes a motion demo pattern and a form cue so
            execution is clear, not guesswork.
          </p>

          <div className="mt-6 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {dreamPlan.exerciseDemos.map(exercise => (
              <article
                key={`${exercise.name}-${exercise.movementPattern}`}
                className="rounded-2xl border border-white/8 bg-black/20 p-4"
              >
                <ExerciseMovementAnimation pattern={exercise.movementPattern} />
                <h3 className="mt-4 text-lg font-semibold text-white font-[Space_Grotesk]">
                  {exercise.name}
                </h3>
                <p className="mt-2 text-sm text-white/55">{exercise.focus}</p>
                <p className="mt-2 text-sm text-white/65">
                  <span className="text-[#CCFF00]">Form cue:</span>{" "}
                  {exercise.formCue}
                </p>
                <p className="mt-2 text-xs uppercase tracking-[0.2em] text-white/35">
                  {exercise.whyItHelps}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      {mealPlan?.mealPlan?.planData &&
        mealPlan.mealPlan.planData.length > 0 && (
          <section className="rounded-[30px] border border-white/8 bg-white/[0.035] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
            <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">
              Generated meals
            </p>
            <h2 className="mt-3 text-2xl font-bold text-white font-[Space_Grotesk]">
              Sample schedule
            </h2>
            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {mealPlan.mealPlan.planData.slice(0, 4).map(day => (
                <article
                  key={day.day}
                  className="rounded-2xl border border-white/8 bg-white/[0.03] p-4"
                >
                  <p className="text-sm font-semibold text-white">
                    Day {day.day}
                  </p>
                  <div className="mt-3 space-y-3">
                    {day.meals.map(meal => (
                      <div
                        key={`${day.day}-${meal.name}`}
                        className="rounded-xl border border-white/8 bg-black/20 p-3"
                      >
                        <p className="text-sm font-semibold text-white">
                          {meal.mealType}: {meal.name}
                        </p>
                        {meal.macros && (
                          <p className="mt-1 text-xs text-white/45">
                            {meal.macros.calories} kcal - P{" "}
                            {meal.macros.protein} / C {meal.macros.carbs} / F{" "}
                            {meal.macros.fat}
                          </p>
                        )}
                        {meal.prepTimeMin && (
                          <p className="mt-1 text-xs text-white/35">
                            {meal.prepTimeMin} min prep
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
            <div className="mt-5 rounded-2xl border border-[#CCFF00]/20 bg-[#CCFF00]/10 p-4 text-sm text-white/70">
              Estimated daily grocery budget:{" "}
              {formatCurrency((mealPlan.macros.dailyCalories / 1000) * 320)}
            </div>
          </section>
        )}
    </DashboardShell>
  );
}
