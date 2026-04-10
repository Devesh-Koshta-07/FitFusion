import { Router, Response, type Request } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User";
import { isDatabaseAvailable } from "../config/db";
import { AuthRequest, authenticate } from "../middleware/auth";
import {
  findUserById as findLocalUserById,
  updateUser as updateLocalUser,
} from "../services/devStore";
import {
  addCommunityReply,
  addCommunityComment,
  createCommunityEvent,
  createCommunityPost,
  createCommunityReview,
  ensureCommunityProfile,
  getCommunityProfileByUserId,
  getCommunityProfileDetail,
  getCommunityOverview,
  listCommunityNotifications,
  listCommunityConversations,
  listCommunityEvents,
  listCommunityPosts,
  listCommunityProfiles,
  listCommunityReviews,
  reactCommunityPost,
  reportCommunityPost,
  sendCommunityMessage,
  toggleCommunityBookmark,
  toggleCommunityEventRsvp,
  toggleCommunityFollow,
  toggleCommunityPostLike,
  toggleCommunityRepost,
  trackCommunityPostView,
  type CommunityAuthor,
  type CommunityFeedScope,
  type CommunityFeedSort,
  type CommunityMediaType,
  type CommunityPostType,
  updateCommunityProfile,
} from "../services/communityHub";
import { getCloudinaryAvatarUploadSignature } from "../utils/cloudinary";

const router = Router();

function parseLimit(rawValue: unknown, fallback = 12) {
  const parsed = Number(rawValue);
  return Number.isFinite(parsed)
    ? Math.max(1, Math.min(24, Math.round(parsed)))
    : fallback;
}

function parseTags(rawValue: unknown) {
  if (Array.isArray(rawValue)) {
    return rawValue.map(String);
  }
  if (typeof rawValue === "string") {
    return rawValue.split(",").map(tag => tag.trim());
  }
  return [];
}

function parseScope(rawValue: unknown): CommunityFeedScope {
  return rawValue === "following" ? "following" : "discover";
}

function parseSort(rawValue: unknown): CommunityFeedSort {
  return rawValue === "top" ||
    rawValue === "controversial" ||
    rawValue === "saved"
    ? rawValue
    : "latest";
}

function parseSearch(rawValue: unknown) {
  return String(rawValue || "")
    .trim()
    .slice(0, 48);
}

function parseMediaType(rawValue: unknown): CommunityMediaType {
  return rawValue === "image" || rawValue === "video" || rawValue === "audio"
    ? rawValue
    : "thread";
}

function parsePostType(rawValue: unknown): CommunityPostType {
  return rawValue === "quote" || rawValue === "repost" ? rawValue : "post";
}

function tryResolveViewer(req: Request) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  try {
    const token = authHeader.split(" ")[1];
    return jwt.verify(token, process.env.JWT_SECRET || "") as {
      id: string;
      email: string;
      role: string;
    };
  } catch {
    return null;
  }
}

async function loadCommunityAuthor(
  userId: string
): Promise<CommunityAuthor | null> {
  const user = isDatabaseAvailable()
    ? await User.findById(userId)
    : await findLocalUserById(userId);

  if (!user) {
    return null;
  }

  const firstName = String((user as any).firstName || "").trim();
  const lastName = String((user as any).lastName || "").trim();
  const profile = await getCommunityProfileByUserId(userId);
  const authorName =
    profile?.displayName ||
    `${firstName} ${lastName}`.trim() ||
    String((user as any).email || "FiTusion Member").trim();

  return {
    userId,
    authorName,
    authorRole: ((user as any).role ||
      "member") as CommunityAuthor["authorRole"],
    avatar:
      profile?.avatar || String((user as any).avatar || "").trim() || undefined,
  };
}

router.get("/overview", async (req, res: Response): Promise<void> => {
  try {
    const viewer = tryResolveViewer(req);
    const overview = await getCommunityOverview(viewer?.id);
    res.json({ overview });
  } catch (error) {
    console.error("Community overview error:", error);
    res.status(500).json({
      error: {
        code: "COMMUNITY_ERROR",
        message: "Failed to load the community overview.",
        status: 500,
      },
    });
  }
});

router.get("/posts", async (req, res: Response): Promise<void> => {
  try {
    const viewer = tryResolveViewer(req);
    const posts = await listCommunityPosts(
      parseLimit(req.query.limit),
      viewer?.id,
      parseScope(req.query.scope),
      parseSort(req.query.sort)
    );
    res.json({ posts });
  } catch (error) {
    console.error("Community posts error:", error);
    res.status(500).json({
      error: {
        code: "COMMUNITY_ERROR",
        message: "Failed to load community posts.",
        status: 500,
      },
    });
  }
});

router.post(
  "/posts",
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const mediaType = parseMediaType(req.body?.mediaType);
      const postType = parsePostType(req.body?.postType);
      const title = String(req.body?.title || "").trim();
      const content = String(req.body?.content || "").trim();
      const topic = String(req.body?.topic || "general").trim();
      const mediaUrl = String(req.body?.mediaUrl || "").trim();
      const thumbnailUrl = String(req.body?.thumbnailUrl || "").trim();
      const quoteTargetPostId = String(
        req.body?.quoteTargetPostId || ""
      ).trim();

      if (postType === "repost") {
        res.status(400).json({
          error: {
            code: "INVALID_INPUT",
            message: "Use the repost action endpoint to repost a thread.",
            status: 400,
          },
        });
        return;
      }

      if (
        title.length < 4 ||
        content.length < (mediaType === "thread" ? 12 : 8)
      ) {
        res.status(400).json({
          error: {
            code: "INVALID_INPUT",
            message:
              "Add a clearer title and a more detailed post before sharing.",
            status: 400,
          },
        });
        return;
      }

      if (mediaType !== "thread" && !mediaUrl) {
        res.status(400).json({
          error: {
            code: "INVALID_INPUT",
            message: "Add a media URL for image, video, or audio posts.",
            status: 400,
          },
        });
        return;
      }

      const author = await loadCommunityAuthor(req.user!.id);
      if (!author) {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "User not found for community post.",
            status: 404,
          },
        });
        return;
      }

      const post = await createCommunityPost(author, {
        title,
        content,
        topic,
        tags: parseTags(req.body?.tags),
        mediaType,
        postType,
        quoteTargetPostId: quoteTargetPostId || undefined,
        mediaUrl: mediaUrl || undefined,
        thumbnailUrl: thumbnailUrl || undefined,
      });

      res.status(201).json({ post, message: "Community post shared." });
    } catch (error) {
      if (error instanceof Error && error.message === "POST_NOT_FOUND") {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "The thread you tried to quote no longer exists.",
            status: 404,
          },
        });
        return;
      }

      console.error("Create community post error:", error);
      res.status(500).json({
        error: {
          code: "COMMUNITY_ERROR",
          message: "Could not create the community post.",
          status: 500,
        },
      });
    }
  }
);

router.post(
  "/posts/:postId/comments",
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const content = String(req.body?.content || "").trim();
      if (content.length < 3) {
        res.status(400).json({
          error: {
            code: "INVALID_INPUT",
            message: "Write a longer comment before posting it.",
            status: 400,
          },
        });
        return;
      }

      const author = await loadCommunityAuthor(req.user!.id);
      if (!author) {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "User not found for community comment.",
            status: 404,
          },
        });
        return;
      }

      const result = await addCommunityComment(req.params.postId, author, {
        content,
      });
      res.status(201).json({ ...result, message: "Comment added." });
    } catch (error) {
      if (error instanceof Error && error.message === "POST_NOT_FOUND") {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "That post no longer exists.",
            status: 404,
          },
        });
        return;
      }

      console.error("Add community comment error:", error);
      res.status(500).json({
        error: {
          code: "COMMUNITY_ERROR",
          message: "Could not add the comment.",
          status: 500,
        },
      });
    }
  }
);

router.post(
  "/posts/:postId/replies/:commentId",
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const content = String(req.body?.content || "").trim();
      if (content.length < 2) {
        res.status(400).json({
          error: {
            code: "INVALID_INPUT",
            message: "Write a longer reply before posting it.",
            status: 400,
          },
        });
        return;
      }

      const author = await loadCommunityAuthor(req.user!.id);
      if (!author) {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "User not found for community reply.",
            status: 404,
          },
        });
        return;
      }

      const result = await addCommunityReply(
        req.params.postId,
        req.params.commentId,
        author,
        { content }
      );
      res.status(201).json({ ...result, message: "Reply added." });
    } catch (error) {
      if (error instanceof Error && error.message === "POST_NOT_FOUND") {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "That post no longer exists.",
            status: 404,
          },
        });
        return;
      }

      if (error instanceof Error && error.message === "COMMENT_NOT_FOUND") {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "That comment no longer exists.",
            status: 404,
          },
        });
        return;
      }

      console.error("Add community reply error:", error);
      res.status(500).json({
        error: {
          code: "COMMUNITY_ERROR",
          message: "Could not add the reply.",
          status: 500,
        },
      });
    }
  }
);

router.post(
  "/posts/:postId/reaction",
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const reaction = req.body?.reaction;
      if (reaction !== "like" && reaction !== "dislike") {
        res.status(400).json({
          error: {
            code: "INVALID_INPUT",
            message: "Reaction must be like or dislike.",
            status: 400,
          },
        });
        return;
      }

      const result = await reactCommunityPost(
        req.params.postId,
        req.user!.id,
        reaction
      );
      res.json({ ...result, message: "Reaction updated." });
    } catch (error) {
      if (error instanceof Error && error.message === "POST_NOT_FOUND") {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "That post no longer exists.",
            status: 404,
          },
        });
        return;
      }

      console.error("Community reaction error:", error);
      res.status(500).json({
        error: {
          code: "COMMUNITY_ERROR",
          message: "Could not update the reaction.",
          status: 500,
        },
      });
    }
  }
);

router.post(
  "/posts/:postId/like",
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const result = await toggleCommunityPostLike(
        req.params.postId,
        req.user!.id
      );
      res.json({
        ...result,
        message: result.liked ? "Post liked." : "Like removed.",
      });
    } catch (error) {
      if (error instanceof Error && error.message === "POST_NOT_FOUND") {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "That post no longer exists.",
            status: 404,
          },
        });
        return;
      }

      console.error("Toggle community like error:", error);
      res.status(500).json({
        error: {
          code: "COMMUNITY_ERROR",
          message: "Could not update the like.",
          status: 500,
        },
      });
    }
  }
);

router.post(
  "/posts/:postId/report",
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const reason = String(req.body?.reason || "").trim();
      if (reason.length < 4) {
        res.status(400).json({
          error: {
            code: "INVALID_INPUT",
            message: "Add a short reason for the report.",
            status: 400,
          },
        });
        return;
      }

      const author = await loadCommunityAuthor(req.user!.id);
      if (!author) {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "User not found for reporting.",
            status: 404,
          },
        });
        return;
      }

      const result = await reportCommunityPost(
        req.params.postId,
        author,
        reason
      );
      res.status(201).json({
        ...result,
        message: result.alreadyReported ? "Report updated." : "Post reported.",
      });
    } catch (error) {
      if (error instanceof Error && error.message === "POST_NOT_FOUND") {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "That post no longer exists.",
            status: 404,
          },
        });
        return;
      }

      console.error("Report community post error:", error);
      res.status(500).json({
        error: {
          code: "COMMUNITY_ERROR",
          message: "Could not submit the report.",
          status: 500,
        },
      });
    }
  }
);

router.post(
  "/posts/:postId/bookmark",
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const result = await toggleCommunityBookmark(
        req.params.postId,
        req.user!.id
      );
      res.json({
        ...result,
        message: result.bookmarked ? "Post saved." : "Post removed from saved.",
      });
    } catch (error) {
      if (error instanceof Error && error.message === "POST_NOT_FOUND") {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "That post no longer exists.",
            status: 404,
          },
        });
        return;
      }

      console.error("Community bookmark error:", error);
      res.status(500).json({
        error: {
          code: "COMMUNITY_ERROR",
          message: "Could not update the bookmark.",
          status: 500,
        },
      });
    }
  }
);

router.post(
  "/posts/:postId/repost",
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const author = await loadCommunityAuthor(req.user!.id);
      if (!author) {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "User not found for reposting.",
            status: 404,
          },
        });
        return;
      }

      const result = await toggleCommunityRepost(req.params.postId, author);
      res.json({
        ...result,
        message: result.reposted ? "Thread reposted." : "Repost removed.",
      });
    } catch (error) {
      if (error instanceof Error && error.message === "POST_NOT_FOUND") {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "That post no longer exists.",
            status: 404,
          },
        });
        return;
      }

      console.error("Community repost error:", error);
      res.status(500).json({
        error: {
          code: "COMMUNITY_ERROR",
          message: "Could not update the repost.",
          status: 500,
        },
      });
    }
  }
);

router.post(
  "/posts/:postId/view",
  async (req, res: Response): Promise<void> => {
    try {
      const viewer = tryResolveViewer(req);
      const result = await trackCommunityPostView(
        req.params.postId,
        viewer?.id
      );
      res.status(201).json({ ...result, message: "View tracked." });
    } catch (error) {
      if (error instanceof Error && error.message === "POST_NOT_FOUND") {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "That post no longer exists.",
            status: 404,
          },
        });
        return;
      }

      console.error("Community view error:", error);
      res.status(500).json({
        error: {
          code: "COMMUNITY_ERROR",
          message: "Could not track the view.",
          status: 500,
        },
      });
    }
  }
);

router.get("/people", async (req, res: Response): Promise<void> => {
  try {
    const viewer = tryResolveViewer(req);
    const people = await listCommunityProfiles(
      parseLimit(req.query.limit, 8),
      viewer?.id,
      parseSearch(req.query.search)
    );
    res.json({ people });
  } catch (error) {
    console.error("Community people error:", error);
    res.status(500).json({
      error: {
        code: "COMMUNITY_ERROR",
        message: "Failed to load community people.",
        status: 500,
      },
    });
  }
});

router.get("/profiles/:username", async (req, res: Response): Promise<void> => {
  try {
    const viewer = tryResolveViewer(req);
    const profile = await getCommunityProfileDetail(
      req.params.username,
      viewer?.id
    );

    if (!profile) {
      res.status(404).json({
        error: {
          code: "NOT_FOUND",
          message: "That profile could not be found.",
          status: 404,
        },
      });
      return;
    }

    res.json(profile);
  } catch (error) {
    console.error("Community profile detail error:", error);
    res.status(500).json({
      error: {
        code: "COMMUNITY_ERROR",
        message: "Failed to load the profile.",
        status: 500,
      },
    });
  }
});

router.get(
  "/me/profile",
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const author = await loadCommunityAuthor(req.user!.id);
      if (!author) {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "User not found for community profile.",
            status: 404,
          },
        });
        return;
      }

      const profile = await ensureCommunityProfile(author);
      res.json({ profile });
    } catch (error) {
      console.error("Community self profile error:", error);
      res.status(500).json({
        error: {
          code: "COMMUNITY_ERROR",
          message: "Failed to load your community profile.",
          status: 500,
        },
      });
    }
  }
);

router.post(
  "/avatar/signature",
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const upload = getCloudinaryAvatarUploadSignature(req.user!.id);
      res.json({ upload });
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === "CLOUDINARY_NOT_CONFIGURED"
      ) {
        res.status(503).json({
          error: {
            code: "CLOUDINARY_NOT_CONFIGURED",
            message:
              "Cloudinary avatar uploads are not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to the server environment.",
            status: 503,
          },
        });
        return;
      }

      console.error("Community avatar signature error:", error);
      res.status(500).json({
        error: {
          code: "COMMUNITY_ERROR",
          message: "Could not prepare the avatar upload.",
          status: 500,
        },
      });
    }
  }
);

router.patch(
  "/me/profile",
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const author = await loadCommunityAuthor(req.user!.id);
      if (!author) {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "User not found for community profile.",
            status: 404,
          },
        });
        return;
      }

      const profile = await updateCommunityProfile(author, {
        username:
          req.body?.username !== undefined
            ? String(req.body.username || "").trim()
            : undefined,
        displayName:
          req.body?.displayName !== undefined
            ? String(req.body.displayName || "").trim()
            : undefined,
        bio:
          req.body?.bio !== undefined ? String(req.body.bio || "") : undefined,
        headline:
          req.body?.headline !== undefined
            ? String(req.body.headline || "")
            : undefined,
        avatar:
          req.body?.avatar !== undefined
            ? String(req.body.avatar || "")
            : undefined,
      });

      if (req.body?.avatar !== undefined) {
        if (isDatabaseAvailable()) {
          await User.findByIdAndUpdate(req.user!.id, {
            avatar: profile.avatar || undefined,
          });
        } else {
          await updateLocalUser(req.user!.id, {
            avatar: profile.avatar || undefined,
          });
        }
      }

      res.json({ profile, message: "Community profile updated." });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === "USERNAME_TAKEN") {
          res.status(409).json({
            error: {
              code: "USERNAME_TAKEN",
              message: "That username is already being used by another member.",
              status: 409,
            },
          });
          return;
        }

        if (error.message === "INVALID_USERNAME") {
          res.status(400).json({
            error: {
              code: "INVALID_INPUT",
              message:
                "Usernames must be at least 3 characters and use letters, numbers, or underscores.",
              status: 400,
            },
          });
          return;
        }

        if (error.message === "INVALID_DISPLAY_NAME") {
          res.status(400).json({
            error: {
              code: "INVALID_INPUT",
              message: "Add a nickname with at least 2 characters.",
              status: 400,
            },
          });
          return;
        }

        if (
          error.message === "BIO_TOO_LONG" ||
          error.message === "HEADLINE_TOO_LONG"
        ) {
          res.status(400).json({
            error: {
              code: "INVALID_INPUT",
              message:
                "Keep the headline and bio concise enough to fit the profile layout.",
              status: 400,
            },
          });
          return;
        }
      }

      console.error("Community profile update error:", error);
      res.status(500).json({
        error: {
          code: "COMMUNITY_ERROR",
          message: "Could not update the community profile.",
          status: 500,
        },
      });
    }
  }
);

router.get(
  "/notifications",
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const notifications = await listCommunityNotifications(
        req.user!.id,
        parseLimit(req.query.limit, 16)
      );
      res.json({ notifications });
    } catch (error) {
      console.error("Community notifications error:", error);
      res.status(500).json({
        error: {
          code: "COMMUNITY_ERROR",
          message: "Failed to load community notifications.",
          status: 500,
        },
      });
    }
  }
);

router.post(
  "/users/:userId/follow",
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const author = await loadCommunityAuthor(req.user!.id);
      if (!author) {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "User not found for follow action.",
            status: 404,
          },
        });
        return;
      }

      const result = await toggleCommunityFollow(req.params.userId, author);
      res.json({
        ...result,
        message: result.following ? "Profile followed." : "Profile unfollowed.",
      });
    } catch (error) {
      if (error instanceof Error && error.message === "SELF_FOLLOW") {
        res.status(400).json({
          error: {
            code: "INVALID_INPUT",
            message: "You cannot follow yourself.",
            status: 400,
          },
        });
        return;
      }

      if (error instanceof Error && error.message === "PROFILE_NOT_FOUND") {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "That profile could not be found.",
            status: 404,
          },
        });
        return;
      }

      console.error("Community follow error:", error);
      res.status(500).json({
        error: {
          code: "COMMUNITY_ERROR",
          message: "Could not update the follow state.",
          status: 500,
        },
      });
    }
  }
);

router.get(
  "/messages",
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const conversations = await listCommunityConversations(
        req.user!.id,
        parseLimit(req.query.limit, 10)
      );
      res.json({ conversations });
    } catch (error) {
      console.error("Community messages error:", error);
      res.status(500).json({
        error: {
          code: "COMMUNITY_ERROR",
          message: "Failed to load community messages.",
          status: 500,
        },
      });
    }
  }
);

router.post(
  "/messages",
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const recipientUserId = String(req.body?.recipientUserId || "").trim();
      const content = String(req.body?.content || "").trim();

      if (!recipientUserId || content.length < 2) {
        res.status(400).json({
          error: {
            code: "INVALID_INPUT",
            message: "Pick a recipient and add a message.",
            status: 400,
          },
        });
        return;
      }

      const author = await loadCommunityAuthor(req.user!.id);
      if (!author) {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "User not found for messaging.",
            status: 404,
          },
        });
        return;
      }

      const result = await sendCommunityMessage(
        author,
        recipientUserId,
        content
      );
      res.status(201).json({ ...result, message: "Message sent." });
    } catch (error) {
      if (error instanceof Error && error.message === "SELF_MESSAGE") {
        res.status(400).json({
          error: {
            code: "INVALID_INPUT",
            message: "You cannot message yourself.",
            status: 400,
          },
        });
        return;
      }

      if (error instanceof Error && error.message === "PROFILE_NOT_FOUND") {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "That profile could not be found.",
            status: 404,
          },
        });
        return;
      }

      console.error("Community send message error:", error);
      res.status(500).json({
        error: {
          code: "COMMUNITY_ERROR",
          message: "Could not send the message.",
          status: 500,
        },
      });
    }
  }
);

router.get("/events", async (req, res: Response): Promise<void> => {
  try {
    const events = await listCommunityEvents(parseLimit(req.query.limit));
    res.json({ events });
  } catch (error) {
    console.error("Community events error:", error);
    res.status(500).json({
      error: {
        code: "COMMUNITY_ERROR",
        message: "Failed to load community events.",
        status: 500,
      },
    });
  }
});

router.post(
  "/events",
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const title = String(req.body?.title || "").trim();
      const description = String(req.body?.description || "").trim();
      const category = String(req.body?.category || "community").trim();
      const location = String(req.body?.location || "").trim();
      const startAt = String(req.body?.startAt || "").trim();
      const endAt = String(req.body?.endAt || "").trim();
      const capacity = Number(req.body?.capacity || 0);

      if (
        title.length < 4 ||
        description.length < 16 ||
        !location ||
        !startAt
      ) {
        res.status(400).json({
          error: {
            code: "INVALID_INPUT",
            message: "Fill in the event title, details, place, and time.",
            status: 400,
          },
        });
        return;
      }

      const parsedStart = new Date(startAt);
      if (Number.isNaN(parsedStart.getTime())) {
        res.status(400).json({
          error: {
            code: "INVALID_INPUT",
            message: "Use a valid start date and time for the event.",
            status: 400,
          },
        });
        return;
      }

      if (endAt) {
        const parsedEnd = new Date(endAt);
        if (
          Number.isNaN(parsedEnd.getTime()) ||
          parsedEnd.getTime() <= parsedStart.getTime()
        ) {
          res.status(400).json({
            error: {
              code: "INVALID_INPUT",
              message: "End time must be after the start time.",
              status: 400,
            },
          });
          return;
        }
      }

      const author = await loadCommunityAuthor(req.user!.id);
      if (!author) {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "User not found for community event.",
            status: 404,
          },
        });
        return;
      }

      const event = await createCommunityEvent(author, {
        title,
        description,
        category,
        location,
        startAt,
        endAt: endAt || undefined,
        capacity:
          Number.isFinite(capacity) && capacity > 0 ? capacity : undefined,
      });

      res.status(201).json({ event, message: "Community event hosted." });
    } catch (error) {
      console.error("Create community event error:", error);
      res.status(500).json({
        error: {
          code: "COMMUNITY_ERROR",
          message: "Could not create the community event.",
          status: 500,
        },
      });
    }
  }
);

router.post(
  "/events/:eventId/rsvp",
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const result = await toggleCommunityEventRsvp(
        req.params.eventId,
        req.user!.id
      );
      res.json({
        ...result,
        message: result.attending ? "RSVP saved." : "RSVP removed.",
      });
    } catch (error) {
      if (error instanceof Error && error.message === "EVENT_NOT_FOUND") {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "That event no longer exists.",
            status: 404,
          },
        });
        return;
      }

      if (error instanceof Error && error.message === "EVENT_FULL") {
        res.status(409).json({
          error: {
            code: "EVENT_FULL",
            message: "That event is already full.",
            status: 409,
          },
        });
        return;
      }

      console.error("Community RSVP error:", error);
      res.status(500).json({
        error: {
          code: "COMMUNITY_ERROR",
          message: "Could not update the RSVP.",
          status: 500,
        },
      });
    }
  }
);

router.get("/reviews", async (req, res: Response): Promise<void> => {
  try {
    const result = await listCommunityReviews(parseLimit(req.query.limit));
    res.json(result);
  } catch (error) {
    console.error("Community reviews error:", error);
    res.status(500).json({
      error: {
        code: "COMMUNITY_ERROR",
        message: "Failed to load community reviews.",
        status: 500,
      },
    });
  }
});

router.post(
  "/reviews",
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const rating = Number(req.body?.rating || 0);
      const title = String(req.body?.title || "").trim();
      const content = String(req.body?.content || "").trim();
      const category = String(req.body?.category || "platform").trim();

      if (
        !Number.isFinite(rating) ||
        rating < 1 ||
        rating > 5 ||
        title.length < 4 ||
        content.length < 12
      ) {
        res.status(400).json({
          error: {
            code: "INVALID_INPUT",
            message: "Add a valid rating, title, and a more detailed review.",
            status: 400,
          },
        });
        return;
      }

      const author = await loadCommunityAuthor(req.user!.id);
      if (!author) {
        res.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: "User not found for community review.",
            status: 404,
          },
        });
        return;
      }

      const result = await createCommunityReview(author, {
        rating,
        title,
        content,
        category,
      });
      res.status(201).json({ ...result, message: "Review published." });
    } catch (error) {
      console.error("Create community review error:", error);
      res.status(500).json({
        error: {
          code: "COMMUNITY_ERROR",
          message: "Could not create the community review.",
          status: 500,
        },
      });
    }
  }
);

export default router;
