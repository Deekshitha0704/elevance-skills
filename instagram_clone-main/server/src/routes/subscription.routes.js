import express from "express";
import {
  getPlans,
  getMySubscriptionStatus,
  initiateCheckout,
  verifyAndActivateSubscription,
  cancelSubscription,
} from "../controllers/subscription.controller.js";
import { isAuthenticated } from "../middleware/auth.middleware.js";

const router = express.Router();

router.get("/plans", getPlans);
router.get("/my-status", isAuthenticated, getMySubscriptionStatus);
router.post("/checkout", isAuthenticated, initiateCheckout);
router.post("/verify", isAuthenticated, verifyAndActivateSubscription);
router.post("/cancel", isAuthenticated, cancelSubscription);

export default router;
