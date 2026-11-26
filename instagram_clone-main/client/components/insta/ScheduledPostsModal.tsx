"use client";

import React, { useState, useEffect } from "react";
import axiosInstance from "@/lib/axios";
import { toast } from "../ui/toast";
import { X, Calendar, Clock, Edit2, Trash2, AlertCircle } from "lucide-react";

interface ScheduledPostsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ScheduledPostsModal({ isOpen, onClose }: ScheduledPostsModalProps) {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPost, setEditingPost] = useState<any>(null);
  const [newDate, setNewDate] = useState("");
  const [newCaption, setNewCaption] = useState("");

  const fetchScheduled = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get("/api/posts/scheduled/me");
      if (res.data?.success) {
        setPosts(res.data.posts || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchScheduled();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCancel = async (id: string) => {
    if (!confirm("Are you sure you want to cancel this scheduled post?")) return;
    try {
      const res = await axiosInstance.delete(`/api/posts/scheduled/${id}`);
      if (res.data.success) {
        toast.add({ type: "success", title: "Scheduled post cancelled" });
        fetchScheduled();
      }
    } catch (err: any) {
      toast.add({ type: "error", title: err.response?.data?.message || "Failed to cancel post" });
    }
  };

  const handleSaveEdit = async () => {
    if (!editingPost) return;
    try {
      const res = await axiosInstance.put(`/api/posts/scheduled/${editingPost._id}`, {
        caption: newCaption,
        scheduledPublishAt: newDate ? new Date(newDate).toISOString() : undefined,
      });

      if (res.data.success) {
        toast.add({ type: "success", title: "Scheduled post updated" });
        setEditingPost(null);
        fetchScheduled();
      }
    } catch (err: any) {
      toast.add({ type: "error", title: err.response?.data?.message || "Failed to update post" });
    }
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-[560px] shadow-2xl overflow-hidden animate-in fade-in duration-200 flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#0095f6]" />
            <h3 className="font-semibold text-base text-zinc-900 dark:text-zinc-100">
              Scheduled Posts ({posts.length}/2)
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 flex-1 overflow-y-auto space-y-4">
          {loading ? (
            <div className="py-12 text-center text-zinc-400 text-xs">
              Loading scheduled posts...
            </div>
          ) : posts.length === 0 ? (
            <div className="py-12 text-center text-zinc-500 text-xs">
              <Calendar className="w-10 h-10 mx-auto text-zinc-300 dark:text-zinc-700 mb-2" />
              <p className="font-medium text-sm text-zinc-700 dark:text-zinc-300">No scheduled posts</p>
              <p className="text-zinc-400 mt-1">
                You can schedule up to 2 posts in advance from the Create modal.
              </p>
            </div>
          ) : (
            posts.map((post) => (
              <div
                key={post._id}
                className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/40 flex items-start gap-4"
              >
                {/* Media thumbnail */}
                <div className="w-20 h-20 rounded-lg overflow-hidden bg-zinc-200 dark:bg-zinc-700 shrink-0 border border-zinc-200 dark:border-zinc-700">
                  {post.media?.[0]?.type === "video" ? (
                    <video src={post.media?.[0]?.url} className="w-full h-full object-cover" />
                  ) : (
                    <img
                      src={post.media?.[0]?.url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200"}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400 font-semibold mb-1">
                    <Clock size={13} />
                    <span>Scheduled: {new Date(post.scheduledPublishAt).toLocaleString()}</span>
                  </div>

                  <p className="text-xs text-zinc-700 dark:text-zinc-300 truncate font-medium">
                    {post.caption || "(No caption)"}
                  </p>

                  {post.location && (
                    <p className="text-[11px] text-zinc-400 mt-0.5">📍 {post.location}</p>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-2 mt-3">
                    <button
                      onClick={() => {
                        setEditingPost(post);
                        setNewCaption(post.caption || "");
                        setNewDate("");
                      }}
                      className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 flex items-center gap-1"
                    >
                      <Edit2 size={12} /> Reschedule / Edit
                    </button>
                    <button
                      onClick={() => handleCancel(post._id)}
                      className="px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-900/40 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 flex items-center gap-1"
                    >
                      <Trash2 size={12} /> Cancel
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}

          {/* Edit / Reschedule Modal inline */}
          {editingPost && (
            <div className="p-4 rounded-xl border border-[#0095f6] bg-[#0095f6]/5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#0095f6]">
                  Edit Scheduled Post
                </span>
                <button
                  onClick={() => setEditingPost(null)}
                  className="text-zinc-400 hover:text-zinc-600"
                >
                  <X size={15} />
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Caption
                </label>
                <input
                  type="text"
                  value={newCaption}
                  onChange={(e) => setNewCaption(e.target.value)}
                  className="w-full text-xs p-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  New Publish Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full text-xs p-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingPost(null)}
                  className="px-3 py-1.5 rounded-lg border text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="px-3 py-1.5 rounded-lg bg-[#0095f6] text-white text-xs font-semibold hover:bg-[#1877f2]"
                >
                  Save Changes
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
