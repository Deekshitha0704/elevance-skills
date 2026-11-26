import express from "express";
import {
  createPost,
  getPosts,
  getUserPosts,
  schedulePost,
  getMyScheduledPosts,
  updateScheduledPost,
  cancelScheduledPost,
} from "../controllers/post.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.get("/", getPosts);
router.post("/", protect, createPost);
router.post("/schedule", protect, schedulePost);
router.get("/scheduled/me", protect, getMyScheduledPosts);
router.put("/scheduled/:id", protect, updateScheduledPost);
router.delete("/scheduled/:id", protect, cancelScheduledPost);
router.get("/:username", getUserPosts);

export default router;
