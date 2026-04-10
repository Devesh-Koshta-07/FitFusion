import React, { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Link } from 'wouter';
import { ArrowRight, Zap } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export const CTASection: React.FC = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return null;
  }

  return (
    <section className="relative overflow-hidden py-24 lg:py-32">
      <div className="absolute inset-0">
        <div className="absolute left-1/2 top-1/2 h-[50rem] w-[50rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#CCFF00]/[0.03] blur-[150px]" />
      </div>

      <div className="container relative z-10">
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 40 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
        >
          <div className="glass-strong relative overflow-hidden p-12 text-center md:p-16 lg:p-20">
            <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-[#CCFF00]/40 to-transparent" />
            <div className="absolute left-0 top-0 h-20 w-20 rounded-tl-2xl border-l border-t border-[#CCFF00]/10" />
            <div className="absolute right-0 top-0 h-20 w-20 rounded-tr-2xl border-r border-t border-[#CCFF00]/10" />
            <div className="absolute bottom-0 left-0 h-20 w-20 rounded-bl-2xl border-b border-l border-[#CCFF00]/10" />
            <div className="absolute bottom-0 right-0 h-20 w-20 rounded-br-2xl border-b border-r border-[#CCFF00]/10" />

            <div className="mb-6 flex items-center justify-center gap-2">
              <Zap className="h-5 w-5 text-[#CCFF00]" />
              <span className="text-sm font-semibold uppercase tracking-wider text-[#CCFF00]">Start Today</span>
            </div>

            <h2 className="section-heading mx-auto mb-6 max-w-3xl">
              <span className="text-white">Ready to Transform</span>
              <br />
              <span className="gradient-text">Your Fitness Journey?</span>
            </h2>

            <p className="section-subheading mx-auto mb-10">
              Join thousands of members already training smarter with premium programming, AI support, and a real
              member experience.
            </p>

            <div className="flex flex-col justify-center gap-4 sm:flex-row">
              <Link href="/register" className="btn-primary group inline-flex items-center justify-center gap-2 text-base">
                Start Free Trial
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link href="/login" className="btn-ghost inline-flex items-center justify-center gap-2 text-base">
                I Already Have an Account
              </Link>
            </div>

            <p className="mt-8 text-xs text-white/20">Cancel anytime · No hidden fees · Instant access</p>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
