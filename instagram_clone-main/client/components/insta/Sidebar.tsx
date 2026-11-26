"use client";
import {
  Home,
  Search,
  Compass,
  Film,
  MessageCircle,
  Heart,
  PlusSquare,
  Menu,
  Bookmark,
  Settings,
  Activity,
  Sun,
  Moon,
  LogOut,
  Globe,
  CreditCard,
  Clock,
  Shield,
  Calendar,
  Sparkles,
} from "lucide-react";
import { useTheme } from "@/lib/theme-context";
import { currentUser, mockConversations } from "@/lib/mock-data";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { useCreateModal } from "@/lib/createmodelcontext";
import { useLanguage } from "@/lib/LanguageContext";
import { toast } from "../ui/toast";
import useAuthStore from "@/store/authStore";
import SubscriptionModal from "./SubscriptionModal";
import ScheduledPostsModal from "./ScheduledPostsModal";
import LoginHistoryModal from "./LoginHistoryModal";

const Sidebar = () => {
  const totalUnread = mockConversations.reduce((s, c) => s + c.unread, 0);
  const { theme, toggle } = useTheme();
  const { t, language, languages, setOpenSwitchModal } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);
  const { open: openCreate } = useCreateModal();

  // Modals
  const [subscriptionOpen, setSubscriptionOpen] = useState(false);
  const [scheduledOpen, setScheduledOpen] = useState(false);
  const [loginHistoryOpen, setLoginHistoryOpen] = useState(false);

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const navItems = [
    { label: t("home"), icon: Home, href: "/", badge: 0 },
    { label: t("search"), icon: Search, href: "/search", badge: 0 },
    { label: t("explore"), icon: Compass, href: "/explore", badge: 0 },
    { label: t("reels"), icon: Film, href: "/reels", badge: 0 },
    {
      label: t("messages"),
      icon: MessageCircle,
      href: "/messages",
      badge: totalUnread,
    },
    { label: t("notifications"), icon: Heart, href: "/notifications", badge: 0 },
  ];

  const handlelogout = async () => {
    logout();
    toast.add({
      type: "success",
      title: "Logged out successfully",
    });
    router.push("/login");
  };

  const isActive = (href: string) => pathname === href;
  const currentLangInfo = languages.find((l) => l.code === language);

  return (
    <>
      <aside className="hidden md:flex flex-col fixed left-0 top-0 h-screen w-[72px] xl:w-[244px] bg-ig-surface border-r border-ig-border px-3 py-5 z-50 justify-between">
        <div className="flex flex-col gap-1">
          {/* Logo */}
          <Link
            href="/"
            className="h-[72px] flex items-center px-3 mb-2 rounded-lg hover:bg-ig-hover transition-colors"
          >
            <span className="xl:hidden text-ig-text">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                <circle cx="12" cy="12" r="4" />
                <circle
                  cx="17.5"
                  cy="6.5"
                  r="1.5"
                  fill="currentColor"
                  stroke="none"
                />
              </svg>
            </span>
            <span className="hidden xl:block instagram-font text-[28px] leading-none text-ig-text">
              Instagram
            </span>
          </Link>

          {/* Nav items */}
          {navItems.map(({ label, icon: Icon, href, badge }) => (
            <Link
              key={label}
              href={href}
              className={`flex items-center gap-4 px-3 py-3 rounded-lg hover:bg-ig-hover transition-colors ${
                isActive(href) ? "font-bold" : ""
              }`}
            >
              <div className="relative shrink-0">
                <Icon
                  size={24}
                  strokeWidth={isActive(href) ? 2.5 : 1.5}
                  className="text-ig-text"
                />
                {badge > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-[#ed4956] text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                    {badge}
                  </span>
                )}
              </div>
              <span
                className={`hidden xl:block text-[15px] text-ig-text ${
                  isActive(href) ? "font-semibold" : "font-normal"
                }`}
              >
                {label}
              </span>
            </Link>
          ))}

          {/* Create — opens modal */}
          <button
            onClick={openCreate}
            className="flex items-center gap-4 px-3 py-3 rounded-lg hover:bg-ig-hover transition-colors w-full"
          >
            <PlusSquare
              size={24}
              strokeWidth={1.5}
              className="shrink-0 text-ig-text"
            />
            <span className="hidden xl:block text-[15px] text-ig-text font-normal">
              {t("create")}
            </span>
          </button>

          {/* Scheduled Posts Quick Access */}
          <button
            onClick={() => setScheduledOpen(true)}
            className="flex items-center gap-4 px-3 py-3 rounded-lg hover:bg-ig-hover transition-colors w-full text-left"
          >
            <Calendar
              size={24}
              strokeWidth={1.5}
              className="shrink-0 text-ig-text"
            />
            <span className="hidden xl:block text-[15px] text-ig-text font-normal">
              {t("scheduledPosts")}
            </span>
          </button>

          {/* Subscription Plans Quick Access */}
          <button
            onClick={() => setSubscriptionOpen(true)}
            className="flex items-center gap-4 px-3 py-3 rounded-lg hover:bg-ig-hover transition-colors w-full text-left text-amber-500"
          >
            <Sparkles
              size={24}
              strokeWidth={1.5}
              className="shrink-0"
            />
            <span className="hidden xl:block text-[15px] font-medium text-ig-text">
              {t("subscriptionPlans")}
            </span>
          </button>

          {/* Admin Dashboard (Visible for Admin Users) */}
          {user?.role === "admin" && (
            <Link
              href="/admin"
              className={`flex items-center gap-4 px-3 py-3 rounded-lg hover:bg-rose-500/10 text-rose-500 transition-colors w-full ${
                isActive("/admin") ? "font-bold" : ""
              }`}
            >
              <Shield size={24} strokeWidth={2} className="shrink-0" />
              <span className="hidden xl:block text-[15px]">
                {t("adminDashboard")}
              </span>
            </Link>
          )}

          {/* Profile */}
          <Link
            href="/profile"
            className={`flex items-center gap-4 px-3 py-3 rounded-lg hover:bg-ig-hover transition-colors ${
              isActive("/profile") ? "font-bold" : ""
            }`}
          >
            <div className="w-6 h-6 rounded-full overflow-hidden shrink-0">
              <img
                src={user?.profilePicture || currentUser.profilePic}
                alt={user?.username || currentUser.username}
                className="w-full h-full object-cover"
              />
            </div>
            <span className="hidden xl:block text-[15px] text-ig-text">
              {t("profile")}
            </span>
          </Link>
        </div>

        {/* More Menu */}
        <div className="relative">
          {moreOpen && (
            <div className="absolute bottom-14 left-0 w-[270px] bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-ig-border overflow-hidden z-50 py-1.5 animate-in fade-in duration-150">
              {/* Language Switcher */}
              <button
                onClick={() => {
                  setMoreOpen(false);
                  setOpenSwitchModal(true);
                }}
                className="w-full flex items-center justify-between px-4 py-3 text-sm text-ig-text hover:bg-ig-hover transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Globe size={18} className="text-[#0095f6]" />
                  <span>{t("switchLanguage")}</span>
                </div>
                <span className="text-xs px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 font-medium">
                  {currentLangInfo?.flag} {currentLangInfo?.name}
                </span>
              </button>

              {/* Login History (Feature 4) */}
              <button
                onClick={() => {
                  setMoreOpen(false);
                  setLoginHistoryOpen(true);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-ig-text hover:bg-ig-hover transition-colors"
              >
                <Shield size={18} className="text-purple-500" />
                <span>{t("loginHistory")}</span>
              </button>

              {/* Subscriptions (Feature 3) */}
              <button
                onClick={() => {
                  setMoreOpen(false);
                  setSubscriptionOpen(true);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-ig-text hover:bg-ig-hover transition-colors"
              >
                <CreditCard size={18} className="text-amber-500" />
                <span>{t("subscriptionPlans")}</span>
              </button>

              {/* Scheduled Posts (Feature 6) */}
              <button
                onClick={() => {
                  setMoreOpen(false);
                  setScheduledOpen(true);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-ig-text hover:bg-ig-hover transition-colors"
              >
                <Clock size={18} className="text-blue-500" />
                <span>{t("scheduledPosts")}</span>
              </button>

              {/* Admin Dashboard */}
              {user?.role === "admin" && (
                <Link
                  href="/admin"
                  onClick={() => setMoreOpen(false)}
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm text-rose-500 hover:bg-rose-500/10 transition-colors"
                >
                  <Shield size={18} />
                  <span>{t("adminDashboard")}</span>
                </Link>
              )}

              {/* Theme toggle */}
              <button
                onClick={toggle}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-ig-text hover:bg-ig-hover transition-colors"
              >
                {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
                {theme === "light" ? t("switchToDark") : t("switchToLight")}
              </button>

              <div className="h-px bg-ig-border my-1" />

              {/* Logout */}
              <button
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-rose-500 hover:bg-rose-500/10 transition-colors"
                onClick={handlelogout}
              >
                <LogOut size={18} />
                {t("logOut")}
              </button>
            </div>
          )}

          <button
            onClick={() => setMoreOpen(!moreOpen)}
            className="flex items-center gap-4 px-3 py-3 rounded-lg hover:bg-ig-hover transition-colors w-full"
          >
            <Menu size={24} strokeWidth={1.5} className="text-ig-text shrink-0" />
            <span className="hidden xl:block text-[15px] text-ig-text">More</span>
          </button>
        </div>
      </aside>

      {/* Global Modals rendered on sidebar trigger */}
      {subscriptionOpen && (
        <SubscriptionModal
          isOpen={subscriptionOpen}
          onClose={() => setSubscriptionOpen(false)}
        />
      )}

      {scheduledOpen && (
        <ScheduledPostsModal
          isOpen={scheduledOpen}
          onClose={() => setScheduledOpen(false)}
        />
      )}

      {loginHistoryOpen && (
        <LoginHistoryModal
          isOpen={loginHistoryOpen}
          onClose={() => setLoginHistoryOpen(false)}
        />
      )}
    </>
  );
};

export default Sidebar;
