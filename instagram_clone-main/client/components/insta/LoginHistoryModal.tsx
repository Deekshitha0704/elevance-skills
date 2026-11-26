"use client";

import React, { useState, useEffect } from "react";
import axiosInstance from "@/lib/axios";
import { X, Shield, Smartphone, Laptop, Monitor, CheckCircle, XCircle, Clock } from "lucide-react";

interface LoginHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function LoginHistoryModal({ isOpen, onClose }: LoginHistoryModalProps) {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      axiosInstance
        .get("/api/auth/login-history")
        .then((res) => {
          if (res.data?.success) {
            setHistory(res.data.history || []);
          }
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const getDeviceIcon = (type: string) => {
    if (type === "Mobile") return <Smartphone className="w-5 h-5 text-blue-500" />;
    if (type === "Laptop") return <Laptop className="w-5 h-5 text-purple-500" />;
    return <Monitor className="w-5 h-5 text-emerald-500" />;
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-[560px] max-h-[85vh] shadow-2xl overflow-hidden flex flex-col animate-in fade-in duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#0095f6]" />
            <div>
              <h3 className="font-semibold text-base text-zinc-900 dark:text-zinc-100">
                Login History & Security
              </h3>
              <p className="text-[11px] text-zinc-500">
                Detailed session and device monitoring
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 flex-1 overflow-y-auto space-y-3">
          {loading ? (
            <div className="py-12 text-center text-zinc-400 text-xs">
              Loading session records...
            </div>
          ) : history.length === 0 ? (
            <div className="py-12 text-center text-zinc-400 text-xs">
              No recent login records found.
            </div>
          ) : (
            history.map((record, idx) => (
              <div
                key={record._id || idx}
                className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/40 flex items-start justify-between gap-3 text-xs"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-zinc-200/60 dark:bg-zinc-700/60 shrink-0 mt-0.5">
                    {getDeviceIcon(record.deviceType)}
                  </div>
                  <div>
                    <div className="font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                      <span>{record.browser || "Unknown Browser"}</span>
                      <span className="text-[10px] font-normal px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300">
                        {record.deviceType}
                      </span>
                    </div>

                    <div className="text-zinc-500 dark:text-zinc-400 mt-1 flex flex-wrap gap-2 text-[11px]">
                      <span>OS: {record.os || "Unknown"}</span>
                      <span>•</span>
                      <span>IP: {record.ipAddress || "127.0.0.1"}</span>
                    </div>

                    {record.failureReason && (
                      <p className="text-rose-500 text-[11px] mt-1">
                        Reason: {record.failureReason}
                      </p>
                    )}

                    <div className="text-zinc-400 text-[10px] mt-1 flex items-center gap-1">
                      <Clock size={11} />
                      {new Date(record.loginDate).toLocaleString()}
                    </div>
                  </div>
                </div>

                <div>
                  {record.status === "success" ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle size={12} /> Success
                    </span>
                  ) : record.status === "pending_otp" ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
                      <Clock size={12} /> Pending OTP
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400">
                      <XCircle size={12} /> Failed
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
