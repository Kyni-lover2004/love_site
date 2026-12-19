"use client";

import { Eye, EyeOff, Heart, Lock } from "lucide-react";
import { useState } from "react";
import type { UserId } from "@/lib/types";
import {
  CutoutKissSticker,
  WashiTape,
} from "./CollageDecor";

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
      <div className="album-spread relative w-full max-w-md rounded-2xl p-7 sm:p-10">
        {/* Cut-out kiss stickers on the album cover */}
        <CutoutKissSticker
          variant="rose"
          className="pointer-events-none absolute -right-5 -top-6 h-24 w-28 rotate-[12deg]"
        />
        <CutoutKissSticker
          variant="plum"
          className="pointer-events-none absolute -bottom-5 -right-4 h-20 w-24 -rotate-[14deg] opacity-90"
        />

        <WashiTape
          tone="lavender"
          className="absolute -top-2.5 left-10 -rotate-3"
        />

        <div className="mt-2">
          <p className="font-chalk text-sm tracking-wide text-[#D7B9E8]">
            наш закрытый альбом
          </p>
          <h1 className="font-chalk mt-2 text-4xl leading-tight text-[#FAF3F7]">
            Егор &amp; Кира
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#BFB0C2]">
            Признания на каждый день, вклеенные листочки, фото и общие планы на
            всю жизнь.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="relative z-10 mt-7 space-y-5">
          <div>
            <span className="font-chalk mb-2 block text-base text-[#E9D7EE]">
              Кто открывает альбом?
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedUser("kira");
                  setError(null);
                }}
                className={`relative rounded-xl border p-3.5 text-left transition ${
                  selectedUser === "kira"
                    ? "border-[#E385A1] bg-[#3A2230] shadow-sm"
                    : "border-white/12 bg-white/5 hover:border-white/25"
                }`}
              >
                <span className="flex items-center gap-2 text-sm font-semibold text-[#FAF3F7]">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full ${
                      selectedUser === "kira"
                        ? "bg-[#D84D74] text-white"
                        : "bg-white/10 text-[#E9A6BA]"
                    }`}
                  >
                    <Heart className="h-3.5 w-3.5" />
                  </span>
                  Кира
                </span>
                <span className="mt-1 block text-xs text-[#BFB0C2]">
                  Моя половинка
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedUser("egor");
                  setError(null);
                }}
                className={`relative rounded-xl border p-3.5 text-left transition ${
                  selectedUser === "egor"
                    ? "border-[#B98AD9] bg-[#2D1F38] shadow-sm"
                    : "border-white/12 bg-white/5 hover:border-white/25"
                }`}
              >
                <span className="flex items-center gap-2 text-sm font-semibold text-[#FAF3F7]">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                      selectedUser === "egor"
                        ? "bg-[#7F4A93] text-white"
                        : "bg-white/10 text-[#D4B8E8]"
                    }`}
                  >
                    Е
                  </span>
                  Егор
                </span>
                <span className="mt-1 block text-xs text-[#BFB0C2]">
                  Твой Егор
                </span>
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="font-chalk mb-1.5 block text-base text-[#E9D7EE]"
            >
              Пароль
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9F8FA3]" />
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={`Пароль для ${selectedUser === "kira" ? "Киры" : "Егора"}`}
                autoComplete="current-password"
                className="w-full rounded-xl border border-white/15 bg-[#120E14] py-2.5 pl-10 pr-11 text-sm text-[#FAF3F7] outline-none transition placeholder:text-[#7D6E82] focus:border-[#D84D74]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#9F8FA3] hover:text-white"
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
            <p className="rounded-xl border border-[#D84D74]/40 bg-[#D84D74]/15 px-3.5 py-2.5 text-xs text-[#F7B8C9]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`w-full rounded-xl py-3 text-sm font-medium text-white shadow-sm transition disabled:opacity-60 ${
              selectedUser === "kira"
                ? "bg-[#C84E73] hover:bg-[#B23F63]"
                : "bg-[#6E3E82] hover:bg-[#5B316C]"
            }`}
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
