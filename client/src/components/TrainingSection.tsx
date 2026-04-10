import React, { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { useLocation } from 'wouter';
import { Check, Flame, Timer, Trophy } from 'lucide-react';
import { GlassmorphicCard } from './GlassmorphicCard';
import { useAuth } from '@/contexts/AuthContext';
import { DASHBOARD_PROGRAMS, getAuthRedirectHref, getFeatureHref } from '@/lib/memberWorkspace';

const icons = {
  'strength-build': <Trophy className="w-5 h-5" />,
  'cardio-blast': <Flame className="w-5 h-5" />,
  'elite-performance': <Timer className="w-5 h-5" />,
};

export const TrainingSection: React.FC = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();

  const openProgram = (programSlug: string) => {
    setLocation(
      isAuthenticated
        ? getFeatureHref('programs', { program: programSlug })
        : getAuthRedirectHref('programs', { program: programSlug }),
    );
  };

  return (
    <section id="programs" className="relative py-24 lg:py-32 overflow-hidden">
      <div className="absolute top-1/4 left-0 w-[30rem] h-[30rem] rounded-full bg-[#CCFF00]/[0.02] blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[25rem] h-[25rem] rounded-full bg-cyan-500/[0.02] blur-[80px] pointer-events-none" />

      <div className="container relative z-10">
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 40 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
          className="text-center mb-16 lg:mb-20"
        >
          <span className="pill pill-lime mb-4 inline-block">Programs</span>
          <h2 className="section-heading mb-4">
            <span className="text-white">Train Smarter.</span>
            <br />
            <span className="gradient-text">Get Results Faster.</span>
          </h2>
          <p className="section-subheading mx-auto">
            Expert-designed programs tailored to every fitness level. Start one now and continue it from your member dashboard.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {DASHBOARD_PROGRAMS.map((program, index) => (
            <motion.div
              key={program.slug}
              initial={{ opacity: 0, y: 30 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: index * 0.15 }}
            >
              <GlassmorphicCard variant="subtle" hover className="h-full flex flex-col relative group overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#CCFF00]/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                <div className="flex items-start justify-between mb-5">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[#CCFF00]">{icons[program.slug as keyof typeof icons]}</span>
                      <span className="text-xs text-[#CCFF00] font-semibold uppercase tracking-wider">
                        {program.level}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-white font-[Space_Grotesk]">{program.title}</h3>
                  </div>
                  <span className="text-xs text-white/30 bg-white/[0.04] px-3 py-1 rounded-full border border-white/[0.06]">
                    {program.duration}
                  </span>
                </div>

                <p className="text-sm text-white/40 leading-relaxed mb-5 flex-grow">{program.description}</p>

                <div className="flex items-center gap-2 mb-5">
                  <span className="text-xs text-white/30">Intensity</span>
                  <div className="flex gap-1">
                    {Array.from({ length: 5 }).map((_, step) => (
                      <div
                        key={step}
                        className={`w-5 h-1.5 rounded-full transition-colors ${
                          step < program.intensity ? 'bg-[#CCFF00]' : 'bg-white/[0.06]'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-2 mb-6">
                  {program.benefits.map((benefit) => (
                    <div key={benefit} className="flex items-center gap-2 text-sm text-white/50">
                      <Check className="w-3.5 h-3.5 text-[#CCFF00] flex-shrink-0" />
                      {benefit}
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => openProgram(program.slug)}
                  className="w-full py-3 rounded-xl bg-white/[0.04] border border-white/[0.08] text-white font-semibold text-sm hover:bg-[#CCFF00] hover:text-black hover:border-[#CCFF00] transition-all duration-300 font-[Space_Grotesk]"
                >
                  Start Program
                </button>
              </GlassmorphicCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
