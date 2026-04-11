import { useDeferredValue, useEffect, useState } from "react";
import { Link } from "wouter";

import api from "@/lib/api";
import { GlassmorphicCard } from "../components/GlassmorphicCard";
import {
  ExperienceShell,
  ProfileAvatar,
  formatRole,
  getErrorMessage,
} from "../components/experiences/ExperienceShell";
import { useAuth } from "@/contexts/AuthContext";
import type { CommunityProfile } from "@/lib/community";

type BannerState = { type: "error" | "success"; message: string } | null;

export default function ExperiencesPeople() {
  const { isAuthenticated } = useAuth();
  const [people, setPeople] = useState<CommunityProfile[]>([]);
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [loading, setLoading] = useState(true);
  const [followBusyId, setFollowBusyId] = useState("");
  const [banner, setBanner] = useState<BannerState>(null);
  const loginHref = `/login?redirect=${encodeURIComponent("/experiences/people")}`;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoading(true);

    void api
      .get<{ people: CommunityProfile[] }>("/community/threads/people", {
        params: { limit: 18, search: deferredSearch },
      })
      .then(response => {
        if (mounted) {
          setPeople(response.data.people || []);
        }
      })
      .catch(error => {
        if (mounted) {
          setBanner({
            type: "error",
            message: getErrorMessage(error, "Failed to load people."),
          });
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
  }, [deferredSearch]);

  const toggleFollow = async (profileId: string) => {
    if (!isAuthenticated) {
      setBanner({ type: "error", message: "Sign in to follow people." });
      return;
    }

    setFollowBusyId(profileId);
      try {
      await api.post(`/community/threads/users/${profileId}/follow`);
      const { data } = await api.get<{ people: CommunityProfile[] }>("/community/threads/people", {
        params: { limit: 18, search: deferredSearch },
      });
      setPeople(data.people || []);
    } catch (error) {
      setBanner({
        type: "error",
        message: getErrorMessage(error, "Could not update the follow state."),
      });
    } finally {
      setFollowBusyId("");
    }
  };

  return (
    <ExperienceShell
      active="people"
      eyebrow="People directory"
      title="Search by username, open profile pages, and grow your network."
      description="Usernames are unique across the platform, nicknames can repeat, and every public page now shows posts, followers, and following."
    >
      {banner && (
        <div
          className={`rounded-[24px] border px-5 py-4 text-sm ${
            banner.type === "success"
              ? "border-[#CCFF00]/20 bg-[#CCFF00]/10 text-[#ECFF99]"
              : "border-rose-400/20 bg-rose-400/10 text-rose-100"
          }`}
        >
          {banner.message}
        </div>
      )}

      <GlassmorphicCard variant="subtle" className="rounded-[30px] p-5 md:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-[#CCFF00]/75">
              Username search
            </p>
            <p className="mt-2 text-lg text-white/60">
              Search by unique `@username` or by nickname.
            </p>
          </div>

          <input
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search people by username or nickname"
            className="glass-input w-full max-w-xl px-4 py-3 text-sm text-white placeholder-white/25"
          />
        </div>
      </GlassmorphicCard>

      <div className="grid gap-5 md:grid-cols-2">
        {loading &&
          Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="glass-card h-64 animate-pulse rounded-[30px]" />
          ))}

        {!loading &&
          people.map(profile => (
            <GlassmorphicCard
              key={profile.userId}
              variant="subtle"
              className="rounded-[30px] p-5"
            >
              <div className="flex items-start gap-4">
                <ProfileAvatar profile={profile} size="lg" />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/experiences/profile/${profile.username}`}
                    className="block"
                  >
                    <p className="truncate text-xl font-semibold text-white">
                      {profile.displayName}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.18em] text-white/35">
                      <span>@{profile.username}</span>
                      <span>{formatRole(profile.role)}</span>
                    </div>
                  </Link>
                  <p className="mt-3 text-sm leading-7 text-white/58">{profile.bio}</p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl border border-white/8 bg-black/20 px-3 py-3">
                  <p className="text-lg font-bold text-white">{profile.postCount}</p>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-white/35">
                    Posts
                  </p>
                </div>
                <div className="rounded-2xl border border-white/8 bg-black/20 px-3 py-3">
                  <p className="text-lg font-bold text-white">{profile.followerCount}</p>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-white/35">
                    Followers
                  </p>
                </div>
                <div className="rounded-2xl border border-white/8 bg-black/20 px-3 py-3">
                  <p className="text-lg font-bold text-white">{profile.followingCount}</p>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-white/35">
                    Following
                  </p>
                </div>
              </div>

              <p className="mt-5 text-sm leading-7 text-white/58">{profile.headline}</p>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <Link
                  href={`/experiences/profile/${profile.username}`}
                  className="btn-ghost inline-flex items-center justify-center gap-2 text-sm"
                >
                  View page
                </Link>
                <button
                  type="button"
                  onClick={() => void toggleFollow(profile.userId)}
                  disabled={followBusyId === profile.userId}
                  className="btn-primary text-sm disabled:opacity-60"
                >
                  {followBusyId === profile.userId
                    ? "Updating..."
                    : profile.isFollowing
                      ? "Following"
                      : "Follow"}
                </button>
                <Link
                  href={
                    isAuthenticated
                      ? `/experiences/messages?recipient=${encodeURIComponent(profile.userId)}`
                      : loginHref
                  }
                  className="btn-ghost inline-flex items-center justify-center gap-2 text-sm"
                >
                  Message
                </Link>
              </div>
            </GlassmorphicCard>
          ))}
      </div>

      {!loading && !people.length && (
        <GlassmorphicCard variant="subtle" className="rounded-[30px] p-8 text-center">
          <p className="text-lg font-semibold text-white">
            No usernames matched that search.
          </p>
          <p className="mt-3 text-sm leading-7 text-white/55">
            Try a shorter handle or search by nickname instead.
          </p>
        </GlassmorphicCard>
      )}
    </ExperienceShell>
  );
}
