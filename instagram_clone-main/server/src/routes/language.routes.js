import express from "express";
import {
  requestLanguageSwitch,
  verifyLanguageSwitch,
  getCurrentLanguage,
} from "../controllers/language.controller.js";
import { isAuthenticated } from "../middleware/auth.middleware.js";

const router = express.Router();

router.get("/current", isAuthenticated, getCurrentLanguage);
router.post("/request-switch", isAuthenticated, requestLanguageSwitch);
router.post("/verify-switch", isAuthenticated, verifyLanguageSwitch);

export default router;
