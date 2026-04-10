import React, { Suspense, lazy, useCallback, useRef } from "react";
import { motion, type Variants } from "framer-motion";
import { Link } from "wouter";
import {
  ArrowRight,
  Dumbbell,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  TimerReset,
  Zap,
} from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";
import { AnimatedCounter } from "./AnimatedCounter";
import { GradientMesh } from "./GradientMesh";
import { Card } from "@/components/ui/card";
import { Spotlight } from "@/components/ui/spotlight";

const BodyModelScene = lazy(() =>
  import("@/components/ui/body-model-scene").then(module => ({
    default: module.BodyModelScene,
  }))
);

const statsData = [
  { value: 12000, suffix: "+", label: "Performance-driven members" },
  { value: 500, suffix: "+", label: "Adaptive training systems" },
  { value: 99, suffix: "%", label: "Satisfaction signal" },
  { value: 24, suffix: "/7", label: "Coach-grade access" },
];

const trustSignals = [
  { icon: ShieldCheck, text: "Membership-aware experience" },
  { icon: Sparkles, text: "Skin-shaded 3D render with richer lighting" },
  {
    icon: TimerReset,
    text: "Instant hover response and procedural flex motion",
  },
];

const sceneHighlights = [
  {
    title: "Skin shading",
    detail: "Custom albedo, cleaner detail normals, and cinematic reflections",
  },
  {
    title: "Flex motion",
    detail: "Procedural bicep flex, chest expansion, and idle body movement",
  },
  {
    title: "Instant hover",
    detail: "Faster cursor tracking with lighting that reacts to your movement",
  },
];

const containerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.14,
      delayChildren: 0.2,
    },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 32 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.7,
      ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
    },
  },
};

function HeroSceneFallback() {
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-[radial-gradient(circle_at_center,rgba(204,255,0,0.1),transparent_52%)] backdrop-blur-sm">
      <div className="flex flex-col items-center gap-4 text-center">
        <span className="loader" />
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#CCFF00]/80">
            Loading hero scene
          </p>
          <p className="text-sm text-white/55">
            Streaming the 3D experience into the landing page.
          </p>
        </div>
      </div>
    </div>
  );
}

export const HeroSection: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const sectionRef = useRef<HTMLElement | null>(null);
  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (!sectionRef.current) {
        return;
      }

      const bounds = sectionRef.current.getBoundingClientRect();
      const x = ((event.clientX - bounds.left) / bounds.width) * 100;
      const y = ((event.clientY - bounds.top) / bounds.height) * 100;

      sectionRef.current.style.setProperty("--hero-light-x", `${x}%`);
      sectionRef.current.style.setProperty("--hero-light-y", `${y}%`);
    },
    []
  );
  const handlePointerLeave = useCallback(() => {
    if (!sectionRef.current) {
      return;
    }

    sectionRef.current.style.setProperty("--hero-light-x", "72%");
    sectionRef.current.style.setProperty("--hero-light-y", "32%");
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative flex min-h-[100svh] items-center overflow-hidden pt-[72px]"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={
        {
          "--hero-light-x": "72%",
          "--hero-light-y": "32%",
        } as React.CSSProperties
      }
    >
      <GradientMesh variant="hero" />
      <div className="noise-overlay" />
      <div
        className="pointer-events-none absolute inset-0 opacity-90"
        style={{
          background:
            "radial-gradient(circle at var(--hero-light-x,72%) var(--hero-light-y,32%), rgba(255, 210, 190, 0.2), transparent 22%), radial-gradient(circle at calc(var(--hero-light-x,72%) - 16%) calc(var(--hero-light-y,32%) + 10%), rgba(204, 255, 0, 0.12), transparent 18%), radial-gradient(circle at 18% 24%, rgba(110, 211, 255, 0.08), transparent 20%)",
        }}
      />
      <div className="pointer-events-none absolute -right-24 top-24 h-[28rem] w-[28rem] rounded-full bg-[#ffd0b8]/[0.08] blur-[120px]" />
      <div className="pointer-events-none absolute left-[-8rem] top-1/3 h-[22rem] w-[22rem] rounded-full bg-[#6ed3ff]/[0.06] blur-[110px]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/80 to-transparent" />

      <div className="container relative z-10 py-8 sm:py-10 lg:py-12 xl:py-16">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.04fr)_minmax(320px,0.96fr)] lg:gap-8"
        >
          <div className="max-w-[39rem]">
            <motion.div variants={itemVariants} className="mb-6">
              <span className="pill pill-lime inline-flex items-center gap-2 border border-[#ccff00]/20 bg-[#ccff00]/10 px-4 py-2">
                <Zap className="h-3.5 w-3.5" />
                Premium 3D Fitness Hero
              </span>
            </motion.div>

            <motion.h1
              variants={itemVariants}
              className="mb-6 max-w-[11ch] text-[clamp(2.9rem,6.2vw,6rem)] font-bold leading-[0.88] tracking-[-0.05em]"
            >
              <span className="block text-white">Build a physique</span>
              <span className="block bg-gradient-to-r from-white via-white to-white/70 bg-clip-text text-transparent">
                that feels custom
              </span>
              <span className="gradient-text block">
                engineered to dominate.
              </span>
            </motion.h1>

            <motion.p
              variants={itemVariants}
              className="section-subheading mb-8 max-w-2xl text-base sm:text-lg"
            >
              FiTusion now opens with a cinematic bodybuilder render on the
              right, premium typography on the left, and the same coaching,
              commerce, and member intelligence that already powers the rest of
              the platform.
            </motion.p>

            <motion.div
              variants={itemVariants}
              className="mb-8 flex flex-col gap-4 sm:flex-row"
            >
              {isAuthenticated ? (
                <>
                  <Link
                    href={user?.role === "admin" ? "/admin" : "/dashboard"}
                    className="btn-primary inline-flex items-center justify-center gap-2 text-base"
                  >
                    {user?.role === "admin"
                      ? "Open Admin Panel"
                      : "Open My Dashboard"}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/store"
                    className="btn-ghost inline-flex items-center justify-center gap-2 text-base"
                  >
                    Explore Store
                    <PlayCircle className="h-4 w-4" />
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/register"
                    className="btn-primary inline-flex items-center justify-center gap-2 text-base"
                  >
                    Start Transformation
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/store"
                    className="btn-ghost inline-flex items-center justify-center gap-2 text-base"
                  >
                    Discover the Platform
                    <PlayCircle className="h-4 w-4" />
                  </Link>
                </>
              )}
            </motion.div>

            <motion.div
              variants={itemVariants}
              className="mb-10 flex flex-wrap gap-3"
            >
              {trustSignals.map(({ icon: Icon, text }) => (
                <div
                  key={text}
                  className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-white/65 backdrop-blur-md"
                >
                  <Icon className="h-4 w-4 text-[#ccff00]" />
                  {text}
                </div>
              ))}
            </motion.div>

            <motion.div
              variants={itemVariants}
              className="grid grid-cols-2 gap-4 sm:grid-cols-4"
            >
              {statsData.map(stat => (
                <div
                  key={stat.label}
                  className="rounded-[24px] border border-white/8 bg-white/[0.03] px-4 py-4 shadow-[0_18px_50px_rgba(0,0,0,0.18)] backdrop-blur-md"
                >
                  <div className="font-[Space_Grotesk] text-3xl font-bold text-white md:text-4xl">
                    <AnimatedCounter end={stat.value} suffix={stat.suffix} />
                  </div>
                  <p className="mt-2 text-sm text-white/45">{stat.label}</p>
                </div>
              ))}
            </motion.div>
          </div>

          <motion.div
            variants={itemVariants}
            className="relative lg:-mt-5 lg:pl-4 xl:pl-8"
          >
            <div className="pointer-events-none absolute inset-0 rounded-[42px] bg-[radial-gradient(circle_at_top_left,rgba(204,255,0,0.2),transparent_35%),radial-gradient(circle_at_top_right,rgba(255,220,205,0.18),transparent_24%),radial-gradient(circle_at_bottom,rgba(34,211,238,0.16),transparent_40%)] blur-3xl" />

            <Card className="relative overflow-hidden border-white/10 bg-black/[0.92] px-0 py-0 shadow-[0_40px_120px_rgba(0,0,0,0.55)]">
              <Spotlight
                className="-top-28 left-0 md:left-24 md:-top-12"
                fill="#CCFF00"
              />
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(140deg,rgba(204,255,0,0.12),transparent_32%),linear-gradient(180deg,transparent,rgba(0,0,0,0.78))]" />
              <div
                className="pointer-events-none absolute inset-0 opacity-95"
                style={{
                  background:
                    "radial-gradient(circle at var(--hero-light-x,72%) var(--hero-light-y,32%), rgba(255, 229, 215, 0.14), transparent 24%), radial-gradient(circle at 76% 18%, rgba(204, 255, 0, 0.12), transparent 18%), linear-gradient(180deg, rgba(255, 240, 228, 0.06), transparent 30%)",
                }}
              />
              <div className="pointer-events-none absolute inset-x-5 top-5 flex items-center justify-between text-[10px] uppercase tracking-[0.28em] text-white/40 sm:inset-x-6 sm:text-[11px]">
                <span>Hero model</span>
                <span>Skin + motion pipeline</span>
              </div>

              <div className="relative h-[440px] sm:h-[520px] lg:h-[600px] xl:h-[640px]">
                <div className="absolute left-4 top-14 z-10 max-w-[11rem] rounded-[24px] border border-white/10 bg-black/35 p-4 backdrop-blur-xl sm:left-5 sm:max-w-[12rem]">
                  <p className="text-[11px] uppercase tracking-[0.28em] text-[#ccff00]">
                    Premium render
                  </p>
                  <p className="mt-2 font-[Space_Grotesk] text-xl font-semibold text-white">
                    Photoreal skin + flex
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-white/55">
                    Faster cursor response, softer geometry, and lighting tuned
                    to match the hero environment.
                  </p>
                </div>

                <div className="absolute inset-0">
                  <Suspense fallback={<HeroSceneFallback />}>
                    <BodyModelScene className="h-full w-full" />
                  </Suspense>
                </div>

                <div className="absolute inset-x-3 bottom-3 z-10 grid gap-3 sm:inset-x-4 sm:bottom-4 sm:grid-cols-3">
                  {sceneHighlights.map(item => (
                    <div
                      key={item.title}
                      className="rounded-[22px] border border-white/10 bg-black/40 px-4 py-3 backdrop-blur-xl"
                    >
                      <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[#ccff00]/15 bg-[#ccff00]/10">
                        <Dumbbell className="h-4 w-4 text-[#ccff00]" />
                      </div>
                      <p className="font-[Space_Grotesk] text-base font-semibold text-white">
                        {item.title}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-white/50">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </motion.div>
        </motion.div>
      </div>

      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#0a0a0a] to-transparent" />
    </section>
  );
};
