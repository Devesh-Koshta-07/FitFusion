import React from 'react';

interface GradientMeshProps {
  className?: string;
  variant?: 'hero' | 'auth' | 'subtle';
}

export const GradientMesh: React.FC<GradientMeshProps> = ({ className = '', variant = 'hero' }) => {
  const meshes = {
    hero: (
      <>
        <div className="absolute top-0 left-1/4 w-[40rem] h-[40rem] rounded-full bg-[#CCFF00]/[0.04] blur-[120px] animate-pulse-glow" />
        <div className="absolute bottom-1/4 right-0 w-[35rem] h-[35rem] rounded-full bg-[#88CC00]/[0.03] blur-[100px] animate-pulse-glow" style={{ animationDelay: '2s' }} />
        <div className="absolute top-1/2 left-0 w-[30rem] h-[30rem] rounded-full bg-cyan-500/[0.02] blur-[80px] animate-pulse-glow" style={{ animationDelay: '4s' }} />
        {/* Grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(204,255,0,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(204,255,0,0.1) 1px, transparent 1px)',
            backgroundSize: '60px 60px',
          }}
        />
      </>
    ),
    auth: (
      <>
        <div className="absolute top-1/3 left-1/3 w-[30rem] h-[30rem] rounded-full bg-[#CCFF00]/[0.05] blur-[100px] animate-pulse-glow" />
        <div className="absolute bottom-0 right-1/4 w-[25rem] h-[25rem] rounded-full bg-purple-500/[0.03] blur-[80px] animate-pulse-glow" style={{ animationDelay: '3s' }} />
      </>
    ),
    subtle: (
      <>
        <div className="absolute top-0 right-0 w-[20rem] h-[20rem] rounded-full bg-[#CCFF00]/[0.02] blur-[80px] animate-pulse-glow" />
      </>
    ),
  };

  return (
    <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`}>
      {meshes[variant]}
    </div>
  );
};
