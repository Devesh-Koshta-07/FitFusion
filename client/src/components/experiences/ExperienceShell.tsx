import type { ReactNode } from "react";
import { Link } from "wouter";
import {
  ArrowRight,
  Bell,
  Search,
  Send,
  Settings2,
  Users,
  Waves,
} from "lucide-react";

import { Footer } from "@/components/Footer";
import { GlassmorphicCard } from "@/components/GlassmorphicCard";
import { SiteHeader } from "@/components/SiteHeader";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { CommunityProfile } from "@/lib/community";

export type ExperienceSection =
  | "feed"
  | "people"
  | "notifications"
  | "messages"
  | "profile";

const navItems: Array<{
  href: string;
  label: string;
  note: string;
  section: ExperienceSection;
  icon: typeof Users;
}> = [
  {
    href: "/experiences",
    label: "Feed",
    note: "Posts, reactions, replies, and the main community stream.",
    section: "feed",
    icon: Waves,
  },
  {
    href: "/experiences/people",
    label: "People",
    note: "Search by username and open profile pages.",
    section: "people",
    icon: Search,
  },
  {
    href: "/experiences/notifications",
    label: "Notifications",
    note: "Replies, follows, and messages in one inbox.",
    section: "notifications",
    icon: Bell,
  },
  {
    href: "/experiences/messages",
    label: "Messages",
    note: "A dedicated page for private conversations.",
    section: "messages",
    icon: Send,
  },
  {
    href: "/experiences/profile",
    label: "Profile",
    note: "Username, nickname, bio, avatar, and public page.",
    section: "profile",
    icon: Settings2,
  },
];

export function formatRole(role: string) {
  return role === "trainer" ? "Coach" : role === "admin" ? "Admin" : "Member";
}

export function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function formatRelativeDate(value: string) {
  const delta = Date.now() - new Date(value).getTime();
  const minutes = Math.max(Math.round(delta / 60000), 0);

  if (minutes < 1) {
    return "just now";
  }

  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }

  const days = Math.round(hours / 24);
  if (days < 7) {
    return `${days}d ago`;
  }

  return new Date(value).toLocaleDateString("en-IN", { dateStyle: "medium" });
}

export function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null) {
    const axiosError = error as {
      message?: string;
      response?: { data?: { error?: { message?: string } } };
    };

    return (
      axiosError.response?.data?.error?.message ||
      axiosError.message ||
      fallback
    );
  }

  return fallback;
}

function getInitials(value: string) {
  const parts = value
    .split(" ")
    .map(entry => entry.trim())
    .filter(Boolean)
    .slice(0, 2);

  return parts.map(entry => entry[0]?.toUpperCase() || "").join("") || "FT";
}

export function ProfileAvatar({
  profile,
  size = "md",
}: {
  profile: Pick<CommunityProfile, "displayName" | "avatar">;
  size?: "sm" | "md" | "lg";
}) {
  const sizeClass =
    size === "lg" ? "h-16 w-16" : size === "sm" ? "h-9 w-9" : "h-12 w-12";

  return (
    <Avatar className={`${sizeClass} border border-white/12 bg-white/[0.04]`}>
      <AvatarImage src={profile.avatar} alt={profile.displayName} />
      <AvatarFallback className="bg-white/[0.08] text-sm font-semibold text-white">
        {getInitials(profile.displayName)}
      </AvatarFallback>
    </Avatar>
  );
}

export function AuthPrompt({
  title,
  description,
  loginHref,
}: {
  title: string;
  description: string;
  loginHref: string;
}) {
  return (
    <GlassmorphicCard
      variant="subtle"
      className="rounded-[28px] p-8 text-center"
    >
      <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">
        Sign in required
      </p>
      <h3 className="mt-3 text-2xl font-bold text-white font-[Space_Grotesk]">
        {title}
      </h3>
      <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-white/58">
        {description}
      </p>
      <div className="mt-6 flex justify-center">
        <Link
          href={loginHref}
          className="btn-primary inline-flex items-center justify-center gap-2 text-sm"
        >
          Sign in
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </GlassmorphicCard>
  );
}

export function ExperienceShell({
  active,
  eyebrow,
  title,
  description,
  children,
}: {
  active: ExperienceSection;
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#050607]">
      <div className="noise-overlay" />
      <SiteHeader />

      <main className="pb-24 pt-28">
        <section className="container">
          <div className="rounded-[36px] border border-white/8 bg-[linear-gradient(180deg,rgba(9,14,18,0.98)_0%,rgba(5,7,10,0.98)_100%)] p-4 shadow-[0_35px_120px_rgba(0,0,0,0.36)] md:p-6 xl:p-8">
            <div className="grid gap-6 xl:grid-cols-[18rem_minmax(0,1fr)]">
              <aside className="space-y-5 xl:sticky xl:top-32 xl:self-start">
                <GlassmorphicCard
                  variant="subtle"
                  className="rounded-[30px] p-5"
                >
                  <p className="text-xs uppercase tracking-[0.26em] text-[#CCFF00]/75">
                    Experiences
                  </p>
                  <h2 className="mt-3 text-2xl font-bold text-white font-[Space_Grotesk]">
                    Community routes
                  </h2>
                  <p className="mt-3 text-sm leading-7 text-white/55">
                    The social flow is now split into focused pages so feed,
                    people, notifications, messages, and profiles each have
                    breathing room.
                  </p>
                </GlassmorphicCard>

                <nav className="space-y-3">
                  {navItems.map(item => {
                    const Icon = item.icon;
                    const isActive = item.section === active;

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`block rounded-[26px] border p-4 transition-all ${
                          isActive
                            ? "border-[#CCFF00]/20 bg-[#CCFF00]/10"
                            : "border-white/8 bg-white/[0.03]"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-black/20">
                            <Icon
                              className={`h-4 w-4 ${
                                isActive ? "text-[#CCFF00]" : "text-white/65"
                              }`}
                            />
                          </div>
                          <div>
                            <p className="font-semibold text-white">
                              {item.label}
                            </p>
                            <p className="mt-1 text-xs leading-5 text-white/45">
                              {item.note}
                            </p>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </nav>
              </aside>

              <div className="space-y-6">
                <GlassmorphicCard
                  variant="subtle"
                  className="rounded-[30px] p-6 md:p-7"
                >
                  <p className="text-sm uppercase tracking-[0.26em] text-[#CCFF00]/75">
                    {eyebrow}
                  </p>
                  <h1 className="mt-3 text-4xl font-bold leading-tight text-white md:text-5xl">
                    {title}
                  </h1>
                  <p className="mt-4 max-w-3xl text-base leading-8 text-white/58">
                    {description}
                  </p>
                </GlassmorphicCard>

                {children}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
