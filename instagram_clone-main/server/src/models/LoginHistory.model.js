import mongoose from "mongoose";

const loginHistorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    email: {
      type: String,
      required: true,
      index: true,
    },
    browser: {
      type: String, // e.g. "Google Chrome", "Microsoft Edge", "Firefox", "Safari"
      required: true,
    },
    os: {
      type: String, // e.g. "Windows 11", "macOS", "Android", "iOS", "Linux"
      required: true,
    },
    deviceType: {
      type: String, // "Desktop", "Laptop", "Mobile"
      enum: ["Desktop", "Laptop", "Mobile"],
      required: true,
      index: true,
    },
    ipAddress: {
      type: String,
      default: "127.0.0.1",
    },
    loginDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    status: {
      type: String,
      enum: ["success", "failed", "pending_otp"],
      required: true,
      index: true,
    },
    failureReason: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

loginHistorySchema.index({ user: 1, loginDate: -1 });

export default mongoose.model("LoginHistory", loginHistorySchema);
