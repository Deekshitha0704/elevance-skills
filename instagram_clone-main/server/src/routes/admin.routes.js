import express from "express";
import {
  getAdminStats,
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  getAdminPosts,
  deleteAdminPost,
  getAdminStories,
  deleteAdminStory,
  getAdminComments,
  deleteAdminComment,
  getAdminSubscriptions,
  updateAdminSubscription,
  getAdminReports,
  updateAdminReport,
  getAdminScheduledPosts,
  getAdminAuditLogs,
} from "../controllers/admin.controller.js";
import { protect, isAdmin } from "../middleware/auth.middleware.js";

const router = express.Router();

// Enforce authentication AND administrator role on all admin routes
router.use(protect, isAdmin);

// Summary Stats
router.get("/stats", getAdminStats);

// Users CRUD
router.get("/users", getUsers);
router.post("/users", createUser);
router.put("/users/:id", updateUser);
router.delete("/users/:id", deleteUser);

// Posts CRUD
router.get("/posts", getAdminPosts);
router.delete("/posts/:id", deleteAdminPost);

// Stories CRUD
router.get("/stories", getAdminStories);
router.delete("/stories/:id", deleteAdminStory);

// Comments CRUD
router.get("/comments", getAdminComments);
router.delete("/comments/:id", deleteAdminComment);

// Subscriptions
router.get("/subscriptions", getAdminSubscriptions);
router.put("/subscriptions/:id", updateAdminSubscription);

// Reports
router.get("/reports", getAdminReports);
router.put("/reports/:id", updateAdminReport);

// Scheduled Posts
router.get("/scheduled-posts", getAdminScheduledPosts);

// Audit Logs
router.get("/audit-logs", getAdminAuditLogs);

export default router;
