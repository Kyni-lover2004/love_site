"use client";

import { BellRing, Check, Cloud, HardDrive, KeyRound, X } from "lucide-react";
import { useState } from "react";
import type { StorageBackend, UserId } from "@/lib/types";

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 py-6 backdrop-blur-[2px]">
      <div className="scrap-modal w-full max-w-lg rounded-2xl p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-chalk text-2xl text-[#FAF3F7]">
              Настройки альбома
            </h2>
            <p className="mt-1 text-sm text-[#BFB0C2]">
              Вход выполнен:{" "}
              <span className="font-medium text-white">
                {userId === "egor" ? "Егор" : "Кира"}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть настройки"
            className="rounded-full p-1.5 text-[#BFB0C2] hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-2.5 rounded-xl border border-white/12 bg-black/25 p-4 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-medium text-[#EFE4EC]">
              {storageBackend === "supabase" || storageBackend === "upstash" ? (
                <Cloud className="h-4 w-4 text-[#C69BE0]" />
              ) : (
                <HardDrive className="h-4 w-4 text-[#E3B482]" />
              )}
              Синхронизация базы
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-medium text-[#EAD9EE]">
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
            <span className="flex items-center gap-2 font-medium text-[#EFE4EC]">
              <BellRing className="h-4 w-4 text-[#E98CA6]" />
              Уведомления
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-medium text-[#EAD9EE]">
              {telegramConfigured
                ? "На сайте + Telegram"
                : "Колокольчик на сайте"}
            </span>
          </div>
        </div>

        {isDefaultPassword && (
          <div className="mt-4 rounded-xl border border-[#D84D74]/40 bg-[#D84D74]/15 p-3.5 text-xs leading-relaxed text-[#F7C7D4]">
            Сейчас стоит стартовый пароль. Задай свой личный пароль ниже, чтобы
            никто чужой не зашёл.
          </div>
        )}

        <form onSubmit={handleChangePassword} className="mt-5 space-y-3.5">
          <div className="flex items-center gap-2 text-sm font-medium text-[#FAF3F7]">
            <KeyRound className="h-4 w-4 text-[#C69BE0]" />
            Сменить пароль для {userId === "egor" ? "Егора" : "Киры"}
          </div>

          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Текущий пароль"
            required
            className="w-full rounded-xl border border-white/15 bg-[#120E14] px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-[#7D6E82] focus:border-[#C69BE0]"
          />

          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Новый пароль (от 4 символов)"
            required
            minLength={4}
            className="w-full rounded-xl border border-white/15 bg-[#120E14] px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-[#7D6E82] focus:border-[#C69BE0]"
          />

          {error && (
            <p className="rounded-xl border border-[#D84D74]/40 bg-[#D84D74]/15 px-3 py-2 text-xs text-[#F7B8C9]">
              {error}
            </p>
          )}

          {savedOk && (
            <p className="flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200">
              <Check className="h-4 w-4" />
              Новый пароль сохранён.
            </p>
          )}

          <div className="flex justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 px-4 py-2 text-sm font-medium text-[#D8CADC] hover:bg-white/10"
            >
              Закрыть
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#6E3E82] px-4 py-2 text-sm font-medium text-white hover:bg-[#5B316C] disabled:opacity-60"
            >
              {saving ? "Сохраняем..." : "Обновить пароль"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
