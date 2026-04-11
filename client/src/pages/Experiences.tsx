import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useLocation } from "wouter";
import {
  ArrowRight,
  AudioLines,
  Bell,
  Bookmark,
  CornerDownRight,
  Eye,
  Flag,
  Heart,
  ImageIcon,
  MessageCircle,
  MessageSquareShare,
  Quote,
  Repeat2,
  Search,
  Send,
  Settings2,
  ThumbsDown,
  UserRoundPlus,
  Video,
  Waves,
} from "lucide-react";
import api from "@/lib/api";
import { Footer } from "../components/Footer";
import { SiteHeader } from "../components/SiteHeader";
import {
  ProfileAvatar,
  formatRelativeDate,
} from "../components/experiences/ExperienceShell";
import { useAuth } from "@/contexts/AuthContext";
import type {
  CommunityComment,
  CommunityConversation,
  CommunityFeedScope,
  CommunityFeedSort,
  CommunityMediaType,
  CommunityOverview,
  CommunityPost,
  CommunityPostSummary,
  CommunityProfile,
} from "@/lib/community";

type BannerState = { type: "error" | "success"; message: string } | null;
type MediaPreview = {
  title: string;
  mediaType: CommunityMediaType;
  mediaUrl?: string;
  thumbnailUrl?: string;
};

const mediaOptions: Array<{
  value: CommunityMediaType;
  label: string;
  icon: typeof Waves;
}> = [
  { value: "thread", label: "Thread", icon: Waves },
  { value: "image", label: "Image", icon: ImageIcon },
  { value: "video", label: "Video", icon: Video },
  { value: "audio", label: "Audio", icon: AudioLines },
];

const sortOptions: Array<{
  value: CommunityFeedSort;
  label: string;
  note: string;
}> = [
  { value: "latest", label: "Latest", note: "Newest threads first" },
  { value: "top", label: "Top", note: "Most-loved posts and media" },
  {
    value: "controversial",
    label: "Controversial",
    note: "Heated threads with split reactions",
  },
  { value: "saved", label: "Saved", note: "Your bookmarked discussions" },
];

function formatRole(role: string) {
  return role === "trainer" ? "Coach" : role === "admin" ? "Admin" : "Member";
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatCompactNumber(value: number) {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function truncateCopy(value: string, limit = 220) {
  if (value.length <= limit) {
    return value;
  }

  return `${value.slice(0, limit).trim()}...`;
}

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null) {
    const axiosError = error as {
      message?: string;
      config?: { url?: string };
      response?: { status?: number; data?: { error?: { message?: string } } };
    };

    if (
      axiosError.response?.status === 404 &&
      axiosError.config?.url?.includes("/community/threads")
    ) {
      return "The running backend is missing the latest community routes. Restart the API server so /api/v1/community/threads loads the new thread features.";
    }

    return (
      axiosError.response?.data?.error?.message ||
      axiosError.message ||
      fallback
    );
  }

  return fallback;
}

function toPostSummary(post: CommunityPost): CommunityPostSummary {
  return {
    _id: post._id,
    authorId: post.authorId,
    authorName: post.authorName,
    authorRole: post.authorRole,
    title: post.title,
    content: post.content,
    mediaType: post.mediaType,
    mediaUrl: post.mediaUrl,
    thumbnailUrl: post.thumbnailUrl,
    createdAt: post.createdAt,
  };
}

function scrollToComposer() {
  document
    .getElementById("community-composer")
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function PostMedia({ post }: { post: MediaPreview }) {
  if (!post.mediaUrl || post.mediaType === "thread") {
    return null;
  }

  if (post.mediaType === "image") {
    return (
      <div className="mt-4 overflow-hidden rounded-[24px] border border-white/8 bg-black/30">
        <img
          src={post.mediaUrl}
          alt={post.title}
          className="h-[18rem] w-full object-cover"
        />
      </div>
    );
  }

  if (post.mediaType === "video") {
    return (
      <div className="mt-4 overflow-hidden rounded-[24px] border border-white/8 bg-black/30">
        <video
          src={post.mediaUrl}
          poster={post.thumbnailUrl}
          controls
          className="h-[18rem] w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-[24px] border border-white/8 bg-black/30 p-4">
      {post.thumbnailUrl && (
        <img
          src={post.thumbnailUrl}
          alt={post.title}
          className="mb-4 h-44 w-full rounded-[18px] object-cover"
        />
      )}
      <audio src={post.mediaUrl} controls className="w-full" />
    </div>
  );
}

function ThreadReferenceCard({
  label,
  post,
}: {
  label: string;
  post: CommunityPostSummary;
}) {
  return (
    <div className="mt-4 rounded-[24px] border border-cyan-400/15 bg-cyan-400/[0.06] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-[0.2em] text-cyan-200/85">
          {label}
        </p>
        <span className="rounded-full border border-white/10 bg-black/20 px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-white/55">
          {post.mediaType}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.18em] text-white/40">
        <span>{post.authorName}</span>
        <span>{formatRole(post.authorRole)}</span>
        <span>{formatDateTime(post.createdAt)}</span>
      </div>
      <h4 className="mt-3 font-[Space_Grotesk] text-lg font-bold text-white">
        {post.title}
      </h4>
      <p className="mt-2 text-sm leading-7 text-white/60">
        {truncateCopy(post.content, 180)}
      </p>
      <PostMedia post={post} />
    </div>
  );
}

type CommentThreadProps = {
  comment: CommunityComment;
  postId: string;
  isAuthenticated: boolean;
  activeReplyId: string;
  replyBusyId: string;
  replyDrafts: Record<string, string>;
  onOpenReply: (commentId: string) => void;
  onCloseReply: () => void;
  onReplyDraftChange: (commentId: string, value: string) => void;
  onSubmitReply: (postId: string, commentId: string) => void;
  onMessageAuthor: (authorId: string) => void;
};

function CommentThread({
  comment,
  postId,
  isAuthenticated,
  activeReplyId,
  replyBusyId,
  replyDrafts,
  onOpenReply,
  onCloseReply,
  onReplyDraftChange,
  onSubmitReply,
  onMessageAuthor,
}: CommentThreadProps) {
  const replyOpen = activeReplyId === comment._id;

  return (
    <div
      style={{ marginLeft: `${Math.min(comment.depth, 3) * 18}px` }}
      className="space-y-3"
    >
      <div className="rounded-2xl border border-white/8 bg-black/20 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-white">
              {comment.authorName}
              <span className="ml-2 text-xs uppercase tracking-[0.18em] text-white/35">
                {formatRole(comment.authorRole)}
              </span>
            </p>
            <p className="mt-1 text-xs uppercase tracking-[0.16em] text-white/30">
              {formatDateTime(comment.createdAt)}
            </p>
          </div>
          {!!comment.depth && (
            <span className="inline-flex items-center gap-2 rounded-full border border-white/8 bg-white/[0.03] px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-white/45">
              <CornerDownRight className="h-3.5 w-3.5" />
              Reply level {comment.depth}
            </span>
          )}
        </div>

        <p className="mt-3 text-sm leading-7 text-white/60">
          {comment.content}
        </p>

        <div className="mt-4 flex flex-wrap gap-3 text-xs uppercase tracking-[0.18em]">
          <button
            type="button"
            onClick={() =>
              replyOpen ? onCloseReply() : onOpenReply(comment._id)
            }
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-white/65"
          >
            <MessageCircle className="h-3.5 w-3.5 text-cyan-300" />
            Reply
          </button>
          <button
            type="button"
            onClick={() => onMessageAuthor(comment.authorId)}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-white/65"
          >
            <Send className="h-3.5 w-3.5 text-[#CCFF00]" />
            Message
          </button>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-white/45">
            {comment.replyCount} replies
          </span>
        </div>

        {replyOpen && (
          <div className="mt-4 flex gap-3">
            <textarea
              value={replyDrafts[comment._id] || ""}
              onChange={event =>
                onReplyDraftChange(comment._id, event.target.value)
              }
              placeholder={
                isAuthenticated ? "Write a nested reply..." : "Sign in to reply"
              }
              className="glass-input min-h-[88px] flex-1 px-4 py-3 text-sm text-white placeholder-white/25"
            />
            <button
              type="button"
              onClick={() => onSubmitReply(postId, comment._id)}
              disabled={replyBusyId === comment._id}
              className="btn-primary self-end !px-5 !py-3 text-sm disabled:opacity-60"
            >
              {replyBusyId === comment._id ? "Replying..." : "Reply"}
            </button>
          </div>
        )}
      </div>

      {!!comment.replies.length && (
        <div className="space-y-3">
          {comment.replies.map(reply => (
            <CommentThread
              key={reply._id}
              comment={reply}
              postId={postId}
              isAuthenticated={isAuthenticated}
              activeReplyId={activeReplyId}
              replyBusyId={replyBusyId}
              replyDrafts={replyDrafts}
              onOpenReply={onOpenReply}
              onCloseReply={onCloseReply}
              onReplyDraftChange={onReplyDraftChange}
              onSubmitReply={onSubmitReply}
              onMessageAuthor={onMessageAuthor}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function Experiences() {
  const { isAuthenticated, user } = useAuth();
  const [location, setLocation] = useLocation();
  const trackedViewsRef = useRef(new Set<string>());
  const [overview, setOverview] = useState<CommunityOverview | null>(null);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [people, setPeople] = useState<CommunityProfile[]>([]);
  const [conversations, setConversations] = useState<CommunityConversation[]>(
    []
  );
  const [activeScope, setActiveScope] =
    useState<CommunityFeedScope>("discover");
  const [activeSort, setActiveSort] = useState<CommunityFeedSort>("latest");
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<BannerState>(null);
  const [postBusy, setPostBusy] = useState(false);
  const [reactionBusyId, setReactionBusyId] = useState("");
  const [commentBusyId, setCommentBusyId] = useState("");
  const [replyBusyId, setReplyBusyId] = useState("");
  const [bookmarkBusyId, setBookmarkBusyId] = useState("");
  const [repostBusyId, setRepostBusyId] = useState("");
  const [followBusyId, setFollowBusyId] = useState("");
  const [reportBusyId, setReportBusyId] = useState("");
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>(
    {}
  );
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [reportDrafts, setReportDrafts] = useState<Record<string, string>>({});
  const [reportingPostId, setReportingPostId] = useState("");
  const [activeReplyId, setActiveReplyId] = useState("");
  const [quoteTarget, setQuoteTarget] = useState<CommunityPostSummary | null>(
    null
  );
  const [postForm, setPostForm] = useState({
    title: "",
    content: "",
    topic: "general",
    tags: "",
    mediaType: "thread" as CommunityMediaType,
    mediaUrl: "",
    thumbnailUrl: "",
  });

  const loginHref = `/login?redirect=${encodeURIComponent(location || "/experiences")}`;

  const allProfiles = useMemo(() => {
    const profileMap = new Map<string, CommunityProfile>();

    for (const profile of overview?.suggestedProfiles || []) {
      profileMap.set(profile.userId, profile);
    }
    for (const profile of people) {
      profileMap.set(profile.userId, profile);
    }
    for (const conversation of conversations) {
      profileMap.set(conversation.participant.userId, conversation.participant);
    }
    for (const post of posts) {
      if (!profileMap.has(post.authorId)) {
        profileMap.set(post.authorId, {
          userId: post.authorId,
          username: post.authorId.slice(0, 8).toLowerCase(),
          displayName: post.authorName,
          role: post.authorRole,
          headline: `${formatRole(post.authorRole)} active in community threads`,
          bio: `${post.authorName} is posting inside the FiTusion community.`,
          followerCount: 0,
          followingCount: 0,
          postCount: 0,
          isFollowing: false,
          isCurrentUser: user?.id === post.authorId,
          lastActiveAt: post.updatedAt,
        });
      }
    }

    return Array.from(profileMap.values()).filter(
      profile => !profile.isCurrentUser
    );
  }, [conversations, overview?.suggestedProfiles, people, posts, user?.id]);

  const profileById = useMemo(
    () => new Map(allProfiles.map(profile => [profile.userId, profile])),
    [allProfiles]
  );

  const resetComposer = useCallback(() => {
    setQuoteTarget(null);
    setPostForm({
      title: "",
      content: "",
      topic: "general",
      tags: "",
      mediaType: "thread",
      mediaUrl: "",
      thumbnailUrl: "",
    });
  }, []);

  const loadCommunity = useCallback(async () => {
    const scope = isAuthenticated ? activeScope : "discover";
    const sort = isAuthenticated
      ? activeSort
      : activeSort === "saved"
        ? "latest"
        : activeSort;
    setLoading(true);

    try {
      const messagesPromise = isAuthenticated
        ? api.get<{ conversations: CommunityConversation[] }>(
            "/community/threads/messages",
            {
              params: { limit: 10 },
            }
          )
        : Promise.resolve(null);

      const [overviewRes, postsRes, peopleRes, messagesRes] = await Promise.all(
        [
          api.get<{ overview: CommunityOverview }>("/community/threads/overview"),
          api.get<{ posts: CommunityPost[] }>("/community/threads/posts", {
            params: { limit: 12, scope, sort },
          }),
          api.get<{ people: CommunityProfile[] }>("/community/threads/people", {
            params: { limit: 8 },
          }),
          messagesPromise,
        ]
      );

      setOverview(overviewRes.data.overview);
      setPosts(postsRes.data.posts || []);
      setPeople(peopleRes.data.people || []);
      setConversations(messagesRes?.data?.conversations || []);
    } catch (error) {
      // If the new `/community/threads` endpoints are missing on the running
      // backend, attempt a one-time graceful fallback to the older
      // `/community` endpoints so the UI continues to work while the API is
      // being updated. Only show an error if the fallback also fails.
      const axiosError = error as any;

      if (
        axiosError?.response?.status === 404 &&
        axiosError?.config?.url?.includes("/community/threads")
      ) {
        try {
          const messagesPromiseLegacy = isAuthenticated
            ? api.get<{ conversations: CommunityConversation[] }>(
                "/community/messages",
                { params: { limit: 10 } }
              )
            : Promise.resolve(null);

          const [overviewResL, postsResL, peopleResL, messagesResL] =
            await Promise.all([
              api.get<{ overview: CommunityOverview }>(
                "/community/overview"
              ),
              api.get<{ posts: CommunityPost[] }>("/community/posts", {
                params: { limit: 12, scope, sort },
              }),
              api.get<{ people: CommunityProfile[] }>("/community/people", {
                params: { limit: 8 },
              }),
              messagesPromiseLegacy,
            ]);

          setOverview(overviewResL.data.overview);
          setPosts(postsResL.data.posts || []);
          setPeople(peopleResL.data.people || []);
          setConversations(messagesResL?.data?.conversations || []);

          // Clear any prior banner and exit — legacy endpoints worked.
          setBanner(null);
          return;
        } catch (fallbackErr) {
          // If fallback failed, fall through and show the original error.
        }
      }

      setBanner({
        type: "error",
        message: getErrorMessage(error, "The community hub could not be loaded."),
      });
    } finally {
      setLoading(false);
    }
  }, [activeScope, activeSort, isAuthenticated]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [location]);

  useEffect(() => {
    if (!isAuthenticated && activeScope === "following") {
      setActiveScope("discover");
      return;
    }

    if (!isAuthenticated && activeSort === "saved") {
      setActiveSort("latest");
      return;
    }

    void loadCommunity();
  }, [activeScope, activeSort, isAuthenticated, loadCommunity]);

  useEffect(() => {
    for (const post of posts) {
      if (trackedViewsRef.current.has(post._id)) {
        continue;
      }

      trackedViewsRef.current.add(post._id);
      void api
        .post<{ post: CommunityPost }>(`/community/threads/posts/${post._id}/view`)
        .then(response => {
          if (!response.data?.post) {
            return;
          }

          setPosts(current =>
            current.map(entry =>
              entry._id === post._id ? response.data.post : entry
            )
          );
        })
        .catch(() => {
          trackedViewsRef.current.delete(post._id);
        });
    }
  }, [posts]);

  const openMessage = (profileId: string) => {
    if (!isAuthenticated) {
      setBanner({ type: "error", message: "Sign in to message people." });
      return;
    }

    setLocation(
      `/experiences/messages?recipient=${encodeURIComponent(profileId)}`
    );
  };

  const startQuote = (post: CommunityPost) => {
    if (!isAuthenticated) {
      setBanner({ type: "error", message: "Sign in to quote a thread." });
      return;
    }

    setQuoteTarget(toPostSummary(post));
    setBanner({
      type: "success",
      message:
        "Quote mode is ready. Add your take and publish from the composer.",
    });
    scrollToComposer();
  };

  const submitPost = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isAuthenticated) {
      setBanner({ type: "error", message: "Sign in to create a post." });
      return;
    }

    setPostBusy(true);
    setBanner(null);
    try {
      await api.post("/community/threads/posts", {
        ...postForm,
        postType: quoteTarget ? "quote" : "post",
        quoteTargetPostId: quoteTarget?._id,
      });
      resetComposer();
      setBanner({
        type: "success",
        message: quoteTarget
          ? "Your quote thread is now live."
          : "Your post is now live.",
      });
      await loadCommunity();
    } catch (error) {
      setBanner({
        type: "error",
        message: getErrorMessage(error, "Could not create the post."),
      });
    } finally {
      setPostBusy(false);
    }
  };

  const reactToPost = async (postId: string, reaction: "like" | "dislike") => {
    if (!isAuthenticated) {
      setBanner({ type: "error", message: "Sign in to react to posts." });
      return;
    }

    setReactionBusyId(postId);
    try {
      await api.post(`/community/threads/posts/${postId}/reaction`, { reaction });
      await loadCommunity();
    } catch (error) {
      setBanner({
        type: "error",
        message: getErrorMessage(error, "Could not update the reaction."),
      });
    } finally {
      setReactionBusyId("");
    }
  };

  const submitComment = async (postId: string) => {
    const content = (commentDrafts[postId] || "").trim();
    if (!isAuthenticated) {
      setBanner({ type: "error", message: "Sign in to comment on posts." });
      return;
    }

    if (!content) {
      setBanner({
        type: "error",
        message: "Write a comment before posting it.",
      });
      return;
    }

    setCommentBusyId(postId);
    try {
      await api.post(`/community/threads/posts/${postId}/comments`, { content });
      setCommentDrafts(current => ({ ...current, [postId]: "" }));
      await loadCommunity();
    } catch (error) {
      setBanner({
        type: "error",
        message: getErrorMessage(error, "Could not add the comment."),
      });
    } finally {
      setCommentBusyId("");
    }
  };

  const submitReply = async (postId: string, commentId: string) => {
    const content = (replyDrafts[commentId] || "").trim();
    if (!isAuthenticated) {
      setBanner({ type: "error", message: "Sign in to reply in threads." });
      return;
    }

    if (!content) {
      setBanner({
        type: "error",
        message: "Write a reply before posting it.",
      });
      return;
    }

    setReplyBusyId(commentId);
    try {
      await api.post(`/community/threads/posts/${postId}/replies/${commentId}`, {
        content,
      });
      setReplyDrafts(current => ({ ...current, [commentId]: "" }));
      setActiveReplyId("");
      await loadCommunity();
    } catch (error) {
      setBanner({
        type: "error",
        message: getErrorMessage(error, "Could not add the reply."),
      });
    } finally {
      setReplyBusyId("");
    }
  };

  const toggleBookmark = async (postId: string) => {
    if (!isAuthenticated) {
      setBanner({ type: "error", message: "Sign in to save posts." });
      return;
    }

    setBookmarkBusyId(postId);
    try {
      await api.post(`/community/threads/posts/${postId}/bookmark`);
      await loadCommunity();
    } catch (error) {
      setBanner({
        type: "error",
        message: getErrorMessage(error, "Could not update the saved state."),
      });
    } finally {
      setBookmarkBusyId("");
    }
  };

  const toggleRepost = async (postId: string) => {
    if (!isAuthenticated) {
      setBanner({ type: "error", message: "Sign in to repost threads." });
      return;
    }

    setRepostBusyId(postId);
    try {
      await api.post(`/community/threads/posts/${postId}/repost`);
      await loadCommunity();
    } catch (error) {
      setBanner({
        type: "error",
        message: getErrorMessage(error, "Could not update the repost."),
      });
    } finally {
      setRepostBusyId("");
    }
  };

  const submitReport = async (postId: string) => {
    const reason = (reportDrafts[postId] || "").trim();
    if (!isAuthenticated) {
      setBanner({ type: "error", message: "Sign in to report posts." });
      return;
    }

    if (!reason) {
      setBanner({
        type: "error",
        message: "Add a short reason for the report.",
      });
      return;
    }

    setReportBusyId(postId);
    try {
      await api.post(`/community/threads/posts/${postId}/report`, { reason });
      setReportDrafts(current => ({ ...current, [postId]: "" }));
      setReportingPostId("");
      setBanner({ type: "success", message: "The report has been submitted." });
      await loadCommunity();
    } catch (error) {
      setBanner({
        type: "error",
        message: getErrorMessage(error, "Could not submit the report."),
      });
    } finally {
      setReportBusyId("");
    }
  };

  const toggleFollow = async (profileId: string) => {
    if (!isAuthenticated) {
      setBanner({ type: "error", message: "Sign in to follow people." });
      return;
    }

    setFollowBusyId(profileId);
    try {
      await api.post(`/community/threads/users/${profileId}/follow`);
      await loadCommunity();
    } catch (error) {
      setBanner({
        type: "error",
        message: getErrorMessage(error, "Could not update the follow state."),
      });
    } finally {
      setFollowBusyId("");
    }
  };

  const peoplePreview = (
    people.length ? people : overview?.suggestedProfiles || []
  ).slice(0, 3);
  const recentConversations = conversations.slice(0, 3);

  return (
    <div className="min-h-screen bg-[#050505]">
      <div className="noise-overlay" />
      <SiteHeader />

      <main>
        <section className="relative overflow-hidden pb-14 pt-32">
          <div className="pointer-events-none absolute left-[-8rem] top-10 h-[22rem] w-[22rem] rounded-full bg-cyan-500/[0.08] blur-[110px]" />
          <div className="pointer-events-none absolute right-[-8rem] top-16 h-[24rem] w-[24rem] rounded-full bg-[#CCFF00]/[0.08] blur-[110px]" />
          <div className="container relative z-10 grid gap-8 xl:grid-cols-[1fr_0.95fr] xl:items-center">
            <div>
              <span className="pill pill-lime mb-4 inline-flex">
                Experiences Feed
              </span>
              <h1 className="section-heading mb-5 text-white">
                The feed now stays focused while
                <span className="gradient-text">
                  {" "}
                  people, messages, notifications,
                </span>
                and profiles each live on their own page.
              </h1>
              <p className="section-subheading max-w-2xl">
                Use this route for publishing, reacting, saving, reposting, and
                replying. Everything that made the old page feel congested now
                has its own dedicated space in the Experiences section.
              </p>

              <div className="mt-7 flex flex-col gap-4 sm:flex-row">
                {isAuthenticated ? (
                  <>
                    <a
                      href="#community-workspace"
                      className="btn-primary inline-flex items-center justify-center gap-2 text-sm"
                    >
                      Open the feed
                      <ArrowRight className="h-4 w-4" />
                    </a>
                    <Link
                      href="/"
                      className="btn-ghost inline-flex items-center justify-center gap-2 text-sm"
                    >
                      Back to home
                      <Waves className="h-4 w-4" />
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      href={loginHref}
                      className="btn-primary inline-flex items-center justify-center gap-2 text-sm"
                    >
                      Sign in to join
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/register"
                      className="btn-ghost inline-flex items-center justify-center gap-2 text-sm"
                    >
                      Create account
                      <UserRoundPlus className="h-4 w-4" />
                    </Link>
                  </>
                )}
              </div>
            </div>

            <div className="rounded-[32px] border border-white/8 bg-black/30 p-6 shadow-[0_40px_120px_rgba(0,0,0,0.38)] backdrop-blur-xl">
              <div className="grid gap-3 sm:grid-cols-2">
                {loading
                  ? Array.from({ length: 4 }).map((_, index) => (
                      <div
                        key={index}
                        className="glass-card h-24 animate-pulse"
                      />
                    ))
                  : [
                      [
                        "Threads",
                        overview?.stats.posts || 0,
                        `${overview?.stats.comments || 0} replies`,
                      ],
                      [
                        "Media",
                        overview?.stats.mediaPosts || 0,
                        "image, video, audio",
                      ],
                      [
                        "Saved",
                        overview?.stats.bookmarks || 0,
                        `${overview?.stats.reposts || 0} reposts`,
                      ],
                      [
                        "Network",
                        overview?.stats.follows || 0,
                        `${overview?.stats.directMessages || 0} DMs`,
                      ],
                    ].map(([label, value, note]) => (
                      <div
                        key={String(label)}
                        className="rounded-2xl border border-white/8 bg-white/[0.03] p-4"
                      >
                        <p className="text-xs uppercase tracking-[0.2em] text-white/35">
                          {label}
                        </p>
                        <p className="mt-3 font-[Space_Grotesk] text-3xl font-bold text-white">
                          {value}
                        </p>
                        <p className="mt-2 text-sm text-white/45">{note}</p>
                      </div>
                    ))}
              </div>

              {!!overview?.trendingTags.length && (
                <div className="mt-5 rounded-[26px] border border-[#CCFF00]/20 bg-[#CCFF00]/10 p-5">
                  <p className="text-xs uppercase tracking-[0.2em] text-[#CCFF00]">
                    Trending tags
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {overview.trendingTags.map(tag => (
                      <span
                        key={tag}
                        className="rounded-full border border-white/10 bg-black/25 px-3 py-1 text-xs text-white/80"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {banner && (
          <section className="container pb-6">
            <div
              className={`rounded-2xl px-4 py-3 text-sm ${
                banner.type === "error"
                  ? "border border-red-500/20 bg-red-500/10 text-red-200"
                  : "border border-emerald-500/20 bg-emerald-500/10 text-emerald-100"
              }`}
            >
              {banner.message}
            </div>
          </section>
        )}

        <section id="community-workspace" className="container pb-20">
          <div className="grid gap-8 xl:grid-cols-[15.5rem_minmax(0,1fr)_18.5rem]">
            <aside className="space-y-4 xl:sticky xl:top-32 xl:self-start">
              <section className="rounded-[28px] border border-white/8 bg-white/[0.035] p-5">
                <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/70">
                  Feed sidebar
                </p>
                <h2 className="mt-2 font-[Space_Grotesk] text-2xl font-bold text-white">
                  Switch lanes fast
                </h2>
                <p className="mt-3 text-sm leading-7 text-white/52">
                  Keep the feed in the middle and jump to people, notifications,
                  messages, and profile from here instead of crowding the post
                  stream.
                </p>
              </section>

              <Link
                href="/experiences/people"
                className="flex items-center gap-3 rounded-[24px] border border-white/8 bg-white/[0.03] p-4 transition hover:border-[#CCFF00]/20 hover:bg-white/[0.05]"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-black/20">
                  <Search className="h-4 w-4 text-[#CCFF00]" />
                </div>
                <div>
                  <p className="font-semibold text-white">People</p>
                  <p className="mt-1 text-xs leading-5 text-white/45">
                    Search usernames and open public pages.
                  </p>
                </div>
              </Link>

              <Link
                href="/experiences/notifications"
                className="flex items-center gap-3 rounded-[24px] border border-white/8 bg-white/[0.03] p-4 transition hover:border-[#CCFF00]/20 hover:bg-white/[0.05]"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-black/20">
                  <Bell className="h-4 w-4 text-[#CCFF00]" />
                </div>
                <div>
                  <p className="font-semibold text-white">Notifications</p>
                  <p className="mt-1 text-xs leading-5 text-white/45">
                    Replies, follows, and inbox activity.
                  </p>
                </div>
              </Link>

              <Link
                href="/experiences/messages"
                className="flex items-center gap-3 rounded-[24px] border border-white/8 bg-white/[0.03] p-4 transition hover:border-[#CCFF00]/20 hover:bg-white/[0.05]"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-black/20">
                  <Send className="h-4 w-4 text-[#CCFF00]" />
                </div>
                <div>
                  <p className="font-semibold text-white">Messages</p>
                  <p className="mt-1 text-xs leading-5 text-white/45">
                    Keep private conversations off the feed.
                  </p>
                </div>
              </Link>

              <Link
                href="/experiences/profile"
                className="flex items-center gap-3 rounded-[24px] border border-white/8 bg-white/[0.03] p-4 transition hover:border-[#CCFF00]/20 hover:bg-white/[0.05]"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-black/20">
                  <Settings2 className="h-4 w-4 text-[#CCFF00]" />
                </div>
                <div>
                  <p className="font-semibold text-white">Profile</p>
                  <p className="mt-1 text-xs leading-5 text-white/45">
                    Username, avatar, and public identity.
                  </p>
                </div>
              </Link>
            </aside>
            <div className="space-y-6 xl:sticky xl:top-32 xl:self-start">
              <form
                id="community-composer"
                onSubmit={submitPost}
                className="rounded-[30px] border border-white/8 bg-white/[0.035] p-5"
              >
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm uppercase tracking-[0.22em] text-[#CCFF00]/75">
                      Publish
                    </p>
                    <h2 className="mt-2 font-[Space_Grotesk] text-2xl font-bold text-white">
                      Create a thread, media post, or quote thread
                    </h2>
                  </div>
                  <MessageSquareShare className="h-5 w-5 text-[#CCFF00]" />
                </div>

                <div className="mb-4 grid gap-3 rounded-[24px] border border-white/8 bg-black/20 p-4 md:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setQuoteTarget(null)}
                    className={`rounded-2xl border px-4 py-3 text-left ${
                      !quoteTarget
                        ? "border-[#CCFF00]/20 bg-[#CCFF00]/10"
                        : "border-white/8 bg-white/[0.03]"
                    }`}
                  >
                    <p className="text-sm font-semibold text-white">
                      Standard post
                    </p>
                    <p className="mt-1 text-sm text-white/50">
                      Share a new thread, clip, image, or audio link.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (quoteTarget) {
                        scrollToComposer();
                        return;
                      }

                      setBanner({
                        type: "error",
                        message:
                          "Pick Quote on any post below to attach it to your composer.",
                      });
                    }}
                    className={`rounded-2xl border px-4 py-3 text-left ${
                      quoteTarget
                        ? "border-cyan-400/20 bg-cyan-400/[0.08]"
                        : "border-white/8 bg-white/[0.03]"
                    }`}
                  >
                    <p className="text-sm font-semibold text-white">
                      Quote post
                    </p>
                    <p className="mt-1 text-sm text-white/50">
                      Add your take above an existing thread.
                    </p>
                  </button>
                </div>

                {quoteTarget && (
                  <div className="mb-4 rounded-[24px] border border-cyan-400/15 bg-cyan-400/[0.06] p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs uppercase tracking-[0.2em] text-cyan-200/85">
                          Quote target
                        </p>
                        <h3 className="mt-2 font-[Space_Grotesk] text-lg font-bold text-white">
                          {quoteTarget.title}
                        </h3>
                        <p className="mt-2 text-sm text-white/55">
                          {quoteTarget.authorName} /{" "}
                          {formatRole(quoteTarget.authorRole)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setQuoteTarget(null)}
                        className="rounded-full border border-white/10 bg-black/20 px-4 py-2 text-xs uppercase tracking-[0.18em] text-white/60"
                      >
                        Remove quote
                      </button>
                    </div>
                    <p className="mt-3 text-sm leading-7 text-white/60">
                      {truncateCopy(quoteTarget.content, 160)}
                    </p>
                  </div>
                )}

                <div className="mb-4 flex flex-wrap gap-3">
                  {mediaOptions.map(option => {
                    const Icon = option.icon;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() =>
                          setPostForm(current => ({
                            ...current,
                            mediaType: option.value,
                            mediaUrl:
                              option.value === "thread" ? "" : current.mediaUrl,
                            thumbnailUrl:
                              option.value === "thread"
                                ? ""
                                : current.thumbnailUrl,
                          }))
                        }
                        className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm ${
                          postForm.mediaType === option.value
                            ? "border border-[#CCFF00]/20 bg-[#CCFF00]/10 text-[#CCFF00]"
                            : "border border-white/10 bg-white/[0.03] text-white/65"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {option.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid gap-3">
                  <input
                    value={postForm.title}
                    onChange={event =>
                      setPostForm(current => ({
                        ...current,
                        title: event.target.value,
                      }))
                    }
                    placeholder={
                      quoteTarget ? "Quote post headline" : "Thread title"
                    }
                    className="glass-input px-4 py-3 text-sm text-white placeholder-white/25"
                  />
                  <textarea
                    value={postForm.content}
                    onChange={event =>
                      setPostForm(current => ({
                        ...current,
                        content: event.target.value,
                      }))
                    }
                    placeholder={
                      quoteTarget
                        ? "What is your take on this thread?"
                        : "Share the update, question, clip context, or audio note..."
                    }
                    className="glass-input min-h-[130px] px-4 py-3 text-sm text-white placeholder-white/25"
                  />
                  <div className="grid gap-3 md:grid-cols-2">
                    <input
                      value={postForm.topic}
                      onChange={event =>
                        setPostForm(current => ({
                          ...current,
                          topic: event.target.value,
                        }))
                      }
                      placeholder="Topic"
                      className="glass-input px-4 py-3 text-sm text-white placeholder-white/25"
                    />
                    <input
                      value={postForm.tags}
                      onChange={event =>
                        setPostForm(current => ({
                          ...current,
                          tags: event.target.value,
                        }))
                      }
                      placeholder="Tags"
                      className="glass-input px-4 py-3 text-sm text-white placeholder-white/25"
                    />
                  </div>
                  {postForm.mediaType !== "thread" && (
                    <div className="grid gap-3 md:grid-cols-2">
                      <input
                        value={postForm.mediaUrl}
                        onChange={event =>
                          setPostForm(current => ({
                            ...current,
                            mediaUrl: event.target.value,
                          }))
                        }
                        placeholder="Media URL"
                        className="glass-input px-4 py-3 text-sm text-white placeholder-white/25"
                      />
                      <input
                        value={postForm.thumbnailUrl}
                        onChange={event =>
                          setPostForm(current => ({
                            ...current,
                            thumbnailUrl: event.target.value,
                          }))
                        }
                        placeholder="Optional thumbnail URL"
                        className="glass-input px-4 py-3 text-sm text-white placeholder-white/25"
                      />
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-col gap-3 md:flex-row">
                  <button
                    type="submit"
                    disabled={postBusy}
                    className="btn-primary flex-1 disabled:opacity-60"
                  >
                    {postBusy
                      ? "Publishing..."
                      : quoteTarget
                        ? "Publish quote thread"
                        : "Share post"}
                  </button>
                  <button
                    type="button"
                    onClick={resetComposer}
                    className="btn-ghost flex-1"
                  >
                    Reset composer
                  </button>
                </div>
              </form>

              <section className="rounded-[28px] border border-white/8 bg-white/[0.035] p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/70">
                      Feed controls
                    </p>
                    <h2 className="mt-2 font-[Space_Grotesk] text-2xl font-bold text-white">
                      Explore threads your way
                    </h2>
                  </div>
                  <div className="rounded-full border border-white/8 bg-black/20 px-4 py-2 text-xs uppercase tracking-[0.18em] text-white/40">
                    {activeScope === "following"
                      ? "Following feed"
                      : "Discover feed"}{" "}
                    /{" "}
                    {
                      sortOptions.find(option => option.value === activeSort)
                        ?.label
                    }
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  {(["discover", "following"] as CommunityFeedScope[]).map(
                    scope => (
                      <button
                        key={scope}
                        type="button"
                        onClick={() => setActiveScope(scope)}
                        disabled={scope === "following" && !isAuthenticated}
                        className={`rounded-full px-4 py-2 text-sm ${
                          activeScope === scope
                            ? "border border-[#CCFF00]/20 bg-[#CCFF00]/10 text-[#CCFF00]"
                            : "border border-white/10 bg-white/[0.03] text-white/65"
                        } disabled:cursor-not-allowed disabled:opacity-45`}
                      >
                        {scope === "discover"
                          ? "Discover feed"
                          : "Following feed"}
                      </button>
                    )
                  )}
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                  {sortOptions.map(option => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setActiveSort(option.value)}
                      disabled={option.value === "saved" && !isAuthenticated}
                      className={`rounded-2xl border px-4 py-3 text-left transition ${
                        activeSort === option.value
                          ? "border-cyan-400/20 bg-cyan-400/[0.08]"
                          : "border-white/8 bg-black/20"
                      } disabled:cursor-not-allowed disabled:opacity-45`}
                    >
                      <p className="text-sm font-semibold text-white">
                        {option.label}
                      </p>
                      <p className="mt-1 text-sm text-white/50">
                        {option.note}
                      </p>
                    </button>
                  ))}
                </div>
              </section>

              <div className="space-y-5">
                {loading
                  ? Array.from({ length: 3 }).map((_, index) => (
                      <div
                        key={index}
                        className="glass-card h-80 animate-pulse"
                      />
                    ))
                  : posts.map(post => {
                      const authorProfile = profileById.get(post.authorId);
                      const avatarProfile = {
                        avatar: authorProfile?.avatar,
                        displayName: post.authorName,
                      };

                      return (
                        <article
                          key={post._id}
                          className="rounded-[30px] border border-white/8 bg-[linear-gradient(180deg,rgba(15,17,20,0.98)_0%,rgba(8,10,12,0.98)_100%)] p-5 shadow-[0_18px_55px_rgba(0,0,0,0.24)]"
                        >
                          <div className="flex items-start gap-4">
                            <ProfileAvatar profile={avatarProfile} />

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => openMessage(post.authorId)}
                                    className="text-left text-sm font-semibold text-white"
                                  >
                                    {post.authorName}
                                  </button>
                                  <p
                                    className="mt-1 text-xs uppercase tracking-[0.18em] text-white/35"
                                    title={formatDateTime(post.createdAt)}
                                  >
                                    {formatRole(post.authorRole)} /{" "}
                                    {formatRelativeDate(post.createdAt)}
                                  </p>
                                </div>
                                <div className="flex flex-wrap items-center justify-end gap-2">
                                  <span className="pill pill-lime">
                                    {post.topic}
                                  </span>
                                  <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs uppercase tracking-[0.18em] text-white/55">
                                    {post.mediaType}
                                  </span>
                                  {post.postType !== "post" && (
                                    <span className="rounded-full border border-cyan-400/15 bg-cyan-400/[0.08] px-3 py-1 text-xs uppercase tracking-[0.18em] text-cyan-200">
                                      {post.postType === "quote"
                                        ? "Quote post"
                                        : "Repost"}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <h3 className="mt-4 font-[Space_Grotesk] text-2xl font-bold text-white">
                                {post.title}
                              </h3>
                            </div>
                          </div>

                          {!!post.content && (
                            <p className="mt-4 text-sm leading-7 text-white/55">
                              {post.content}
                            </p>
                          )}

                          {post.quoteTarget && (
                            <ThreadReferenceCard
                              label="Quoted thread"
                              post={post.quoteTarget}
                            />
                          )}

                          {post.repostTarget && (
                            <ThreadReferenceCard
                              label="Original reposted thread"
                              post={post.repostTarget}
                            />
                          )}

                          <PostMedia post={post} />

                          {!!post.tags.length && (
                            <div className="mt-4 flex flex-wrap gap-2">
                              {post.tags.map(tag => (
                                <span
                                  key={tag}
                                  className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-white/55"
                                >
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="mt-5 flex flex-wrap gap-3 border-t border-white/6 pt-4">
                            <button
                              type="button"
                              onClick={() => reactToPost(post._id, "like")}
                              disabled={reactionBusyId === post._id}
                              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm ${
                                post.viewerReaction === "like"
                                  ? "border border-[#CCFF00]/20 bg-[#CCFF00]/10 text-[#CCFF00]"
                                  : "border border-white/10 bg-white/[0.03] text-white/65"
                              }`}
                            >
                              <Heart className="h-4 w-4" />
                              {formatCompactNumber(post.likeCount)}
                            </button>
                            <button
                              type="button"
                              onClick={() => reactToPost(post._id, "dislike")}
                              disabled={reactionBusyId === post._id}
                              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm ${
                                post.viewerReaction === "dislike"
                                  ? "border border-red-500/20 bg-red-500/10 text-red-200"
                                  : "border border-white/10 bg-white/[0.03] text-white/65"
                              }`}
                            >
                              <ThumbsDown className="h-4 w-4" />
                              {formatCompactNumber(post.dislikeCount)}
                            </button>
                            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-white/65">
                              <MessageCircle className="h-4 w-4 text-cyan-300" />
                              {formatCompactNumber(post.commentCount)} replies
                            </span>
                            <button
                              type="button"
                              onClick={() => void toggleRepost(post._id)}
                              disabled={repostBusyId === post._id}
                              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm ${
                                post.viewerReposted
                                  ? "border border-cyan-400/20 bg-cyan-400/[0.08] text-cyan-200"
                                  : "border border-white/10 bg-white/[0.03] text-white/65"
                              }`}
                            >
                              <Repeat2 className="h-4 w-4" />
                              {formatCompactNumber(post.repostCount)}
                            </button>
                            <button
                              type="button"
                              onClick={() => void toggleBookmark(post._id)}
                              disabled={bookmarkBusyId === post._id}
                              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm ${
                                post.viewerBookmarked
                                  ? "border border-amber-400/20 bg-amber-400/10 text-amber-200"
                                  : "border border-white/10 bg-white/[0.03] text-white/65"
                              }`}
                            >
                              <Bookmark className="h-4 w-4" />
                              {formatCompactNumber(post.bookmarkCount)}
                            </button>
                            <button
                              type="button"
                              onClick={() => startQuote(post)}
                              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-white/65"
                            >
                              <Quote className="h-4 w-4 text-cyan-300" />
                              Quote
                            </button>
                            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-white/45">
                              <Eye className="h-4 w-4 text-white/45" />
                              {formatCompactNumber(post.viewCount)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setReportingPostId(current =>
                                  current === post._id ? "" : post._id
                                )
                              }
                              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-white/65"
                            >
                              <Flag className="h-4 w-4 text-amber-300" />
                              Report
                            </button>
                          </div>

                          <div className="mt-4 flex flex-wrap gap-3">
                            {authorProfile && !authorProfile.isCurrentUser && (
                              <button
                                type="button"
                                onClick={() => void toggleFollow(post.authorId)}
                                disabled={followBusyId === post.authorId}
                                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-white/65 disabled:opacity-60"
                              >
                                <UserRoundPlus className="h-4 w-4 text-[#CCFF00]" />
                                {followBusyId === post.authorId
                                  ? "Updating..."
                                  : authorProfile.isFollowing
                                    ? "Following"
                                    : "Follow author"}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openMessage(post.authorId)}
                              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-white/65"
                            >
                              <Send className="h-4 w-4 text-cyan-300" />
                              Message
                            </button>
                          </div>

                          <div className="mt-5 rounded-[24px] border border-white/8 bg-black/20 p-4">
                            <div className="flex items-center justify-between gap-3">
                              <p className="text-xs uppercase tracking-[0.2em] text-white/45">
                                Thread replies
                              </p>
                              <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-white/45">
                                {formatCompactNumber(post.commentCount)} total
                              </span>
                            </div>

                            <div className="mt-4 space-y-3">
                              {post.comments.map(comment => (
                                <CommentThread
                                  key={comment._id}
                                  comment={comment}
                                  postId={post._id}
                                  isAuthenticated={isAuthenticated}
                                  activeReplyId={activeReplyId}
                                  replyBusyId={replyBusyId}
                                  replyDrafts={replyDrafts}
                                  onOpenReply={setActiveReplyId}
                                  onCloseReply={() => setActiveReplyId("")}
                                  onReplyDraftChange={(commentId, value) =>
                                    setReplyDrafts(current => ({
                                      ...current,
                                      [commentId]: value,
                                    }))
                                  }
                                  onSubmitReply={(targetPostId, commentId) =>
                                    void submitReply(targetPostId, commentId)
                                  }
                                  onMessageAuthor={openMessage}
                                />
                              ))}

                              {!post.comments.length && (
                                <div className="rounded-2xl border border-dashed border-white/10 bg-black/20 px-4 py-5 text-sm text-white/45">
                                  No replies yet. Start the thread below.
                                </div>
                              )}
                            </div>

                            <div className="mt-4 flex gap-3">
                              <textarea
                                value={commentDrafts[post._id] || ""}
                                onChange={event =>
                                  setCommentDrafts(current => ({
                                    ...current,
                                    [post._id]: event.target.value,
                                  }))
                                }
                                placeholder={
                                  isAuthenticated
                                    ? "Add your reply to this thread..."
                                    : "Sign in to comment"
                                }
                                className="glass-input min-h-[84px] flex-1 px-4 py-3 text-sm text-white placeholder-white/25"
                              />
                              <button
                                type="button"
                                onClick={() => void submitComment(post._id)}
                                disabled={commentBusyId === post._id}
                                className="btn-primary self-end !px-5 !py-3 text-sm disabled:opacity-60"
                              >
                                {commentBusyId === post._id
                                  ? "Posting..."
                                  : "Reply"}
                              </button>
                            </div>
                          </div>

                          {reportingPostId === post._id && (
                            <div className="mt-4 rounded-[22px] border border-amber-400/15 bg-amber-400/5 p-4">
                              <textarea
                                value={reportDrafts[post._id] || ""}
                                onChange={event =>
                                  setReportDrafts(current => ({
                                    ...current,
                                    [post._id]: event.target.value,
                                  }))
                                }
                                placeholder="Why are you reporting this post?"
                                className="glass-input min-h-[92px] w-full px-4 py-3 text-sm text-white placeholder-white/25"
                              />
                              <div className="mt-3 flex justify-end">
                                <button
                                  type="button"
                                  onClick={() => void submitReport(post._id)}
                                  disabled={reportBusyId === post._id}
                                  className="btn-ghost !px-5 !py-3 text-sm disabled:opacity-60"
                                >
                                  {reportBusyId === post._id
                                    ? "Sending..."
                                    : "Submit report"}
                                </button>
                              </div>
                            </div>
                          )}
                        </article>
                      );
                    })}

                {!loading && !posts.length && (
                  <div className="rounded-[28px] border border-dashed border-white/10 bg-white/[0.025] p-8 text-center text-white/55">
                    {activeSort === "saved"
                      ? "You do not have any saved posts yet."
                      : activeScope === "following"
                        ? "Follow a few people to build your personalized feed."
                        : "No posts are live yet. Publish the first one above."}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-6">
              <section className="rounded-[28px] border border-white/8 bg-white/[0.035] p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/70">
                      Community pulse
                    </p>
                    <h2 className="mt-2 font-[Space_Grotesk] text-2xl font-bold text-white">
                      Follow graph + live tags
                    </h2>
                  </div>
                  <UserRoundPlus className="h-5 w-5 text-[#CCFF00]" />
                </div>
                <div className="mt-5 flex flex-wrap gap-2">
                  {(overview?.trendingTags || []).slice(0, 6).map(tag => (
                    <span
                      key={tag}
                      className="rounded-full border border-white/10 bg-black/20 px-3 py-1 text-xs text-white/65"
                    >
                      #{tag}
                    </span>
                  ))}
                  {!overview?.trendingTags.length && (
                    <p className="text-sm text-white/50">
                      Tags will appear as people post.
                    </p>
                  )}
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/8 bg-black/20 p-4">
                    <p className="text-xs uppercase tracking-[0.18em] text-white/35">
                      Active creators
                    </p>
                    <p className="mt-3 font-[Space_Grotesk] text-3xl font-bold text-white">
                      {overview?.stats.activeCreators || 0}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/8 bg-black/20 p-4">
                    <p className="text-xs uppercase tracking-[0.18em] text-white/35">
                      Media posts
                    </p>
                    <p className="mt-3 font-[Space_Grotesk] text-3xl font-bold text-white">
                      {overview?.stats.mediaPosts || 0}
                    </p>
                  </div>
                </div>
              </section>

              <section className="rounded-[28px] border border-white/8 bg-white/[0.035] p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/70">
                      Inbox preview
                    </p>
                    <h2 className="mt-2 font-[Space_Grotesk] text-2xl font-bold text-white">
                      Recent conversations
                    </h2>
                  </div>
                  <Send className="h-5 w-5 text-[#CCFF00]" />
                </div>

                <div className="mt-5 space-y-4">
                  {recentConversations.length ? (
                    recentConversations.map(conversation => (
                      <Link
                        key={conversation.participant.userId}
                        href={`/experiences/messages?recipient=${encodeURIComponent(
                          conversation.participant.userId
                        )}`}
                        className="block rounded-2xl border border-white/8 bg-black/20 p-4 transition hover:border-[#CCFF00]/20 hover:bg-white/[0.04]"
                      >
                        <div className="flex items-center gap-3">
                          <ProfileAvatar
                            profile={conversation.participant}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-[Space_Grotesk] text-lg font-semibold text-white">
                              {conversation.participant.displayName}
                            </p>
                            <p className="mt-1 truncate text-sm text-white/50">
                              {conversation.lastMessage?.content ||
                                "Open conversation"}
                            </p>
                            {conversation.lastMessage?.createdAt && (
                              <p className="mt-2 text-[11px] uppercase tracking-[0.18em] text-white/30">
                                {formatRelativeDate(
                                  conversation.lastMessage.createdAt
                                )}
                              </p>
                            )}
                          </div>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <div className="rounded-2xl border border-dashed border-white/10 bg-black/20 px-4 py-5 text-sm text-white/45">
                      Your latest direct messages will appear here once a
                      conversation starts.
                    </div>
                  )}
                </div>
              </section>

              <section className="rounded-[28px] border border-white/8 bg-white/[0.035] p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/70">
                      People preview
                    </p>
                    <h2 className="mt-2 text-2xl font-bold text-white font-[Space_Grotesk]">
                      Searchable usernames are now live
                    </h2>
                  </div>
                  <Search className="h-5 w-5 text-[#CCFF00]" />
                </div>

                <div className="mt-5 space-y-4">
                  {loading
                    ? Array.from({ length: 3 }).map((_, index) => (
                        <div
                          key={index}
                          className="glass-card h-28 animate-pulse"
                        />
                      ))
                    : peoplePreview.map(profile => (
                        <article
                          key={profile.userId}
                          className="rounded-2xl border border-white/8 bg-black/20 p-4"
                        >
                          <div className="flex items-center gap-3">
                            <ProfileAvatar profile={profile} size="sm" />
                            <Link
                              href={`/experiences/profile/${profile.username}`}
                              className="block min-w-0"
                            >
                              <p className="truncate font-[Space_Grotesk] text-lg font-semibold text-white">
                                {profile.displayName}
                              </p>
                              <p className="mt-1 text-xs uppercase tracking-[0.18em] text-white/35">
                                @{profile.username} • {formatRole(profile.role)}
                              </p>
                            </Link>
                          </div>
                          <p className="mt-3 text-sm leading-7 text-white/55">
                            {profile.headline}
                          </p>
                          <div className="mt-4 grid grid-cols-2 gap-3">
                            <Link
                              href={`/experiences/profile/${profile.username}`}
                              className="btn-ghost !px-3 !py-3 text-center text-sm"
                            >
                              View page
                            </Link>
                            <button
                              type="button"
                              onClick={() => void toggleFollow(profile.userId)}
                              disabled={followBusyId === profile.userId}
                              className="btn-primary !px-3 !py-3 text-sm disabled:opacity-60"
                            >
                              {followBusyId === profile.userId
                                ? "Updating..."
                                : profile.isFollowing
                                  ? "Following"
                                  : "Follow"}
                            </button>
                          </div>
                        </article>
                      ))}
                </div>
              </section>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
