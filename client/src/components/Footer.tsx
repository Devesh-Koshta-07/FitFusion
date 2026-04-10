import React from 'react';
import { Dumbbell, Instagram, Twitter, Youtube, Send } from 'lucide-react';
import { Link } from 'wouter';

const footerLinks = {
  Platform: [
    { label: 'Features', href: '#features' },
    { label: 'Programs', href: '#programs' },
    { label: 'Pricing', href: '#pricing' },
    { label: 'Testimonials', href: '#testimonials' },
  ],
  Company: [
    { label: 'About Us', href: '#' },
    { label: 'Careers', href: '#' },
    { label: 'Blog', href: '#' },
    { label: 'Contact', href: '#' },
  ],
  Support: [
    { label: 'Help Center', href: '#' },
    { label: 'Privacy Policy', href: '#' },
    { label: 'Terms of Service', href: '#' },
    { label: 'Cookie Policy', href: '#' },
  ],
};

const socialLinks = [
  { icon: <Instagram className="w-4 h-4" />, href: '#', label: 'Instagram' },
  { icon: <Twitter className="w-4 h-4" />, href: '#', label: 'Twitter' },
  { icon: <Youtube className="w-4 h-4" />, href: '#', label: 'YouTube' },
];

export const Footer: React.FC = () => {
  return (
    <footer className="relative border-t border-white/[0.04]">
      <div className="container py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 mb-16">
          {/* Brand */}
          <div className="lg:col-span-2">
            <Link href="/" className="flex items-center gap-2 mb-4 group">
              <Dumbbell className="w-6 h-6 text-[#CCFF00]" />
              <span className="text-lg font-bold font-[Space_Grotesk]">
                <span className="text-white">Fi</span>
                <span className="text-[#CCFF00]">Tusion</span>
              </span>
            </Link>
            <p className="text-sm text-white/30 leading-relaxed max-w-sm mb-6">
              The AI-powered gym management platform that transforms how you train, 
              eat, and track your fitness journey.
            </p>

            {/* Newsletter */}
            <div className="flex gap-2 max-w-sm">
              <input
                type="email"
                placeholder="Enter your email"
                className="flex-1 glass-input px-4 py-2.5 text-sm text-white placeholder-white/20"
              />
              <button className="px-4 py-2.5 bg-[#CCFF00] rounded-xl text-black hover:shadow-[0_4px_20px_rgba(204,255,0,0.3)] transition-all duration-300">
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Links */}
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h4 className="text-sm font-semibold text-white mb-4 font-[Space_Grotesk]">
                {category}
              </h4>
              <ul className="space-y-3">
                {links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="text-sm text-white/30 hover:text-[#CCFF00] transition-colors duration-300"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/[0.04] pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-white/20">
            © {new Date().getFullYear()} FiTusion. All rights reserved. Built in India 🇮🇳
          </p>

          {/* Social */}
          <div className="flex items-center gap-3">
            {socialLinks.map((social) => (
              <a
                key={social.label}
                href={social.href}
                aria-label={social.label}
                className="w-9 h-9 rounded-lg bg-white/[0.03] border border-white/[0.06] flex items-center justify-center text-white/40 hover:text-[#CCFF00] hover:border-[#CCFF00]/20 transition-all duration-300"
              >
                {social.icon}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};
