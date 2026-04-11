import {
  type ChangeEvent,
  type FormEvent,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Link, useLocation } from "wouter";
import { AtSign, ImagePlus, LoaderCircle, Trash2 } from "lucide-react";

import api from "@/lib/api";
import { uploadCommunityAvatar } from "@/lib/cloudinary";
import { GlassmorphicCard } from "../components/GlassmorphicCard";
import {
  AuthPrompt,
  ExperienceShell,
  ProfileAvatar,
  formatDateTime,
  formatRelativeDate,
  formatRole,
  getErrorMessage,
} from "../components/experiences/ExperienceShell";
import { useAuth } from "@/contexts/AuthContext";
import type {
  CommunityPost,
  CommunityProfile,
  CommunityProfileDetail,
} from "@/lib/community";

type BannerState = { type: "error" | "success"; message: string } | null;

function readBannerMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null && "response" in error) {
    return getErrorMessage(error, fallback);
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

function readUsernameFromPath(location: string) {
  const pathname = location.split("?")[0];
  if (!pathname.startsWith("/experiences/profile/")) {
    return "";
  }

  return decodeURIComponent(pathname.replace("/experiences/profile/", ""));
}

function PostMedia({ post }: { post: CommunityPost }) {
  if (!post.mediaUrl || post.mediaType === "thread") {
    return null;
  }

  if (post.mediaType === "image") {
    return (
      <img
        src={post.mediaUrl}
        alt={post.title}
        className="mt-4 h-56 w-full rounded-[22px] object-cover"
      />
    );
  }

  if (post.mediaType === "video") {
    return (
      <video
        src={post.mediaUrl}
        poster={post.thumbnailUrl}
        controls
        className="mt-4 h-56 w-full rounded-[22px] object-cover"
      />
    );
  }

  return <audio src={post.mediaUrl} controls className="mt-4 w-full" />;
}

export default function ExperiencesProfile() {
  const { isAuthenticated, user } = useAuth();
  const [location, setLocation] = useLocation();
  const routeUsername = useMemo(
    () => readUsernameFromPath(location),
    [location]
  );
  const [selfProfile, setSelfProfile] = useState<CommunityProfile | null>(null);
  const [detail, setDetail] = useState<CommunityProfileDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [followBusyId, setFollowBusyId] = useState("");
  const [profileBusy, setProfileBusy] = useState(false);
  const [avatarUploadBusy, setAvatarUploadBusy] = useState(false);
  const [banner, setBanner] = useState<BannerState>(null);
  const [profileForm, setProfileForm] = useState({
    username: "",
    displayName: "",
    headline: "",
    bio: "",
    avatar: "",
  });

  const loginHref = `/login?redirect=${encodeURIComponent(location || "/experiences/profile")}`;
  const viewedProfile = detail?.profile || null;
  const isOwnProfile = !!viewedProfile && viewedProfile.userId === user?.id;
  const avatarPreviewName =
    profileForm.displayName ||
    selfProfile?.displayName ||
    user?.firstName ||
    "Your profile";

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setSelfProfile(null);
      return;
    }

    let mounted = true;
    void api
      .get<{ profile: CommunityProfile }>("/community/me/profile")
      .then(response => {
        if (!mounted) {
          return;
        }

        setSelfProfile(response.data.profile);
      })
      .catch(error => {
        if (mounted) {
          setBanner({
            type: "error",
            message: getErrorMessage(error, "Failed to load your profile."),
          });
        }
      });

    return () => {
      mounted = false;
    };
  }, [isAuthenticated]);

  useEffect(() => {
    if (!selfProfile) {
      return;
    }

    setProfileForm({
      username: selfProfile.username,
      displayName: selfProfile.displayName,
      headline: selfProfile.headline,
      bio: selfProfile.bio,
      avatar: selfProfile.avatar || "",
    });
  }, [selfProfile]);

  useEffect(() => {
    const username = routeUsername || selfProfile?.username || "";
    if (!username) {
      setLoading(false);
      setDetail(null);
      return;
    }

    let mounted = true;
    setLoading(true);

    void api
      .get<CommunityProfileDetail>(
        `/community/profiles/${encodeURIComponent(username)}`
      )
      .then(response => {
        if (mounted) {
          setDetail(response.data);
        }
      })
      .catch(error => {
        if (mounted) {
          setDetail(null);
          setBanner({
            type: "error",
            message: getErrorMessage(error, "Failed to load that profile."),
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
  }, [routeUsername, selfProfile?.username]);

  const toggleFollow = async () => {
    if (!isAuthenticated || !viewedProfile) {
      setBanner({ type: "error", message: "Sign in to follow people." });
      return;
    }

    setFollowBusyId(viewedProfile.userId);
      try {
      await api.post(`/community/threads/users/${viewedProfile.userId}/follow`);
      const username = viewedProfile.username;
      const [detailRes, profileRes] = await Promise.all([
        api.get<CommunityProfileDetail>(
          `/community/profiles/${encodeURIComponent(username)}`
        ),
        api.get<{ profile: CommunityProfile }>("/community/me/profile"),
      ]);
      setDetail(detailRes.data);
      setSelfProfile(profileRes.data.profile);
    } catch (error) {
      setBanner({
        type: "error",
        message: getErrorMessage(error, "Could not update the follow state."),
      });
    } finally {
      setFollowBusyId("");
    }
  };

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProfileBusy(true);

    try {
      const { data } = await api.patch<{ profile: CommunityProfile }>(
        "/community/me/profile",
        profileForm
      );
      setSelfProfile(data.profile);
      setBanner({ type: "success", message: "Profile updated." });
      setLocation("/experiences/profile");
      const detailRes = await api.get<CommunityProfileDetail>(
        `/community/profiles/${encodeURIComponent(data.profile.username)}`
      );
      setDetail(detailRes.data);
    } catch (error) {
      setBanner({
        type: "error",
        message: getErrorMessage(error, "Could not update the profile."),
      });
    } finally {
      setProfileBusy(false);
    }
  };

  const handleAvatarUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      return;
    }

    if (!isAuthenticated) {
      setBanner({ type: "error", message: "Sign in to upload an avatar." });
      return;
    }

    setAvatarUploadBusy(true);
    setBanner(null);

    try {
      const avatarUrl = await uploadCommunityAvatar(file);
      setProfileForm(current => ({ ...current, avatar: avatarUrl }));
      setBanner({
        type: "success",
        message: "Avatar uploaded. Save the profile to publish it everywhere.",
      });
    } catch (error) {
      setBanner({
        type: "error",
        message: readBannerMessage(error, "Could not upload the avatar."),
      });
    } finally {
      setAvatarUploadBusy(false);
    }
  };

  return (
    <ExperienceShell
      active="profile"
      eyebrow="Profile studio"
      title={
        routeUsername
          ? `Public profile for @${routeUsername}`
          : "Customize your public identity and profile page."
      }
      description={
        routeUsername
          ? "Every member can now have a dedicated page with posts, followers, following, and a searchable username."
          : "Choose a unique username, pick a nickname, add a bio, set an avatar, and manage the public page people will find when they search."
      }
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

      {!routeUsername && !isAuthenticated && (
        <AuthPrompt
          title="Claim your profile page."
          description="Sign in to choose a unique username, set a nickname, update your bio and avatar, and see your own posts, followers, and following together."
          loginHref={loginHref}
        />
      )}

      {loading && (
        <div className="glass-card h-[24rem] animate-pulse rounded-[30px]" />
      )}

      {!loading && !viewedProfile && routeUsername && (
        <GlassmorphicCard
          variant="subtle"
          className="rounded-[30px] p-8 text-center"
        >
          <p className="text-lg font-semibold text-white">
            That profile could not be found.
          </p>
          <p className="mt-3 text-sm leading-7 text-white/55">
            The username may have changed or the page might not exist yet.
          </p>
        </GlassmorphicCard>
      )}

      {!loading && !!viewedProfile && (
        <>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
            <GlassmorphicCard
              variant="subtle"
              className="rounded-[30px] p-6 md:p-7"
            >
              <div className="flex flex-col gap-5 md:flex-row md:items-start">
                <ProfileAvatar profile={viewedProfile} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-3xl font-bold text-white font-[Space_Grotesk]">
                      {viewedProfile.displayName}
                    </h2>
                    <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs uppercase tracking-[0.18em] text-white/45">
                      {formatRole(viewedProfile.role)}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-white/55">
                    <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/20 px-3 py-1">
                      <AtSign className="h-4 w-4 text-[#CCFF00]" />
                      {viewedProfile.username}
                    </span>
                    <span>
                      {formatRelativeDate(viewedProfile.lastActiveAt)}
                    </span>
                  </div>

                  <p className="mt-4 text-base leading-8 text-white/62">
                    {viewedProfile.bio}
                  </p>
                  <p className="mt-4 text-sm uppercase tracking-[0.22em] text-[#CCFF00]/75">
                    {viewedProfile.headline}
                  </p>
                </div>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <div className="rounded-[24px] border border-white/8 bg-black/20 px-4 py-4 text-center">
                  <p className="text-2xl font-bold text-white">
                    {viewedProfile.postCount}
                  </p>
                  <p className="mt-1 text-xs uppercase tracking-[0.18em] text-white/35">
                    Posts
                  </p>
                </div>
                <div className="rounded-[24px] border border-white/8 bg-black/20 px-4 py-4 text-center">
                  <p className="text-2xl font-bold text-white">
                    {viewedProfile.followerCount}
                  </p>
                  <p className="mt-1 text-xs uppercase tracking-[0.18em] text-white/35">
                    Followers
                  </p>
                </div>
                <div className="rounded-[24px] border border-white/8 bg-black/20 px-4 py-4 text-center">
                  <p className="text-2xl font-bold text-white">
                    {viewedProfile.followingCount}
                  </p>
                  <p className="mt-1 text-xs uppercase tracking-[0.18em] text-white/35">
                    Following
                  </p>
                </div>
              </div>

              {!isOwnProfile && (
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => void toggleFollow()}
                    disabled={followBusyId === viewedProfile.userId}
                    className="btn-primary text-sm disabled:opacity-60"
                  >
                    {followBusyId === viewedProfile.userId
                      ? "Updating..."
                      : viewedProfile.isFollowing
                        ? "Following"
                        : "Follow"}
                  </button>
                  <Link
                    href={
                      isAuthenticated
                        ? `/experiences/messages?recipient=${encodeURIComponent(viewedProfile.userId)}`
                        : loginHref
                    }
                    className="btn-ghost inline-flex items-center justify-center gap-2 text-sm"
                  >
                    Message
                  </Link>
                </div>
              )}
            </GlassmorphicCard>

            <GlassmorphicCard variant="subtle" className="rounded-[30px] p-5">
              {isOwnProfile ? (
                <>
                  <p className="text-xs uppercase tracking-[0.24em] text-[#CCFF00]/75">
                    Profile settings
                  </p>
                  <form onSubmit={saveProfile} className="mt-5 space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <label className="space-y-2 text-sm text-white/60">
                        <span className="block">Username</span>
                        <input
                          value={profileForm.username}
                          onChange={event =>
                            setProfileForm(current => ({
                              ...current,
                              username: event.target.value,
                            }))
                          }
                          placeholder="unique_username"
                          className="glass-input w-full px-4 py-3 text-sm text-white placeholder-white/25"
                        />
                      </label>
                      <label className="space-y-2 text-sm text-white/60">
                        <span className="block">Nickname</span>
                        <input
                          value={profileForm.displayName}
                          onChange={event =>
                            setProfileForm(current => ({
                              ...current,
                              displayName: event.target.value,
                            }))
                          }
                          placeholder="How people will know you"
                          className="glass-input w-full px-4 py-3 text-sm text-white placeholder-white/25"
                        />
                      </label>
                    </div>

                    <label className="space-y-2 text-sm text-white/60">
                      <span className="block">Headline</span>
                      <input
                        value={profileForm.headline}
                        onChange={event =>
                          setProfileForm(current => ({
                            ...current,
                            headline: event.target.value,
                          }))
                        }
                        placeholder="Short public one-line intro"
                        className="glass-input w-full px-4 py-3 text-sm text-white placeholder-white/25"
                      />
                    </label>

                    <label className="space-y-2 text-sm text-white/60">
                      <span className="block">Bio</span>
                      <textarea
                        value={profileForm.bio}
                        onChange={event =>
                          setProfileForm(current => ({
                            ...current,
                            bio: event.target.value,
                          }))
                        }
                        placeholder="Tell people what you post about."
                        className="glass-input min-h-[120px] w-full px-4 py-3 text-sm text-white placeholder-white/25"
                      />
                    </label>

                    <label className="space-y-2 text-sm text-white/60">
                      <span className="block">Avatar</span>
                      <div className="rounded-[24px] border border-white/8 bg-black/20 p-4">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                          <ProfileAvatar
                            profile={{
                              avatar: profileForm.avatar || undefined,
                              displayName: avatarPreviewName,
                            }}
                            size="lg"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-white">
                              Upload with Cloudinary
                            </p>
                            <p className="mt-2 text-sm leading-6 text-white/50">
                              Pick a square or close-up image. Uploading stores
                              the file in Cloudinary first, then this profile
                              saves the secure image URL.
                            </p>
                          </div>
                        </div>

                        {profileForm.avatar && (
                          <div className="mt-4 overflow-hidden rounded-[22px] border border-white/8 bg-black/30">
                            <img
                              src={profileForm.avatar}
                              alt={`${avatarPreviewName} avatar preview`}
                              className="h-48 w-full object-cover"
                            />
                          </div>
                        )}

                        <div className="mt-4 flex flex-wrap gap-3">
                          <label className="btn-primary inline-flex cursor-pointer items-center justify-center gap-2 !px-4 !py-3 text-sm">
                            {avatarUploadBusy ? (
                              <LoaderCircle className="h-4 w-4 animate-spin" />
                            ) : (
                              <ImagePlus className="h-4 w-4" />
                            )}
                            {avatarUploadBusy
                              ? "Uploading..."
                              : profileForm.avatar
                                ? "Replace avatar"
                                : "Upload avatar"}
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleAvatarUpload}
                              disabled={avatarUploadBusy}
                              className="hidden"
                            />
                          </label>

                          <button
                            type="button"
                            onClick={() =>
                              setProfileForm(current => ({
                                ...current,
                                avatar: "",
                              }))
                            }
                            disabled={!profileForm.avatar || avatarUploadBusy}
                            className="btn-ghost inline-flex items-center justify-center gap-2 !px-4 !py-3 text-sm disabled:opacity-45"
                          >
                            <Trash2 className="h-4 w-4" />
                            Remove
                          </button>
                        </div>
                      </div>
                    </label>

                    <button
                      type="submit"
                      disabled={profileBusy || avatarUploadBusy}
                      className="btn-primary w-full disabled:opacity-60"
                    >
                      {profileBusy ? "Saving..." : "Save profile"}
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <p className="text-xs uppercase tracking-[0.24em] text-[#CCFF00]/75">
                    Public page
                  </p>
                  <p className="mt-4 text-sm leading-7 text-white/58">
                    This page is searchable by @{viewedProfile.username}.
                    Nicknames can match between members, but usernames stay
                    unique.
                  </p>
                  <Link
                    href="/experiences/people"
                    className="btn-ghost mt-5 inline-flex w-full items-center justify-center gap-2 text-sm"
                  >
                    Find more people
                  </Link>
                </>
              )}
            </GlassmorphicCard>
          </div>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
            <GlassmorphicCard variant="subtle" className="rounded-[30px] p-5">
              <p className="text-xs uppercase tracking-[0.24em] text-[#CCFF00]/75">
                {isOwnProfile ? "Your posts" : "Public posts"}
              </p>
              <div className="mt-5 space-y-4">
                {detail?.posts.length ? (
                  detail.posts.map(post => (
                    <div
                      key={post._id}
                      className="rounded-[24px] border border-white/8 bg-black/20 p-4"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.18em] text-white/35">
                        <span>{post.topic}</span>
                        <span>{post.mediaType}</span>
                        <span>{formatDateTime(post.createdAt)}</span>
                      </div>
                      <h3 className="mt-3 text-xl font-semibold text-white">
                        {post.title}
                      </h3>
                      <p className="mt-3 text-sm leading-7 text-white/58">
                        {post.content}
                      </p>
                      <PostMedia post={post} />
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-dashed border-white/10 bg-black/20 px-4 py-6 text-sm text-white/45">
                    No public posts yet.
                  </div>
                )}
              </div>
            </GlassmorphicCard>

            <div className="space-y-6">
              <GlassmorphicCard variant="subtle" className="rounded-[30px] p-5">
                <p className="text-xs uppercase tracking-[0.24em] text-[#CCFF00]/75">
                  Followers
                </p>
                <div className="mt-5 space-y-3">
                  {detail?.followers.length ? (
                    detail.followers.map(profile => (
                      <Link
                        key={profile.userId}
                        href={`/experiences/profile/${profile.username}`}
                        className="block rounded-2xl border border-white/8 bg-black/20 p-4"
                      >
                        <div className="flex items-center gap-3">
                          <ProfileAvatar profile={profile} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-white">
                              {profile.displayName}
                            </p>
                            <p className="mt-1 text-xs uppercase tracking-[0.18em] text-white/35">
                              @{profile.username}
                            </p>
                          </div>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <p className="text-sm text-white/45">No followers yet.</p>
                  )}
                </div>
              </GlassmorphicCard>

              <GlassmorphicCard variant="subtle" className="rounded-[30px] p-5">
                <p className="text-xs uppercase tracking-[0.24em] text-[#CCFF00]/75">
                  Following
                </p>
                <div className="mt-5 space-y-3">
                  {detail?.following.length ? (
                    detail.following.map(profile => (
                      <Link
                        key={profile.userId}
                        href={`/experiences/profile/${profile.username}`}
                        className="block rounded-2xl border border-white/8 bg-black/20 p-4"
                      >
                        <div className="flex items-center gap-3">
                          <ProfileAvatar profile={profile} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-white">
                              {profile.displayName}
                            </p>
                            <p className="mt-1 text-xs uppercase tracking-[0.18em] text-white/35">
                              @{profile.username}
                            </p>
                          </div>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <p className="text-sm text-white/45">
                      Not following anyone yet.
                    </p>
                  )}
                </div>
              </GlassmorphicCard>
            </div>
          </div>
        </>
      )}
    </ExperienceShell>
  );
}
