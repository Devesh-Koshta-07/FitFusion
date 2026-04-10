'use client';

import { motion } from 'framer-motion';
import { LampContainer } from '@/components/ui/lamp';

export function LampHeroDemo() {
  return (
    <LampContainer className="border-y border-white/6 bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.18),transparent_28%),#020617]">
      <div className="mx-auto max-w-4xl text-center">
        <motion.p
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="mb-4 text-xs font-semibold tracking-[0.32em] text-cyan-300 uppercase"
        >
          Lamp Hero
        </motion.p>
        <motion.h1
          initial={{ opacity: 0.5, y: 100 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{
            delay: 0.2,
            duration: 0.8,
            ease: 'easeInOut',
          }}
          className="mt-8 bg-gradient-to-br from-cyan-100 via-slate-200 to-slate-500 bg-clip-text py-4 text-center text-4xl font-medium tracking-tight text-transparent md:text-7xl"
        >
          Illuminate premium <br /> product storytelling
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.35 }}
          className="mx-auto mt-4 max-w-2xl text-base leading-8 text-white/65 md:text-lg"
        >
          This lamp effect is now available as a reusable shadcn-style source component inside the app, ready for
          hero copy, launch announcements, or brand moments.
        </motion.p>
      </div>
    </LampContainer>
  );
}

export default LampHeroDemo;
