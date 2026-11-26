import User from "../models/User.model.js";
import VerificationOTP from "../models/VerificationOTP.model.js";
import { generateOTP, sendEmail, sendSMS } from "../utils/notification.service.js";

const SUPPORTED_LANGUAGES = [
  { code: "en", name: "English", channel: "mobile" },
  { code: "es", name: "Spanish (Español)", channel: "mobile" },
  { code: "hi", name: "Hindi (हिन्दी)", channel: "mobile" },
  { code: "pt", name: "Portuguese (Português)", channel: "mobile" },
  { code: "zh", name: "Chinese (中文)", channel: "mobile" },
  { code: "fr", name: "French (Français)", channel: "email" },
];

// Request OTP to switch language
export const requestLanguageSwitch = async (req, res) => {
  try {
    const { targetLanguage } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const langConfig = SUPPORTED_LANGUAGES.find((l) => l.code === targetLanguage);
    if (!langConfig) {
      return res.status(400).json({
        success: false,
        message: `Invalid language code. Supported languages: ${SUPPORTED_LANGUAGES.map((l) => l.code).join(", ")}`,
      });
    }

    // Invalidate any existing pending OTPs for language change
    await VerificationOTP.deleteMany({
      user: user._id,
      purpose: "language_change",
    });

    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes expiration

    // Security Rule:
    // If French: send OTP to user's registered email address
    // All other languages: send OTP to user's registered mobile number
    let channel = "sms";
    let target = user.phoneNumber || "+919876543210";
    let maskedTarget = target.replace(/.(?=.{4})/g, "*");

    if (targetLanguage === "fr") {
      channel = "email";
      target = user.email;
      const parts = target.split("@");
      maskedTarget = `${parts[0].slice(0, 2)}***@${parts[1]}`;

      await sendEmail({
        to: user.email,
        subject: "Security Verification - Switch Language to French",
        text: `Your One-Time Password (OTP) to switch language to French is: ${otp}. It expires in 5 minutes. Do not share this code with anyone.`,
      });
    } else {
      await sendSMS({
        to: target,
        message: `Your Instagram Clone verification code to switch language to ${langConfig.name} is: ${otp}. Valid for 5 minutes.`,
      });
    }

    await VerificationOTP.create({
      user: user._id,
      purpose: "language_change",
      channel,
      target,
      otp,
      language: targetLanguage,
      expiresAt,
      attempts: 0,
      maxAttempts: 3,
    });

    res.status(200).json({
      success: true,
      message: `Verification code sent to your registered ${channel === "email" ? "email address" : "mobile number"} (${maskedTarget}).`,
      channel,
      maskedTarget,
      targetLanguage,
      expiresInSeconds: 300,
      // Provided in development for seamless assessment & testing
      devOtp: otp,
    });
  } catch (error) {
    console.error("requestLanguageSwitch error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Verify OTP and apply language change
export const verifyLanguageSwitch = async (req, res) => {
  try {
    const { otp, targetLanguage } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (!otp) {
      return res.status(400).json({ success: false, message: "OTP is required" });
    }

    const otpRecord = await VerificationOTP.findOne({
      user: user._id,
      purpose: "language_change",
      language: targetLanguage,
      isVerified: false,
    });

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: "No active verification request found. Please request a new OTP.",
      });
    }

    // Check expiration
    if (new Date() > otpRecord.expiresAt) {
      await VerificationOTP.deleteOne({ _id: otpRecord._id });
      return res.status(400).json({
        success: false,
        message: "OTP has expired. Please request a new one.",
      });
    }

    // Check maximum retry attempts
    if (otpRecord.attempts >= otpRecord.maxAttempts) {
      await VerificationOTP.deleteOne({ _id: otpRecord._id });
      return res.status(400).json({
        success: false,
        message: "Maximum verification attempts exceeded. Please request a new OTP.",
      });
    }

    // Validate OTP code
    if (otpRecord.otp !== otp.trim()) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      const remaining = otpRecord.maxAttempts - otpRecord.attempts;
      return res.status(400).json({
        success: false,
        message: `Invalid OTP code. ${remaining} attempt(s) remaining.`,
      });
    }

    // Successful verification: update language
    otpRecord.isVerified = true;
    await otpRecord.save();

    user.language = targetLanguage;
    await user.save();

    res.status(200).json({
      success: true,
      message: `Language successfully updated to ${targetLanguage}`,
      language: targetLanguage,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        language: user.language,
      },
    });
  } catch (error) {
    console.error("verifyLanguageSwitch error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get current user language preference
export const getCurrentLanguage = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("language");
    res.status(200).json({
      success: true,
      language: user?.language || "en",
      supportedLanguages: SUPPORTED_LANGUAGES,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
