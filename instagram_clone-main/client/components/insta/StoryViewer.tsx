"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  MoreHorizontal,
  Send,
  X,
  BarChart2,
  Trash2,
  Bookmark,
  Sparkles,
} from "lucide-react";
import axiosInstance from "@/lib/axios";
import { toast } from "../ui/toast";
import useAuthStore from "@/store/authStore";
import StoryAnalyticsModal from "./StoryAnalyticsModal";

const STORY_DURATION = 5000;
const EMOJI_REACTIONS = ["❤️", "😂", "😮", "😢", "👏", "🔥"];

const StoryViewer = ({ group, initialGroupIndex, onClose, onRefresh }: any) => {
  const currentUser = useAuthStore((state) => state.user);
  const [groupIndex, setGroupIndex] = useState(initialGroupIndex);
  const [storyIndex, setStoryIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [liked, setLiked] = useState(false);
  const [reply, setReply] = useState("");
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isHoldingRef = useRef(false);

  const currentGroup = group[groupIndex];
  const totalStories = currentGroup?.stories.length ?? 1;
  const currentStory = currentGroup?.stories[storyIndex];

  const isOwnStory =
    currentUser &&
    currentGroup &&
    (currentUser._id === currentGroup.user?._id ||
      currentUser.username === currentGroup.user?.username);

  // Record story view in backend
  const recordView = useCallback(
    async (isCompleted = false) => {
      if (!currentStory?._id) return;
      try {
        await axiosInstance.post(`/api/stories/${currentStory._id}/view`, {
          completed: isCompleted,
        });
      } catch (err) {
        // Silently handle if offline / unauthenticated
      }
    },
    [currentStory?._id]
  );

  // Trigger view record on story change
  useEffect(() => {
    if (currentStory?._id) {
      recordView(false);
    }
  }, [currentStory?._id, recordView]);

  const goNext = useCallback(() => {
    // Record completion on previous story before moving next
    recordView(true);

    if (storyIndex < totalStories - 1) {
      setStoryIndex((i) => i + 1);
    } else if (groupIndex < group.length - 1) {
      setGroupIndex((g: any) => g + 1);
      setStoryIndex(0);
      setLiked(false);
    } else {
      onClose();
    }
  }, [storyIndex, totalStories, groupIndex, group.length, onClose, recordView]);

  const goPrev = useCallback(() => {
    if (storyIndex > 0) {
      setStoryIndex((i) => i - 1);
    } else if (groupIndex > 0) {
      setGroupIndex((g: any) => g - 1);
      setStoryIndex(0);
      setLiked(false);
    }
  }, [storyIndex, groupIndex]);

  const goToGroup = (idx: number) => {
    setGroupIndex(idx);
    setStoryIndex(0);
    setLiked(false);
  };

  // Auto-advance
  useEffect(() => {
    if (paused || analyticsOpen || moreMenuOpen) return;
    timerRef.current = setTimeout(goNext, STORY_DURATION);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [groupIndex, storyIndex, paused, analyticsOpen, moreMenuOpen, goNext]);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (analyticsOpen) setAnalyticsOpen(false);
        else onClose();
      }
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft") goPrev();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose, goNext, goPrev, analyticsOpen]);

  // Lock body scroll
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  const handlePointerDown = () => {
    holdTimerRef.current = setTimeout(() => {
      isHoldingRef.current = true;
      setPaused(true);
    }, 180);
  };

  const handlePointerUp = (side: "left" | "right") => {
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    if (isHoldingRef.current) {
      isHoldingRef.current = false;
      setPaused(false);
    } else {
      if (side === "left") goPrev();
      else goNext();
    }
  };

  // Send Emoji Reaction
  const handleReact = async (emoji: string) => {
    if (!currentStory?._id) return;
    try {
      await axiosInstance.post(`/api/stories/${currentStory._id}/react`, {
        reaction: emoji,
      });
      toast.add({
        type: "success",
        title: `Reacted ${emoji} to story`,
      });
      setLiked(true);
    } catch (err: any) {
      toast.add({
        type: "error",
        title: err.response?.data?.message || "Reaction failed",
      });
    }
  };

  // Send Reply
  const handleSendReply = async () => {
    if (!reply.trim() || !currentStory?._id) return;
    try {
      await axiosInstance.post(`/api/stories/${currentStory._id}/reply`, {
        reply: reply.trim(),
      });
      toast.add({
        type: "success",
        title: "Reply sent to story owner",
      });
      setReply("");
      setPaused(false);
    } catch (err: any) {
      toast.add({
        type: "error",
        title: err.response?.data?.message || "Reply failed",
      });
    }
  };

  // Delete own story before expiration
  const handleDeleteStory = async () => {
    if (!currentStory?._id) return;
    if (!confirm("Are you sure you want to delete this story?")) return;
    try {
      await axiosInstance.delete(`/api/stories/${currentStory._id}`);
      toast.add({
        type: "success",
        title: "Story deleted",
      });
      setMoreMenuOpen(false);
      if (onRefresh) onRefresh();
      onClose();
    } catch (err: any) {
      toast.add({
        type: "error",
        title: err.response?.data?.message || "Failed to delete story",
      });
    }
  };

  // Add to Story Highlights
  const handleAddToHighlight = async () => {
    if (!currentStory?._id) return;
    const title = prompt("Enter highlight title (e.g. Travel, Life, Moments):", "Highlights");
    if (!title) return;

    try {
      await axiosInstance.post("/api/stories/highlights", {
        title,
        storyIds: [currentStory._id],
        coverUrl: currentStory.media?.[0]?.url || currentStory.imageUrl,
      });
      toast.add({
        type: "success",
        title: `Added to "${title}" highlights!`,
      });
      setMoreMenuOpen(false);
    } catch (err: any) {
      toast.add({
        type: "error",
        title: err.response?.data?.message || "Failed to create highlight",
      });
    }
  };

  if (!currentGroup) return null;

  // Media source handling
  const mediaItem = currentStory?.media?.[0];
  const mediaUrl = mediaItem?.url || currentStory?.imageUrl;
  const isVideo = mediaItem?.type === "video";

  return (
    <>
      <div className="fixed inset-0 z-[200] bg-black/95 flex items-center justify-center select-none">
        {/* Navigation buttons - Desktop */}
        <div className="hidden md:flex items-center gap-2 absolute left-1/2 -translate-x-1/2 w-full max-w-[850px] px-4 justify-between pointer-events-none z-30">
          {groupIndex > 0 ? (
            <button
              onClick={() => goToGroup(groupIndex - 1)}
              className="pointer-events-auto bg-white/80 hover:bg-white text-zinc-900 rounded-full p-2.5 shadow-xl transition-all"
            >
              <ChevronLeft size={24} />
            </button>
          ) : (
            <div />
          )}

          {groupIndex < group.length - 1 && (
            <button
              onClick={() => goToGroup(groupIndex + 1)}
              className="pointer-events-auto bg-white/80 hover:bg-white text-zinc-900 rounded-full p-2.5 shadow-xl transition-all ml-auto"
            >
              <ChevronRight size={24} />
            </button>
          )}
        </div>

        {/* Story Player Container */}
        <div
          className="relative w-full max-w-[420px] bg-black rounded-none md:rounded-2xl overflow-hidden shadow-2xl flex flex-col justify-between"
          style={{ height: "100dvh", maxHeight: "880px" }}
        >
          {/* Media Element */}
          {isVideo ? (
            <video
              key={currentStory._id}
              src={mediaUrl}
              autoPlay
              playsInline
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <img
              key={currentStory._id}
              src={mediaUrl}
              alt=""
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}

          {/* Gradients */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/70 pointer-events-none" />

          {/* Top Progress Bars */}
          <div className="relative pt-3 px-3 flex gap-1 z-20 pointer-events-none">
            {currentGroup.stories.map((_: any, i: any) => (
              <div
                key={i}
                className="flex-1 h-[2.5px] bg-white/30 rounded-full overflow-hidden"
              >
                {i < storyIndex ? (
                  <div className="h-full w-full bg-white" />
                ) : i === storyIndex ? (
                  <div
                    key={`${groupIndex}-${storyIndex}`}
                    className="h-full bg-white rounded-full"
                    style={{
                      animation: `storyFill ${STORY_DURATION}ms linear forwards`,
                      animationPlayState: paused || analyticsOpen ? "paused" : "running",
                    }}
                  />
                ) : (
                  <div className="h-full w-0 bg-white" />
                )}
              </div>
            ))}
          </div>

          {/* Top Header */}
          <div className="relative pt-2 px-3 flex items-center justify-between z-20">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full overflow-hidden border border-white/60 shrink-0">
                <img
                  src={
                    currentGroup.user.profilePicture ||
                    currentGroup.user.profilePic ||
                    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100"
                  }
                  alt=""
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <span className="text-white text-xs font-semibold drop-shadow block">
                  {currentGroup.user.username}
                </span>
                <span className="text-white/60 text-[10px]">
                  {currentStory?.privacy === "close_friends"
                    ? "★ Close Friends"
                    : "Expires in 24h"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Analytics button for Story Owner */}
              {isOwnStory && (
                <button
                  onClick={() => {
                    setPaused(true);
                    setAnalyticsOpen(true);
                  }}
                  className="px-2.5 py-1 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md text-white text-[11px] font-medium flex items-center gap-1 transition-all"
                  title="View Real-Time Story Analytics"
                >
                  <BarChart2 size={13} />
                  <span>Insights</span>
                </button>
              )}

              {/* More menu button */}
              {isOwnStory && (
                <div className="relative">
                  <button
                    onClick={() => {
                      setPaused(true);
                      setMoreMenuOpen(!moreMenuOpen);
                    }}
                    className="p-1 rounded-full text-white/80 hover:text-white hover:bg-white/20 transition-colors"
                  >
                    <MoreHorizontal size={20} />
                  </button>

                  {moreMenuOpen && (
                    <div className="absolute top-8 right-0 w-44 bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl py-1 text-xs text-white z-50">
                      <button
                        onClick={handleAddToHighlight}
                        className="w-full px-3 py-2 text-left hover:bg-zinc-800 flex items-center gap-2 text-zinc-200"
                      >
                        <Bookmark size={14} /> Add to Highlights
                      </button>
                      <button
                        onClick={handleDeleteStory}
                        className="w-full px-3 py-2 text-left hover:bg-zinc-800 flex items-center gap-2 text-rose-400"
                      >
                        <Trash2 size={14} /> Delete Story
                      </button>
                    </div>
                  )}
                </div>
              )}

              <button
                onClick={onClose}
                className="p-1 rounded-full text-white/80 hover:text-white hover:bg-white/20 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Middle tap navigation area */}
          <div className="flex-1 flex z-10" style={{ minHeight: "200px" }}>
            <div
              className="w-1/3 h-full cursor-pointer select-none"
              onPointerDown={handlePointerDown}
              onPointerUp={() => handlePointerUp("left")}
            />
            <div
              className="flex-1 h-full cursor-pointer select-none"
              onPointerDown={handlePointerDown}
              onPointerUp={() => handlePointerUp("right")}
            />
          </div>

          {/* Caption Overlay */}
          {currentStory?.caption && (
            <div className="relative px-4 py-2 z-20 text-center">
              <span className="inline-block bg-black/50 backdrop-blur-xs text-white text-xs px-3 py-1.5 rounded-full font-medium">
                {currentStory.caption}
              </span>
            </div>
          )}

          {/* Bottom Interaction Area */}
          <div className="relative p-3 space-y-2 z-20">
            {/* Quick Emoji Reactions */}
            <div className="flex items-center justify-around px-2 py-1 bg-black/30 backdrop-blur-md rounded-full border border-white/10">
              {EMOJI_REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => handleReact(emoji)}
                  className="text-lg hover:scale-130 active:scale-95 transition-transform"
                >
                  {emoji}
                </button>
              ))}
            </div>

            {/* Reply Input Bar */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendReply()}
                placeholder={`Reply to ${currentGroup.user.username}...`}
                className="flex-1 bg-white/10 border border-white/30 rounded-full px-4 py-2 text-white text-xs placeholder:text-white/60 focus:outline-none focus:border-white transition-colors"
                onFocus={() => setPaused(true)}
                onBlur={() => {
                  if (!reply) setPaused(false);
                }}
              />
              <button
                onClick={handleSendReply}
                disabled={!reply.trim()}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white disabled:opacity-30 transition-colors"
              >
                <Send size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Real-Time Story Analytics Dashboard Modal */}
      {analyticsOpen && currentStory?._id && (
        <StoryAnalyticsModal
          storyId={currentStory._id}
          isOpen={analyticsOpen}
          onClose={() => {
            setAnalyticsOpen(false);
            setPaused(false);
          }}
        />
      )}
    </>
  );
};

export default StoryViewer;
