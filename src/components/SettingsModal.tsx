"use client";

import { BellRing, Check, Cloud, HardDrive, KeyRound, Palette, X } from "lucide-react";
import { useState } from "react";
import type { StorageBackend, UserId } from "@/lib/types";
import { ThemeToggle, useTheme } from "./ThemeProvider";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  userId: UserId;
  storageBackend: StorageBackend;
  telegramConfigured: boolean;
  isDefaultPassword: boolean;
  onPasswordChanged: () => void;
}

export function SettingsModal({
  open,
  onClose,
  userId,
  storageBackend,
  telegramConfigured,
  isDefaultPassword,
  onPasswordChanged,
}: SettingsModalProps) {
  const { theme } = useTheme();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedOk, setSavedOk] = useState(false);

  if (!open) return null;

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedOk(false);
    setSaving(true);
    try {
      const res = await fetch("/api/auth/session", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Не удалось обновить пароль.");
        return;
      }
      setSavedOk(true);
      setCurrentPassword("");
      setNewPassword("");
      onPasswordChanged();
    } catch {
      setError("Ошибка соединения.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 py-6 backdrop-blur-[2px]">
      <div className="scrap-modal animate-envelope-reveal w-full max-w-lg rounded-2xl p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-jura text-2xl font-bold text-[var(--text-primary)]">
              Настройки альбома
            </h2>
            <p className="font-body mt-1 text-sm text-[var(--text-secondary)]">
              Вход выполнен:{" "}
              <span className="font-semibold text-[var(--text-primary)]">
                {userId === "egor" ? "Егор" : "Кира"}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть настройки"
            className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-btn-ghost)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="inset-box mt-5 space-y-3 rounded-xl p-4 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
              <Palette className="h-4 w-4 text-[var(--accent-text)]" />
              Тема оформления
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[var(--text-secondary)]">
                {theme === "dark" ? "Фиолетовая (тёмная)" : "Розовая (светлая)"}
              </span>
              <ThemeToggle compact />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
              {storageBackend === "supabase" || storageBackend === "upstash" ? (
                <Cloud className="h-4 w-4 text-[var(--accent-text)]" />
              ) : (
                <HardDrive className="h-4 w-4 text-amber-400" />
              )}
              Синхронизация базы
            </span>
            <span className="rounded-full bg-[var(--bg-btn-ghost)] px-2.5 py-0.5 font-medium text-[var(--text-secondary)]">
              {storageBackend === "supabase"
                ? "Supabase (облако)"
                : storageBackend === "upstash"
                  ? "Upstash Redis (облако)"
                  : storageBackend === "ephemeral-tmp"
                    ? "Временная (подключи Supabase или Redis)"
                    : "Локальный файл (.data/store.json)"}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
              <BellRing className="h-4 w-4 text-[var(--rose-text)]" />
              Уведомления
            </span>
            <span className="rounded-full bg-[var(--bg-btn-ghost)] px-2.5 py-0.5 font-medium text-[var(--text-secondary)]">
              {telegramConfigured
                ? "На сайте + Telegram"
                : "Колокольчик на сайте"}
            </span>
          </div>
        </div>

        {isDefaultPassword && (
          <div className="mt-4 rounded-xl border border-[var(--rose-accent)]/40 bg-[var(--rose-soft)] p-3.5 text-xs leading-relaxed text-[var(--rose-text)]">
            Сейчас стоит стартовый пароль. Задай свой личный пароль ниже, чтобы
            никто чужой не зашёл.
          </div>
        )}

        <form onSubmit={handleChangePassword} className="mt-5 space-y-3.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <KeyRound className="h-4 w-4 text-[var(--accent-text)]" />
            Сменить пароль для {userId === "egor" ? "Егора" : "Киры"}
          </div>

          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Текущий пароль"
            required
            className="theme-input w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
          />

          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Новый пароль (от 4 символов)"
            required
            minLength={4}
            className="theme-input w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
          />

          {error && (
            <p className="rounded-xl border border-[var(--rose-accent)]/40 bg-[var(--rose-soft)] px-3 py-2 text-xs text-[var(--rose-text)]">
              {error}
            </p>
          )}

          {savedOk && (
            <p className="flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-500">
              <Check className="h-4 w-4" />
              Новый пароль сохранён.
            </p>
          )}

          <div className="flex justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="theme-btn rounded-xl px-4 py-2 text-sm font-medium"
            >
              Закрыть
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {saving ? "Сохраняем..." : "Обновить пароль"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
