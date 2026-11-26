// Subscription Plan Limits and Validation

export const PLAN_LIMITS = {
  free: {
    name: "Free Plan",
    price: 0,
    maxPosts: 1,
  },
  bronze: {
    name: "Bronze Plan",
    price: 100,
    maxPosts: 3,
  },
  silver: {
    name: "Silver Plan",
    price: 300,
    maxPosts: 5,
  },
  gold: {
    name: "Gold Plan",
    price: 1000,
    maxPosts: Infinity, // Unlimited
  },
};

export const checkPostQuota = async (User, Post, userId) => {
  const user = await User.findById(userId);
  if (!user) {
    return { allowed: false, message: "User not found" };
  }

  const planKey = user.subscription?.plan || "free";
  const planConfig = PLAN_LIMITS[planKey] || PLAN_LIMITS.free;

  // Gold plan has unlimited posts
  if (planConfig.maxPosts === Infinity) {
    return {
      allowed: true,
      plan: planKey,
      limit: "Unlimited",
      currentPosts: 0,
      remaining: "Unlimited",
    };
  }

  // Count active non-deleted published and scheduled posts
  const postCount = await Post.countDocuments({
    user: userId,
    isDeleted: false,
    status: { $in: ["published", "scheduled"] },
  });

  if (postCount >= planConfig.maxPosts) {
    return {
      allowed: false,
      plan: planKey,
      limit: planConfig.maxPosts,
      currentPosts: postCount,
      remaining: 0,
      message: `You have reached the maximum post limit (${planConfig.maxPosts} post${planConfig.maxPosts > 1 ? "s" : ""}) for the ${planConfig.name}. Please upgrade your subscription plan to create or schedule more posts.`,
    };
  }

  return {
    allowed: true,
    plan: planKey,
    limit: planConfig.maxPosts,
    currentPosts: postCount,
    remaining: planConfig.maxPosts - postCount,
  };
};
