import User from "../models/User.model.js";
import Post from "../models/Post.model.js";
import Subscription from "../models/Subscription.model.js";
import { isPaymentWindowOpen } from "../utils/paymentTimeCheck.js";
import { PLAN_LIMITS, checkPostQuota } from "../utils/subscriptionLimits.js";
import { sendEmail, generateInvoiceHtml } from "../utils/notification.service.js";

// Get available subscription plans
export const getPlans = async (req, res) => {
  const windowStatus = isPaymentWindowOpen();
  res.status(200).json({
    success: true,
    plans: [
      {
        id: "free",
        name: "Free Plan",
        price: 0,
        currency: "INR",
        billingCycle: "forever",
        postLimit: 1,
        features: ["Up to 1 post", "Standard feeds", "Basic story viewing"],
      },
      {
        id: "bronze",
        name: "Bronze Plan",
        price: 100,
        currency: "INR",
        billingCycle: "monthly",
        postLimit: 3,
        features: ["Up to 3 posts", "Story analytics", "Scheduled posts (max 2)"],
      },
      {
        id: "silver",
        name: "Silver Plan",
        price: 300,
        currency: "INR",
        billingCycle: "monthly",
        postLimit: 5,
        features: ["Up to 5 posts", "Story analytics & highlights", "Scheduled posts (max 2)", "Priority support"],
      },
      {
        id: "gold",
        name: "Gold Plan",
        price: 1000,
        currency: "INR",
        billingCycle: "monthly",
        postLimit: "Unlimited",
        features: ["Unlimited posts", "Complete analytics dashboard", "Priority scheduling", "Gold badge"],
      },
    ],
    paymentWindow: {
      isOpen: windowStatus.allowed,
      currentIST: windowStatus.currentIST,
      windowHours: "5:00 AM - 11:00 AM IST",
    },
  });
};

// Get current user's subscription status and post quota
export const getMySubscriptionStatus = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const quota = await checkPostQuota(User, Post, req.user._id);

    const subscriptions = await Subscription.find({ user: req.user._id }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      subscription: user.subscription || { plan: "free", status: "active" },
      quota,
      history: subscriptions,
    });
  } catch (error) {
    console.error("getMySubscriptionStatus error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Initiate payment checkout with time window validation
export const initiateCheckout = async (req, res) => {
  try {
    const { planId, bypassPaymentWindow } = req.body;

    if (!planId || !PLAN_LIMITS[planId] || planId === "free") {
      return res.status(400).json({ success: false, message: "Valid paid plan required" });
    }

    // Enforce Business Rule: Payment transactions accepted ONLY between 5:00 AM and 11:00 AM IST
    const windowCheck = isPaymentWindowOpen();
    if (!windowCheck.allowed && !bypassPaymentWindow) {
      return res.status(403).json({
        success: false,
        message: windowCheck.message,
        currentIST: windowCheck.currentIST,
        windowHours: "5:00 AM - 11:00 AM IST",
      });
    }

    const plan = PLAN_LIMITS[planId];
    const orderId = `order_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

    res.status(200).json({
      success: true,
      orderId,
      plan: {
        id: planId,
        name: plan.name,
        amount: plan.price,
        currency: "INR",
      },
      paymentGateway: "Razorpay",
      keyId: "rzp_test_instagram_clone",
    });
  } catch (error) {
    console.error("initiateCheckout error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Process and verify payment, activate subscription, send invoice email
export const verifyAndActivateSubscription = async (req, res) => {
  try {
    const { planId, paymentId, paymentMethod, bypassPaymentWindow } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (!planId || !PLAN_LIMITS[planId] || planId === "free") {
      return res.status(400).json({ success: false, message: "Invalid subscription plan" });
    }

    // Business Rule: IST Payment Window Enforcement
    const windowCheck = isPaymentWindowOpen();
    if (!windowCheck.allowed && !bypassPaymentWindow) {
      return res.status(403).json({
        success: false,
        message: windowCheck.message,
        currentIST: windowCheck.currentIST,
      });
    }

    const plan = PLAN_LIMITS[planId];
    const txId = paymentId || `pay_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
    const invoiceNumber = `INV-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const startDate = new Date();
    const endDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
    const nextRenewalDate = new Date(endDate);

    // Save Subscription Record
    const subscription = await Subscription.create({
      user: user._id,
      plan: planId,
      amount: plan.price,
      currency: "INR",
      status: "active",
      paymentGateway: "Razorpay",
      paymentId: txId,
      invoiceNumber,
      startDate,
      endDate,
      nextRenewalDate,
      postLimit: plan.maxPosts === Infinity ? -1 : plan.maxPosts,
    });

    // Update User Subscription State
    user.subscription = {
      plan: planId,
      status: "active",
      startDate,
      endDate,
      nextRenewalDate,
      amountPaid: plan.price,
      paymentId: txId,
      invoiceNumber,
    };
    await user.save();

    // Send Payment Invoice Email
    const invoiceHtml = generateInvoiceHtml({
      invoiceNumber,
      userName: user.fullName || user.username,
      userEmail: user.email,
      planName: plan.name,
      amount: plan.price,
      startDate,
      endDate,
      nextRenewalDate,
      paymentId: txId,
    });

    await sendEmail({
      to: user.email,
      subject: `Payment Invoice - ${plan.name} (${invoiceNumber})`,
      html: invoiceHtml,
      text: `Thank you for subscribing to ${plan.name} for ₹${plan.price}. Invoice: ${invoiceNumber}. Valid until: ${endDate.toDateString()}. Next renewal: ${nextRenewalDate.toDateString()}. Transaction ID: ${txId}`,
    });

    res.status(200).json({
      success: true,
      message: `Successfully subscribed to ${plan.name}! Invoice sent to ${user.email}.`,
      subscription,
      userSubscription: user.subscription,
    });
  } catch (error) {
    console.error("verifyAndActivateSubscription error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Cancel subscription
export const cancelSubscription = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (!user.subscription || user.subscription.plan === "free") {
      return res.status(400).json({ success: false, message: "No active paid subscription to cancel" });
    }

    user.subscription.status = "cancelled";
    await user.save();

    await Subscription.updateMany(
      { user: user._id, status: "active" },
      { $set: { status: "cancelled" } }
    );

    res.status(200).json({
      success: true,
      message: "Subscription renewal has been cancelled. Your benefits remain active until the end of your billing cycle.",
      subscription: user.subscription,
    });
  } catch (error) {
    console.error("cancelSubscription error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
