import React from 'react';
import { motion } from 'framer-motion';

export type MovementPattern = 'squat' | 'hinge' | 'push' | 'pull' | 'lunge' | 'core';

interface ExerciseMovementAnimationProps {
  pattern: MovementPattern;
}

const patternAnimations: Record<
  MovementPattern,
  { translateY?: number[]; translateX?: number[]; rotate?: number[]; duration: number }
> = {
  squat: { translateY: [0, 10, 0], duration: 2.1 },
  hinge: { rotate: [0, 12, 0], duration: 2.4 },
  push: { translateY: [0, 8, 0], duration: 1.8 },
  pull: { translateX: [0, -8, 0], duration: 1.9 },
  lunge: { translateX: [0, 6, 0], translateY: [0, 4, 0], duration: 2.2 },
  core: { rotate: [0, -5, 0], duration: 2.6 },
};

export function ExerciseMovementAnimation({ pattern }: ExerciseMovementAnimationProps) {
  const animation = patternAnimations[pattern] || patternAnimations.squat;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#101a1c] via-[#0c1416] to-[#0a1214] p-3">
      <div className="absolute -left-10 -top-10 h-24 w-24 rounded-full bg-[#CCFF00]/10 blur-2xl" />
      <svg viewBox="0 0 120 120" className="relative h-40 w-full">
        <motion.g
          animate={{
            y: animation.translateY,
            x: animation.translateX,
            rotate: animation.rotate,
          }}
          transition={{
            repeat: Infinity,
            ease: 'easeInOut',
            duration: animation.duration,
          }}
          style={{ originX: 0.5, originY: 0.55 }}
        >
          <circle cx="60" cy="24" r="10" fill="#CCFF00" fillOpacity="0.9" />
          <line x1="60" y1="34" x2="60" y2="66" stroke="#e5f8d4" strokeWidth="6" strokeLinecap="round" />
          <line x1="37" y1="46" x2="83" y2="46" stroke="#9adfb2" strokeWidth="6" strokeLinecap="round" />
          <line x1="60" y1="66" x2="45" y2="95" stroke="#9dd7ff" strokeWidth="6" strokeLinecap="round" />
          <line x1="60" y1="66" x2="75" y2="95" stroke="#9dd7ff" strokeWidth="6" strokeLinecap="round" />
        </motion.g>
      </svg>
      <p className="text-center text-xs uppercase tracking-[0.24em] text-white/45">{pattern} motion demo</p>
    </div>
  );
}
