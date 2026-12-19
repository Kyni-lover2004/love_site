"use client";

import { ArrowUpRight, Eye, EyeOff, Lock } from "lucide-react";
import { useState } from "react";
import type { UserId } from "@/lib/types";
import { ThemeToggle, useTheme } from "./ThemeProvider";

interface LoginGateProps {
  onSuccess: (userId: UserId) => void;
}

export function LoginGate({ onSuccess }: LoginGateProps) {
  const { theme } = useTheme();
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
    <div className="flex min-h-screen flex-col">
      {/* Minimal VYNE top bar */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <span className="font-body text-xs tracking-wide text-[var(--text-secondary)]">
          Только для двоих
        </span>
        <span className="font-jura text-sm font-bold tracking-[0.22em] text-[var(--accent-text)]">
          EGOR &amp; KIRA
        </span>
        <ThemeToggle />
      </header>

      <div className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-8 px-5 pb-14 pt-2 md:grid-cols-12">
        {/* Left: 3D Liquid-Chrome Sculpture */}
        <div className="animate-page-enter relative flex flex-col items-center text-center md:col-span-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/chrome-butterfly.png"
            alt=""
            aria-hidden="true"
            className="animate-chrome-float chrome-sculpture pointer-events-none absolute -top-4 left-4 w-20 -rotate-12 opacity-90 sm:left-8 sm:w-24"
          />
          <div className="animate-chrome-float relative w-64 sm:w-80">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={
                theme === "light"
                  ? "/images/chrome-heart-light.png"
                  : "/images/chrome-heart-dark.png"
              }
              alt="Y2K Chrome Heart"
              className="chrome-sculpture h-auto w-full object-contain"
            />
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/chrome-swirl.png"
            alt=""
            aria-hidden="true"
            className="chrome-sculpture pointer-events-none absolute bottom-4 right-4 w-16 rotate-12 opacity-85 sm:right-10 sm:w-20"
          />
          <p className="font-jura mt-2 text-xs uppercase tracking-[0.24em] text-[var(--text-muted)]">
            Ежедневные признания · Листочки · Планы
          </p>
        </div>

        {/* Right: Sleek Editorial Login Surface */}
        <div className="vyne-surface animate-envelope-reveal rounded-3xl p-7 sm:p-9 md:col-span-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent-text)]">
            Вход в пространство
          </p>
          <h1 className="font-jura mt-2 text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Выбери свой профиль
          </h1>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedUser("kira");
                  setError(null);
                }}
                className={`rounded-2xl border p-4 text-left transition ${
                  selectedUser === "kira"
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-pill-ghost)] hover:border-[var(--border-strong)]"
                }`}
              >
                <span className="font-jura block text-base font-bold text-[var(--text-primary)]">
                  Кира
                </span>
                <span className="font-body mt-0.5 block text-xs text-[var(--text-secondary)]">
                  Моя любимая
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedUser("egor");
                  setError(null);
                }}
                className={`rounded-2xl border p-4 text-left transition ${
                  selectedUser === "egor"
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-pill-ghost)] hover:border-[var(--border-strong)]"
                }`}
              >
                <span className="font-jura block text-base font-bold text-[var(--text-primary)]">
                  Егор
                </span>
                <span className="font-body mt-0.5 block text-xs text-[var(--text-secondary)]">
                  Твой Егор
                </span>
              </button>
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
                  className="theme-input w-full rounded-full py-2.5 pl-10 pr-11 text-sm outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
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
              <p className="rounded-2xl border border-[var(--rose-accent)]/40 bg-[var(--rose-soft)] px-4 py-2.5 text-xs text-[var(--rose-text)]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="group inline-flex w-full items-center justify-between rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              <span>
                {loading
                  ? "Открываем..."
                  : `Войти как ${selectedUser === "kira" ? "Кира" : "Егор"}`}
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
