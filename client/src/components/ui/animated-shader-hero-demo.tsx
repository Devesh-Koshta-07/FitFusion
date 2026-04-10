'use client';

import Hero from '@/components/ui/animated-shader-hero';

const AnimatedShaderHeroDemo = () => {
  return (
    <div className="w-full">
      <Hero
        trustBadge={{
          text: 'Integrated into the FiTusion experience gallery.',
          icons: ['✦'],
        }}
        headline={{
          line1: 'Launch Your',
          line2: 'Brand Into Orbit',
        }}
        subtitle="This shader hero is now part of the codebase as a reusable source component for premium splash pages, launches, and campaign moments."
        buttons={{
          primary: {
            text: 'Explore the gallery',
          },
          secondary: {
            text: 'Reuse this hero',
          },
        }}
      />
    </div>
  );
};

export default AnimatedShaderHeroDemo;
