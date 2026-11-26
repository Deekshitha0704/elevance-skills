import mongoose from "mongoose";

const storyInteractionSchema = new mongoose.Schema(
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
    type: {
      type: String,
      enum: ["reaction", "reply"],
      required: true,
    },
    reaction: {
      type: String, // e.g., "❤️", "😂", "😮", "😢", "👏", "🔥"
      default: "",
    },
    reply: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

storyInteractionSchema.index({ story: 1, type: 1, createdAt: -1 });

export default mongoose.model("StoryInteraction", storyInteractionSchema);
