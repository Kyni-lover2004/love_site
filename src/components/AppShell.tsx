"use client";

import { Bell, CheckCheck, LogOut, Settings } from "lucide-react";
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
import { UsSection } from "./UsSection";
import { PlansSection } from "./PlansSection";
import { SettingsModal } from "./SettingsModal";
import { ThemeToggle } from "./ThemeProvider";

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
    window.scrollTo(0, 0);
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
      {/* VYNE Editorial Top Navigation */}
      <header className="vyne-header sticky top-0 z-30 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-start justify-between gap-4 px-5 py-3.5 sm:items-center sm:px-8">
          {/* Left editorial link stack (like VYNE Explore/Collections/About) */}
          <nav
            aria-label="Разделы"
            className="flex flex-wrap items-center gap-3 sm:gap-5"
          >
            {(
              [
                { id: "today", label: "Сегодня" },
                { id: "board", label: "Листочки" },
                { id: "plans", label: "Планы" },
                { id: "us", label: "Мы" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                aria-current={activeTab === item.id ? "page" : undefined}
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0, behavior: "instant" });
                }}
                className={`font-jura text-xs font-semibold tracking-wide transition sm:text-sm ${
                  activeTab === item.id
                    ? "text-[var(--accent-text)] underline decoration-2 underline-offset-4"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Center wordmark */}
          <div className="hidden text-center md:block">
            <span className="font-jura text-base font-bold tracking-[0.24em] text-[var(--accent-text)]">
              EGOR &amp; KIRA
            </span>
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-1.5">
            <span className="font-body mr-1 hidden text-xs text-[var(--text-muted)] sm:inline">
              {userId === "egor" ? "Егор" : "Кира"}
            </span>

            <ThemeToggle compact />

            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-expanded={notifOpen} aria-label="Уведомления"
                className="theme-btn relative rounded-full p-2 transition"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="notification-list scrap-modal animate-page-enter absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl p-3 sm:w-96">
                  <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-2 pb-2.5">
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                      Уведомления
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead()}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)] hover:underline"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Прочитать всё
                      </button>
                    )}
                  </div>

                  <div className="mt-2 max-h-80 space-y-1.5 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="font-body px-2 py-6 text-center text-xs text-[var(--text-muted)]">
                        Пока новых событий нет. Когда{" "}
                        {userId === "egor" ? "Кира" : "Егор"} что-нибудь добавит,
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
                              ? "hover:bg-[var(--bg-pill-ghost)]"
                              : "bg-[var(--accent-soft)] hover:opacity-90"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold text-[var(--text-primary)]">
                              {item.title}
                            </span>
                            {!item.read && (
                              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" />
                            )}
                          </div>
                          {item.preview && (
                            <p className="font-body mt-1 line-clamp-2 text-xs text-[var(--text-secondary)]">
                              {item.preview}
                            </p>
                          )}
                          <span className="font-body mt-1 block text-[10px] text-[var(--text-muted)]">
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
              className="theme-btn relative rounded-full p-2 transition"
            >
              <Settings className="h-4 w-4" />
              {isDefaultPassword && (
                <span className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
              )}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Выйти"
              className="theme-btn rounded-full p-2 transition"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main>
        {storageBackend === "ephemeral-tmp" && (
          <div className="mx-auto mt-5 max-w-5xl px-5">
            <div className="rounded-2xl border border-amber-400/40 bg-amber-500/15 px-4 py-3 text-xs leading-relaxed text-[var(--text-primary)]">
              <strong>Внимание:</strong> облачная база ещё не подключена, поэтому
              записи на Vercel сохраняются временно. Подключи{" "}
              <strong>Supabase</strong> в Vercel и сделай Redeploy.
            </div>
          </div>
        )}

        {activeTab === "today" && (
          <div key="today" className="animate-page-enter">
            <DailyLoveSection
              userId={userId}
              onActivityChange={fetchNotifications}
              onNavigateTab={tab => { setActiveTab(tab); window.scrollTo(0, 0); }}
            />
          </div>
        )}
        {activeTab === "board" && (
          <div key="board" className="animate-page-enter">
            <PinboardSection onActivityChange={fetchNotifications} />
          </div>
        )}
        {activeTab === "us" && <UsSection userId={userId} />}
        {activeTab === "plans" && (
          <div key="plans" className="animate-page-enter">
            <PlansSection onActivityChange={fetchNotifications} />
          </div>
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
