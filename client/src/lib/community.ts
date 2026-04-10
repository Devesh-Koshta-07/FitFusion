export type CommunityRole = "member" | "trainer" | "admin";
export type CommunityMediaType = "thread" | "image" | "video" | "audio";
export type CommunityFeedScope = "discover" | "following";
export type CommunityPostType = "post" | "quote" | "repost";
export type CommunityFeedSort = "latest" | "top" | "controversial" | "saved";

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
  mediaUrl?: string;
  thumbnailUrl?: string;
  postType: CommunityPostType;
  quoteTarget?: CommunityPostSummary;
  repostTarget?: CommunityPostSummary;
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
