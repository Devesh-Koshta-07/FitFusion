import React from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Camera,
  MessagesSquare,
  Sparkles,
  UserRoundPlus,
} from "lucide-react";

import { GlassmorphicCard } from "@/components/GlassmorphicCard";
import { LampContainer } from "@/components/ui/lamp";
import ScrollExpandMedia from "@/components/ui/scroll-expansion-hero";
import { ContainerScroll } from "@/components/ui/container-scroll-animation";

const socialHighlights = [
  "Threads, images, videos, and audio posts",
  "Likes, dislikes, comments, and reports",
  "Follow-based feed and direct messages",
];

const featureCards = [
  {
    title: "Media-rich posts",
    description:
      "Show short-form updates, cinematic progress clips, image drops, and voice notes in one stream.",
    icon: Camera,
    accent: "text-cyan-300",
  },
  {
    title: "Follow graph",
    description:
      "Once members follow each other, the feed becomes personal and the platform starts feeling alive.",
    icon: UserRoundPlus,
    accent: "text-[#CCFF00]",
  },
  {
    title: "Conversation layer",
    description:
      "Comments, reactions, moderation, and DMs keep the community workflow inside the product.",
    icon: MessagesSquare,
    accent: "text-amber-300",
  },
];

export function HomeMotionShowcase() {
  return (
    <section className="relative bg-[#050505]">
      <LampContainer className="min-h-[38rem] border-y border-white/6 bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.18),transparent_28%),#020617]">
        <div className="mx-auto max-w-5xl px-4 text-center">
          <motion.p
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="mb-4 text-xs font-semibold uppercase tracking-[0.32em] text-cyan-300"
          >
            Light Bar Showcase
          </motion.p>
          <motion.h2
            initial={{ opacity: 0.5, y: 72 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.8, ease: "easeInOut" }}
            className="mx-auto max-w-4xl bg-gradient-to-br from-cyan-100 via-slate-200 to-slate-500 bg-clip-text py-4 text-4xl font-medium tracking-tight text-transparent md:text-7xl"
          >
            Home now carries the cinematic motion language
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.7 }}
            className="mx-auto mt-4 max-w-3xl text-base leading-8 text-white/65 md:text-lg"
          >
            The hero stays on home, the light-bar treatment lives here, and the
            Experiences page can focus on the actual community workflow.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.7 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            {socialHighlights.map(item => (
              <span
                key={item}
                className="rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-sm text-white/70"
              >
                {item}
              </span>
            ))}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45, duration: 0.7 }}
            className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row"
          >
            <Link
              href="/experiences"
              className="btn-primary inline-flex items-center justify-center gap-2 text-sm"
            >
              Open the social experience
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/register"
              className="btn-ghost inline-flex items-center justify-center gap-2 text-sm"
            >
              Join the platform
              <Sparkles className="h-4 w-4" />
            </Link>
          </motion.div>
        </div>
      </LampContainer>

      <div className="relative border-b border-white/6 bg-[linear-gradient(180deg,#050505_0%,#091012_100%)] pb-12">
        <ContainerScroll
          titleComponent={
            <>
              <p className="mb-5 text-xs font-semibold uppercase tracking-[0.32em] text-[#CCFF00]">
                Scroll + Zoom
              </p>
              <h2 className="text-4xl font-semibold text-white md:text-6xl">
                The home page now uses motion to preview
                <br />
                <span className="mt-1 block bg-gradient-to-r from-[#CCFF00] to-cyan-300 bg-clip-text font-bold leading-none text-transparent md:text-[5.4rem]">
                  the social feed in motion
                </span>
              </h2>
              <p className="mx-auto mt-6 max-w-3xl text-base leading-8 text-white/60 md:text-lg">
                Instead of hiding the cinematic interactions inside the
                Experiences route, home now uses them to introduce the product
                while the actual feed stays practical.
              </p>
            </>
          }
        >
          <div className="relative h-full w-full overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_top_right,rgba(204,255,0,0.18),transparent_25%),linear-gradient(180deg,#091116_0%,#05070b_100%)] p-4 md:p-6">
            <div className="grid h-full gap-4 md:grid-cols-[0.3fr_0.7fr]">
              <div className="rounded-[24px] border border-white/10 bg-black/40 p-4 backdrop-blur-xl">
                <p className="text-xs uppercase tracking-[0.24em] text-white/35">
                  Discover
                </p>
                <div className="mt-4 space-y-3">
                  <div className="rounded-2xl border border-[#CCFF00]/20 bg-[#CCFF00]/10 p-3 text-sm text-[#CCFF00]">
                    Feed
                  </div>
                  <div className="rounded-2xl border border-white/8 bg-white/[0.04] p-3 text-sm text-white/65">
                    Following
                  </div>
                  <div className="rounded-2xl border border-white/8 bg-white/[0.04] p-3 text-sm text-white/65">
                    Inbox
                  </div>
                </div>
                <div className="mt-6 rounded-2xl border border-white/8 bg-white/[0.04] p-4">
                  <div className="flex items-center gap-3">
                    <UserRoundPlus className="h-4 w-4 text-[#CCFF00]" />
                    <p className="text-sm text-white/70">Follow graph active</p>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <MessagesSquare className="h-4 w-4 text-cyan-300" />
                    <p className="text-sm text-white/70">
                      DMs live inside the page
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-4">
                <div className="rounded-[24px] border border-white/10 bg-black/35 p-4 backdrop-blur-xl">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.24em] text-[#CCFF00]/80">
                        Community post
                      </p>
                      <h3 className="mt-2 text-2xl font-bold text-white font-[Space_Grotesk]">
                        Checkpoint video from phase one
                      </h3>
                    </div>
                    <span className="pill pill-lime">video</span>
                  </div>
                  <div className="mt-4 overflow-hidden rounded-[22px] border border-white/8">
                    <img
                      src="/images/gym-hero-bg.png"
                      alt="FiTusion gym preview"
                      className="h-48 w-full object-cover"
                    />
                  </div>
                  <p className="mt-4 text-sm leading-7 text-white/55">
                    The post card now supports media, reactions, reporting, and
                    comments without leaving the Experiences feed.
                  </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-[24px] border border-white/10 bg-black/35 p-4 backdrop-blur-xl">
                    <p className="text-xs uppercase tracking-[0.24em] text-cyan-300">
                      Direct message
                    </p>
                    <p className="mt-3 text-sm text-white/75">
                      Can you review my prep plan after class tomorrow?
                    </p>
                    <p className="mt-4 text-xs uppercase tracking-[0.18em] text-white/35">
                      Neha to Coach Arjun
                    </p>
                  </div>
                  <div className="rounded-[24px] border border-white/10 bg-black/35 p-4 backdrop-blur-xl">
                    <p className="text-xs uppercase tracking-[0.24em] text-[#CCFF00]">
                      Personalized feed
                    </p>
                    <p className="mt-3 text-sm text-white/75">
                      Follow someone once, and their posts start shaping your
                      home community feed.
                    </p>
                    <p className="mt-4 text-xs uppercase tracking-[0.18em] text-white/35">
                      Follow, comment, react, report
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </ContainerScroll>
      </div>

      <div className="relative border-b border-white/6 bg-[linear-gradient(180deg,#040506_0%,#05080d_52%,#040506_100%)]">
        <ScrollExpandMedia
          mediaType="image"
          mediaSrc="https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1440&q=80"
          bgImageSrc="https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=1920&q=80"
          title="Social storytelling expands on scroll"
          date="FiTusion Experiences"
          scrollToExpand="Keep scrolling to expand the center preview"
          textBlend
        >
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-3xl text-center">
              <p className="text-base leading-8 text-white/68 md:text-lg">
                This pinned section now waits for the user to scroll into it,
                reveals the centered media during the section, and only releases
                the page once the preview has fully expanded.
              </p>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {featureCards.map(
                ({ title, description, icon: Icon, accent }) => (
                  <GlassmorphicCard
                    key={title}
                    variant="subtle"
                    className="h-full rounded-[26px] p-5 md:p-6"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05]">
                      <Icon className={`h-5 w-5 ${accent}`} />
                    </div>
                    <h3 className="mt-4 text-xl font-bold text-white font-[Space_Grotesk]">
                      {title}
                    </h3>
                    <p className="mt-3 text-sm leading-7 text-white/58">
                      {description}
                    </p>
                  </GlassmorphicCard>
                )
              )}
            </div>

            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                href="/experiences"
                className="btn-primary inline-flex items-center justify-center gap-2 text-sm"
              >
                Open the social experience
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/register"
                className="btn-ghost inline-flex items-center justify-center gap-2 text-sm"
              >
                Join the platform
                <Sparkles className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </ScrollExpandMedia>
      </div>
    </section>
  );
}
