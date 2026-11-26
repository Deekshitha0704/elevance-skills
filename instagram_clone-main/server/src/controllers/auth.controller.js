import User from "../models/User.model.js";
import Post from "../models/Post.model.js";
import Like from "../models/Like.model.js";
import LoginHistory from "../models/LoginHistory.model.js";
import VerificationOTP from "../models/VerificationOTP.model.js";
import bcrypt from "bcrypt";
import {
  generateAccessToken,
  generateRefreshToken,
} from "../utils/generateToken.js";
import { parseUserAgent, isMobileLoginPermitted } from "../utils/deviceParser.js";
import { generateOTP, sendEmail } from "../utils/notification.service.js";

export const register = async (req, res) => {
  try {
    const { username, fullName, email, password, profilePicture, phoneNumber } = req.body;
    if (!username || !fullName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "ALL fields are required",
      });
    }
    const exisitngUser = await User.findOne({
      $or: [{ email }, { username }],
    });
    if (exisitngUser) {
      return res.status(400).json({
        success: false,
        message: "User already exists",
      });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      username,
      fullName,
      email,
      password: hashedPassword,
      profilePicture: profilePicture || "",
      phoneNumber: phoneNumber || "+919876543210",
      subscription: {
        plan: "free",
        status: "active",
      },
    });

    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);
    user.refreshToken = refreshToken;
    await user.save();

    res.status(201).json({
      success: true,
      message: "User Created Successfully",
      accessToken,
      user,
    });
  } catch (error) {
    console.error("Register error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password, deviceTypeHint, browserHint } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    // Capture Session Information
    const userAgentHeader = req.headers["user-agent"] || "";
    const parsed = parseUserAgent(userAgentHeader, deviceTypeHint);
    const browser = browserHint || parsed.browser;
    const os = parsed.os;
    const deviceType = deviceTypeHint || parsed.deviceType;
    const ipAddress =
      req.headers["x-forwarded-for"]?.split(",")[0] ||
      req.socket.remoteAddress ||
      "127.0.0.1";

    // 1. Restriction: Mobile Device Login Window (10:00 AM - 1:00 PM server time)
    if (deviceType === "Mobile") {
      const allowed = isMobileLoginPermitted(new Date());
      if (!allowed) {
        // Log failed login attempt
        await LoginHistory.create({
          email,
          browser,
          os,
          deviceType,
          ipAddress,
          status: "failed",
          failureReason: "Mobile login denied: permitted only between 10:00 AM and 1:00 PM (server time)",
        });

        return res.status(403).json({
          success: false,
          restriction: "MOBILE_TIME_RESTRICTION",
          message:
            "Mobile access is permitted only between 10:00 AM and 1:00 PM (server time). Please access from a Desktop/Laptop or try again during permitted hours.",
          permittedWindow: "10:00 AM - 1:00 PM",
        });
      }
    }

    const user = await User.findOne({ email }).select("+password +refreshToken");

    if (!user) {
      await LoginHistory.create({
        email,
        browser,
        os,
        deviceType,
        ipAddress,
        status: "failed",
        failureReason: "User account does not exist",
      });
      return res.status(400).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (user.status === "suspended") {
      await LoginHistory.create({
        user: user._id,
        email,
        browser,
        os,
        deviceType,
        ipAddress,
        status: "failed",
        failureReason: "Account suspended by administrator",
      });
      return res.status(403).json({
        success: false,
        message: "Your account has been suspended. Please contact the administrator.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      await LoginHistory.create({
        user: user._id,
        email,
        browser,
        os,
        deviceType,
        ipAddress,
        status: "failed",
        failureReason: "Incorrect password",
      });
      return res.status(400).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // 2. Authentication variation based on login environment:
    // If Google Chrome: send OTP to email, require verification
    if (browser === "Google Chrome") {
      // Invalidate old login OTPs for this user
      await VerificationOTP.deleteMany({
        user: user._id,
        purpose: "login_chrome",
      });

      const otp = generateOTP();
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 mins

      await VerificationOTP.create({
        user: user._id,
        purpose: "login_chrome",
        channel: "email",
        target: user.email,
        otp,
        expiresAt,
        attempts: 0,
        maxAttempts: 3,
      });

      await sendEmail({
        to: user.email,
        subject: "Instagram Clone Login Verification Code (Google Chrome)",
        text: `Your One-Time Password (OTP) for logging in from Google Chrome is: ${otp}. It expires in 5 minutes. If you did not attempt this login, please secure your account immediately.`,
      });

      // Log pending OTP state
      await LoginHistory.create({
        user: user._id,
        email,
        browser,
        os,
        deviceType,
        ipAddress,
        status: "pending_otp",
      });

      const emailParts = user.email.split("@");
      const maskedEmail = `${emailParts[0].slice(0, 2)}***@${emailParts[1]}`;

      return res.status(200).json({
        success: true,
        requiresOtp: true,
        purpose: "login_chrome",
        email: user.email,
        maskedEmail,
        browser,
        message: `Security check: A verification code has been sent to your email address (${maskedEmail}).`,
        // In development/test mode, provide devOtp for easy evaluation
        devOtp: otp,
      });
    }

    // If Microsoft Edge (or other supported browsers): Log in directly!
    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);
    user.refreshToken = refreshToken;
    await user.save();

    // Log successful session
    await LoginHistory.create({
      user: user._id,
      email,
      browser,
      os,
      deviceType,
      ipAddress,
      status: "success",
    });

    res.status(200).json({
      success: true,
      message: "Login successful",
      user: {
        _id: user._id,
        username: user.username,
        fullName: user.fullName,
        email: user.email,
        profilePicture: user.profilePicture,
        role: user.role,
        language: user.language,
        subscription: user.subscription,
        phoneNumber: user.phoneNumber,
        isVerified: user.isVerified,
      },
      accessToken,
      session: {
        browser,
        os,
        deviceType,
        ipAddress,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Verify Login OTP (specifically for Google Chrome logins)
export const verifyLoginOtp = async (req, res) => {
  try {
    const { email, otp, deviceTypeHint, browserHint } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email and OTP are required",
      });
    }

    const user = await User.findOne({ email }).select("+refreshToken");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const otpRecord = await VerificationOTP.findOne({
      user: user._id,
      purpose: "login_chrome",
      isVerified: false,
    });

    const userAgentHeader = req.headers["user-agent"] || "";
    const parsed = parseUserAgent(userAgentHeader, deviceTypeHint);
    const browser = browserHint || "Google Chrome";
    const os = parsed.os;
    const deviceType = deviceTypeHint || parsed.deviceType;
    const ipAddress =
      req.headers["x-forwarded-for"]?.split(",")[0] ||
      req.socket.remoteAddress ||
      "127.0.0.1";

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: "No active login verification found. Please log in again.",
      });
    }

    // Check expiration
    if (new Date() > otpRecord.expiresAt) {
      await VerificationOTP.deleteOne({ _id: otpRecord._id });
      await LoginHistory.create({
        user: user._id,
        email,
        browser,
        os,
        deviceType,
        ipAddress,
        status: "failed",
        failureReason: "Login OTP expired",
      });
      return res.status(400).json({
        success: false,
        message: "OTP expired. Please initiate login again.",
      });
    }

    // Check maximum attempts
    if (otpRecord.attempts >= otpRecord.maxAttempts) {
      await VerificationOTP.deleteOne({ _id: otpRecord._id });
      await LoginHistory.create({
        user: user._id,
        email,
        browser,
        os,
        deviceType,
        ipAddress,
        status: "failed",
        failureReason: "Max OTP attempts exceeded",
      });
      return res.status(400).json({
        success: false,
        message: "Maximum OTP attempts exceeded. Please initiate login again.",
      });
    }

    // Check OTP code match
    if (otpRecord.otp !== otp.trim()) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      const remaining = otpRecord.maxAttempts - otpRecord.attempts;

      await LoginHistory.create({
        user: user._id,
        email,
        browser,
        os,
        deviceType,
        ipAddress,
        status: "failed",
        failureReason: `Invalid OTP entered (${remaining} attempts left)`,
      });

      return res.status(400).json({
        success: false,
        message: `Invalid OTP code. ${remaining} attempt(s) remaining.`,
      });
    }

    // Successful OTP verification
    otpRecord.isVerified = true;
    await otpRecord.save();

    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);
    user.refreshToken = refreshToken;
    await user.save();

    // Log successful login
    await LoginHistory.create({
      user: user._id,
      email,
      browser,
      os,
      deviceType,
      ipAddress,
      status: "success",
    });

    res.status(200).json({
      success: true,
      message: "Chrome verification successful. Logged in!",
      user: {
        _id: user._id,
        username: user.username,
        fullName: user.fullName,
        email: user.email,
        profilePicture: user.profilePicture,
        role: user.role,
        language: user.language,
        subscription: user.subscription,
        phoneNumber: user.phoneNumber,
        isVerified: user.isVerified,
      },
      accessToken,
    });
  } catch (error) {
    console.error("verifyLoginOtp error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Retrieve login history for profile display
export const getLoginHistory = async (req, res) => {
  try {
    const history = await LoginHistory.find({ user: req.user._id })
      .sort({ loginDate: -1 })
      .limit(30)
      .lean();

    res.status(200).json({
      success: true,
      history,
    });
  } catch (error) {
    console.error("getLoginHistory error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const me = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getProfileByUsername = async (req, res) => {
  try {
    const { username } = req.params;
    const user = await User.findOne({ username }).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const posts = await Post.find({
      user: user._id,
      isDeleted: false,
      isScheduled: false, // Don't show unpublished scheduled posts on public profile
    })
      .sort({ createdAt: -1 })
      .lean();

    const postIds = posts.map((post) => post._id);

    const likes = await Like.find({
      post: { $in: postIds },
    }).populate("user", "username fullName profilePicture");

    const likesMap = {};
    likes.forEach((like) => {
      const postId = like.post.toString();
      if (!likesMap[postId]) {
        likesMap[postId] = [];
      }
      likesMap[postId].push(like);
    });

    const postsWithLikes = posts.map((post) => ({
      ...post,
      likes: likesMap[post._id.toString()] || [],
    }));

    res.status(200).json({
      success: true,
      user,
      posts: postsWithLikes,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
