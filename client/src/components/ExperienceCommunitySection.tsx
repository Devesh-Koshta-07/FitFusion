import React, { useEffect, useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BrainCircuit,
  MessageCircleMore,
  UserRoundPlus,
  Waves,
} from "lucide-react";
import api from "@/lib/api";
import { GlassmorphicCard } from "@/components/GlassmorphicCard";
import type { CommunityOverview } from "@/lib/community";

const platformPillars = [
  {
    title: "Multi-format community posts",
    description:
      "Threads, videos, images, and audio drops now live in one feed instead of being split across disconnected modules.",
    icon: Waves,
    accent: "from-cyan-400/20 to-cyan-400/5",
  },
  {
    title: "Follow graph and personal feed",
    description:
      "Once you follow people, their posts become the center of your feed so the page feels alive and personal.",
    icon: UserRoundPlus,
    accent: "from-[#CCFF00]/20 to-[#CCFF00]/5",
  },
  {
    title: "DMs and moderation tools",
    description:
      "Likes, dislikes, comments, reports, and direct messages give the Experiences page real social utility.",
    icon: MessageCircleMore,
    accent: "from-amber-400/20 to-amber-400/5",
  },
];

export function ExperienceCommunitySection() {
  const [overview, setOverview] = useState<CommunityOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    void api
      .get<{ overview: CommunityOverview }>("/community/threads/overview")
      .then(response => {
        if (mounted) {
          setOverview(response.data.overview);
        }
      })
      .catch(() => {
        if (mounted) {
          setOverview(null);
        }
      })
      .finally(() => {
        if (mounted) {
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <section className="relative overflow-hidden border-y border-white/6 bg-[linear-gradient(180deg,#050505_0%,#071012_40%,#050505_100%)] py-24 lg:py-30">
      <div className="pointer-events-none absolute left-[-8rem] top-10 h-[24rem] w-[24rem] rounded-full bg-cyan-500/[0.08] blur-[110px]" />
      <div className="pointer-events-none absolute right-[-6rem] bottom-0 h-[26rem] w-[26rem] rounded-full bg-[#CCFF00]/[0.08] blur-[110px]" />

      <div className="container relative z-10">
        <div className="grid gap-10 xl:grid-cols-[0.95fr_1.05fr] xl:items-start">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.7 }}
          >
            <span className="pill pill-lime mb-4 inline-flex">
              Experience Layer
            </span>
            <h2 className="section-heading mb-5 text-white">
              The site now blends{" "}
              <span className="gradient-text">community, coaching, and messaging</span>{" "}
              into one flow.
            </h2>
            <p className="section-subheading max-w-2xl">
              Home introduces the energy of the product, while the Experiences
              page now behaves like a real social layer with follow-driven
              feeds, direct messages, moderation, and multi-format posts.
            </p>

            <div className="mt-8 grid gap-4">
              {platformPillars.map((pillar, index) => {
                const Icon = pillar.icon;
                return (
                  <motion.div
                    key={pillar.title}
                    initial={{ opacity: 0, x: -18 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, margin: "-80px" }}
                    transition={{ duration: 0.45, delay: index * 0.08 }}
                  >
                    <GlassmorphicCard
                      variant="subtle"
                      className="relative overflow-hidden p-5"
                    >
                      <div
                        className={`pointer-events-none absolute right-0 top-0 h-28 w-28 rounded-full bg-gradient-radial ${pillar.accent} blur-2xl`}
                      />
                      <div className="relative flex items-start gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-[#CCFF00]">
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-white font-[Space_Grotesk]">
                            {pillar.title}
                          </h3>
                          <p className="mt-2 text-sm leading-7 text-white/50">
                            {pillar.description}
                          </p>
                        </div>
                      </div>
                    </GlassmorphicCard>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.7, delay: 0.08 }}
            className="rounded-[34px] border border-white/8 bg-black/30 p-6 shadow-[0_35px_120px_rgba(0,0,0,0.35)] backdrop-blur-xl"
          >
            <div className="flex flex-col gap-4 border-b border-white/8 pb-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">
                  Community preview
                </p>
                <h3 className="mt-2 text-2xl font-bold text-white font-[Space_Grotesk]">
                  A live look at what people can do
                </h3>
              </div>
              <Link
                href="/experiences"
                className="btn-primary inline-flex w-fit items-center justify-center gap-2 !px-4 !py-3 text-sm"
              >
                Open Experiences
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {loading
                ? Array.from({ length: 4 }).map((_, index) => (
                    <div key={index} className="glass-card h-24 animate-pulse" />
                  ))
                : [
                    {
                      label: "Feed posts",
                      value: overview?.stats.posts || 0,
                      detail: `${overview?.stats.comments || 0} comments`,
                      icon: MessageCircleMore,
                    },
                    {
                      label: "Media drops",
                      value: overview?.stats.mediaPosts || 0,
                      detail: "video, image, and audio",
                      icon: Waves,
                    },
                    {
                      label: "Follow links",
                      value: overview?.stats.follows || 0,
                      detail: "personalized relationships",
                      icon: UserRoundPlus,
                    },
                    {
                      label: "DM activity",
                      value: overview?.stats.directMessages || 0,
                      detail: "private conversations",
                      icon: BrainCircuit,
                    },
                  ].map(item => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className="rounded-2xl border border-white/8 bg-white/[0.03] p-4"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-xs uppercase tracking-[0.2em] text-white/35">
                            {item.label}
                          </p>
                          <Icon className="h-4 w-4 text-[#CCFF00]" />
                        </div>
                        <p className="mt-3 text-3xl font-bold text-white font-[Space_Grotesk]">
                          {item.value}
                        </p>
                        <p className="mt-2 text-sm text-white/45">
                          {item.detail}
                        </p>
                      </div>
                    );
                  })}
            </div>

            {!loading && overview && (
              <div className="mt-6 grid gap-4 lg:grid-cols-[1.08fr_0.92fr]">
                <div className="rounded-[28px] border border-white/8 bg-white/[0.03] p-5">
                  <p className="text-xs uppercase tracking-[0.2em] text-[#CCFF00]/80">
                    Featured post
                  </p>
                  {overview.featuredPosts[0] ? (
                    <>
                      <div className="mt-3 flex items-center gap-2">
                        <span className="pill pill-lime">
                          {overview.featuredPosts[0].mediaType}
                        </span>
                        <span className="text-xs uppercase tracking-[0.18em] text-white/35">
                          {overview.featuredPosts[0].authorName}
                        </span>
                      </div>
                      <h4 className="mt-3 text-xl font-semibold text-white font-[Space_Grotesk]">
                        {overview.featuredPosts[0].title}
                      </h4>
                      <p className="mt-2 text-sm text-white/55">
                        {overview.featuredPosts[0].content.slice(0, 180)}
                        {overview.featuredPosts[0].content.length > 180 ? "..." : ""}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {overview.featuredPosts[0].tags.slice(0, 3).map(tag => (
                          <span
                            key={tag}
                            className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-white/55"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="mt-3 text-sm text-white/50">
                      Community posts will surface here as members start sharing.
                    </p>
                  )}
                </div>

                <div className="rounded-[28px] border border-white/8 bg-white/[0.03] p-5">
                  <p className="text-xs uppercase tracking-[0.2em] text-[#CCFF00]/80">
                    People to follow
                  </p>
                  <div className="mt-3 space-y-3">
                    {overview.suggestedProfiles.slice(0, 3).map(profile => (
                      <div
                        key={profile.userId}
                        className="rounded-2xl border border-white/8 bg-black/20 p-4"
                      >
                        <p className="font-semibold text-white">
                          {profile.displayName}
                        </p>
                        <p className="mt-1 text-xs uppercase tracking-[0.18em] text-white/35">
                          {profile.role}
                        </p>
                        <p className="mt-2 text-sm text-white/55">
                          {profile.headline}
                        </p>
                      </div>
                    ))}
                    {!overview.suggestedProfiles.length && (
                      <p className="text-sm text-white/50">
                        Follow suggestions will appear here once the community grows.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
