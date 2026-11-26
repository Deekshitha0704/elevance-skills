import mongoose from "mongoose";

const storyMediaSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ["image", "video"],
      default: "image",
    },
    duration: {
      type: Number,
      default: 5, // duration in seconds
    },
  },
  { _id: true }
);

const storySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    media: {
      type: [storyMediaSchema],
      validate: [(arr) => arr.length > 0, "At least one media item is required"],
    },
    caption: {
      type: String,
      maxlength: 500,
      default: "",
    },
    privacy: {
      type: String,
      enum: ["public", "followers", "close_friends"],
      default: "public",
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours from creation
      index: true,
    },
    isExpired: {
      type: Boolean,
      default: false,
      index: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
    isHighlight: {
      type: Boolean,
      default: false,
    },
    highlightTitle: {
      type: String,
      default: "",
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    viewsCount: {
      type: Number,
      default: 0,
    },
    uniqueViewsCount: {
      type: Number,
      default: 0,
    },
    reactionsCount: {
      type: Number,
      default: 0,
    },
    repliesCount: {
      type: Number,
      default: 0,
    },
    completionCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for high-performance retrieval and expiration management
storySchema.index({ user: 1, isDeleted: 1, isExpired: 1, createdAt: -1 });
storySchema.index({ expiresAt: 1, isExpired: 1, isDeleted: 1 });
storySchema.index({ privacy: 1, isExpired: 1 });

export default mongoose.model("Story", storySchema);
