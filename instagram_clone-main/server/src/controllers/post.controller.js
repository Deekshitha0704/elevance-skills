import User from "../models/User.model.js";
import Post from "../models/Post.model.js";
import Like from "../models/Like.model.js";
import Comment from "../models/Comment.model.js";
import { checkPostQuota } from "../utils/subscriptionLimits.js";

// Standard immediate post creation with subscription quota validation
export const createPost = async (req, res) => {
  try {
    const { caption, location, media, taggedUsers, visibility } = req.body;

    if (!media || media.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please upload at least one image or video",
      });
    }

    // Validate user subscription quota
    const quota = await checkPostQuota(User, Post, req.user._id);
    if (!quota.allowed) {
      return res.status(403).json({
        success: false,
        quotaExceeded: true,
        message: quota.message,
        plan: quota.plan,
        limit: quota.limit,
      });
    }

    const post = await Post.create({
      user: req.user._id,
      caption: caption || "",
      location: location || "",
      media,
      taggedUsers: taggedUsers || [],
      visibility: visibility || "public",
      status: "published",
      isScheduled: false,
    });

    await User.findByIdAndUpdate(req.user._id, {
      $inc: { PostCount: 1 },
    });

    res.status(201).json({
      success: true,
      message: "Post Created Successfully",
      post,
    });
  } catch (error) {
    console.error("createPost error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Schedule post for future publication with strict validation rules
export const schedulePost = async (req, res) => {
  try {
    const { caption, location, media, taggedUsers, visibility, scheduledPublishAt } = req.body;

    if (!media || media.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one image or video is required for scheduling",
      });
    }

    if (!scheduledPublishAt) {
      return res.status(400).json({
        success: false,
        message: "Scheduled publish date and time is required",
      });
    }

    const targetDate = new Date(scheduledPublishAt);
    if (isNaN(targetDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid scheduled date/time format",
      });
    }

    // Rule 1: Posts can only be scheduled for future dates
    if (targetDate.getTime() <= Date.now()) {
      return res.status(400).json({
        success: false,
        message: "Scheduled publish time must be in the future",
      });
    }

    // Rule 2: Subscription plan posting limit enforcement
    const quota = await checkPostQuota(User, Post, req.user._id);
    if (!quota.allowed) {
      return res.status(403).json({
        success: false,
        quotaExceeded: true,
        message: `Scheduling blocked: ${quota.message}`,
        plan: quota.plan,
        limit: quota.limit,
      });
    }

    // Rule 3: Maximum 2 scheduled posts at any given time per user
    const activeScheduledCount = await Post.countDocuments({
      user: req.user._id,
      isScheduled: true,
      status: "scheduled",
      isDeleted: false,
    });

    if (activeScheduledCount >= 2) {
      return res.status(400).json({
        success: false,
        maxScheduledExceeded: true,
        message: "You can have a maximum of 2 scheduled posts at any given time. Please publish, reschedule, or cancel an existing scheduled post.",
      });
    }

    // Create scheduled post (hidden from regular feeds)
    const post = await Post.create({
      user: req.user._id,
      caption: caption || "",
      location: location || "",
      media,
      taggedUsers: taggedUsers || [],
      visibility: visibility || "public",
      isScheduled: true,
      scheduledPublishAt: targetDate,
      status: "scheduled",
    });

    res.status(201).json({
      success: true,
      message: `Post successfully scheduled for ${targetDate.toLocaleString()}`,
      post,
    });
  } catch (error) {
    console.error("schedulePost error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get current user's scheduled posts
export const getMyScheduledPosts = async (req, res) => {
  try {
    const posts = await Post.find({
      user: req.user._id,
      isScheduled: true,
      isDeleted: false,
    }).sort({ scheduledPublishAt: 1 });

    res.status(200).json({
      success: true,
      count: posts.length,
      posts,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Edit / Reschedule scheduled post
export const updateScheduledPost = async (req, res) => {
  try {
    const { id } = req.params;
    const { caption, location, media, scheduledPublishAt } = req.body;

    const post = await Post.findOne({
      _id: id,
      user: req.user._id,
      isScheduled: true,
      isDeleted: false,
    });

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Scheduled post not found or already published",
      });
    }

    if (post.status !== "scheduled") {
      return res.status(400).json({
        success: false,
        message: `Cannot edit post with status: ${post.status}`,
      });
    }

    if (scheduledPublishAt) {
      const targetDate = new Date(scheduledPublishAt);
      if (isNaN(targetDate.getTime()) || targetDate.getTime() <= Date.now()) {
        return res.status(400).json({
          success: false,
          message: "New scheduled time must be in the future",
        });
      }
      post.scheduledPublishAt = targetDate;
    }

    if (caption !== undefined) post.caption = caption;
    if (location !== undefined) post.location = location;
    if (media && Array.isArray(media) && media.length > 0) post.media = media;

    await post.save();

    res.status(200).json({
      success: true,
      message: "Scheduled post updated successfully",
      post,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Cancel scheduled post
export const cancelScheduledPost = async (req, res) => {
  try {
    const { id } = req.params;

    const post = await Post.findOne({
      _id: id,
      user: req.user._id,
      isScheduled: true,
      isDeleted: false,
    });

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Scheduled post not found",
      });
    }

    post.status = "cancelled";
    post.isScheduled = false;
    await post.save();

    res.status(200).json({
      success: true,
      message: "Scheduled post cancelled successfully",
      post,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get feed posts (Only published posts, excluding hidden scheduled posts)
export const getPosts = async (req, res) => {
  try {
    const posts = await Post.find({
      isDeleted: false,
      isScheduled: false,
      status: "published",
    })
      .sort({ createdAt: -1 })
      .populate("user", "username fullName profilePicture isVerified")
      .lean();

    const postsWithLikes = await Promise.all(
      posts.map(async (post) => {
        const likes = await Like.find({ post: post._id }).populate(
          "user",
          "username fullName profilePicture"
        );
        const comments = await Comment.find({ post: post._id, isDeleted: false })
          .populate("user", "username fullName profilePicture")
          .sort({ createdAt: -1 })
          .limit(10);

        return {
          ...post,
          likes,
          comments,
        };
      })
    );

    res.status(200).json({
      success: true,
      posts: postsWithLikes,
    });
  } catch (error) {
    console.error("getPosts error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getUserPosts = async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    const posts = await Post.find({
      user: user._id,
      isDeleted: false,
      isScheduled: false,
      status: "published",
    }).sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      posts,
    });
  } catch (error) {
    console.error("getUserPosts error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
