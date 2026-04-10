import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const STORE_DIRECTORY = path.resolve(process.cwd(), ".data");
const STORE_FILE = path.join(STORE_DIRECTORY, "community-hub.json");
const SEED_TIMESTAMP = "2026-04-01T09:00:00.000Z";
const DEFAULT_MEDIA_THUMBNAIL = "/images/gym-hero-bg.png";

export type CommunityRole = "member" | "trainer" | "admin";
export type CommunityMediaType = "thread" | "image" | "video" | "audio";
export type CommunityFeedScope = "discover" | "following";
export type CommunityPostType = "post" | "quote" | "repost";
export type CommunityFeedSort = "latest" | "top" | "controversial" | "saved";

export interface CommunityAuthor {
  userId: string;
  authorName: string;
  authorRole: CommunityRole;
  avatar?: string;
}

interface StoredCommunityProfile {
  userId: string;
  username: string;
  displayName: string;
  role: CommunityRole;
  headline: string;
  bio: string;
  avatar?: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredCommunityPost extends CommunityAuthor {
  _id: string;
  title: string;
  content: string;
  topic: string;
  tags: string[];
  mediaType: CommunityMediaType;
  postType: CommunityPostType;
  quoteTargetPostId?: string;
  repostTargetPostId?: string;
  mediaUrl?: string;
  thumbnailUrl?: string;
  likeUserIds: string[];
  dislikeUserIds: string[];
  bookmarkUserIds: string[];
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

interface StoredCommunityComment extends CommunityAuthor {
  _id: string;
  postId: string;
  parentCommentId?: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredCommunityEvent extends CommunityAuthor {
  _id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  startAt: string;
  endAt?: string;
  capacity?: number;
  attendeeUserIds: string[];
  createdAt: string;
  updatedAt: string;
}

interface StoredCommunityReview extends CommunityAuthor {
  _id: string;
  rating: number;
  title: string;
  content: string;
  category: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredCommunityFollow {
  _id: string;
  followerUserId: string;
  followingUserId: string;
  createdAt: string;
}

interface StoredCommunityMessage {
  _id: string;
  senderUserId: string;
  recipientUserId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredCommunityReport {
  _id: string;
  postId: string;
  reporterUserId: string;
  reason: string;
  createdAt: string;
}

interface CommunityStore {
  posts: StoredCommunityPost[];
  comments: StoredCommunityComment[];
  events: StoredCommunityEvent[];
  reviews: StoredCommunityReview[];
  profiles: StoredCommunityProfile[];
  follows: StoredCommunityFollow[];
  messages: StoredCommunityMessage[];
  reports: StoredCommunityReport[];
}

export interface CommunityProfile {
  userId: string;
  username: string;
  displayName: string;
  role: CommunityRole;
  headline: string;
  bio: string;
  avatar?: string;
  followerCount: number;
  followingCount: number;
  postCount: number;
  isFollowing: boolean;
  isCurrentUser: boolean;
  lastActiveAt: string;
}

export interface CommunityComment {
  _id: string;
  postId: string;
  parentCommentId?: string;
  authorId: string;
  authorName: string;
  authorRole: CommunityRole;
  content: string;
  createdAt: string;
  updatedAt: string;
  depth: number;
  replyCount: number;
  replies: CommunityComment[];
}

export interface CommunityPostSummary {
  _id: string;
  authorId: string;
  authorName: string;
  authorRole: CommunityRole;
  title: string;
  content: string;
  mediaType: CommunityMediaType;
  mediaUrl?: string;
  thumbnailUrl?: string;
  createdAt: string;
}

export interface CommunityPost {
  _id: string;
  authorId: string;
  authorName: string;
  authorRole: CommunityRole;
  title: string;
  content: string;
  topic: string;
  tags: string[];
  mediaType: CommunityMediaType;
  postType: CommunityPostType;
  quoteTarget?: CommunityPostSummary;
  repostTarget?: CommunityPostSummary;
  mediaUrl?: string;
  thumbnailUrl?: string;
  likeCount: number;
  dislikeCount: number;
  commentCount: number;
  repostCount: number;
  bookmarkCount: number;
  viewCount: number;
  comments: CommunityComment[];
  viewerReaction: "like" | "dislike" | null;
  viewerBookmarked: boolean;
  viewerReposted: boolean;
  reportCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CommunityEvent {
  _id: string;
  hostName: string;
  hostRole: CommunityRole;
  title: string;
  description: string;
  category: string;
  location: string;
  startAt: string;
  endAt?: string;
  capacity?: number;
  attendeeCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CommunityReview {
  _id: string;
  authorName: string;
  authorRole: CommunityRole;
  rating: number;
  title: string;
  content: string;
  category: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommunityMessage {
  _id: string;
  senderId: string;
  recipientId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  isOwn: boolean;
}

export interface CommunityConversation {
  participant: CommunityProfile;
  messages: CommunityMessage[];
  lastMessage?: CommunityMessage;
}

export interface CommunityNotification {
  _id: string;
  type: "follow" | "comment" | "message";
  title: string;
  body: string;
  createdAt: string;
  href: string;
  actor?: Pick<
    CommunityProfile,
    "userId" | "username" | "displayName" | "avatar" | "role"
  >;
}

export interface CommunityProfileDetail {
  profile: CommunityProfile;
  posts: CommunityPost[];
  followers: CommunityProfile[];
  following: CommunityProfile[];
}

export interface CommunityOverview {
  stats: {
    posts: number;
    comments: number;
    events: number;
    upcomingEvents: number;
    reviews: number;
    averageRating: number;
    activeHosts: number;
    mediaPosts: number;
    follows: number;
    directMessages: number;
    activeCreators: number;
    bookmarks: number;
    reposts: number;
  };
  featuredPosts: CommunityPost[];
  suggestedProfiles: CommunityProfile[];
  trendingTags: string[];
  upcomingEvents: CommunityEvent[];
  latestReviews: CommunityReview[];
}

let writeQueue: Promise<unknown> = Promise.resolve();

function now() {
  return new Date().toISOString();
}

function normalizeRole(value: unknown): CommunityRole {
  return value === "trainer" || value === "admin" ? value : "member";
}

function normalizeMediaType(value: unknown): CommunityMediaType {
  return value === "image" || value === "video" || value === "audio"
    ? value
    : "thread";
}

function text(value: unknown, fallback = "") {
  return typeof value === "string" ? value.trim() : fallback;
}

function optText(value: unknown) {
  const next = text(value);
  return next || undefined;
}

function list(value: unknown) {
  return Array.isArray(value)
    ? value.map(entry => text(entry)).filter(Boolean)
    : [];
}

function timestamp(value: unknown, fallback = SEED_TIMESTAMP) {
  return typeof value === "string" && !Number.isNaN(new Date(value).getTime())
    ? value
    : fallback;
}

function sortNewestFirst<T extends { createdAt: string }>(items: T[]) {
  return [...items].sort((left, right) =>
    right.createdAt.localeCompare(left.createdAt)
  );
}

function sortEventTimeline(events: StoredCommunityEvent[]) {
  return [...events].sort((left, right) =>
    left.startAt.localeCompare(right.startAt)
  );
}

function sanitizeTags(tags: string[]) {
  return Array.from(
    new Set(tags.map(tag => tag.trim().toLowerCase()).filter(Boolean).slice(0, 6))
  );
}

function normalizeUsername(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 24);
}

function appendUsernameSuffix(base: string, suffix: number) {
  const suffixText = `_${suffix}`;
  return `${base.slice(0, Math.max(3, 24 - suffixText.length))}${suffixText}`;
}

function fallbackUsername(userId: string) {
  return normalizeUsername(userId.replace(/[^a-z0-9]+/gi, "_")) || "member";
}

function buildUsernameCandidate(seed: string, userId: string) {
  const normalized = normalizeUsername(seed);
  if (normalized.length >= 3) {
    return normalized;
  }

  const fallback = fallbackUsername(userId);
  return fallback.length >= 3 ? fallback : `member_${fallback.slice(0, 18)}`;
}

function uniqueUsername(
  takenUsernames: Set<string>,
  desiredValue: string,
  userId: string
) {
  const base = buildUsernameCandidate(desiredValue, userId);
  let candidate = base;
  let suffix = 1;

  while (takenUsernames.has(candidate)) {
    candidate = appendUsernameSuffix(base, suffix);
    suffix += 1;
  }

  takenUsernames.add(candidate);
  return candidate;
}

function resolveUniqueUsername(
  store: CommunityStore,
  desiredValue: string,
  userId: string
) {
  const normalized = buildUsernameCandidate(desiredValue, userId);
  let candidate = normalized;
  let suffix = 1;

  while (
    store.profiles.some(
      profile => profile.username === candidate && profile.userId !== userId
    )
  ) {
    candidate = appendUsernameSuffix(normalized, suffix);
    suffix += 1;
  }

  return candidate;
}

function profileHeadline(role: CommunityRole) {
  return role === "trainer"
    ? "Coach-led sessions and feedback"
    : role === "admin"
      ? "Platform ops and member support"
      : "Posting progress, questions, and wins";
}

function profileBio(name: string, role: CommunityRole) {
  return role === "trainer"
    ? `${name} shares live cues, session drops, and recovery reminders inside Experiences.`
    : role === "admin"
      ? `${name} helps keep the community responsive, safe, and useful.`
      : `${name} uses the feed for accountability, practical tips, and community momentum.`;
}

function buildSeedStore(): CommunityStore {
  return {
    posts: [
      {
        _id: "community-post-1",
        userId: "seed-coach",
        authorName: "Coach Arjun",
        authorRole: "trainer",
        title: "Saturday strength circle is now open",
        content:
          "Bring one lift you want cleaned up, one win from this week, and we will turn it into a live technique session together.",
        topic: "training",
        tags: ["strength", "form", "community"],
        mediaType: "thread",
        postType: "post",
        likeUserIds: ["seed-member-1"],
        dislikeUserIds: [],
        bookmarkUserIds: ["seed-member-1"],
        viewCount: 182,
        createdAt: "2026-04-05T09:30:00.000Z",
        updatedAt: "2026-04-05T09:30:00.000Z",
      },
      {
        _id: "community-post-2",
        userId: "seed-member-2",
        authorName: "Rohan K.",
        authorRole: "member",
        title: "Checkpoint video from phase one",
        content:
          "Posting the latest clip from my roadmap because the technique finally looks cleaner. Call out anything you would still tighten.",
        topic: "progress",
        tags: ["checkpoint", "roadmap", "video"],
        mediaType: "video",
        postType: "post",
        mediaUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
        thumbnailUrl: DEFAULT_MEDIA_THUMBNAIL,
        likeUserIds: ["seed-coach", "seed-member-1"],
        dislikeUserIds: [],
        bookmarkUserIds: [],
        viewCount: 264,
        createdAt: "2026-04-07T12:20:00.000Z",
        updatedAt: "2026-04-07T12:20:00.000Z",
      },
      {
        _id: "community-post-3",
        userId: "seed-member-1",
        authorName: "Neha S.",
        authorRole: "member",
        title: "Quote on Rohan's checkpoint",
        content:
          "This is the kind of update that makes the community useful. Clean reps and clear context.",
        topic: "progress",
        tags: ["quote", "community"],
        mediaType: "thread",
        postType: "quote",
        quoteTargetPostId: "community-post-2",
        likeUserIds: ["seed-coach"],
        dislikeUserIds: [],
        bookmarkUserIds: [],
        viewCount: 111,
        createdAt: "2026-04-08T08:45:00.000Z",
        updatedAt: "2026-04-08T08:45:00.000Z",
      },
      {
        _id: "community-post-4",
        userId: "seed-coach",
        authorName: "Coach Arjun",
        authorRole: "trainer",
        title: "Reposted thread",
        content: "",
        topic: "training",
        tags: ["repost"],
        mediaType: "thread",
        postType: "repost",
        repostTargetPostId: "community-post-1",
        likeUserIds: [],
        dislikeUserIds: [],
        bookmarkUserIds: [],
        viewCount: 73,
        createdAt: "2026-04-07T12:20:00.000Z",
        updatedAt: "2026-04-07T12:20:00.000Z",
      },
    ],
    comments: [
      {
        _id: "community-comment-1",
        postId: "community-post-1",
        userId: "seed-member-1",
        authorName: "Neha S.",
        authorRole: "member",
        content: "I am in. Can we add a deadlift review block after the main lift?",
        createdAt: "2026-04-05T10:12:00.000Z",
        updatedAt: "2026-04-05T10:12:00.000Z",
      },
      {
        _id: "community-comment-2",
        postId: "community-post-1",
        parentCommentId: "community-comment-1",
        userId: "seed-coach",
        authorName: "Coach Arjun",
        authorRole: "trainer",
        content: "Yes. We will keep a short review block after the top set.",
        createdAt: "2026-04-05T10:30:00.000Z",
        updatedAt: "2026-04-05T10:30:00.000Z",
      },
    ],
    events: [
      {
        _id: "community-event-1",
        userId: "seed-coach",
        authorName: "Coach Arjun",
        authorRole: "trainer",
        title: "Sunrise mobility + protein brunch",
        description: "A light community morning with guided mobility and breakfast after the session.",
        category: "recovery",
        location: "FiTusion Studio Terrace",
        startAt: "2026-04-12T06:30:00.000Z",
        endAt: "2026-04-12T08:30:00.000Z",
        capacity: 24,
        attendeeUserIds: ["seed-member-1", "seed-member-2"],
        createdAt: "2026-04-04T08:00:00.000Z",
        updatedAt: "2026-04-04T08:00:00.000Z",
      },
    ],
    reviews: [
      {
        _id: "community-review-1",
        userId: "seed-member-1",
        authorName: "Neha S.",
        authorRole: "member",
        rating: 5,
        title: "Finally feels like one connected app",
        content: "The community layer makes the whole platform feel alive instead of split into separate tools.",
        category: "platform",
        createdAt: "2026-04-05T11:30:00.000Z",
        updatedAt: "2026-04-05T11:30:00.000Z",
      },
    ],
    profiles: [
      {
        userId: "seed-coach",
        username: "coach_arjun",
        displayName: "Coach Arjun",
        role: "trainer",
        headline: "Technique, sessions, and real-time feedback",
        bio: "Strength coach sharing live session drops and practical feedback for members.",
        createdAt: SEED_TIMESTAMP,
        updatedAt: "2026-04-07T12:20:00.000Z",
      },
      {
        userId: "seed-member-1",
        username: "neha_s",
        displayName: "Neha S.",
        role: "member",
        headline: "Habit systems and nutrition consistency",
        bio: "Posting meal prep wins, accountability notes, and practical progress updates.",
        createdAt: SEED_TIMESTAMP,
        updatedAt: "2026-04-06T17:40:00.000Z",
      },
      {
        userId: "seed-member-2",
        username: "rohan_k",
        displayName: "Rohan K.",
        role: "member",
        headline: "Documenting the dream physique roadmap",
        bio: "Sharing clips, check-ins, and progress checkpoints inside the feed.",
        createdAt: SEED_TIMESTAMP,
        updatedAt: "2026-04-07T12:20:00.000Z",
      },
    ],
    follows: [
      {
        _id: "community-follow-1",
        followerUserId: "seed-member-1",
        followingUserId: "seed-coach",
        createdAt: "2026-04-04T09:00:00.000Z",
      },
    ],
    messages: [
      {
        _id: "community-message-1",
        senderUserId: "seed-member-1",
        recipientUserId: "seed-coach",
        content: "Can you review my prep plan after class tomorrow?",
        createdAt: "2026-04-06T19:10:00.000Z",
        updatedAt: "2026-04-06T19:10:00.000Z",
      },
    ],
    reports: [],
  };
}

function normalizeStore(raw: Partial<CommunityStore>): CommunityStore {
  const seed = buildSeedStore();
  const takenUsernames = new Set<string>();
  const store: CommunityStore = {
    posts: Array.isArray(raw.posts)
      ? raw.posts
          .map(entry => entry as Partial<StoredCommunityPost>)
          .map(entry => ({
            _id: text(entry._id) || randomUUID(),
            userId: text(entry.userId),
            authorName: text(entry.authorName) || "FiTusion Member",
            authorRole: normalizeRole(entry.authorRole),
            avatar: optText(entry.avatar),
            title: text(entry.title),
            content: text(entry.content),
            topic: text(entry.topic) || "general",
            tags: sanitizeTags(list(entry.tags)),
            mediaType: normalizeMediaType(entry.mediaType),
            postType:
              entry.postType === "quote" || entry.postType === "repost"
                ? (entry.postType as CommunityPostType)
                : "post",
            quoteTargetPostId: optText(entry.quoteTargetPostId),
            repostTargetPostId: optText(entry.repostTargetPostId),
            mediaUrl: optText(entry.mediaUrl),
            thumbnailUrl: optText(entry.thumbnailUrl),
            likeUserIds: list(entry.likeUserIds),
            dislikeUserIds: list(entry.dislikeUserIds),
            bookmarkUserIds: list((entry as any).bookmarkUserIds),
            viewCount: Math.max(0, Math.round(Number((entry as any).viewCount) || 0)),
            createdAt: timestamp(entry.createdAt),
            updatedAt: timestamp(entry.updatedAt),
          }))
          .filter(entry => entry.userId)
      : seed.posts,
    comments: Array.isArray(raw.comments)
      ? raw.comments
          .map(entry => entry as Partial<StoredCommunityComment>)
          .map(entry => ({
            _id: text(entry._id) || randomUUID(),
            postId: text(entry.postId),
            parentCommentId: optText((entry as any).parentCommentId),
            userId: text(entry.userId),
            authorName: text(entry.authorName) || "FiTusion Member",
            authorRole: normalizeRole(entry.authorRole),
            avatar: optText(entry.avatar),
            content: text(entry.content),
            createdAt: timestamp(entry.createdAt),
            updatedAt: timestamp(entry.updatedAt),
          }))
          .filter(entry => entry.postId && entry.userId)
      : seed.comments,
    events: Array.isArray(raw.events)
      ? raw.events
          .map(entry => entry as Partial<StoredCommunityEvent>)
          .map(entry => ({
            _id: text(entry._id) || randomUUID(),
            userId: text(entry.userId),
            authorName: text(entry.authorName) || "FiTusion Member",
            authorRole: normalizeRole(entry.authorRole),
            avatar: optText(entry.avatar),
            title: text(entry.title),
            description: text(entry.description),
            category: text(entry.category) || "community",
            location: text(entry.location),
            startAt: timestamp(entry.startAt),
            endAt: optText(entry.endAt),
            capacity: Number(entry.capacity) > 0 ? Number(entry.capacity) : undefined,
            attendeeUserIds: list(entry.attendeeUserIds),
            createdAt: timestamp(entry.createdAt),
            updatedAt: timestamp(entry.updatedAt),
          }))
          .filter(entry => entry.userId)
      : seed.events,
    reviews: Array.isArray(raw.reviews)
      ? raw.reviews
          .map(entry => entry as Partial<StoredCommunityReview>)
          .map(entry => ({
            _id: text(entry._id) || randomUUID(),
            userId: text(entry.userId),
            authorName: text(entry.authorName) || "FiTusion Member",
            authorRole: normalizeRole(entry.authorRole),
            avatar: optText(entry.avatar),
            rating: Math.max(1, Math.min(5, Math.round(Number(entry.rating) || 5))),
            title: text(entry.title),
            content: text(entry.content),
            category: text(entry.category) || "platform",
            createdAt: timestamp(entry.createdAt),
            updatedAt: timestamp(entry.updatedAt),
          }))
          .filter(entry => entry.userId)
      : seed.reviews,
    profiles: Array.isArray(raw.profiles)
      ? raw.profiles
          .map(entry => entry as Partial<StoredCommunityProfile>)
          .map(entry => ({
            userId: text(entry.userId),
            username: text((entry as any).username),
            displayName: text(entry.displayName) || "FiTusion Member",
            role: normalizeRole(entry.role),
            headline: text(entry.headline) || profileHeadline(normalizeRole(entry.role)),
            bio: text(entry.bio) || profileBio(text(entry.displayName) || "FiTusion Member", normalizeRole(entry.role)),
            avatar: optText(entry.avatar),
            createdAt: timestamp(entry.createdAt),
            updatedAt: timestamp(entry.updatedAt),
          }))
          .filter(entry => entry.userId)
          .map(entry => ({
            ...entry,
            username: uniqueUsername(
              takenUsernames,
              entry.username || entry.displayName || entry.userId,
              entry.userId
            ),
          }))
      : seed.profiles,
    follows: Array.isArray(raw.follows)
      ? raw.follows
          .map(entry => entry as Partial<StoredCommunityFollow>)
          .map(entry => ({
            _id: text(entry._id) || randomUUID(),
            followerUserId: text(entry.followerUserId),
            followingUserId: text(entry.followingUserId),
            createdAt: timestamp(entry.createdAt),
          }))
          .filter(entry => entry.followerUserId && entry.followingUserId && entry.followerUserId !== entry.followingUserId)
      : seed.follows,
    messages: Array.isArray(raw.messages)
      ? raw.messages
          .map(entry => entry as Partial<StoredCommunityMessage>)
          .map(entry => ({
            _id: text(entry._id) || randomUUID(),
            senderUserId: text(entry.senderUserId),
            recipientUserId: text(entry.recipientUserId),
            content: text(entry.content),
            createdAt: timestamp(entry.createdAt),
            updatedAt: timestamp(entry.updatedAt),
          }))
          .filter(entry => entry.senderUserId && entry.recipientUserId && entry.content)
      : seed.messages,
    reports: Array.isArray(raw.reports)
      ? raw.reports
          .map(entry => entry as Partial<StoredCommunityReport>)
          .map(entry => ({
            _id: text(entry._id) || randomUUID(),
            postId: text(entry.postId),
            reporterUserId: text(entry.reporterUserId),
            reason: text(entry.reason),
            createdAt: timestamp(entry.createdAt),
          }))
          .filter(entry => entry.postId && entry.reporterUserId && entry.reason)
      : seed.reports,
  };

  return store;
}

function averageRating(reviews: StoredCommunityReview[]) {
  if (!reviews.length) {
    return 0;
  }

  return Math.round((reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length) * 10) / 10;
}

function authorCandidates(store: CommunityStore): CommunityAuthor[] {
  return [
    ...store.posts.map(post => ({
      userId: post.userId,
      authorName: post.authorName,
      authorRole: post.authorRole,
      avatar: post.avatar,
    })),
    ...store.comments.map(comment => ({
      userId: comment.userId,
      authorName: comment.authorName,
      authorRole: comment.authorRole,
      avatar: comment.avatar,
    })),
    ...store.events.map(event => ({
      userId: event.userId,
      authorName: event.authorName,
      authorRole: event.authorRole,
      avatar: event.avatar,
    })),
    ...store.reviews.map(review => ({
      userId: review.userId,
      authorName: review.authorName,
      authorRole: review.authorRole,
      avatar: review.avatar,
    })),
  ];
}

function syncProfileReferences(
  store: CommunityStore,
  profile: Pick<StoredCommunityProfile, "userId" | "displayName" | "role" | "avatar">
) {
  const applyAuthor = <
    T extends { userId: string; authorName: string; authorRole: CommunityRole; avatar?: string },
  >(
    item: T
  ) => {
    if (item.userId !== profile.userId) {
      return item;
    }

    item.authorName = profile.displayName;
    item.authorRole = profile.role;
    item.avatar = profile.avatar;
    return item;
  };

  store.posts.forEach(applyAuthor);
  store.comments.forEach(applyAuthor);
  store.events.forEach(applyAuthor);
  store.reviews.forEach(applyAuthor);
}

function ensureProfile(store: CommunityStore, author: CommunityAuthor) {
  const existing = store.profiles.find(profile => profile.userId === author.userId);
  if (existing) {
    existing.role = author.authorRole;
    existing.username =
      existing.username || resolveUniqueUsername(store, author.authorName, author.userId);
    existing.avatar = author.avatar || existing.avatar;
    existing.displayName = existing.displayName || author.authorName;
    existing.headline = existing.headline || profileHeadline(author.authorRole);
    existing.bio = existing.bio || profileBio(existing.displayName, author.authorRole);
    existing.updatedAt = now();
    syncProfileReferences(store, existing);
    return existing;
  }

  const createdAt = now();
  const profile: StoredCommunityProfile = {
    userId: author.userId,
    username: resolveUniqueUsername(store, author.authorName, author.userId),
    displayName: author.authorName,
    role: author.authorRole,
    headline: profileHeadline(author.authorRole),
    bio: profileBio(author.authorName, author.authorRole),
    avatar: author.avatar,
    createdAt,
    updatedAt: createdAt,
  };
  store.profiles.push(profile);
  return profile;
}

function findAuthorByUserId(store: CommunityStore, userId: string) {
  return authorCandidates(store).find(candidate => candidate.userId === userId) || null;
}

function findProfile(store: CommunityStore, userId: string) {
  const existing = store.profiles.find(profile => profile.userId === userId);
  if (existing) {
    return existing;
  }

  const author = findAuthorByUserId(store, userId);
  return author ? ensureProfile(store, author) : null;
}

function findProfileByUsername(store: CommunityStore, username: string) {
  const normalized = normalizeUsername(username);
  if (!normalized) {
    return null;
  }

  return (
    store.profiles.find(profile => normalizeUsername(profile.username) === normalized) ||
    null
  );
}

function followerCount(store: CommunityStore, userId: string) {
  return store.follows.filter(follow => follow.followingUserId === userId).length;
}

function followingCount(store: CommunityStore, userId: string) {
  return store.follows.filter(follow => follow.followerUserId === userId).length;
}

function postCount(store: CommunityStore, userId: string) {
  return store.posts.filter(post => post.userId === userId).length;
}

function lastActiveAt(store: CommunityStore, userId: string, fallback: string) {
  const timestamps = [
    ...store.posts.filter(post => post.userId === userId).map(post => post.updatedAt),
    ...store.comments.filter(comment => comment.userId === userId).map(comment => comment.updatedAt),
    ...store.messages
      .filter(message => message.senderUserId === userId || message.recipientUserId === userId)
      .map(message => message.updatedAt),
    ...store.events.filter(event => event.userId === userId).map(event => event.updatedAt),
    ...store.reviews.filter(review => review.userId === userId).map(review => review.updatedAt),
  ].sort((left, right) => right.localeCompare(left));

  return timestamps[0] || fallback;
}

function buildProfile(
  store: CommunityStore,
  profile: StoredCommunityProfile,
  viewerUserId?: string
): CommunityProfile {
  return {
    userId: profile.userId,
    username: profile.username,
    displayName: profile.displayName,
    role: profile.role,
    headline: profile.headline,
    bio: profile.bio,
    avatar: profile.avatar,
    followerCount: followerCount(store, profile.userId),
    followingCount: followingCount(store, profile.userId),
    postCount: postCount(store, profile.userId),
    isFollowing: !!viewerUserId
      ? store.follows.some(
          follow =>
            follow.followerUserId === viewerUserId &&
            follow.followingUserId === profile.userId
        )
      : false,
    isCurrentUser: viewerUserId === profile.userId,
    lastActiveAt: lastActiveAt(store, profile.userId, profile.updatedAt),
  };
}

function buildPostSummary(post: StoredCommunityPost): CommunityPostSummary {
  return {
    _id: post._id,
    authorId: post.userId,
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

function buildCommentBranch(
  store: CommunityStore,
  postId: string,
  parentCommentId: string | undefined,
  depth: number
): CommunityComment[] {
  const children = store.comments
    .filter(
      comment =>
        comment.postId === postId && (comment.parentCommentId || undefined) === parentCommentId
    )
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt));

  return children.map(comment => {
    const replies = buildCommentBranch(store, postId, comment._id, depth + 1);
    return {
      _id: comment._id,
      postId: comment.postId,
      parentCommentId: comment.parentCommentId,
      authorId: comment.userId,
      authorName: comment.authorName,
      authorRole: comment.authorRole,
      content: comment.content,
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
      depth,
      replyCount: replies.length,
      replies,
    };
  });
}

function cloneComment(comment: StoredCommunityComment): CommunityComment {
  return {
    _id: comment._id,
    postId: comment.postId,
    parentCommentId: comment.parentCommentId,
    authorId: comment.userId,
    authorName: comment.authorName,
    authorRole: comment.authorRole,
    content: comment.content,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
    depth: 0,
    replyCount: 0,
    replies: [],
  };
}

function buildPost(
  store: CommunityStore,
  post: StoredCommunityPost,
  viewerUserId?: string
): CommunityPost {
  const comments = buildCommentBranch(store, post._id, undefined, 0);

  let viewerReaction: "like" | "dislike" | null = null;
  if (viewerUserId && post.likeUserIds.includes(viewerUserId)) {
    viewerReaction = "like";
  } else if (viewerUserId && post.dislikeUserIds.includes(viewerUserId)) {
    viewerReaction = "dislike";
  }

  const quoteTarget = post.quoteTargetPostId
    ? store.posts.find(entry => entry._id === post.quoteTargetPostId)
    : undefined;
  const repostTarget = post.repostTargetPostId
    ? store.posts.find(entry => entry._id === post.repostTargetPostId)
    : undefined;

  return {
    _id: post._id,
    authorId: post.userId,
    authorName: post.authorName,
    authorRole: post.authorRole,
    title: post.title,
    content: post.content,
    topic: post.topic,
    tags: [...post.tags],
    mediaType: post.mediaType,
    postType: post.postType,
    quoteTarget: quoteTarget ? buildPostSummary(quoteTarget) : undefined,
    repostTarget: repostTarget ? buildPostSummary(repostTarget) : undefined,
    mediaUrl: post.mediaUrl,
    thumbnailUrl: post.thumbnailUrl,
    likeCount: post.likeUserIds.length,
    dislikeCount: post.dislikeUserIds.length,
    commentCount: store.comments.filter(comment => comment.postId === post._id).length,
    repostCount: store.posts.filter(entry => entry.postType === "repost" && entry.repostTargetPostId === post._id).length,
    bookmarkCount: post.bookmarkUserIds.length,
    viewCount: post.viewCount,
    comments,
    viewerReaction,
    viewerBookmarked: !!viewerUserId ? post.bookmarkUserIds.includes(viewerUserId) : false,
    viewerReposted: !!viewerUserId
      ? store.posts.some(
          entry =>
            entry.userId === viewerUserId &&
            entry.postType === "repost" &&
            entry.repostTargetPostId === post._id
        )
      : false,
    reportCount: store.reports.filter(report => report.postId === post._id).length,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  };
}

function buildEvent(event: StoredCommunityEvent): CommunityEvent {
  return {
    _id: event._id,
    hostName: event.authorName,
    hostRole: event.authorRole,
    title: event.title,
    description: event.description,
    category: event.category,
    location: event.location,
    startAt: event.startAt,
    endAt: event.endAt,
    capacity: event.capacity,
    attendeeCount: event.attendeeUserIds.length,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

function buildReview(review: StoredCommunityReview): CommunityReview {
  return {
    _id: review._id,
    authorName: review.authorName,
    authorRole: review.authorRole,
    rating: review.rating,
    title: review.title,
    content: review.content,
    category: review.category,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
  };
}

function buildMessage(message: StoredCommunityMessage, viewerUserId: string): CommunityMessage {
  return {
    _id: message._id,
    senderId: message.senderUserId,
    recipientId: message.recipientUserId,
    content: message.content,
    createdAt: message.createdAt,
    updatedAt: message.updatedAt,
    isOwn: message.senderUserId === viewerUserId,
  };
}

function buildConversation(store: CommunityStore, viewerUserId: string, participantId: string) {
  const participant = findProfile(store, participantId);
  if (!participant) {
    return null;
  }

  const messages = store.messages
    .filter(
      message =>
        (message.senderUserId === viewerUserId && message.recipientUserId === participantId) ||
        (message.senderUserId === participantId && message.recipientUserId === viewerUserId)
    )
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt))
    .slice(-24)
    .map(message => buildMessage(message, viewerUserId));

  return {
    participant: buildProfile(store, participant, viewerUserId),
    messages,
    lastMessage: messages[messages.length - 1],
  };
}

function trendingTags(store: CommunityStore) {
  const scores = new Map<string, number>();
  for (const post of store.posts) {
    for (const tag of post.tags) {
      scores.set(tag, (scores.get(tag) || 0) + 1);
    }
  }

  return Array.from(scores.entries())
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, 6)
    .map(([tag]) => tag);
}

function postScore(store: CommunityStore, post: StoredCommunityPost) {
  const commentCount = store.comments.filter(comment => comment.postId === post._id).length;
  const repostCount = store.posts.filter(
    entry => entry.postType === "repost" && entry.repostTargetPostId === post._id
  ).length;
  return (
    post.likeUserIds.length * 2 -
    post.dislikeUserIds.length +
    commentCount * 2 +
    repostCount * 3 +
    Math.min(post.viewCount, 500) / 25
  );
}

function controversialScore(store: CommunityStore, post: StoredCommunityPost) {
  const likes = post.likeUserIds.length;
  const dislikes = post.dislikeUserIds.length;
  const commentCount = store.comments.filter(comment => comment.postId === post._id).length;
  return Math.min(likes, dislikes) * 4 + commentCount * 1.5;
}

function feedPosts(
  store: CommunityStore,
  viewerUserId?: string,
  scope: CommunityFeedScope = "discover",
  sort: CommunityFeedSort = "latest"
) {
  let filtered = [...store.posts];

  if (sort === "saved") {
    filtered = viewerUserId
      ? filtered.filter(post => post.bookmarkUserIds.includes(viewerUserId))
      : [];
  } else if (scope === "following" && viewerUserId) {
    const followingIds = new Set(
      store.follows
        .filter(follow => follow.followerUserId === viewerUserId)
        .map(follow => follow.followingUserId)
    );

    filtered = filtered.filter(
      post => followingIds.has(post.userId) || post.userId === viewerUserId
    );
  }

  if (sort === "top") {
    return filtered.sort(
      (left, right) =>
        postScore(store, right) - postScore(store, left) ||
        right.createdAt.localeCompare(left.createdAt)
    );
  }

  if (sort === "controversial") {
    return filtered.sort(
      (left, right) =>
        controversialScore(store, right) - controversialScore(store, left) ||
        right.createdAt.localeCompare(left.createdAt)
    );
  }

  return sortNewestFirst(filtered);
}

async function ensureStoreFile() {
  await mkdir(STORE_DIRECTORY, { recursive: true });
  try {
    await readFile(STORE_FILE, "utf8");
  } catch {
    await writeFile(STORE_FILE, JSON.stringify(buildSeedStore(), null, 2), "utf8");
  }
}

async function readStore(): Promise<CommunityStore> {
  await ensureStoreFile();

  try {
    const raw = JSON.parse(await readFile(STORE_FILE, "utf8")) as Partial<CommunityStore>;
    const store = normalizeStore(raw);
    for (const author of authorCandidates(store)) {
      ensureProfile(store, author);
    }
    return store;
  } catch {
    return buildSeedStore();
  }
}

async function writeStore(store: CommunityStore) {
  await ensureStoreFile();
  await writeFile(STORE_FILE, JSON.stringify(store, null, 2), "utf8");
}

async function withStoreMutation<T>(mutate: (store: CommunityStore) => Promise<T> | T) {
  const run = async () => {
    const store = await readStore();
    const result = await mutate(store);
    await writeStore(store);
    return result;
  };

  const nextRun = writeQueue.then(run, run);
  writeQueue = nextRun.then(
    () => undefined,
    () => undefined
  );
  return nextRun;
}

export async function ensureCommunityProfile(author: CommunityAuthor) {
  return withStoreMutation(store => buildProfile(store, ensureProfile(store, author)));
}

export async function getCommunityOverview(viewerUserId?: string): Promise<CommunityOverview> {
  const store = await readStore();
  const upcomingEvents = sortEventTimeline(store.events)
    .filter(event => new Date(event.startAt).getTime() >= Date.now())
    .slice(0, 3)
    .map(buildEvent);

  return {
    stats: {
      posts: store.posts.length,
      comments: store.comments.length,
      events: store.events.length,
      upcomingEvents: store.events.filter(event => new Date(event.startAt).getTime() >= Date.now()).length,
      reviews: store.reviews.length,
      averageRating: averageRating(store.reviews),
      activeHosts: new Set(store.events.map(event => event.userId)).size,
      mediaPosts: store.posts.filter(post => post.mediaType !== "thread").length,
      follows: store.follows.length,
      directMessages: store.messages.length,
      activeCreators: new Set(store.posts.map(post => post.userId)).size,
      bookmarks: store.posts.reduce((sum, post) => sum + post.bookmarkUserIds.length, 0),
      reposts: store.posts.filter(post => post.postType === "repost").length,
    },
    featuredPosts: feedPosts(store, viewerUserId, "discover", "top")
      .slice(0, 3)
      .map(post => buildPost(store, post, viewerUserId)),
    suggestedProfiles: store.profiles
      .map(profile => buildProfile(store, profile, viewerUserId))
      .filter(profile => !profile.isCurrentUser)
      .sort(
        (left, right) =>
          right.followerCount - left.followerCount ||
          right.postCount - left.postCount ||
          right.lastActiveAt.localeCompare(left.lastActiveAt)
      )
      .slice(0, 4),
    trendingTags: trendingTags(store),
    upcomingEvents,
    latestReviews: sortNewestFirst(store.reviews).slice(0, 3).map(buildReview),
  };
}

export async function listCommunityPosts(
  limit = 12,
  viewerUserId?: string,
  scope: CommunityFeedScope = "discover",
  sort: CommunityFeedSort = "latest"
) {
  const store = await readStore();
  return feedPosts(store, viewerUserId, scope, sort)
    .slice(0, limit)
    .map(post => buildPost(store, post, viewerUserId));
}

export async function listCommunityProfiles(
  limit = 8,
  viewerUserId?: string,
  search = ""
) {
  const store = await readStore();
  const normalizedSearch = normalizeUsername(search);
  const query = search.trim().toLowerCase();

  const matchedProfiles = store.profiles.filter(profile => {
    if (!query) {
      return true;
    }

    const username = normalizeUsername(profile.username);
    const displayName = profile.displayName.toLowerCase();
    const headline = profile.headline.toLowerCase();

    return (
      username.includes(normalizedSearch) ||
      displayName.includes(query) ||
      headline.includes(query)
    );
  });

  return matchedProfiles
    .map(profile => buildProfile(store, profile, viewerUserId))
    .filter(profile => !profile.isCurrentUser)
    .sort(
      (left, right) =>
        Number(
          normalizeUsername(right.username) === normalizedSearch
        ) -
          Number(normalizeUsername(left.username) === normalizedSearch) ||
        Number(
          normalizeUsername(right.username).startsWith(normalizedSearch)
        ) -
          Number(normalizeUsername(left.username).startsWith(normalizedSearch)) ||
        right.followerCount - left.followerCount ||
        right.postCount - left.postCount ||
        right.lastActiveAt.localeCompare(left.lastActiveAt)
    )
    .slice(0, limit);
}

export async function getCommunityProfileByUserId(
  userId: string,
  viewerUserId?: string
) {
  const store = await readStore();
  const profile = findProfile(store, userId);
  return profile ? buildProfile(store, profile, viewerUserId) : null;
}

export async function getCommunityProfileDetail(
  username: string,
  viewerUserId?: string
): Promise<CommunityProfileDetail | null> {
  const store = await readStore();
  const profile = findProfileByUsername(store, username);
  if (!profile) {
    return null;
  }

  const followers = store.follows
    .filter(follow => follow.followingUserId === profile.userId)
    .map(follow => findProfile(store, follow.followerUserId))
    .filter(Boolean)
    .map(entry => buildProfile(store, entry!, viewerUserId))
    .sort(
      (left, right) =>
        right.followerCount - left.followerCount ||
        right.lastActiveAt.localeCompare(left.lastActiveAt)
    );

  const following = store.follows
    .filter(follow => follow.followerUserId === profile.userId)
    .map(follow => findProfile(store, follow.followingUserId))
    .filter(Boolean)
    .map(entry => buildProfile(store, entry!, viewerUserId))
    .sort(
      (left, right) =>
        right.followerCount - left.followerCount ||
        right.lastActiveAt.localeCompare(left.lastActiveAt)
    );

  const posts = sortNewestFirst(store.posts)
    .filter(post => post.userId === profile.userId)
    .map(post => buildPost(store, post, viewerUserId));

  return {
    profile: buildProfile(store, profile, viewerUserId),
    posts,
    followers,
    following,
  };
}

export async function updateCommunityProfile(
  author: CommunityAuthor,
  input: {
    username?: string;
    displayName?: string;
    bio?: string;
    headline?: string;
    avatar?: string;
  }
) {
  return withStoreMutation(store => {
    const profile = ensureProfile(store, author);
    const nextUsername =
      input.username !== undefined
        ? normalizeUsername(input.username)
        : profile.username;

    if (!nextUsername || nextUsername.length < 3) {
      throw new Error("INVALID_USERNAME");
    }

    if (
      store.profiles.some(
        entry => entry.userId !== author.userId && entry.username === nextUsername
      )
    ) {
      throw new Error("USERNAME_TAKEN");
    }

    const nextDisplayName =
      input.displayName !== undefined ? text(input.displayName) : profile.displayName;
    if (!nextDisplayName || nextDisplayName.length < 2) {
      throw new Error("INVALID_DISPLAY_NAME");
    }

    const nextBio = input.bio !== undefined ? text(input.bio) : profile.bio;
    if (nextBio.length > 240) {
      throw new Error("BIO_TOO_LONG");
    }

    const nextHeadline =
      input.headline !== undefined ? text(input.headline) : profile.headline;
    if (nextHeadline.length > 72) {
      throw new Error("HEADLINE_TOO_LONG");
    }

    const nextAvatar = input.avatar !== undefined ? optText(input.avatar) : profile.avatar;

    profile.username = nextUsername;
    profile.displayName = nextDisplayName;
    profile.bio = nextBio || profileBio(nextDisplayName, author.authorRole);
    profile.headline = nextHeadline || profileHeadline(author.authorRole);
    profile.avatar = nextAvatar;
    profile.role = author.authorRole;
    profile.updatedAt = now();

    syncProfileReferences(store, profile);
    return buildProfile(store, profile, author.userId);
  });
}

export async function createCommunityPost(
  author: CommunityAuthor,
  input: {
    title: string;
    content: string;
    topic: string;
    tags?: string[];
    mediaType?: CommunityMediaType;
    postType?: CommunityPostType;
    quoteTargetPostId?: string;
    mediaUrl?: string;
    thumbnailUrl?: string;
  }
) {
  return withStoreMutation(store => {
    ensureProfile(store, author);

    const postType = input.postType || "post";
    const quoteTarget =
      postType === "quote" && input.quoteTargetPostId
        ? store.posts.find(entry => entry._id === input.quoteTargetPostId)
        : undefined;

    if (postType === "quote" && !quoteTarget) {
      throw new Error("POST_NOT_FOUND");
    }

    const createdAt = now();
    const post: StoredCommunityPost = {
      _id: randomUUID(),
      ...author,
      title: input.title.trim(),
      content: input.content.trim(),
      topic: input.topic.trim().toLowerCase() || "general",
      tags: sanitizeTags(Array.isArray(input.tags) ? input.tags : []),
      mediaType: input.mediaType || "thread",
      postType,
      quoteTargetPostId: quoteTarget?._id,
      mediaUrl: optText(input.mediaUrl),
      thumbnailUrl:
        optText(input.thumbnailUrl) ||
        (input.mediaType && input.mediaType !== "thread" ? DEFAULT_MEDIA_THUMBNAIL : undefined),
      likeUserIds: [],
      dislikeUserIds: [],
      bookmarkUserIds: [],
      viewCount: 0,
      createdAt,
      updatedAt: createdAt,
    };

    store.posts.unshift(post);
    return buildPost(store, post, author.userId);
  });
}

export async function reactCommunityPost(postId: string, userId: string, reaction: "like" | "dislike") {
  return withStoreMutation(store => {
    const post = store.posts.find(entry => entry._id === postId);
    if (!post) {
      throw new Error("POST_NOT_FOUND");
    }

    const likedIndex = post.likeUserIds.indexOf(userId);
    const dislikedIndex = post.dislikeUserIds.indexOf(userId);
    let nextReaction: "like" | "dislike" | null = reaction;

    if (reaction === "like") {
      if (likedIndex >= 0) {
        post.likeUserIds.splice(likedIndex, 1);
        nextReaction = null;
      } else {
        post.likeUserIds.unshift(userId);
      }
      if (dislikedIndex >= 0) {
        post.dislikeUserIds.splice(dislikedIndex, 1);
      }
    } else {
      if (dislikedIndex >= 0) {
        post.dislikeUserIds.splice(dislikedIndex, 1);
        nextReaction = null;
      } else {
        post.dislikeUserIds.unshift(userId);
      }
      if (likedIndex >= 0) {
        post.likeUserIds.splice(likedIndex, 1);
      }
    }

    post.updatedAt = now();
    return { reaction: nextReaction, post: buildPost(store, post, userId) };
  });
}

export async function toggleCommunityPostLike(postId: string, userId: string) {
  const result = await reactCommunityPost(postId, userId, "like");
  return { liked: result.reaction === "like", post: result.post };
}

export async function addCommunityComment(postId: string, author: CommunityAuthor, input: { content: string }) {
  return withStoreMutation(store => {
    const post = store.posts.find(entry => entry._id === postId);
    if (!post) {
      throw new Error("POST_NOT_FOUND");
    }

    ensureProfile(store, author);

    const createdAt = now();
    const comment: StoredCommunityComment = {
      _id: randomUUID(),
      postId,
      parentCommentId: undefined,
      ...author,
      content: input.content.trim(),
      createdAt,
      updatedAt: createdAt,
    };

    store.comments.push(comment);
    post.updatedAt = createdAt;
    return { comment: cloneComment(comment), post: buildPost(store, post, author.userId) };
  });
}

export async function addCommunityReply(
  postId: string,
  parentCommentId: string,
  author: CommunityAuthor,
  input: { content: string }
) {
  return withStoreMutation(store => {
    const post = store.posts.find(entry => entry._id === postId);
    if (!post) {
      throw new Error("POST_NOT_FOUND");
    }

    const parentComment = store.comments.find(
      comment => comment._id === parentCommentId && comment.postId === postId
    );
    if (!parentComment) {
      throw new Error("COMMENT_NOT_FOUND");
    }

    ensureProfile(store, author);
    const createdAt = now();
    const comment: StoredCommunityComment = {
      _id: randomUUID(),
      postId,
      parentCommentId,
      ...author,
      content: input.content.trim(),
      createdAt,
      updatedAt: createdAt,
    };

    store.comments.push(comment);
    post.updatedAt = createdAt;
    return { comment: cloneComment(comment), post: buildPost(store, post, author.userId) };
  });
}

export async function toggleCommunityBookmark(postId: string, userId: string) {
  return withStoreMutation(store => {
    const post = store.posts.find(entry => entry._id === postId);
    if (!post) {
      throw new Error("POST_NOT_FOUND");
    }

    const existingIndex = post.bookmarkUserIds.indexOf(userId);
    let bookmarked = false;
    if (existingIndex >= 0) {
      post.bookmarkUserIds.splice(existingIndex, 1);
    } else {
      post.bookmarkUserIds.unshift(userId);
      bookmarked = true;
    }

    post.updatedAt = now();
    return { bookmarked, post: buildPost(store, post, userId) };
  });
}

export async function toggleCommunityRepost(postId: string, author: CommunityAuthor) {
  return withStoreMutation(store => {
    const target = store.posts.find(entry => entry._id === postId);
    if (!target) {
      throw new Error("POST_NOT_FOUND");
    }

    const existingIndex = store.posts.findIndex(
      entry =>
        entry.userId === author.userId &&
        entry.postType === "repost" &&
        entry.repostTargetPostId === postId
    );

    let reposted = false;

    if (existingIndex >= 0) {
      store.posts.splice(existingIndex, 1);
    } else {
      ensureProfile(store, author);
      const createdAt = now();
      store.posts.unshift({
        _id: randomUUID(),
        ...author,
        title: `Reposted: ${target.title}`,
        content: "",
        topic: target.topic,
        tags: sanitizeTags([...target.tags, "repost"]),
        mediaType: "thread",
        postType: "repost",
        repostTargetPostId: target._id,
        mediaUrl: undefined,
        thumbnailUrl: undefined,
        likeUserIds: [],
        dislikeUserIds: [],
        bookmarkUserIds: [],
        viewCount: 0,
        createdAt,
        updatedAt: createdAt,
      });
      reposted = true;
    }

    return { reposted, post: buildPost(store, target, author.userId) };
  });
}

export async function trackCommunityPostView(postId: string, viewerUserId?: string) {
  return withStoreMutation(store => {
    const post = store.posts.find(entry => entry._id === postId);
    if (!post) {
      throw new Error("POST_NOT_FOUND");
    }

    post.viewCount += 1;
    return { post: buildPost(store, post, viewerUserId) };
  });
}

export async function reportCommunityPost(postId: string, reporter: CommunityAuthor, reason: string) {
  return withStoreMutation(store => {
    const post = store.posts.find(entry => entry._id === postId);
    if (!post) {
      throw new Error("POST_NOT_FOUND");
    }

    ensureProfile(store, reporter);
    const existing = store.reports.find(
      report => report.postId === postId && report.reporterUserId === reporter.userId
    );

    if (existing) {
      existing.reason = reason.trim();
      return { alreadyReported: true, post: buildPost(store, post, reporter.userId) };
    }

    store.reports.unshift({
      _id: randomUUID(),
      postId,
      reporterUserId: reporter.userId,
      reason: reason.trim(),
      createdAt: now(),
    });

    return { alreadyReported: false, post: buildPost(store, post, reporter.userId) };
  });
}

export async function toggleCommunityFollow(targetUserId: string, follower: CommunityAuthor) {
  return withStoreMutation(store => {
    if (targetUserId === follower.userId) {
      throw new Error("SELF_FOLLOW");
    }

    ensureProfile(store, follower);
    const targetProfile = findProfile(store, targetUserId);
    if (!targetProfile) {
      throw new Error("PROFILE_NOT_FOUND");
    }

    const existingIndex = store.follows.findIndex(
      follow =>
        follow.followerUserId === follower.userId &&
        follow.followingUserId === targetUserId
    );

    let following = false;
    if (existingIndex >= 0) {
      store.follows.splice(existingIndex, 1);
    } else {
      store.follows.unshift({
        _id: randomUUID(),
        followerUserId: follower.userId,
        followingUserId: targetUserId,
        createdAt: now(),
      });
      following = true;
    }

    return { following, profile: buildProfile(store, targetProfile, follower.userId) };
  });
}

export async function listCommunityConversations(viewerUserId: string, limit = 10) {
  const store = await readStore();
  const participantIds = new Set<string>();

  for (const message of store.messages) {
    if (message.senderUserId === viewerUserId) {
      participantIds.add(message.recipientUserId);
    } else if (message.recipientUserId === viewerUserId) {
      participantIds.add(message.senderUserId);
    }
  }

  const items = Array.from(participantIds)
    .map(participantId => buildConversation(store, viewerUserId, participantId))
    .filter(Boolean) as CommunityConversation[];

  return items
    .sort((left, right) =>
      (right.lastMessage?.createdAt || "").localeCompare(left.lastMessage?.createdAt || "")
    )
    .slice(0, limit);
}

export async function listCommunityNotifications(
  viewerUserId: string,
  limit = 16
): Promise<CommunityNotification[]> {
  const store = await readStore();
  const notifications: CommunityNotification[] = [];
  const viewerPosts = new Set(
    store.posts
      .filter(post => post.userId === viewerUserId)
      .map(post => post._id)
  );

  for (const follow of store.follows) {
    if (follow.followingUserId !== viewerUserId) {
      continue;
    }

    const actor = findProfile(store, follow.followerUserId);
    notifications.push({
      _id: `follow-${follow._id}`,
      type: "follow",
      title: actor ? `${actor.displayName} followed you` : "New follower",
      body: actor
        ? `@${actor.username} is now following your updates.`
        : "Someone new started following your profile.",
      createdAt: follow.createdAt,
      href: actor ? `/experiences/profile/${actor.username}` : "/experiences/people",
      actor: actor
        ? {
            userId: actor.userId,
            username: actor.username,
            displayName: actor.displayName,
            avatar: actor.avatar,
            role: actor.role,
          }
        : undefined,
    });
  }

  for (const comment of store.comments) {
    if (!viewerPosts.has(comment.postId) || comment.userId === viewerUserId) {
      continue;
    }

    const actor = findProfile(store, comment.userId);
    notifications.push({
      _id: `comment-${comment._id}`,
      type: "comment",
      title: actor ? `${actor.displayName} replied to your post` : "New reply",
      body: comment.content,
      createdAt: comment.createdAt,
      href: "/experiences",
      actor: actor
        ? {
            userId: actor.userId,
            username: actor.username,
            displayName: actor.displayName,
            avatar: actor.avatar,
            role: actor.role,
          }
        : undefined,
    });
  }

  for (const message of store.messages) {
    if (message.recipientUserId !== viewerUserId) {
      continue;
    }

    const actor = findProfile(store, message.senderUserId);
    notifications.push({
      _id: `message-${message._id}`,
      type: "message",
      title: actor ? `${actor.displayName} sent you a message` : "New message",
      body: message.content,
      createdAt: message.createdAt,
      href: "/experiences/messages",
      actor: actor
        ? {
            userId: actor.userId,
            username: actor.username,
            displayName: actor.displayName,
            avatar: actor.avatar,
            role: actor.role,
          }
        : undefined,
    });
  }

  return notifications
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .slice(0, limit);
}

export async function sendCommunityMessage(sender: CommunityAuthor, recipientUserId: string, content: string) {
  return withStoreMutation(store => {
    if (recipientUserId === sender.userId) {
      throw new Error("SELF_MESSAGE");
    }

    ensureProfile(store, sender);
    const recipient = findProfile(store, recipientUserId);
    if (!recipient) {
      throw new Error("PROFILE_NOT_FOUND");
    }

    const createdAt = now();
    store.messages.push({
      _id: randomUUID(),
      senderUserId: sender.userId,
      recipientUserId,
      content: content.trim(),
      createdAt,
      updatedAt: createdAt,
    });

    return { conversation: buildConversation(store, sender.userId, recipientUserId) };
  });
}

export async function listCommunityEvents(limit = 12) {
  const store = await readStore();
  return sortEventTimeline(store.events).slice(0, limit).map(buildEvent);
}

export async function createCommunityEvent(
  author: CommunityAuthor,
  input: {
    title: string;
    description: string;
    category: string;
    location: string;
    startAt: string;
    endAt?: string;
    capacity?: number;
  }
) {
  return withStoreMutation(store => {
    ensureProfile(store, author);
    const createdAt = now();
    const event: StoredCommunityEvent = {
      _id: randomUUID(),
      ...author,
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category.trim().toLowerCase() || "community",
      location: input.location.trim(),
      startAt: new Date(input.startAt).toISOString(),
      endAt: input.endAt ? new Date(input.endAt).toISOString() : undefined,
      capacity: input.capacity && input.capacity > 0 ? input.capacity : undefined,
      attendeeUserIds: [author.userId],
      createdAt,
      updatedAt: createdAt,
    };

    store.events.push(event);
    return buildEvent(event);
  });
}

export async function toggleCommunityEventRsvp(eventId: string, userId: string) {
  return withStoreMutation(store => {
    const event = store.events.find(entry => entry._id === eventId);
    if (!event) {
      throw new Error("EVENT_NOT_FOUND");
    }

    const existingIndex = event.attendeeUserIds.indexOf(userId);
    let attending = false;

    if (existingIndex >= 0) {
      event.attendeeUserIds.splice(existingIndex, 1);
    } else {
      if (event.capacity && event.attendeeUserIds.length >= event.capacity) {
        throw new Error("EVENT_FULL");
      }
      event.attendeeUserIds.unshift(userId);
      attending = true;
    }

    event.updatedAt = now();
    return { attending, event: buildEvent(event) };
  });
}

export async function listCommunityReviews(limit = 12) {
  const store = await readStore();
  return {
    averageRating: averageRating(store.reviews),
    reviews: sortNewestFirst(store.reviews).slice(0, limit).map(buildReview),
  };
}

export async function createCommunityReview(
  author: CommunityAuthor,
  input: { rating: number; title: string; content: string; category: string }
) {
  return withStoreMutation(store => {
    ensureProfile(store, author);
    const createdAt = now();
    const review: StoredCommunityReview = {
      _id: randomUUID(),
      ...author,
      rating: Math.max(1, Math.min(5, Math.round(input.rating))),
      title: input.title.trim(),
      content: input.content.trim(),
      category: input.category.trim().toLowerCase() || "platform",
      createdAt,
      updatedAt: createdAt,
    };

    store.reviews.unshift(review);
    return { averageRating: averageRating(store.reviews), review: buildReview(review) };
  });
}

export async function getCommunitySnapshot(viewerUserId?: string) {
  const store = await readStore();
  return {
    posts: store.posts.map(post => buildPost(store, post, viewerUserId)),
    events: store.events.map(buildEvent),
    reviews: store.reviews.map(buildReview),
    profiles: store.profiles.map(profile => buildProfile(store, profile, viewerUserId)),
  };
}

export const COMMUNITY_SEED_TIMESTAMP = SEED_TIMESTAMP;
