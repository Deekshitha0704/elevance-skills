import User from "../models/User.model.js";
import Post from "../models/Post.model.js";
import Story from "../models/Story.model.js";
import Comment from "../models/Comment.model.js";
import Subscription from "../models/Subscription.model.js";
import Report from "../models/Report.model.js";
import AuditLog from "../models/AuditLog.model.js";
import bcrypt from "bcrypt";

// Helper: record admin action in audit log
const logAudit = async (req, action, resourceType, resourceId, details = {}) => {
  try {
    await AuditLog.create({
      admin: req.user._id,
      action,
      targetResource: resourceType,
      targetId: resourceId.toString(),
      details,
      ipAddress: req.headers["x-forwarded-for"] || req.socket.remoteAddress || "127.0.0.1",
    });
  } catch (err) {
    console.error("logAudit error:", err.message);
  }
};

// Summary Statistics
export const getAdminStats = async (req, res) => {
  try {
    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      totalPosts,
      publishedPosts,
      scheduledPosts,
      totalStories,
      activeStories,
      totalSubscriptions,
      activeSubscriptions,
      revenueResult,
      totalComments,
      totalReports,
      pendingReports,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ status: "active" }),
      User.countDocuments({ status: "suspended" }),
      Post.countDocuments({ isDeleted: false }),
      Post.countDocuments({ isDeleted: false, status: "published" }),
      Post.countDocuments({ isDeleted: false, status: "scheduled", isScheduled: true }),
      Story.countDocuments({ isDeleted: false }),
      Story.countDocuments({ isDeleted: false, isExpired: false }),
      Subscription.countDocuments(),
      Subscription.countDocuments({ status: "active" }),
      Subscription.aggregate([
        { $match: { status: "active" } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Comment.countDocuments({ isDeleted: false }),
      Report.countDocuments(),
      Report.countDocuments({ status: "pending" }),
    ]);

    const totalRevenue = revenueResult[0]?.total || 0;

    res.status(200).json({
      success: true,
      stats: {
        users: { total: totalUsers, active: activeUsers, suspended: suspendedUsers },
        posts: { total: totalPosts, published: publishedPosts, scheduled: scheduledPosts },
        stories: { total: totalStories, active: activeStories },
        subscriptions: { total: totalSubscriptions, active: activeSubscriptions, totalRevenue },
        engagement: { comments: totalComments, reports: totalReports, pendingReports },
      },
    });
  } catch (error) {
    console.error("getAdminStats error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Users CRUD & Advanced Filter
export const getUsers = async (req, res) => {
  try {
    const {
      search,
      status,
      role,
      plan,
      isVerified,
      startDate,
      endDate,
      sortBy = "createdAt",
      sortOrder = "desc",
      page = 1,
      limit = 10,
    } = req.query;

    const query = {};

    if (search) {
      query.$or = [
        { username: { $regex: search, $options: "i" } },
        { fullName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    if (status) query.status = status;
    if (role) query.role = role;
    if (plan) query["subscription.plan"] = plan;
    if (isVerified !== undefined) query.isVerified = isVerified === "true";

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const users = await User.find(query)
      .sort({ [sortBy]: sortOrder === "asc" ? 1 : -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .select("-password -refreshToken");

    const total = await User.countDocuments(query);

    res.status(200).json({
      success: true,
      users,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createUser = async (req, res) => {
  try {
    const { username, fullName, email, password, role, isVerified, plan } = req.body;
    if (!username || !fullName || !email || !password) {
      return res.status(400).json({ success: false, message: "Missing required fields" });
    }

    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) {
      return res.status(400).json({ success: false, message: "Username or email already in use" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      username,
      fullName,
      email,
      password: hashedPassword,
      role: role || "user",
      isVerified: Boolean(isVerified),
      subscription: {
        plan: plan || "free",
        status: "active",
      },
    });

    await logAudit(req, "CREATE_USER", "User", user._id, { username, email, role });

    res.status(201).json({ success: true, message: "User created by admin", user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { fullName, role, status, isVerified, plan } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (fullName !== undefined) user.fullName = fullName;
    if (role !== undefined) user.role = role;
    if (status !== undefined) user.status = status;
    if (isVerified !== undefined) user.isVerified = isVerified;
    if (plan !== undefined) {
      if (!user.subscription) user.subscription = {};
      user.subscription.plan = plan;
    }

    await user.save();
    await logAudit(req, "UPDATE_USER", "User", user._id, { role, status, isVerified, plan });

    res.status(200).json({ success: true, message: "User updated successfully", user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    await User.findByIdAndDelete(id);
    await Post.updateMany({ user: id }, { $set: { isDeleted: true } });
    await Story.updateMany({ user: id }, { $set: { isDeleted: true } });

    await logAudit(req, "DELETE_USER", "User", id, { username: user.username, email: user.email });

    res.status(200).json({ success: true, message: "User and associated data removed" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Posts Management & Advanced Filters
export const getAdminPosts = async (req, res) => {
  try {
    const {
      search,
      visibility,
      status,
      isScheduled,
      startDate,
      endDate,
      page = 1,
      limit = 10,
    } = req.query;

    const query = { isDeleted: false };

    if (search) {
      query.$or = [
        { caption: { $regex: search, $options: "i" } },
        { location: { $regex: search, $options: "i" } },
      ];
    }

    if (visibility) query.visibility = visibility;
    if (status) query.status = status;
    if (isScheduled !== undefined) query.isScheduled = isScheduled === "true";

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const posts = await Post.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate("user", "username fullName profilePicture email");

    const total = await Post.countDocuments(query);

    res.status(200).json({
      success: true,
      posts,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteAdminPost = async (req, res) => {
  try {
    const { id } = req.params;
    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ success: false, message: "Post not found" });
    }

    post.isDeleted = true;
    await post.save();

    await logAudit(req, "DELETE_POST", "Post", id, { caption: post.caption });

    res.status(200).json({ success: true, message: "Post deleted by admin" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Stories Management & Advanced Filters
export const getAdminStories = async (req, res) => {
  try {
    const { privacy, isExpired, search, page = 1, limit = 10 } = req.query;
    const query = { isDeleted: false };

    if (privacy) query.privacy = privacy;
    if (isExpired !== undefined) query.isExpired = isExpired === "true";

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const stories = await Story.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate("user", "username fullName profilePicture email");

    const total = await Story.countDocuments(query);

    res.status(200).json({
      success: true,
      stories,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteAdminStory = async (req, res) => {
  try {
    const { id } = req.params;
    const story = await Story.findById(id);
    if (!story) {
      return res.status(404).json({ success: false, message: "Story not found" });
    }

    story.isDeleted = true;
    await story.save();

    await logAudit(req, "DELETE_STORY", "Story", id, { caption: story.caption });

    res.status(200).json({ success: true, message: "Story deleted by admin" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Comments Management
export const getAdminComments = async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const query = { isDeleted: false };
    if (search) query.text = { $regex: search, $options: "i" };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const comments = await Comment.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate("user", "username fullName profilePicture")
      .populate("post", "caption");

    const total = await Comment.countDocuments(query);

    res.status(200).json({
      success: true,
      comments,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteAdminComment = async (req, res) => {
  try {
    const { id } = req.params;
    await Comment.findByIdAndUpdate(id, { isDeleted: true });
    await logAudit(req, "DELETE_COMMENT", "Comment", id);
    res.status(200).json({ success: true, message: "Comment deleted by admin" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Subscriptions Management
export const getAdminSubscriptions = async (req, res) => {
  try {
    const { plan, status, search, page = 1, limit = 10 } = req.query;
    const query = {};

    if (plan) query.plan = plan;
    if (status) query.status = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const subscriptions = await Subscription.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate("user", "username fullName email");

    const total = await Subscription.countDocuments(query);

    res.status(200).json({
      success: true,
      subscriptions,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateAdminSubscription = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, plan } = req.body;

    const sub = await Subscription.findById(id);
    if (!sub) return res.status(404).json({ success: false, message: "Subscription not found" });

    if (status) sub.status = status;
    if (plan) sub.plan = plan;
    await sub.save();

    await User.findByIdAndUpdate(sub.user, {
      "subscription.status": sub.status,
      "subscription.plan": sub.plan,
    });

    await logAudit(req, "UPDATE_SUBSCRIPTION", "Subscription", id, { status, plan });

    res.status(200).json({ success: true, message: "Subscription updated", subscription: sub });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Reports Management
export const getAdminReports = async (req, res) => {
  try {
    const { status, targetType, page = 1, limit = 10 } = req.query;
    const query = {};

    if (status) query.status = status;
    if (targetType) query.targetType = targetType;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const reports = await Report.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate("reporter", "username email");

    const total = await Report.countDocuments(query);

    res.status(200).json({
      success: true,
      reports,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateAdminReport = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, moderationNotes } = req.body;

    const report = await Report.findById(id);
    if (!report) return res.status(404).json({ success: false, message: "Report not found" });

    if (status) report.status = status;
    if (moderationNotes) report.moderationNotes = moderationNotes;
    report.resolvedBy = req.user._id;
    await report.save();

    await logAudit(req, "UPDATE_REPORT", "Report", id, { status, moderationNotes });

    res.status(200).json({ success: true, message: "Report updated", report });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Scheduled Posts Section for Admin Dashboard
export const getAdminScheduledPosts = async (req, res) => {
  try {
    const { status, search, startDate, endDate, page = 1, limit = 10 } = req.query;
    const query = { isDeleted: false, isScheduled: true };

    if (status) query.status = status;
    if (search) query.caption = { $regex: search, $options: "i" };

    if (startDate || endDate) {
      query.scheduledPublishAt = {};
      if (startDate) query.scheduledPublishAt.$gte = new Date(startDate);
      if (endDate) query.scheduledPublishAt.$lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const posts = await Post.find(query)
      .sort({ scheduledPublishAt: 1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate("user", "username fullName email");

    const total = await Post.countDocuments(query);

    res.status(200).json({
      success: true,
      posts,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Audit Logs
export const getAdminAuditLogs = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const logs = await AuditLog.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate("admin", "username email");

    const total = await AuditLog.countDocuments();

    res.status(200).json({
      success: true,
      logs,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
