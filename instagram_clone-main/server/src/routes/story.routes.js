import express from "express";
import {
  createStory,
  getStoriesFeed,
  recordStoryView,
  reactToStory,
  replyToStory,
  getStoryAnalytics,
  deleteStory,
  createHighlight,
  getUserHighlights,
  getArchivedStories,
} from "../controllers/story.controller.js";
import { isAuthenticated } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/", isAuthenticated, createStory);
router.get("/feed", isAuthenticated, getStoriesFeed);
router.get("/archived", isAuthenticated, getArchivedStories);
router.post("/:id/view", isAuthenticated, recordStoryView);
router.post("/:id/react", isAuthenticated, reactToStory);
router.post("/:id/reply", isAuthenticated, replyToStory);
router.get("/:id/analytics", isAuthenticated, getStoryAnalytics);
router.delete("/:id", isAuthenticated, deleteStory);
router.post("/highlights", isAuthenticated, createHighlight);
router.get("/highlights/user/:userId", isAuthenticated, getUserHighlights);

export default router;
