import React, { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { useLocation } from "wouter";
import {
  QrCode,
  Brain,
  Utensils,
  TrendingUp,
  Sparkles,
  Users,
} from "lucide-react";
import { GlassmorphicCard } from "./GlassmorphicCard";
import { useAuth } from "@/contexts/AuthContext";
import {
  getAuthRedirectHref,
  getFeatureHref,
  type DashboardFeatureId,
} from "@/lib/memberWorkspace";

const features: Array<{
  id: DashboardFeatureId;
  icon: React.ReactNode;
  title: string;
  description: string;
  accent: string;
}> = [
  {
    id: "attendance",
    icon: <QrCode className="w-7 h-7" />,
    title: "Smart QR Attendance",
    description:
      "Record live visits, build streaks, and keep the admin attendance feed updated in real time.",
    accent: "from-[#CCFF00]/20 to-[#CCFF00]/5",
  },
  {
    id: "form-coach",
    icon: <Brain className="w-7 h-7" />,
    title: "AI Form Coach",
    description:
      "Run technique checks, score your reps, and get instant movement cues before your next set.",
    accent: "from-cyan-400/20 to-cyan-400/5",
  },
  {
    id: "nutrition",
    icon: <Utensils className="w-7 h-7" />,
    title: "Smart Nutrition",
    description:
      "Generate calorie targets, build a sample meal plan, log meals, and track hydration in one place.",
    accent: "from-amber-400/20 to-amber-400/5",
  },
  {
    id: "progress",
    icon: <TrendingUp className="w-7 h-7" />,
    title: "Progress Tracking",
    description:
      "Log body measurements and keep a clean timeline of how your physique is changing week by week.",
    accent: "from-emerald-400/20 to-emerald-400/5",
  },
  {
    id: "dream-physique",
    icon: <Sparkles className="w-7 h-7" />,
    title: "Dream Physique AI",
    description:
      "Describe the body composition you want and turn it into a phased timeline with practical checkpoints.",
    accent: "from-purple-400/20 to-purple-400/5",
  },
  {
    id: "community",
    icon: <Users className="w-7 h-7" />,
    title: "Community & Challenges",
    description:
      "Join monthly challenges, update progress, and unlock momentum badges as you stay consistent.",
    accent: "from-rose-400/20 to-rose-400/5",
  },
];

export const FeaturesSection: React.FC = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();

  const openFeature = (featureId: DashboardFeatureId) => {
    if (featureId === "community") {
      setLocation("/experiences");
      return;
    }

    setLocation(
      isAuthenticated
        ? getFeatureHref(featureId)
        : getAuthRedirectHref(featureId)
    );
  };

  return (
    <section id="features" className="relative py-24 lg:py-32 overflow-hidden">
      <div className="container relative z-10">
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 40 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
          className="text-center mb-16 lg:mb-20"
        >
          <span className="pill pill-lime mb-4 inline-block">Features</span>
          <h2 className="section-heading mb-4">
            <span className="text-white">Everything You Need.</span>
            <br />
            <span className="gradient-text">Nothing You Don't.</span>
          </h2>
          <p className="section-subheading mx-auto">
            A complete gym management ecosystem powered by AI, designed for both
            members and gym owners.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={feature.id}
              initial={{ opacity: 0, y: 30 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <GlassmorphicCard
                variant="subtle"
                hover
                role="button"
                tabIndex={0}
                onClick={() => openFeature(feature.id)}
                onKeyDown={event => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openFeature(feature.id);
                  }
                }}
                className="h-full relative overflow-hidden group"
              >
                <div
                  className={`absolute top-0 right-0 w-32 h-32 rounded-full bg-gradient-radial ${feature.accent} blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500`}
                />

                <div className="relative mb-5">
                  <div className="w-14 h-14 rounded-xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-center text-[#CCFF00] group-hover:border-[#CCFF00]/20 transition-all duration-300">
                    {feature.icon}
                  </div>
                </div>

                <h3 className="text-lg font-bold text-white mb-2 font-[Space_Grotesk]">
                  {feature.title}
                </h3>
                <p className="text-sm text-white/40 leading-relaxed">
                  {feature.description}
                </p>

                <div className="mt-5 flex items-center gap-2 text-[#CCFF00] text-sm font-semibold opacity-0 group-hover:opacity-100 transition-all duration-300 translate-x-[-8px] group-hover:translate-x-0">
                  Open tool
                  <span className="text-xs">-&gt;</span>
                </div>
              </GlassmorphicCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
