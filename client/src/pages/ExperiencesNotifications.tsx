import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Bell } from "lucide-react";

import api from "@/lib/api";
import { GlassmorphicCard } from "../components/GlassmorphicCard";
import {
  AuthPrompt,
  ExperienceShell,
  ProfileAvatar,
  formatDateTime,
  getErrorMessage,
} from "../components/experiences/ExperienceShell";
import { useAuth } from "@/contexts/AuthContext";
import type { CommunityNotification } from "@/lib/community";

type BannerState = { type: "error" | "success"; message: string } | null;

export default function ExperiencesNotifications() {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState<CommunityNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<BannerState>(null);
  const loginHref = `/login?redirect=${encodeURIComponent("/experiences/notifications")}`;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      setNotifications([]);
      return;
    }

    let mounted = true;
    setLoading(true);

    void api
      .get<{ notifications: CommunityNotification[] }>("/community/notifications", {
        params: { limit: 20 },
      })
      .then(response => {
        if (mounted) {
          setNotifications(response.data.notifications || []);
        }
      })
      .catch(error => {
        if (mounted) {
          setBanner({
            type: "error",
            message: getErrorMessage(error, "Failed to load notifications."),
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
  }, [isAuthenticated]);

  return (
    <ExperienceShell
      active="notifications"
      eyebrow="Notification center"
      title="Replies, follows, and direct messages now have their own inbox."
      description="This keeps the main feed lighter while still giving members a single place to catch everything that happened around their profile."
    >
      {banner && (
        <div className="rounded-[24px] border border-rose-400/20 bg-rose-400/10 px-5 py-4 text-sm text-rose-100">
          {banner.message}
        </div>
      )}

      {!isAuthenticated && (
        <AuthPrompt
          title="Notifications are tied to your account."
          description="Sign in to track who followed you, which post received a reply, and when someone sent a direct message."
          loginHref={loginHref}
        />
      )}

      {isAuthenticated && loading &&
        Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="glass-card h-32 animate-pulse rounded-[30px]" />
        ))}

      {isAuthenticated &&
        !loading &&
        notifications.map(notification => (
          <GlassmorphicCard
            key={notification._id}
            variant="subtle"
            className="rounded-[30px] p-5"
          >
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="flex items-start gap-4">
                {notification.actor ? (
                  <ProfileAvatar
                    profile={{
                      displayName: notification.actor.displayName,
                      avatar: notification.actor.avatar,
                    }}
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.04]">
                    <Bell className="h-5 w-5 text-[#CCFF00]" />
                  </div>
                )}

                <div>
                  <p className="text-sm uppercase tracking-[0.18em] text-white/35">
                    {notification.type}
                  </p>
                  <h3 className="mt-2 text-xl font-semibold text-white">
                    {notification.title}
                  </h3>
                  <p className="mt-2 text-sm leading-7 text-white/58">
                    {notification.body}
                  </p>
                  <p className="mt-3 text-xs uppercase tracking-[0.16em] text-white/35">
                    {formatDateTime(notification.createdAt)}
                  </p>
                </div>
              </div>

              <Link
                href={notification.href}
                className="btn-ghost inline-flex items-center justify-center gap-2 text-sm"
              >
                Open
              </Link>
            </div>
          </GlassmorphicCard>
        ))}

      {isAuthenticated && !loading && !notifications.length && (
        <GlassmorphicCard variant="subtle" className="rounded-[30px] p-8 text-center">
          <p className="text-lg font-semibold text-white">Nothing new yet.</p>
          <p className="mt-3 text-sm leading-7 text-white/55">
            Follows, replies, and direct messages will appear here.
          </p>
        </GlassmorphicCard>
      )}
    </ExperienceShell>
  );
}
