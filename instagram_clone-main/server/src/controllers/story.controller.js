import Story from "../models/Story.model.js";
import StoryView from "../models/StoryView.model.js";
import StoryInteraction from "../models/StoryInteraction.model.js";
import StoryHighlight from "../models/StoryHighlight.model.js";
import User from "../models/User.model.js";
import Follow from "../models/Follow.model.js";
import { getIO } from "../socket.js";

// Create a new story
export const createStory = async (req, res) => {
  try {
    const { media, caption, privacy } = req.body;

    if (!media || !Array.isArray(media) || media.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one media item (image or video) is required",
      });
    }

    const story = await Story.create({
      user: req.user._id,
      media: media.map((item) => ({
        url: item.url,
        type: item.type || "image",
        duration: item.duration || (item.type === "video" ? 15 : 5),
      })),
      caption: caption || "",
      privacy: privacy || "public",
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    });

    const populatedStory = await Story.findById(story._id).populate(
      "user",
      "username fullName profilePicture"
    );

    // Notify followers via socket
    try {
      const io = getIO();
      if (io) {
        io.emit("story:new", { story: populatedStory });
      }
    } catch (e) {
      console.warn("Socket notification warning:", e.message);
    }

    res.status(201).json({
      success: true,
      message: "Story created successfully",
      story: populatedStory,
    });
  } catch (error) {
    console.error("createStory error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get feed stories (Active stories from followed users and self, filtered by privacy)
export const getStoriesFeed = async (req, res) => {
  try {
    const currentUserId = req.user._id;

    // Get list of followed users
    const following = await Follow.find({ follower: currentUserId }).select("following");
    const followingIds = following.map((f) => f.following.toString());

    // Check if current user is in close friends list of followed users
    const user = await User.findById(currentUserId).select("closeFriends");

    const now = new Date();

    // Query active non-expired stories
    const stories = await Story.find({
      isDeleted: false,
      isExpired: false,
      expiresAt: { $gt: now },
      $or: [
        { user: currentUserId }, // My own stories (always visible to me)
        { privacy: "public" }, // Public stories visible to everyone
        { user: { $in: followingIds }, privacy: "followers" }, // Followers-only stories
        {
          user: { $in: followingIds },
          privacy: "close_friends",
        },
      ],
    })
      .populate("user", "username fullName profilePicture closeFriends")
      .sort({ createdAt: -1 })
      .lean();

    // Filter out close_friends stories if current user is not in author's closeFriends
    const filteredStories = stories.filter((story) => {
      if (story.user._id.toString() === currentUserId.toString()) return true;
      if (story.privacy === "close_friends") {
        const authorCloseFriends = story.user.closeFriends || [];
        return authorCloseFriends.some((id) => id.toString() === currentUserId.toString());
      }
      return true;
    });

    // Group stories by user for the Instagram-style story bar
    const groupedMap = new Map();

    for (const story of filteredStories) {
      const uid = story.user._id.toString();
      if (!groupedMap.has(uid)) {
        groupedMap.set(uid, {
          user: story.user,
          stories: [],
          hasUnviewed: false,
          latestCreatedAt: story.createdAt,
        });
      }
      groupedMap.get(uid).stories.push(story);
    }

    // Determine which stories have been viewed by current user
    const storyIds = filteredStories.map((s) => s._id);
    const myViews = await StoryView.find({
      user: currentUserId,
      story: { $in: storyIds },
    }).select("story");
    const viewedStoryIds = new Set(myViews.map((v) => v.story.toString()));

    const groupedStories = Array.from(groupedMap.values()).map((group) => {
      const allViewed = group.stories.every((s) => viewedStoryIds.has(s._id.toString()));
      return {
        ...group,
        allViewed,
      };
    });

    // Sort: current user's stories first, then unviewed, then viewed
    groupedStories.sort((a, b) => {
      if (a.user._id.toString() === currentUserId.toString()) return -1;
      if (b.user._id.toString() === currentUserId.toString()) return 1;
      if (!a.allViewed && b.allViewed) return -1;
      if (a.allViewed && !b.allViewed) return 1;
      return new Date(b.latestCreatedAt).getTime() - new Date(a.latestCreatedAt).getTime();
    });

    res.status(200).json({
      success: true,
      stories: groupedStories,
    });
  } catch (error) {
    console.error("getStoriesFeed error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Record a view on a story (real-time updates, unique view prevention)
export const recordStoryView = async (req, res) => {
  try {
    const { id } = req.params;
    const currentUserId = req.user._id;
    const { completed } = req.body;

    const story = await Story.findById(id);
    if (!story || story.isDeleted) {
      return res.status(404).json({ success: false, message: "Story not found" });
    }

    // Atomic insert with upsert or ignore duplicate key error
    let isNewUniqueView = false;
    try {
      const newView = await StoryView.create({
        story: id,
        user: currentUserId,
        completed: Boolean(completed),
      });
      isNewUniqueView = true;
    } catch (err) {
      if (err.code === 11000) {
        // Already viewed - update completion status if finished watching
        if (completed) {
          await StoryView.updateOne(
            { story: id, user: currentUserId, completed: false },
            { $set: { completed: true } }
          );
        }
      } else {
        throw err;
      }
    }

    // Always increment total views count
    story.viewsCount += 1;
    if (isNewUniqueView) {
      story.uniqueViewsCount += 1;
    }
    if (completed) {
      story.completionCount = (story.completionCount || 0) + 1;
    }
    await story.save();

    // Populate viewer info for real-time notification
    const viewer = await User.findById(currentUserId).select("username fullName profilePicture");

    // Real-time socket broadcast to story owner
    try {
      const io = getIO();
      if (io) {
        io.to(`story_${id}`).emit("story:view_update", {
          storyId: id,
          viewsCount: story.viewsCount,
          uniqueViewsCount: story.uniqueViewsCount,
          newViewer: viewer,
          viewedAt: new Date(),
        });
        io.to(`user_${story.user.toString()}`).emit("story:analytics_refresh", {
          storyId: id,
          viewsCount: story.viewsCount,
          uniqueViewsCount: story.uniqueViewsCount,
        });
      }
    } catch (e) {
      console.warn("Socket broadcast warning:", e.message);
    }

    res.status(200).json({
      success: true,
      isNewUniqueView,
      viewsCount: story.viewsCount,
      uniqueViewsCount: story.uniqueViewsCount,
    });
  } catch (error) {
    console.error("recordStoryView error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// React to a story
export const reactToStory = async (req, res) => {
  try {
    const { id } = req.params;
    const { reaction } = req.body; // e.g. "❤️", "😂", "😮", "😢", "👏", "🔥"

    if (!reaction) {
      return res.status(400).json({ success: false, message: "Reaction is required" });
    }

    const story = await Story.findById(id);
    if (!story || story.isDeleted) {
      return res.status(404).json({ success: false, message: "Story not found" });
    }

    const interaction = await StoryInteraction.create({
      story: id,
      user: req.user._id,
      type: "reaction",
      reaction,
    });

    await Story.findByIdAndUpdate(id, { $inc: { reactionsCount: 1 } });

    const user = await User.findById(req.user._id).select("username fullName profilePicture");

    // Real-time update
    try {
      const io = getIO();
      if (io) {
        io.to(`story_${id}`).emit("story:reaction", {
          storyId: id,
          interaction,
          user,
        });
        io.to(`user_${story.user.toString()}`).emit("story:reaction", {
          storyId: id,
          interaction,
          user,
        });
      }
    } catch (e) {
      console.warn("Socket broadcast warning:", e.message);
    }

    res.status(201).json({
      success: true,
      message: "Reaction recorded",
      interaction,
    });
  } catch (error) {
    console.error("reactToStory error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Reply to a story
export const replyToStory = async (req, res) => {
  try {
    const { id } = req.params;
    const { reply } = req.body;

    if (!reply || !reply.trim()) {
      return res.status(400).json({ success: false, message: "Reply text is required" });
    }

    const story = await Story.findById(id);
    if (!story || story.isDeleted) {
      return res.status(404).json({ success: false, message: "Story not found" });
    }

    const interaction = await StoryInteraction.create({
      story: id,
      user: req.user._id,
      type: "reply",
      reply: reply.trim(),
    });

    await Story.findByIdAndUpdate(id, { $inc: { repliesCount: 1 } });

    const user = await User.findById(req.user._id).select("username fullName profilePicture");

    // Real-time update
    try {
      const io = getIO();
      if (io) {
        io.to(`story_${id}`).emit("story:reply", {
          storyId: id,
          interaction,
          user,
        });
        io.to(`user_${story.user.toString()}`).emit("story:reply", {
          storyId: id,
          interaction,
          user,
        });
      }
    } catch (e) {
      console.warn("Socket broadcast warning:", e.message);
    }

    res.status(201).json({
      success: true,
      message: "Reply sent",
      interaction,
    });
  } catch (error) {
    console.error("replyToStory error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Story Analytics Dashboard (Fast, aggregated, real-time supported)
export const getStoryAnalytics = async (req, res) => {
  try {
    const { id } = req.params;
    const story = await Story.findById(id);

    if (!story || story.isDeleted) {
      return res.status(404).json({ success: false, message: "Story not found" });
    }

    // Check authorization: only the story owner (or admin) can view analytics
    if (story.user.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view analytics for this story",
      });
    }

    // 1. Viewer list with timestamps (fast indexed query with pagination support)
    const viewers = await StoryView.find({ story: id })
      .populate("user", "username fullName profilePicture isVerified")
      .sort({ viewedAt: -1 })
      .limit(100)
      .lean();

    // 2. Reactions and Replies lists
    const reactions = await StoryInteraction.find({ story: id, type: "reaction" })
      .populate("user", "username fullName profilePicture")
      .sort({ createdAt: -1 })
      .lean();

    const replies = await StoryInteraction.find({ story: id, type: "reply" })
      .populate("user", "username fullName profilePicture")
      .sort({ createdAt: -1 })
      .lean();

    // 3. Optimized View Timeline (views grouped by hour)
    const timelineData = await StoryView.aggregate([
      { $match: { story: story._id } },
      {
        $group: {
          _id: {
            year: { $year: "$viewedAt" },
            month: { $month: "$viewedAt" },
            day: { $dayOfMonth: "$viewedAt" },
            hour: { $hour: "$viewedAt" },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1, "_id.hour": 1 } },
    ]);

    const formattedTimeline = timelineData.map((item) => {
      const hourStr = `${String(item._id.hour).padStart(2, "0")}:00`;
      return {
        time: `${item._id.day}/${item._id.month} ${hourStr}`,
        views: item.count,
      };
    });

    // 4. Completion rate calculation
    const uniqueViewers = story.uniqueViewsCount || viewers.length;
    const completedCount = story.completionCount || viewers.filter((v) => v.completed).length;
    const completionRate = uniqueViewers > 0 ? Math.round((completedCount / uniqueViewers) * 100) : 0;

    res.status(200).json({
      success: true,
      story: {
        _id: story._id,
        caption: story.caption,
        media: story.media,
        createdAt: story.createdAt,
        expiresAt: story.expiresAt,
        isExpired: story.isExpired,
        privacy: story.privacy,
      },
      analytics: {
        totalViews: story.viewsCount,
        uniqueViewers,
        completionRate: `${completionRate}%`,
        completedCount,
        reactionsCount: story.reactionsCount || reactions.length,
        repliesCount: story.repliesCount || replies.length,
        viewers,
        reactions,
        replies,
        viewTimeline: formattedTimeline,
      },
    });
  } catch (error) {
    console.error("getStoryAnalytics error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Delete story before expiration
export const deleteStory = async (req, res) => {
  try {
    const { id } = req.params;
    const story = await Story.findById(id);

    if (!story) {
      return res.status(404).json({ success: false, message: "Story not found" });
    }

    if (story.user.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Not authorized to delete this story" });
    }

    story.isDeleted = true;
    await story.save();

    res.status(200).json({
      success: true,
      message: "Story deleted successfully",
    });
  } catch (error) {
    console.error("deleteStory error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Add / manage Story Highlights
export const createHighlight = async (req, res) => {
  try {
    const { title, coverUrl, storyIds } = req.body;

    if (!title || !storyIds || storyIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Title and at least one story are required for a highlight",
      });
    }

    const highlight = await StoryHighlight.create({
      user: req.user._id,
      title: title.trim(),
      coverUrl: coverUrl || "",
      stories: storyIds,
    });

    // Mark stories as highlight so they retain special highlight status
    await Story.updateMany({ _id: { $in: storyIds } }, { $set: { isHighlight: true } });

    res.status(201).json({
      success: true,
      message: "Story highlight created successfully",
      highlight,
    });
  } catch (error) {
    console.error("createHighlight error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get user highlights
export const getUserHighlights = async (req, res) => {
  try {
    const { userId } = req.params;
    const highlights = await StoryHighlight.find({ user: userId })
      .populate("stories")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      highlights,
    });
  } catch (error) {
    console.error("getUserHighlights error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get archived stories (expired stories owned by current user with retained analytics)
export const getArchivedStories = async (req, res) => {
  try {
    const stories = await Story.find({
      user: req.user._id,
      isDeleted: false,
      $or: [{ isExpired: true }, { expiresAt: { $lte: new Date() } }],
    })
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      stories,
    });
  } catch (error) {
    console.error("getArchivedStories error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
