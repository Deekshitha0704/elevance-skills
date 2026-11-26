"use client";

import React, { useState, useRef } from "react";
import { X, Image as ImageIcon, Video, Globe, Users, Star, Plus, Trash2, Clock } from "lucide-react";
import axiosInstance from "@/lib/axios";
import { toast } from "@/components/ui/toast";
import { uploadImage } from "@/lib/imgbb.service";

interface CreateStoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function CreateStoryModal({ isOpen, onClose, onSuccess }: CreateStoryModalProps) {
  const [mediaList, setMediaList] = useState<{ url: string; type: "image" | "video"; duration: number }[]>([]);
  const [caption, setCaption] = useState("");
  const [privacy, setPrivacy] = useState<"public" | "followers" | "close_friends">("public");
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const isVideo = file.type.startsWith("video");
      const reader = new FileReader();

      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        setMediaList((prev) => [
          ...prev,
          {
            url: dataUrl,
            type: isVideo ? "video" : "image",
            duration: isVideo ? 15 : 5,
          },
        ]);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeMedia = (index: number) => {
    setMediaList((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCreate = async () => {
    if (mediaList.length === 0) {
      toast.add({ type: "error", title: "Please select at least one photo or video" });
      return;
    }

    setLoading(true);
    try {
      const res = await axiosInstance.post("/api/stories", {
        media: mediaList,
        caption,
        privacy,
      });

      if (res.data?.success) {
        toast.add({ type: "success", title: "Story uploaded! Expires in 24 hours." });
        setMediaList([]);
        setCaption("");
        onClose();
        if (onSuccess) onSuccess();
      }
    } catch (err: any) {
      toast.add({
        type: "error",
        title: err.response?.data?.message || "Failed to upload story",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black/70 flex items-center justify-center p-4 backdrop-blur-xs">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-[540px] shadow-2xl overflow-hidden animate-in fade-in duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800">
          <h3 className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
            Create 24-Hour Story
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Expiration Note */}
          <div className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400 bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20">
            <Clock size={15} className="shrink-0" />
            <span>Stories automatically expire after 24 hours. Analytics are retained in your archive.</span>
          </div>

          {/* Media previews or upload dropzone */}
          {mediaList.length === 0 ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-zinc-300 dark:border-zinc-700 rounded-2xl p-10 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
            >
              <div className="w-14 h-14 rounded-full bg-[#0095f6]/10 text-[#0095f6] flex items-center justify-center mb-3">
                <ImageIcon size={28} />
              </div>
              <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                Upload photos or videos
              </p>
              <p className="text-xs text-zinc-500 mt-1">Supports multiple media uploads</p>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Media Items ({mediaList.length})
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs text-[#0095f6] hover:underline flex items-center gap-1"
                >
                  <Plus size={13} /> Add more
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5 max-h-[220px] overflow-y-auto">
                {mediaList.map((item, idx) => (
                  <div
                    key={idx}
                    className="relative aspect-square rounded-xl overflow-hidden bg-black group border border-zinc-200 dark:border-zinc-800"
                  >
                    {item.type === "video" ? (
                      <video src={item.url} className="w-full h-full object-cover" />
                    ) : (
                      <img src={item.url} alt="" className="w-full h-full object-cover" />
                    )}
                    <button
                      type="button"
                      onClick={() => removeMedia(idx)}
                      className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/60 text-white hover:bg-rose-600 transition-colors"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            multiple
            accept="image/*,video/*"
            className="hidden"
          />

          {/* Caption */}
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Caption (Optional)
            </label>
            <input
              type="text"
              placeholder="Add a caption..."
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#0095f6]"
            />
          </div>

          {/* Privacy Settings */}
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Audience & Privacy
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "public", label: "Public", icon: Globe, desc: "Anyone" },
                { id: "followers", label: "Followers", icon: Users, desc: "Only followers" },
                { id: "close_friends", label: "Close Friends", icon: Star, desc: "Your list" },
              ].map(({ id, label, icon: Icon, desc }) => {
                const isSelected = privacy === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPrivacy(id as any)}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      isSelected
                        ? "border-[#0095f6] bg-[#0095f6]/5 text-[#0095f6] font-semibold"
                        : "border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                    }`}
                  >
                    <Icon size={16} className={isSelected ? "text-[#0095f6]" : "text-zinc-500"} />
                    <div className="text-xs mt-1.5">{label}</div>
                    <div className="text-[10px] text-zinc-400 font-normal">{desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit */}
          <div className="pt-2">
            <button
              onClick={handleCreate}
              disabled={loading || mediaList.length === 0}
              className="w-full py-2.5 rounded-xl bg-[#0095f6] hover:bg-[#1877f2] disabled:opacity-50 text-white font-semibold text-xs transition-colors shadow-md shadow-[#0095f6]/20"
            >
              {loading ? "Sharing Story..." : "Share to Story"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
