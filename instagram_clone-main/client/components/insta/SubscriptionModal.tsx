"use client";

import React, { useState, useEffect } from "react";
import axiosInstance from "@/lib/axios";
import { toast } from "@/components/ui/toast";
import {
  X,
  CreditCard,
  Check,
  Clock,
  Sparkles,
  AlertCircle,
  FileText,
  ShieldAlert,
} from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function SubscriptionModal({ isOpen, onClose, onSuccess }: SubscriptionModalProps) {
  const { t } = useLanguage();
  const [plans, setPlans] = useState<any[]>([]);
  const [myStatus, setMyStatus] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [paymentWindow, setPaymentWindow] = useState<any>({ isOpen: true, currentIST: "" });
  const [selectedPlan, setSelectedPlan] = useState<string>("bronze");
  const [bypassWindow, setBypassWindow] = useState(false);
  const [invoice, setInvoice] = useState<any>(null);

  const fetchPlansAndStatus = async () => {
    try {
      const [plansRes, statusRes] = await Promise.all([
        axiosInstance.get("/api/subscription/plans"),
        axiosInstance.get("/api/subscription/my-status"),
      ]);

      if (plansRes.data?.plans) {
        setPlans(plansRes.data.plans);
        setPaymentWindow(plansRes.data.paymentWindow);
      }
      if (statusRes.data) {
        setMyStatus(statusRes.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchPlansAndStatus();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubscribe = async (planId: string) => {
    if (planId === "free") return;

    setLoading(true);
    try {
      // 1. Checkout initiation
      await axiosInstance.post("/api/subscription/checkout", {
        planId,
        bypassPaymentWindow: bypassWindow,
      });

      // 2. Complete and verify payment
      const verifyRes = await axiosInstance.post("/api/subscription/verify", {
        planId,
        bypassPaymentWindow: bypassWindow,
        paymentMethod: "Razorpay / UPI",
      });

      if (verifyRes.data.success) {
        setInvoice(verifyRes.data.subscription);
        toast.add({
          type: "success",
          title: verifyRes.data.message || "Payment successful! Subscription activated.",
        });
        fetchPlansAndStatus();
        if (onSuccess) onSuccess();
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || "Payment failed";
      toast.add({
        type: "error",
        title: msg,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-[850px] shadow-2xl overflow-hidden my-8 animate-in fade-in duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-[#0095f6]" />
            <div>
              <h3 className="font-semibold text-base text-zinc-900 dark:text-zinc-100">
                {t("plansAndPricing")}
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Regulate posting activity and access premium Instagram features
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Current Quota & Payment Window Status Banner */}
        <div className="px-6 py-3 bg-zinc-50 dark:bg-zinc-800/50 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-medium text-zinc-700 dark:text-zinc-300">Current Plan:</span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#0095f6]/10 text-[#0095f6] font-semibold uppercase">
              {myStatus?.subscription?.plan || "free"}
            </span>
            <span className="text-zinc-400">|</span>
            <span className="text-zinc-600 dark:text-zinc-400">
              Posts: <strong>{myStatus?.quota?.currentPosts || 0}</strong> /{" "}
              {myStatus?.quota?.limit === "Unlimited" ? "Unlimited" : myStatus?.quota?.limit || 1}
            </span>
          </div>

          {/* Payment Window Notification */}
          <div className="flex items-center gap-2">
            <Clock size={14} className={paymentWindow.isOpen ? "text-emerald-500" : "text-amber-500"} />
            <span className="text-zinc-600 dark:text-zinc-400">
              Payment Window: <strong>5:00 AM – 11:00 AM IST</strong>
            </span>
            {paymentWindow.isOpen ? (
              <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium text-[11px]">
                ● Open Now ({paymentWindow.currentIST})
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 font-medium text-[11px]">
                ● Closed ({paymentWindow.currentIST})
              </span>
            )}
          </div>
        </div>

        {/* Payment Window Restriction Notice (if closed) */}
        {!paymentWindow.isOpen && (
          <div className="mx-6 mt-4 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-3">
            <ShieldAlert size={18} className="shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div className="flex-1">
              <strong>Business Rule Enforced:</strong> Payments are accepted only between{" "}
              <strong>5:00 AM and 11:00 AM IST</strong>. Current IST time is{" "}
              <strong>{paymentWindow.currentIST}</strong>.
              <div className="mt-2 flex items-center gap-2">
                <label className="flex items-center gap-1.5 cursor-pointer font-medium text-amber-700 dark:text-amber-400">
                  <input
                    type="checkbox"
                    checked={bypassWindow}
                    onChange={(e) => setBypassWindow(e.target.checked)}
                    className="rounded text-[#0095f6]"
                  />
                  <span>Evaluation mode: Enable test payment outside IST window</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Invoice Success Alert */}
        {invoice && (
          <div className="mx-6 mt-4 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-sm flex items-center gap-1.5">
                <FileText size={16} /> Subscription Active! Invoice #{invoice.invoiceNumber}
              </span>
              <span className="font-mono bg-emerald-500/20 px-2 py-0.5 rounded text-[11px]">
                TxID: {invoice.paymentId}
              </span>
            </div>
            <p>
              An official payment invoice has been sent to your registered email address with plan
              validity until <strong>{new Date(invoice.endDate).toLocaleDateString()}</strong>.
            </p>
          </div>
        )}

        {/* Plans Grid */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-4 gap-4">
          {plans.map((p) => {
            const isCurrent = myStatus?.subscription?.plan === p.id;
            const isSelected = selectedPlan === p.id;

            return (
              <div
                key={p.id}
                onClick={() => setSelectedPlan(p.id)}
                className={`cursor-pointer rounded-2xl border p-4.5 flex flex-col justify-between transition-all relative ${
                  p.id === "gold"
                    ? "border-amber-400/60 bg-gradient-to-b from-amber-500/5 to-transparent"
                    : isSelected
                    ? "border-[#0095f6] ring-2 ring-[#0095f6]/20 bg-[#0095f6]/5"
                    : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 bg-white dark:bg-zinc-900"
                }`}
              >
                {p.id === "gold" && (
                  <span className="absolute -top-2.5 right-4 bg-gradient-to-r from-amber-500 to-yellow-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                    Best Value
                  </span>
                )}

                <div>
                  <h4 className="font-semibold text-base text-zinc-900 dark:text-zinc-100">
                    {p.name}
                  </h4>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                      ₹{p.price}
                    </span>
                    <span className="text-xs text-zinc-500">
                      {p.price > 0 ? "/month" : "forever"}
                    </span>
                  </div>

                  <div className="my-3 py-1.5 px-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-300 text-center">
                    {p.postLimit === "Unlimited" || p.postLimit === -1
                      ? "Unlimited Posts"
                      : `${p.postLimit} Post${p.postLimit > 1 ? "s" : ""} Allowed`}
                  </div>

                  <ul className="space-y-2 mt-4 text-xs text-zinc-600 dark:text-zinc-400">
                    {p.features?.map((feat: string, idx: number) => (
                      <li key={idx} className="flex items-center gap-2">
                        <Check size={14} className="text-emerald-500 shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                  {isCurrent ? (
                    <button
                      disabled
                      className="w-full py-2 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 text-xs font-semibold"
                    >
                      Current Plan
                    </button>
                  ) : p.price === 0 ? (
                    <button
                      disabled
                      className="w-full py-2 px-3 rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-500 text-xs font-semibold"
                    >
                      Default Plan
                    </button>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSubscribe(p.id);
                      }}
                      disabled={loading || (!paymentWindow.isOpen && !bypassWindow)}
                      className="w-full py-2 px-3 rounded-xl bg-[#0095f6] hover:bg-[#1877f2] disabled:opacity-40 text-white text-xs font-semibold shadow-md transition-all flex items-center justify-center gap-1.5"
                    >
                      <CreditCard size={13} />
                      {loading && selectedPlan === p.id ? "Processing..." : `Subscribe ₹${p.price}`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
