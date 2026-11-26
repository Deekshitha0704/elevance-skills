import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    action: {
      type: String, // e.g. "UPDATE_USER", "DELETE_POST", "DELETE_STORY", "DELETE_COMMENT", "UPDATE_SUBSCRIPTION", "UPDATE_REPORT"
      required: true,
      index: true,
    },
    targetResource: {
      type: String, // "User", "Post", "Story", "Comment", "Subscription", "Report"
      required: true,
      index: true,
    },
    targetId: {
      type: String,
      required: true,
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    ipAddress: {
      type: String,
      default: "127.0.0.1",
    },
  },
  {
    timestamps: true,
  }
);

auditLogSchema.index({ createdAt: -1 });

export default mongoose.model("AuditLog", auditLogSchema);
