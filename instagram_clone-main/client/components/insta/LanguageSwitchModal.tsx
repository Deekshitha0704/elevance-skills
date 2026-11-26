"use client";

import React, { useState, useEffect } from "react";
import { useLanguage } from "@/lib/LanguageContext";
import { LanguageCode } from "@/lib/i18n";
import { X, Globe, Mail, Phone, ShieldCheck, Clock, CheckCircle } from "lucide-react";

export default function LanguageSwitchModal() {
  const {
    language,
    languages,
    t,
    openSwitchModal,
    setOpenSwitchModal,
    pendingLang,
    setPendingLang,
    requestLanguageSwitch,
    verifyLanguageSwitch,
    otpData,
  } = useLanguage();

  const [step, setStep] = useState<"select" | "otp">("select");
  const [targetLang, setTargetLang] = useState<LanguageCode | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(300);

  useEffect(() => {
    if (pendingLang && otpData) {
      setTargetLang(pendingLang);
      setStep("otp");
      setTimeLeft(300);
    } else {
      setStep("select");
    }
  }, [pendingLang, otpData]);

  // Countdown timer
  useEffect(() => {
    if (step !== "otp" || timeLeft <= 0) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [step, timeLeft]);

  if (!openSwitchModal) return null;

  const handleSelectLang = async (code: LanguageCode) => {
    if (code === language) {
      setOpenSwitchModal(false);
      return;
    }
    setTargetLang(code);
    setLoading(true);
    try {
      await requestLanguageSwitch(code);
      setStep("otp");
      setTimeLeft(300);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode || !targetLang) return;
    setLoading(true);
    try {
      const ok = await verifyLanguageSwitch(otpCode, targetLang);
      if (ok) {
        setStep("select");
        setOtpCode("");
      }
    } finally {
      setLoading(false);
    }
  };

  const selectedTargetInfo = languages.find((l) => l.code === targetLang);

  return (
    <div className="fixed inset-0 z-[200] bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-[460px] shadow-2xl overflow-hidden animate-in fade-in duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-[#0095f6]" />
            <h3 className="font-semibold text-base text-zinc-900 dark:text-zinc-100">
              {step === "select" ? t("languageSettings") : t("otpVerificationTitle")}
            </h3>
          </div>
          <button
            onClick={() => {
              setOpenSwitchModal(false);
              setStep("select");
              setPendingLang(null);
            }}
            className="p-1 rounded-full text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        {step === "select" ? (
          <div className="p-5">
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
              {t("selectLanguage")}
            </p>

            <div className="grid grid-cols-1 gap-2">
              {languages.map((lang) => {
                const isCurrent = lang.code === language;
                return (
                  <button
                    key={lang.code}
                    onClick={() => handleSelectLang(lang.code)}
                    disabled={loading}
                    className={`flex items-center justify-between p-3.5 rounded-xl border text-left transition-all ${
                      isCurrent
                        ? "border-[#0095f6] bg-[#0095f6]/5 dark:bg-[#0095f6]/10 text-zinc-900 dark:text-zinc-100 font-semibold"
                        : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 text-zinc-800 dark:text-zinc-200"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{lang.flag}</span>
                      <div>
                        <div className="text-sm font-medium">{lang.nativeName}</div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400">
                          {lang.name}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {lang.code === "fr" ? (
                        <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 font-medium">
                          <Mail size={12} /> Email OTP
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium">
                          <Phone size={12} /> Mobile OTP
                        </span>
                      )}
                      {isCurrent && <CheckCircle size={18} className="text-[#0095f6]" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <form onSubmit={handleVerify} className="p-6">
            <div className="flex flex-col items-center text-center mb-6">
              <div className="w-12 h-12 rounded-full bg-[#0095f6]/10 text-[#0095f6] flex items-center justify-center mb-3">
                <ShieldCheck size={26} />
              </div>

              <h4 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Switching to {selectedTargetInfo?.name} ({selectedTargetInfo?.nativeName})
              </h4>

              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2 max-w-sm">
                {targetLang === "fr" ? t("otpSentEmail") : t("otpSentMobile")}
              </p>

              {otpData?.maskedTarget && (
                <div className="mt-2 text-xs font-semibold px-2.5 py-1 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                  Sent to: {otpData.maskedTarget}
                </div>
              )}

              {/* Dev helper badge for evaluation */}
              {otpData?.devOtp && (
                <div className="mt-3 text-xs bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-lg px-3 py-1.5 font-mono">
                  Evaluation OTP: <strong>{otpData.devOtp}</strong>
                </div>
              )}
            </div>

            <div className="mb-4">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                {t("enterOtp")}
              </label>
              <input
                type="text"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                autoFocus
                className="w-full text-center text-2xl tracking-[0.4em] font-mono py-3 px-4 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#0095f6]"
              />
            </div>

            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 mb-6">
              <div className="flex items-center gap-1">
                <Clock size={13} />
                <span>
                  {t("otpExpiresIn")}: {Math.floor(timeLeft / 60)}:
                  {String(timeLeft % 60).padStart(2, "0")}
                </span>
              </div>
              <button
                type="button"
                onClick={() => targetLang && requestLanguageSwitch(targetLang)}
                className="text-[#0095f6] hover:underline"
              >
                {t("resendOtp")}
              </button>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setStep("select")}
                className="flex-1 py-2.5 px-4 rounded-xl border border-zinc-300 dark:border-zinc-700 text-sm font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading || otpCode.length !== 6}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#0095f6] hover:bg-[#1877f2] disabled:opacity-50 text-white text-sm font-semibold transition-colors shadow-md shadow-[#0095f6]/20"
              >
                {loading ? "Verifying..." : t("verifyAndApply")}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
