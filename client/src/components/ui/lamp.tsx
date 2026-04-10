'use client';

import React from 'react';
import { motion } from 'framer-motion';

import { cn } from '@/lib/utils';

export function LampDemo() {
  return (
    <LampContainer>
      <motion.h1
        initial={{ opacity: 0.5, y: 48 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{
          delay: 0.2,
          duration: 0.8,
          ease: 'easeInOut',
        }}
        className="bg-gradient-to-br from-slate-200 via-cyan-100 to-slate-400 bg-clip-text py-4 text-center text-4xl font-medium tracking-tight text-transparent md:text-7xl"
      >
        Build lamps
        <br />
        the right way
      </motion.h1>
    </LampContainer>
  );
}

export function LampContainer({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'relative isolate flex min-h-[34rem] w-full items-center justify-center overflow-hidden bg-slate-950 px-4 py-24 md:px-6 md:py-32',
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.14),transparent_36%),radial-gradient(circle_at_50%_18%,rgba(204,255,0,0.08),transparent_20%),linear-gradient(180deg,rgba(2,6,23,0.88)_0%,rgba(2,6,23,0.78)_48%,rgba(2,6,23,0.96)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/10" />

      <motion.div
        initial={{ opacity: 0.35, width: '18rem' }}
        whileInView={{ opacity: 1, width: 'min(68rem, 92vw)' }}
        transition={{ delay: 0.15, duration: 0.8, ease: 'easeInOut' }}
        className="pointer-events-none absolute left-1/2 top-10 h-px -translate-x-1/2 bg-gradient-to-r from-transparent via-cyan-300 to-transparent"
      />
      <motion.div
        initial={{ opacity: 0.25, width: '16rem' }}
        whileInView={{ opacity: 0.8, width: 'min(52rem, 82vw)' }}
        transition={{ delay: 0.2, duration: 0.8, ease: 'easeInOut' }}
        className="pointer-events-none absolute left-1/2 top-12 h-32 -translate-x-1/2 rounded-full bg-cyan-400/25 blur-3xl"
      />
      <motion.div
        initial={{ opacity: 0.2, width: '12rem' }}
        whileInView={{ opacity: 0.7, width: 'min(32rem, 64vw)' }}
        transition={{ delay: 0.25, duration: 0.8, ease: 'easeInOut' }}
        className="pointer-events-none absolute left-1/2 top-14 h-20 -translate-x-1/2 rounded-full bg-[#CCFF00]/18 blur-2xl"
      />
      <div className="pointer-events-none absolute left-1/2 top-0 h-48 w-[min(56rem,88vw)] -translate-x-1/2 bg-[conic-gradient(from_180deg_at_50%_0%,rgba(6,182,212,0.34),transparent_27%,transparent_73%,rgba(163,230,53,0.28)_100%)] opacity-70 blur-xl" />
      <div className="pointer-events-none absolute left-1/2 top-24 h-48 w-[min(78rem,96vw)] -translate-x-1/2 rounded-full bg-black/55 blur-[120px]" />

      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center text-center">
        {children}
      </div>
    </section>
  );
}
