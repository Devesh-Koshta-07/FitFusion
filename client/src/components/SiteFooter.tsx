import React from 'react';
import { Link } from 'wouter';
import { Dumbbell, Instagram, ShoppingBag, Sparkles } from 'lucide-react';

const footerLinks = [
  { href: '/store', label: 'Browse store' },
  { href: '/dashboard', label: 'Member dashboard' },
  { href: '/dashboard/ai', label: 'AI planner' },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-white/8 bg-[#061012]">
      <div className="container py-14">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_0.7fr_0.7fr]">
          <div>
            <Link href="/" className="mb-4 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]">
                <Dumbbell className="h-5 w-5 text-[#CCFF00]" />
              </div>
              <div>
                <p className="text-lg font-bold text-white font-[Space_Grotesk]">
                  Fi<span className="text-[#CCFF00]">Tusion</span>
                </p>
                <p className="text-[11px] uppercase tracking-[0.26em] text-white/35">Premium grocery and wellness</p>
              </div>
            </Link>
            <p className="max-w-xl text-sm leading-7 text-white/45">
              A cleaner member experience, a real storefront, and AI features that live on secure server routes instead
              of leaking into the browser.
            </p>
          </div>

          <div>
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.24em] text-white/35">Navigate</p>
            <div className="space-y-3">
              {footerLinks.map((link) => (
                <Link key={link.href} href={link.href} className="block text-sm text-white/60 transition hover:text-white">
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.24em] text-white/35">Built for</p>
            <div className="space-y-3 text-sm text-white/55">
              <p className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-[#CCFF00]" />
                Weekly grocery shopping
              </p>
              <p className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-sky-300" />
                AI meal and physique planning
              </p>
              <p className="flex items-center gap-2">
                <Instagram className="h-4 w-4 text-amber-300" />
                Premium member journeys
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-white/8 pt-6 text-xs text-white/30">
          {new Date().getFullYear()} FiTusion. Storefront, checkout, and member portal are now split into focused pages.
        </div>
      </div>
    </footer>
  );
}
