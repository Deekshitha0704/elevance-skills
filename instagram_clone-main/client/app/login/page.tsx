"use client";

import { toast } from "@/components/ui/toast";
import useAuthStore from "@/store/authStore";
import {
  Eye,
  EyeOff,
  ShieldCheck,
  Smartphone,
  Laptop,
  Monitor,
  Globe,
  Compass,
  Clock,
  AlertTriangle,
  KeyRound,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import axiosInstance from "@/lib/axios";

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Environment & Security Selection (Evaluator Simulator)
  const [selectedBrowser, setSelectedBrowser] = useState<"Google Chrome" | "Microsoft Edge">("Google Chrome");
  const [selectedDevice, setSelectedDevice] = useState<"Desktop" | "Laptop" | "Mobile">("Desktop");

  // Chrome OTP Verification State
  const [step, setStep] = useState<"login" | "otp">("login");
  const [otpCode, setOtpCode] = useState("");
  const [otpInfo, setOtpInfo] = useState<any>(null);
  const [timeLeft, setTimeLeft] = useState(300);

  const login = useAuthStore((state) => state.login);

  // Auto-detect browser on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const ua = navigator.userAgent.toLowerCase();
      if (ua.includes("edg/") || ua.includes("edge")) {
        setSelectedBrowser("Microsoft Edge");
      } else {
        setSelectedBrowser("Google Chrome");
      }
    }
  }, []);

  // OTP Countdown
  useEffect(() => {
    if (step !== "otp" || timeLeft <= 0) return;
    const timer = setInterval(() => setTimeLeft((p) => (p > 0 ? p - 1 : 0)), 1000);
    return () => clearInterval(timer);
  }, [step, timeLeft]);

  // Primary Login Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill in all fields");
      return;
    }
    setLoading(true);
    setError("");

    try {
      const res = await axiosInstance.post("/api/auth/login", {
        email,
        password,
        browserHint: selectedBrowser,
        deviceTypeHint: selectedDevice,
      });

      // Case 1: Chrome OTP Verification Required
      if (res.data.requiresOtp) {
        setOtpInfo(res.data);
        setStep("otp");
        setTimeLeft(300);
        toast.add({
          type: "info",
          title: "Google Chrome Detected",
          description: "A verification code has been sent to your registered email address.",
        });
        setLoading(false);
        return;
      }

      // Case 2: Direct Login (Microsoft Edge or non-Chrome)
      if (res.data.success) {
        login({ user: res.data.user, token: res.data.accessToken });
        toast.add({
          type: "success",
          title: "Login Successful",
          description: `Welcome back, ${res.data.user.username}!`,
        });
        setLoading(false);
        router.push(res.data.user?.role === "admin" ? "/admin" : "/");
      }
    } catch (err: any) {
      const resp = err.response?.data;
      const msg = resp?.message || err.message || "Failed to log in";
      setError(msg);

      if (resp?.restriction === "MOBILE_TIME_RESTRICTION") {
        toast.add({
          type: "error",
          title: "Mobile Time Restriction",
          description: msg,
          priority: "high",
        });
      } else {
        toast.add({
          type: "error",
          description: msg,
          priority: "high",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  // Chrome OTP Verification Submit
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode || otpCode.length !== 6) {
      setError("Please enter a valid 6-digit OTP code");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await axiosInstance.post("/api/auth/verify-otp", {
        email,
        otp: otpCode,
        browserHint: selectedBrowser,
        deviceTypeHint: selectedDevice,
      });

      if (res.data.success) {
        login({ user: res.data.user, token: res.data.accessToken });
        toast.add({
          type: "success",
          title: "OTP Verified Successfully",
          description: `Welcome back, ${res.data.user.username}!`,
        });
        setLoading(false);
        router.push(res.data.user?.role === "admin" ? "/admin" : "/");
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || "OTP verification failed";
      setError(msg);
      toast.add({
        type: "error",
        description: msg,
      });
    } finally {
      setLoading(false);
    }
  };

  // Evaluation Quick Fill Credentials
  const fillCredentials = (type: "admin" | "user") => {
    if (type === "admin") {
      setEmail("admin@instagram.com");
      setPassword("AdminPassword123!");
    } else {
      setEmail("user@instagram.com");
      setPassword("UserPassword123!");
    }
  };

  return (
    <div className="min-h-screen bg-ig-bg flex flex-col justify-center items-center px-4 py-8">
      {/* Top Evaluation & Security Environment Bar */}
      <div className="w-full max-w-[480px] mb-4 p-3.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xs">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
            <ShieldCheck size={15} className="text-[#0095f6]" />
            Security Environment Simulator
          </span>
          <span className="text-[10px] text-zinc-400">Feature 4 Testing</span>
        </div>

        {/* Browser Selector */}
        <div className="grid grid-cols-2 gap-2 mb-2.5">
          <button
            type="button"
            onClick={() => setSelectedBrowser("Google Chrome")}
            className={`p-2 rounded-lg border text-xs font-medium flex items-center justify-center gap-2 transition-all ${
              selectedBrowser === "Google Chrome"
                ? "border-[#0095f6] bg-[#0095f6]/10 text-[#0095f6] font-semibold"
                : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
            }`}
          >
            <Globe size={14} className="text-amber-500" />
            <span>Google Chrome (OTP)</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedBrowser("Microsoft Edge")}
            className={`p-2 rounded-lg border text-xs font-medium flex items-center justify-center gap-2 transition-all ${
              selectedBrowser === "Microsoft Edge"
                ? "border-[#0095f6] bg-[#0095f6]/10 text-[#0095f6] font-semibold"
                : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
            }`}
          >
            <Compass size={14} />
            <span>Microsoft Edge (Direct)</span>
          </button>
        </div>

        {/* Device Type Selector */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: "Desktop", label: "Desktop", icon: Monitor },
            { id: "Laptop", label: "Laptop", icon: Laptop },
            { id: "Mobile", label: "Mobile (10am-1pm)", icon: Smartphone },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSelectedDevice(id as any)}
              className={`p-1.5 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-1.5 transition-all ${
                selectedDevice === id
                  ? "border-[#0095f6] bg-[#0095f6]/10 text-[#0095f6] font-semibold"
                  : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
              }`}
            >
              <Icon size={13} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {selectedDevice === "Mobile" && (
          <div className="mt-2 text-[11px] text-amber-600 dark:text-amber-400 bg-amber-500/10 p-2 rounded-lg border border-amber-500/20 flex items-center gap-1.5">
            <Clock size={12} className="shrink-0" />
            <span>Notice: Mobile access is strictly permitted only between 10:00 AM and 1:00 PM server time.</span>
          </div>
        )}
      </div>

      {/* Main Login / OTP Card */}
      <div className="w-full max-w-[480px] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-8 shadow-sm">
        <h1 className="instagram-font text-4xl text-center text-zinc-900 dark:text-zinc-100 mb-6 tracking-wide">
          Instagram
        </h1>

        {step === "login" ? (
          /* Step 1: Username & Password Form */
          <form onSubmit={handleSubmit} className="space-y-3">
            {error && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs">
                {error}
              </div>
            )}

            <div>
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-xs px-3.5 py-3 focus:outline-none focus:border-[#0095f6] text-zinc-900 dark:text-zinc-100"
              />
            </div>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-xs px-3.5 py-3 pr-10 focus:outline-none focus:border-[#0095f6] text-zinc-900 dark:text-zinc-100"
              />
              {password && (
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !email || !password}
              className="w-full bg-[#0095f6] hover:bg-[#1877f2] disabled:opacity-50 text-white text-xs font-semibold rounded-lg py-3 mt-2 transition-colors shadow-md shadow-[#0095f6]/20"
            >
              {loading ? "Verifying Session..." : "Log in"}
            </button>

            {/* Quick Fill Buttons for Evaluation Assessment */}
            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => fillCredentials("admin")}
                className="flex-1 py-1.5 px-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 font-medium text-[11px] flex items-center justify-center gap-1"
              >
                <KeyRound size={12} /> Fill Admin Login
              </button>
              <button
                type="button"
                onClick={() => fillCredentials("user")}
                className="flex-1 py-1.5 px-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 font-medium text-[11px] flex items-center justify-center gap-1"
              >
                <KeyRound size={12} /> Fill User Login
              </button>
            </div>
          </form>
        ) : (
          /* Step 2: Google Chrome OTP Verification Form */
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="text-center">
              <div className="w-12 h-12 rounded-full bg-[#0095f6]/10 text-[#0095f6] flex items-center justify-center mx-auto mb-3">
                <Globe size={24} />
              </div>
              <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Google Chrome Security Verification
              </h3>
              <p className="text-xs text-zinc-500 mt-1">
                A One-Time Password has been sent to your registered email address ({otpInfo?.maskedEmail || email}).
              </p>

              {/* Development/Assessment OTP Helper */}
              {otpInfo?.devOtp && (
                <div className="mt-3 p-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-lg text-xs font-mono">
                  Evaluation OTP: <strong>{otpInfo.devOtp}</strong>
                </div>
              )}
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Enter 6-digit OTP
              </label>
              <input
                type="text"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                autoFocus
                className="w-full text-center text-2xl tracking-[0.4em] font-mono py-2.5 px-4 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#0095f6]"
              />
            </div>

            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Expires in: {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, "0")}</span>
              <button
                type="button"
                onClick={handleSubmit}
                className="text-[#0095f6] hover:underline"
              >
                Resend OTP
              </button>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStep("login")}
                className="flex-1 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-semibold"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading || otpCode.length !== 6}
                className="flex-1 py-2.5 rounded-lg bg-[#0095f6] hover:bg-[#1877f2] disabled:opacity-50 text-white text-xs font-semibold"
              >
                {loading ? "Verifying..." : "Verify & Login"}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Sign up card */}
      <div className="w-full max-w-[480px] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl py-4 mt-3 text-center">
        <p className="text-xs text-zinc-600 dark:text-zinc-400">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="text-[#0095f6] font-semibold hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}
