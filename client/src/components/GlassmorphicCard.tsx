import React from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';

interface GlassmorphicCardProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode;
  variant?: 'subtle' | 'medium' | 'strong';
  hover?: boolean;
  glow?: boolean;
  className?: string;
}

export const GlassmorphicCard: React.FC<GlassmorphicCardProps> = ({
  children,
  variant = 'medium',
  hover = true,
  glow = false,
  className = '',
  ...motionProps
}) => {
  const variants = {
    subtle: 'bg-white/[0.02] backdrop-blur-md border border-white/[0.05]',
    medium: 'bg-white/[0.04] backdrop-blur-xl border border-white/[0.08]',
    strong: 'bg-white/[0.07] backdrop-blur-2xl border border-white/[0.12]',
  };

  const hoverClasses = hover
    ? 'hover:bg-white/[0.06] hover:border-[#CCFF00]/20 hover:shadow-[0_8px_40px_rgba(204,255,0,0.06)]'
    : '';

  const glowClasses = glow
    ? 'shadow-[0_0_30px_rgba(204,255,0,0.08)] border-[#CCFF00]/15'
    : '';

  return (
    <motion.div
      className={`rounded-2xl p-6 transition-all duration-500 ease-out ${variants[variant]} ${hoverClasses} ${glowClasses} ${className}`}
      whileHover={hover ? { y: -4, scale: 1.01 } : undefined}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      {...motionProps}
    >
      {children}
    </motion.div>
  );
};
