import React from 'react';

interface FloatingOrbProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  color?: 'lime' | 'cyan' | 'purple' | 'amber';
  position: React.CSSProperties;
  delay?: number;
  className?: string;
}

const sizeMap = {
  sm: 'w-32 h-32',
  md: 'w-56 h-56',
  lg: 'w-80 h-80',
  xl: 'w-[30rem] h-[30rem]',
};

const colorMap = {
  lime: 'from-[#CCFF00]/20 via-[#88CC00]/10 to-transparent',
  cyan: 'from-cyan-400/15 via-cyan-600/5 to-transparent',
  purple: 'from-purple-400/15 via-purple-600/5 to-transparent',
  amber: 'from-amber-400/15 via-amber-600/5 to-transparent',
};

export const FloatingOrb: React.FC<FloatingOrbProps> = ({
  size = 'md',
  color = 'lime',
  position,
  delay = 0,
  className = '',
}) => {
  return (
    <div
      className={`absolute ${sizeMap[size]} rounded-full bg-gradient-radial ${colorMap[color]} blur-3xl animate-float pointer-events-none will-change-transform ${className}`}
      style={{
        ...position,
        animationDelay: `${delay}s`,
        animationDuration: `${6 + delay}s`,
      }}
    />
  );
};
