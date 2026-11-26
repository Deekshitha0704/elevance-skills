import mongoose from "mongoose";

const subscriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    plan: {
      type: String,
      enum: ["free", "bronze", "silver", "gold"],
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: "INR",
    },
    status: {
      type: String,
      enum: ["active", "cancelled", "expired", "failed"],
      default: "active",
      index: true,
    },
    paymentGateway: {
      type: String,
      default: "Razorpay",
    },
    paymentId: {
      type: String,
      required: true,
      unique: true,
    },
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    endDate: {
      type: Date,
      required: true,
    },
    nextRenewalDate: {
      type: Date,
      required: true,
    },
    postLimit: {
      type: Number, // 1 for free, 3 for bronze, 5 for silver, -1 for gold (unlimited)
      required: true,
    },
    cardLast4: {
      type: String,
      default: "4242",
    },
  },
  {
    timestamps: true,
  }
);

subscriptionSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model("Subscription", subscriptionSchema);
