"use client";

import React, { useState, useEffect } from "react";
import axiosInstance from "@/lib/axios";
import { X, Eye, Users, Percent, Clock, Heart, MessageCircle, BarChart3, RefreshCw } from "lucide-react";
import { socket } from "@/lib/socket";

interface StoryAnalyticsModalProps {
  storyId: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function StoryAnalyticsModal({
  storyId,
  isOpen,
  onClose,
}: StoryAnalyticsModalProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"viewers" | "reactions" | "replies" | "timeline">(
    "viewers"
  );

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get(`/api/stories/${storyId}/analytics`);
      if (res.data?.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error("fetchAnalytics error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen || !storyId) return;
    fetchAnalytics();

    // Socket real-time listeners for live analytics updates
    if (socket) {
      socket.emit("join-story", storyId);

      const handleViewUpdate = (update: any) => {
        if (update.storyId === storyId) {
          setData((prev: any) => {
            if (!prev) return prev;
            return {
              ...prev,
              analytics: {
                ...prev.analytics,
                totalViews: update.viewsCount,
                uniqueViewers: update.uniqueViewsCount,
                viewers: update.newViewer
                  ? [{ user: update.newViewer, viewedAt: update.viewedAt }, ...(prev.analytics.viewers || [])]
                  : prev.analytics.viewers,
              },
            };
          });
        }
      };

      const handleReaction = (reactionData: any) => {
        if (reactionData.storyId === storyId) {
          setData((prev: any) => {
            if (!prev) return prev;
            return {
              ...prev,
              analytics: {
                ...prev.analytics,
                reactionsCount: (prev.analytics.reactionsCount || 0) + 1,
                reactions: [
                  { user: reactionData.user, reaction: reactionData.interaction.reaction, createdAt: new Date() },
                  ...(prev.analytics.reactions || []),
                ],
              },
            };
          });
        }
      };

      const handleReply = (replyData: any) => {
        if (replyData.storyId === storyId) {
          setData((prev: any) => {
            if (!prev) return prev;
            return {
              ...prev,
              analytics: {
                ...prev.analytics,
                repliesCount: (prev.analytics.repliesCount || 0) + 1,
                replies: [
                  { user: replyData.user, reply: replyData.interaction.reply, createdAt: new Date() },
                  ...(prev.analytics.replies || []),
                ],
              },
            };
          });
        }
      };

      socket.on("story:view_update", handleViewUpdate);
      socket.on("story:reaction", handleReaction);
      socket.on("story:reply", handleReply);

      return () => {
        socket.emit("leave-story", storyId);
        socket.off("story:view_update", handleViewUpdate);
        socket.off("story:reaction", handleReaction);
        socket.off("story:reply", handleReply);
      };
    }
  }, [isOpen, storyId]);

  if (!isOpen) return null;

  const analytics = data?.analytics;

  return (
    <div className="fixed inset-0 z-[220] bg-black/75 flex items-center justify-center p-4 backdrop-blur-xs">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-[580px] max-h-[85vh] shadow-2xl flex flex-col overflow-hidden animate-in fade-in duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#0095f6]" />
            <div>
              <h3 className="font-semibold text-base text-zinc-900 dark:text-zinc-100">
                Story Insights & Analytics
              </h3>
              <p className="text-[11px] text-zinc-500">Real-time engagement breakdown</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchAnalytics}
              className="p-1 rounded-full text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              title="Refresh Analytics"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded-full text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading && !analytics ? (
            <div className="py-16 text-center text-zinc-400 text-sm">
              Loading real-time analytics...
            </div>
          ) : (
            <>
              {/* Stat Cards Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 mb-5">
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-800">
                  <div className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 text-xs mb-1">
                    <Eye size={13} />
                    <span>Total Views</span>
                  </div>
                  <div className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
                    {analytics?.totalViews || 0}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-800">
                  <div className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 text-xs mb-1">
                    <Users size={13} />
                    <span>Unique</span>
                  </div>
                  <div className="text-xl font-bold text-[#0095f6]">
                    {analytics?.uniqueViewers || 0}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-800">
                  <div className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 text-xs mb-1">
                    <Percent size={13} />
                    <span>Completion</span>
                  </div>
                  <div className="text-xl font-bold text-emerald-500">
                    {analytics?.completionRate || "0%"}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-800">
                  <div className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 text-xs mb-1">
                    <Heart size={13} />
                    <span>Reactions</span>
                  </div>
                  <div className="text-xl font-bold text-rose-500">
                    {analytics?.reactionsCount || 0}
                  </div>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex border-b border-zinc-200 dark:border-zinc-800 mb-4 text-xs">
                <button
                  onClick={() => setActiveTab("viewers")}
                  className={`py-2 px-3 font-semibold border-b-2 transition-colors ${
                    activeTab === "viewers"
                      ? "border-[#0095f6] text-[#0095f6]"
                      : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300"
                  }`}
                >
                  Viewers ({analytics?.viewers?.length || 0})
                </button>
                <button
                  onClick={() => setActiveTab("reactions")}
                  className={`py-2 px-3 font-semibold border-b-2 transition-colors ${
                    activeTab === "reactions"
                      ? "border-[#0095f6] text-[#0095f6]"
                      : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300"
                  }`}
                >
                  Reactions ({analytics?.reactions?.length || 0})
                </button>
                <button
                  onClick={() => setActiveTab("replies")}
                  className={`py-2 px-3 font-semibold border-b-2 transition-colors ${
                    activeTab === "replies"
                      ? "border-[#0095f6] text-[#0095f6]"
                      : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300"
                  }`}
                >
                  Replies ({analytics?.replies?.length || 0})
                </button>
                <button
                  onClick={() => setActiveTab("timeline")}
                  className={`py-2 px-3 font-semibold border-b-2 transition-colors ${
                    activeTab === "timeline"
                      ? "border-[#0095f6] text-[#0095f6]"
                      : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300"
                  }`}
                >
                  View Timeline
                </button>
              </div>

              {/* Tab: Viewers */}
              {activeTab === "viewers" && (
                <div className="space-y-2.5">
                  {!analytics?.viewers || analytics.viewers.length === 0 ? (
                    <div className="py-8 text-center text-xs text-zinc-400">
                      No viewers yet. Views update in real-time as users watch.
                    </div>
                  ) : (
                    analytics.viewers.map((item: any, idx: number) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
                      >
                        <div className="flex items-center gap-2.5">
                          <img
                            src={
                              item.user?.profilePicture ||
                              "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100"
                            }
                            alt=""
                            className="w-9 h-9 rounded-full object-cover border border-zinc-200 dark:border-zinc-700"
                          />
                          <div>
                            <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                              {item.user?.username || "Anonymous"}
                            </div>
                            <div className="text-[11px] text-zinc-400">
                              {item.user?.fullName}
                            </div>
                          </div>
                        </div>
                        <div className="text-[11px] text-zinc-400 flex items-center gap-1">
                          <Clock size={11} />
                          {new Date(item.viewedAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab: Reactions */}
              {activeTab === "reactions" && (
                <div className="space-y-2.5">
                  {!analytics?.reactions || analytics.reactions.length === 0 ? (
                    <div className="py-8 text-center text-xs text-zinc-400">
                      No reactions yet.
                    </div>
                  ) : (
                    analytics.reactions.map((item: any, idx: number) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                      >
                        <div className="flex items-center gap-2.5">
                          <img
                            src={item.user?.profilePicture || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100"}
                            alt=""
                            className="w-9 h-9 rounded-full object-cover"
                          />
                          <div>
                            <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                              {item.user?.username}
                            </div>
                            <div className="text-[11px] text-zinc-400">
                              {new Date(item.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </div>
                          </div>
                        </div>
                        <div className="text-2xl">{item.reaction}</div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab: Replies */}
              {activeTab === "replies" && (
                <div className="space-y-2.5">
                  {!analytics?.replies || analytics.replies.length === 0 ? (
                    <div className="py-8 text-center text-xs text-zinc-400">
                      No story replies yet.
                    </div>
                  ) : (
                    analytics.replies.map((item: any, idx: number) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 text-xs"
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                            @{item.user?.username}
                          </span>
                          <span className="text-[10px] text-zinc-400">
                            {new Date(item.createdAt).toLocaleTimeString()}
                          </span>
                        </div>
                        <p className="text-zinc-700 dark:text-zinc-300">{item.reply}</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab: Timeline */}
              {activeTab === "timeline" && (
                <div>
                  <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-3">
                    View Progression by Hour
                  </div>
                  {!analytics?.viewTimeline || analytics.viewTimeline.length === 0 ? (
                    <div className="py-8 text-center text-xs text-zinc-400">
                      No timeline views recorded yet.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {analytics.viewTimeline.map((item: any, idx: number) => {
                        const maxViews = Math.max(...analytics.viewTimeline.map((t: any) => t.views), 1);
                        const widthPct = Math.round((item.views / maxViews) * 100);
                        return (
                          <div key={idx} className="text-xs">
                            <div className="flex justify-between text-zinc-500 mb-1">
                              <span>{item.time}</span>
                              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                                {item.views} view{item.views > 1 ? "s" : ""}
                              </span>
                            </div>
                            <div className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-full h-2 overflow-hidden">
                              <div
                                className="bg-[#0095f6] h-full rounded-full transition-all duration-300"
                                style={{ width: `${Math.max(widthPct, 8)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
