import Post from "../models/Post.model.js";
import User from "../models/User.model.js";
import Story from "../models/Story.model.js";
import { sendEmail } from "./notification.service.js";
import { getIO } from "../socket.js";

let schedulerInterval = null;

export const runSchedulerJobs = async () => {
  const now = new Date();

  // ==========================================
  // JOB 1: Publish Scheduled Posts
  // ==========================================
  try {
    const duePosts = await Post.find({
      isScheduled: true,
      status: "scheduled",
      scheduledPublishAt: { $lte: now },
    }).populate("user", "username email");

    for (const post of duePosts) {
      try {
        post.status = "published";
        post.isScheduled = false;
        post.publishError = "";
        await post.save();

        if (post.user) {
          await User.findByIdAndUpdate(post.user._id, { $inc: { PostCount: 1 } });

          // Send confirmation email to user
          await sendEmail({
            to: post.user.email,
            subject: "Your Scheduled Post is Now Live! 🎉",
            text: `Hi ${post.user.username},\n\nYour scheduled post "${post.caption?.slice(0, 50) || "Media Post"}" has been successfully published to your feed!\n\nPublished at: ${now.toLocaleString()}`,
          });

          // Broadcast real-time feed update
          try {
            const io = getIO();
            if (io) {
              io.emit("post:published", { postId: post._id, user: post.user });
            }
          } catch (e) {}
        }

        console.log(`[Scheduler] Successfully published scheduled post: ${post._id}`);
      } catch (err) {
        console.error(`[Scheduler] Error publishing post ${post._id}:`, err.message);
        post.publishRetryCount = (post.publishRetryCount || 0) + 1;
        post.publishError = err.message;

        // If retried 3 times without success, mark as failed
        if (post.publishRetryCount >= 3) {
          post.status = "failed";
          post.isScheduled = false;
        }
        await post.save();
      }
    }
  } catch (err) {
    console.error("[Scheduler] Error in scheduled posts worker:", err);
  }

  // ==========================================
  // JOB 2: Expire and Archive Stories (24h)
  // ==========================================
  try {
    const expiredResult = await Story.updateMany(
      {
        isExpired: false,
        isDeleted: false,
        expiresAt: { $lte: now },
      },
      {
        $set: {
          isExpired: true,
          isArchived: true, // Analytics retained indefinitely in archive
        },
      }
    );

    if (expiredResult.modifiedCount > 0) {
      console.log(`[Scheduler] Auto-expired ${expiredResult.modifiedCount} stories past 24 hours`);
      try {
        const io = getIO();
        if (io) {
          io.emit("story:expired_batch", { count: expiredResult.modifiedCount });
        }
      } catch (e) {}
    }
  } catch (err) {
    console.error("[Scheduler] Error in story expiration worker:", err);
  }
};

export const initScheduler = () => {
  if (schedulerInterval) clearInterval(schedulerInterval);

  console.log("⏰ Background Scheduler Initialized (interval: 15s)");
  // Run once immediately, then every 15 seconds
  runSchedulerJobs();
  schedulerInterval = setInterval(runSchedulerJobs, 15000);
};

export const stopScheduler = () => {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
  }
};
