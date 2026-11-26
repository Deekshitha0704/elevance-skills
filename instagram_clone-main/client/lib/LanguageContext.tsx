"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { LanguageCode, translations, SUPPORTED_LANGUAGES, LanguageInfo } from "./i18n";
import axiosInstance from "./axios";
import { toast } from "@/components/ui/toast";

interface LanguageContextType {
  language: LanguageCode;
  t: (key: string) => string;
  languages: LanguageInfo[];
  requestLanguageSwitch: (targetLang: LanguageCode) => Promise<any>;
  verifyLanguageSwitch: (otp: string, targetLang: LanguageCode) => Promise<boolean>;
  openSwitchModal: boolean;
  setOpenSwitchModal: (open: boolean) => void;
  pendingLang: LanguageCode | null;
  otpData: any;
  setPendingLang: (lang: LanguageCode | null) => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [openSwitchModal, setOpenSwitchModal] = useState(false);
  const [pendingLang, setPendingLang] = useState<LanguageCode | null>(null);
  const [otpData, setOtpData] = useState<any>(null);

  // Load language preference from localStorage and optionally user profile
  useEffect(() => {
    const savedLang = localStorage.getItem("preferred_language") as LanguageCode;
    if (savedLang && translations[savedLang]) {
      setLanguage(savedLang);
    }

    // Try fetching from server if logged in
    const token = localStorage.getItem("accessToken");
    if (token) {
      axiosInstance
        .get("/api/language/current")
        .then((res) => {
          if (res.data?.language && translations[res.data.language as LanguageCode]) {
            setLanguage(res.data.language);
            localStorage.setItem("preferred_language", res.data.language);
          }
        })
        .catch(() => {});
    }
  }, []);

  const t = (key: string): string => {
    return translations[language]?.[key] || translations.en?.[key] || key;
  };

  const requestLanguageSwitch = async (targetLang: LanguageCode) => {
    try {
      const res = await axiosInstance.post("/api/language/request-switch", {
        targetLanguage: targetLang,
      });

      if (res.data.success) {
        setPendingLang(targetLang);
        setOtpData(res.data);
        return res.data;
      }
    } catch (err: any) {
      toast.add({
        type: "error",
        title: err.response?.data?.message || "Failed to initiate language switch",
      });
      throw err;
    }
  };

  const verifyLanguageSwitch = async (otp: string, targetLang: LanguageCode): Promise<boolean> => {
    try {
      const res = await axiosInstance.post("/api/language/verify-switch", {
        otp,
        targetLanguage: targetLang,
      });

      if (res.data.success) {
        setLanguage(targetLang);
        localStorage.setItem("preferred_language", targetLang);
        setPendingLang(null);
        setOtpData(null);
        setOpenSwitchModal(false);

        toast.add({
          type: "success",
          title: `Language changed to ${SUPPORTED_LANGUAGES.find((l) => l.code === targetLang)?.name}`,
        });

        return true;
      }
      return false;
    } catch (err: any) {
      toast.add({
        type: "error",
        title: err.response?.data?.message || "Verification failed",
      });
      return false;
    }
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        t,
        languages: SUPPORTED_LANGUAGES,
        requestLanguageSwitch,
        verifyLanguageSwitch,
        openSwitchModal,
        setOpenSwitchModal,
        pendingLang,
        otpData,
        setPendingLang,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};
