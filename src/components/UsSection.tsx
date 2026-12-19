"use client";

import { Heart, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { daysTogether, dayWord } from "@/lib/relationship";
import type { UserId } from "@/lib/types";
import { useTheme } from "./ThemeProvider";

export function UsSection({ userId }: { userId: UserId }) {
  const { theme } = useTheme();
  const [days, setDays] = useState(() => daysTogether(new Date()));
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState("");
  const [wait, setWait] = useState(0);
  const busy = useRef(false);
  const partner = userId === "egor" ? "Кире" : "Егору";

  useEffect(() => {
    let timer: number;
    function refresh() {
      const now = new Date();
      setDays(daysTogether(now));
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      window.clearTimeout(timer);
      timer = window.setTimeout(refresh, midnight.getTime() - now.getTime() + 50);
    }
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  useEffect(() => {
    if (!wait) return;
    const id = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  async function sendHug() {
    if (busy.current || wait) return;
    busy.current = true;
    setSending(true);
    setStatus("");
    try {
      const res = await fetch("/api/miss-you", { method: "POST" });
      if (res.status === 401) {
        setStatus("Войди в альбом ещё раз.");
        return;
      }
      if (res.status === 429) {
        setWait((await res.json()).retryAfter);
        setStatus("Объятие уже в пути 💜");
        return;
      }
      if (!res.ok) throw new Error();
      const { telegram } = await res.json();
      setWait(30);
      setStatus(telegram
        ? `Объятие отправлено ${partner} в Telegram и в альбом 💜`
        : "Объятие в альбоме 💜 Отправку в Telegram подтвердить не удалось.");
    } catch {
      setStatus("Нет подтверждения от альбома. Попробуй чуть позже.");
    } finally {
      busy.current = false;
      setSending(false);
    }
  }

  return (
    <section className="us-page animate-page-enter mx-auto flex max-w-4xl flex-col items-center px-5 py-10 text-center sm:py-14">
      <h1 className="font-jura text-sm font-bold uppercase tracking-[.24em] text-[var(--accent-text)]">
        Егор &amp; Кира
      </h1>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/images/chrome-heart-${theme}.png`} alt=""
        className="chrome-sculpture animate-chrome-float my-2 w-40 sm:w-48" />
      <p className="font-jura text-3xl font-semibold sm:text-4xl">
        <span className="block text-[clamp(6rem,16vw,10rem)] leading-none font-bold tracking-tight text-[var(--accent-text)]">{days}</span>
        {dayWord(days)} вместе
      </p>
      <time dateTime="2026-11-11" className="font-body mt-3 text-sm text-[var(--text-secondary)]">
        с 11 ноября 2026 года
      </time>
      <div className="my-7 flex items-center gap-3 text-[var(--rose-text)]" aria-hidden="true">
        <span className="w-20 border-t border-[var(--border-strong)]" />
        <Heart size={16} fill="currentColor" className={wait ? "animate-heart-pop" : ""} />
        <span className="w-20 border-t border-[var(--border-strong)]" />
      </div>
      <button type="button" className="cover-action disabled:opacity-70" disabled={sending || wait > 0} onClick={sendHug}>
        {sending ? "Отправляю…" : wait ? `Ещё раз через ${wait} с` : "Скучаю"}
        <Send size={17} />
      </button>
      <p role="status" className="font-body mt-4 max-w-sm text-sm leading-relaxed text-[var(--text-secondary)]">
        {status || `Нажми, чтобы отправить ${partner} объятие в альбом и Telegram.`}
      </p>
    </section>
  );
}
