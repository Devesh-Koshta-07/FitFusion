import React, { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Star } from 'lucide-react';

const testimonials = [
  {
    name: 'Arjun Mehta',
    role: 'Member since 2024',
    avatar: 'AM',
    rating: 5,
    text: 'The AI Form Coach is a game-changer. My squat form improved dramatically in just 2 weeks. The real-time feedback is incredibly accurate.',
  },
  {
    name: 'Priya Sharma',
    role: 'Fitness Enthusiast',
    avatar: 'PS',
    rating: 5,
    text: 'I love the Dream Physique planner. It gave me a realistic timeline and the meal plans with Indian food options are exactly what I needed.',
  },
  {
    name: 'Vikram Singh',
    role: 'Gym Owner',
    avatar: 'VS',
    rating: 5,
    text: 'Managing my gym has never been easier. The QR attendance system eliminated buddy punching completely. The analytics dashboard is brilliant.',
  },
  {
    name: 'Neha Gupta',
    role: 'Personal Trainer',
    avatar: 'NG',
    rating: 5,
    text: 'I can track all my clients\' progress, assign custom workout plans, and communicate — all from one platform. It saves me hours every week.',
  },
  {
    name: 'Rohit Kumar',
    role: 'Bodybuilder',
    avatar: 'RK',
    rating: 5,
    text: 'The nutrition tracking with accurate Indian food macros is unbelievable. No other app has paneer tikka with correct protein counts.',
  },
  {
    name: 'Ananya Patel',
    role: 'Yoga Instructor',
    avatar: 'AP',
    rating: 5,
    text: 'Class booking & management is seamless. My students love the check-in system and I can see attendance trends at a glance.',
  },
];

export const TestimonialsSection: React.FC = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section id="testimonials" className="relative py-24 lg:py-32 overflow-hidden">
      <div className="absolute top-0 right-1/4 w-[25rem] h-[25rem] rounded-full bg-purple-500/[0.02] blur-[100px] pointer-events-none" />

      <div className="container relative z-10">
        {/* Section Header */}
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 40 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
          className="text-center mb-16 lg:mb-20"
        >
          <span className="pill pill-lime mb-4 inline-block">Testimonials</span>
          <h2 className="section-heading mb-4">
            <span className="text-white">Loved by</span>{' '}
            <span className="gradient-text">Thousands.</span>
          </h2>
          <p className="section-subheading mx-auto">
            Real stories from real members who transformed their fitness journey with FiTusion.
          </p>
        </motion.div>

        {/* Testimonial Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.map((testimonial, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 30 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="group"
            >
              <div className="glass-card p-6 h-full flex flex-col">
                {/* Stars */}
                <div className="flex gap-1 mb-4">
                  {Array.from({ length: testimonial.rating }).map((_, j) => (
                    <Star
                      key={j}
                      className="w-4 h-4 fill-[#CCFF00] text-[#CCFF00]"
                    />
                  ))}
                </div>

                {/* Quote */}
                <p className="text-sm text-white/50 leading-relaxed flex-grow mb-5">
                  "{testimonial.text}"
                </p>

                {/* Author */}
                <div className="flex items-center gap-3 pt-4 border-t border-white/[0.06]">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#CCFF00]/20 to-[#88CC00]/20 border border-[#CCFF00]/10 flex items-center justify-center text-[#CCFF00] text-xs font-bold">
                    {testimonial.avatar}
                  </div>
                  <div>
                    <p className="text-sm text-white font-semibold">{testimonial.name}</p>
                    <p className="text-xs text-white/30">{testimonial.role}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
