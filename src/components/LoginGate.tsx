"use client";

import { Eye, EyeOff, Heart, Lock } from "lucide-react";
import { useState } from "react";
import type { UserId } from "@/lib/types";
import { WashiTape } from "./CollageDecor";
import { ThemeToggle } from "./ThemeProvider";

interface LoginGateProps {
  onSuccess: (userId: UserId) => void;
}

export function LoginGate({ onSuccess }: LoginGateProps) {
  const [selectedUser, setSelectedUser] = useState<UserId>("kira");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: selectedUser, password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Не удалось войти.");
        return;
      }
      onSuccess(selectedUser);
    } catch {
      setError("Проблема с соединением. Попробуй ещё раз.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-10">
      <div className="album-spread animate-page-enter relative w-full max-w-md rounded-2xl p-7 sm:p-10">
        <WashiTape
          tone="lavender"
          className="absolute -top-2 left-10 -rotate-3"
        />

        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-text)]">
            наш закрытый альбом
          </p>
          <ThemeToggle />
        </div>

        <h1 className="font-jura mt-3 text-4xl font-bold tracking-tight text-[var(--text-primary)]">
          Егор &amp; Кира
        </h1>
        <p className="font-body mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          Признания на каждый день, важные листочки, фото и общие планы на всю
          жизнь.
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <div>
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Кто открывает альбом?
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedUser("kira");
                  setError(null);
                }}
                className={`rounded-xl border p-3.5 text-left transition ${
                  selectedUser === "kira"
                    ? "border-[var(--rose-accent)] bg-[var(--rose-soft)] shadow-sm"
                    : "border-[var(--border-subtle)] bg-[var(--bg-btn-ghost)] hover:border-[var(--border-strong)]"
                }`}
              >
                <span className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full ${
                      selectedUser === "kira"
                        ? "bg-[var(--rose-accent)] text-white"
                        : "bg-[var(--rose-soft)] text-[var(--rose-text)]"
                    }`}
                  >
                    <Heart className="h-3.5 w-3.5" />
                  </span>
                  Кира
                </span>
                <span className="font-body mt-1 block text-xs text-[var(--text-secondary)]">
                  Моя половинка
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedUser("egor");
                  setError(null);
                }}
                className={`rounded-xl border p-3.5 text-left transition ${
                  selectedUser === "egor"
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] shadow-sm"
                    : "border-[var(--border-subtle)] bg-[var(--bg-btn-ghost)] hover:border-[var(--border-strong)]"
                }`}
              >
                <span className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                      selectedUser === "egor"
                        ? "bg-[var(--accent)] text-white"
                        : "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                    }`}
                  >
                    Е
                  </span>
                  Егор
                </span>
                <span className="font-body mt-1 block text-xs text-[var(--text-secondary)]">
                  Твой Егор
                </span>
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
            >
              Пароль
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={`Пароль для ${selectedUser === "kira" ? "Киры" : "Егора"}`}
                autoComplete="current-password"
                className="theme-input w-full rounded-xl py-2.5 pl-10 pr-11 text-sm outline-none transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-[var(--rose-accent)]/40 bg-[var(--rose-soft)] px-3.5 py-2.5 text-xs text-[var(--rose-text)]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
            style={{
              backgroundColor:
                selectedUser === "kira"
                  ? "var(--rose-accent)"
                  : "var(--accent)",
            }}
          >
            {loading
              ? "Открываем альбом..."
              : `Открыть как ${selectedUser === "kira" ? "Кира" : "Егор"}`}
          </button>
        </form>
      </div>
    </div>
  );
}
