import mongoose from "mongoose";

const verificationOTPSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    purpose: {
      type: String,
      enum: ["login_chrome", "language_change"],
      required: true,
      index: true,
    },
    channel: {
      type: String,
      enum: ["email", "sms"],
      required: true,
    },
    target: {
      type: String, // email address or phone number
      required: true,
    },
    otp: {
      type: String,
      required: true,
    },
    language: {
      type: String, // target language for language_change
      default: "",
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    maxAttempts: {
      type: Number,
      default: 3,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Auto-expire documents after expiration
verificationOTPSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("VerificationOTP", verificationOTPSchema);
