"use client";

import {
  Bell,
  CalendarHeart,
  CheckCheck,
  Heart,
  LogOut,
  Settings,
  StickyNote,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type {
  AppTab,
  PartnerNotification,
  StorageBackend,
  UserId,
} from "@/lib/types";
import { DailyLoveSection } from "./DailyLoveSection";
import { LoginGate } from "./LoginGate";
import { PinboardSection } from "./PinboardSection";
import { PlansSection } from "./PlansSection";
import { SettingsModal } from "./SettingsModal";

interface AppShellProps {
  initialUser: UserId | null;
  initialIsDefaultPassword: boolean;
  storageBackend: StorageBackend;
  telegramConfigured: boolean;
}

function formatShortTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("ru-RU", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export function AppShell({
  initialUser,
  initialIsDefaultPassword,
  storageBackend,
  telegramConfigured,
}: AppShellProps) {
  const [userId, setUserId] = useState<UserId | null>(initialUser);
  const [isDefaultPassword, setIsDefaultPassword] = useState(
    initialIsDefaultPassword
  );
  const [activeTab, setActiveTab] = useState<AppTab>("today");
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Notifications state
  const [notifications, setNotifications] = useState<PartnerNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);

  const fetchNotifications = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await fetch("/api/notifications");
      if (!res.ok) return;
      const data = (await res.json()) as {
        notifications: PartnerNotification[];
        unreadCount: number;
      };
      setNotifications(data.notifications ?? []);
      setUnreadCount(data.unreadCount ?? 0);
    } catch {
      // Ignore transient network errors
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    void fetchNotifications();
    const timer = setInterval(() => {
      void fetchNotifications();
    }, 25000);
    const onFocus = () => void fetchNotifications();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [userId, fetchNotifications]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    if (notifOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [notifOpen]);

  async function handleLoginSuccess(nextUser: UserId) {
    setUserId(nextUser);
    setActiveTab("today");
    const res = await fetch("/api/auth/session");
    if (res.ok) {
      const data = (await res.json()) as { isDefaultPassword?: boolean };
      setIsDefaultPassword(Boolean(data.isDefaultPassword));
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUserId(null);
    setNotifications([]);
    setUnreadCount(0);
    setNotifOpen(false);
  }

  async function handleMarkRead(id?: string) {
    const res = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(id ? { id } : { markAll: true }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        notifications: PartnerNotification[];
        unreadCount: number;
      };
      setNotifications(data.notifications ?? []);
      setUnreadCount(data.unreadCount ?? 0);
    }
  }

  function handleOpenNotification(item: PartnerNotification) {
    setActiveTab(item.targetTab);
    setNotifOpen(false);
    if (!item.read) {
      void handleMarkRead(item.id);
    }
  }

  if (!userId) {
    return <LoginGate onSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen pb-16">
      {/* Album bookmark top bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#18121B]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#3B2344] text-[#F2B5C7]">
              <Heart className="h-4 w-4 fill-current" />
            </span>
            <div>
              <h1 className="font-chalk text-xl leading-none text-[#FAF3F7] sm:text-2xl">
                Егор &amp; Кира
              </h1>
              <p className="mt-0.5 text-[11px] text-[#BFB0C2]">
                {userId === "egor" ? "в альбоме: Егор" : "в альбоме: Кира"}
              </p>
            </div>
          </div>

          {/* Paper-tab bookmarks */}
          <nav
            aria-label="Страницы альбома"
            className="order-3 flex w-full items-center justify-center gap-2 sm:order-2 sm:w-auto"
          >
            <button
              type="button"
              onClick={() => setActiveTab("today")}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition sm:flex-initial sm:text-sm ${
                activeTab === "today"
                  ? "border-[#E9A6BA] bg-[#F8E2EA] text-[#261822] shadow-sm"
                  : "border-white/12 bg-white/5 text-[#D8CADC] hover:bg-white/10"
              }`}
            >
              <Heart className="h-3.5 w-3.5" />
              Альбом
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("board")}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition sm:flex-initial sm:text-sm ${
                activeTab === "board"
                  ? "border-[#CBB3E2] bg-[#EADFF5] text-[#24182B] shadow-sm"
                  : "border-white/12 bg-white/5 text-[#D8CADC] hover:bg-white/10"
              }`}
            >
              <StickyNote className="h-3.5 w-3.5" />
              Листочки
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("plans")}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition sm:flex-initial sm:text-sm ${
                activeTab === "plans"
                  ? "border-[#E5C9D8] bg-[#FBF4EA] text-[#261923] shadow-sm"
                  : "border-white/12 bg-white/5 text-[#D8CADC] hover:bg-white/10"
              }`}
            >
              <CalendarHeart className="h-3.5 w-3.5" />
              Планы
            </button>
          </nav>

          {/* Actions: Notifications, Settings, Logout */}
          <div className="order-2 flex items-center gap-1.5 sm:order-3">
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Уведомления"
                className="relative rounded-xl border border-white/12 bg-white/5 p-2 text-[#E5D8E9] transition hover:bg-white/10"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D84D74] px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="scrap-modal absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl p-3 sm:w-96">
                  <div className="flex items-center justify-between border-b border-white/10 px-2 pb-2.5">
                    <span className="text-sm font-semibold text-[#FAF3F7]">
                      Уведомления
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead()}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#E9A6BA] hover:underline"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Прочитать всё
                      </button>
                    )}
                  </div>

                  <div className="mt-2 max-h-80 space-y-1.5 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="px-2 py-6 text-center text-xs text-[#BFB0C2]">
                        Пока новых событий нет. Когда{" "}
                        {userId === "egor" ? "Кира" : "Егор"} что-нибудь вклеит,
                        уведомление появится здесь.
                      </p>
                    ) : (
                      notifications.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleOpenNotification(item)}
                          className={`w-full rounded-xl p-2.5 text-left transition ${
                            item.read
                              ? "bg-transparent hover:bg-white/5"
                              : "bg-[#D84D74]/15 hover:bg-[#D84D74]/22"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold text-[#FAF3F7]">
                              {item.title}
                            </span>
                            {!item.read && (
                              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#D84D74]" />
                            )}
                          </div>
                          {item.preview && (
                            <p className="mt-1 line-clamp-2 text-xs text-[#CBBCC9]">
                              {item.preview}
                            </p>
                          )}
                          <span className="mt-1 block text-[10px] text-[#948498]">
                            {formatShortTime(item.createdAt)}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Настройки аккаунта"
              className="relative rounded-xl border border-white/12 bg-white/5 p-2 text-[#E5D8E9] transition hover:bg-white/10"
            >
              <Settings className="h-4 w-4" />
              {isDefaultPassword && (
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#D84D74]" />
              )}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Выйти"
              className="rounded-xl border border-white/12 bg-white/5 p-2 text-[#E5D8E9] transition hover:bg-white/10"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Spread Content */}
      <main className="px-4 pt-7 sm:px-6 sm:pt-10">
        {storageBackend === "ephemeral-tmp" && (
          <div className="mx-auto mb-6 max-w-4xl rounded-xl border border-amber-400/35 bg-amber-500/12 px-4 py-3 text-xs leading-relaxed text-amber-100">
            <strong>Внимание:</strong> облачная база ещё не подключена, поэтому
            записи на Vercel сохраняются временно и не синхронизируются между
            устройствами. Подключи <strong>Supabase</strong> или{" "}
            <strong>Upstash Redis</strong> в настройках Vercel и сделай
            Redeploy.
          </div>
        )}
        {activeTab === "today" && (
          <DailyLoveSection
            userId={userId}
            onActivityChange={fetchNotifications}
          />
        )}
        {activeTab === "board" && (
          <PinboardSection onActivityChange={fetchNotifications} />
        )}
        {activeTab === "plans" && (
          <PlansSection onActivityChange={fetchNotifications} />
        )}
      </main>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        userId={userId}
        storageBackend={storageBackend}
        telegramConfigured={telegramConfigured}
        isDefaultPassword={isDefaultPassword}
        onPasswordChanged={() => setIsDefaultPassword(false)}
      />
    </div>
  );
}
