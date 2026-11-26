import mongoose from "mongoose";

const storyViewSchema = new mongoose.Schema(
  {
    story: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Story",
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    viewedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    completed: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate view records per user per story at database level
storyViewSchema.index({ story: 1, user: 1 }, { unique: true });
storyViewSchema.index({ story: 1, viewedAt: -1 });

export default mongoose.model("StoryView", storyViewSchema);
