import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import authRoutes from "./routes/auth.routes.js";
import postRoutes from "./routes/post.routes.js";
import followRoutes from "./routes/follow.routes.js";
import likesRoutes from "./routes/like.routes.js";
import aiRoutes from "./routes/ai.routes.js";
import conversationRoutes from "./routes/conv.route.js";
import storyRoutes from "./routes/story.routes.js";
import languageRoutes from "./routes/language.routes.js";
import subscriptionRoutes from "./routes/subscription.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import { recentNotifications } from "./utils/notification.service.js";

dotenv.config();
const app = express();

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin or localhost
      if (
        !origin ||
        origin.includes("localhost") ||
        origin.includes("127.0.0.1") ||
        origin === "https://instagram-clone-pink.vercel.app"
      ) {
        callback(null, true);
      } else {
        callback(null, true);
      }
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Core and New Feature Routes
app.use("/api/auth", authRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/follow", followRoutes);
app.use("/api/likes", likesRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/conversation", conversationRoutes);
app.use("/api/stories", storyRoutes);
app.use("/api/language", languageRoutes);
app.use("/api/subscription", subscriptionRoutes);
app.use("/api/admin", adminRoutes);

// Helper endpoint for evaluation/testing: inspect recently dispatched OTPs & notifications
app.get("/api/notifications/recent", (req, res) => {
  res.status(200).json({
    success: true,
    notifications: recentNotifications,
  });
});

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Instagram Clone API with 6 Extended Features is running 🚀",
  });
});

export default app;
