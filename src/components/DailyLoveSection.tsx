"use client";

import {
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Dices,
  Heart,
  MailOpen,
  PenLine,
  Search,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { compressImageToDataUrl } from "@/lib/image-utils";
import type {
  CoverPolaroid,
  DailyEntry,
  DailySettings,
  UserId,
} from "@/lib/types";
import { WashiTape } from "./CollageDecor";

interface DailyLoveSectionProps {
  userId: UserId;
  onActivityChange?: () => void;
}

function getLocalDateKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatRussianDate(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    weekday: "long",
  }).format(dt);
}

export function DailyLoveSection({
  userId,
  onActivityChange,
}: DailyLoveSectionProps) {
  const [todayKey] = useState(getLocalDateKey);
  const [todayEntry, setTodayEntry] = useState<DailyEntry>({ date: todayKey });
  const [archive, setArchive] = useState<DailyEntry[]>([]);
  const [dailySettings, setDailySettings] = useState<DailySettings>({
    autoFrom100ForKira: true,
  });
  const [coverPolaroids, setCoverPolaroids] = useState<CoverPolaroid[]>([]);
  const [confessions, setConfessions] = useState<string[]>([]);
  const [kiraTemplates, setKiraTemplates] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Egor controls
  const [egorTab, setEgorTab] = useState<"preset" | "manual">("preset");
  const [selectedPresetIdx, setSelectedPresetIdx] = useState<number>(0);
  const [egorDraft, setEgorDraft] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");

  // Kira compose state
  const [kiraDraft, setKiraDraft] = useState("");

  // Photo upload
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [photoCaption, setPhotoCaption] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [heartAnimating, setHeartAnimating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [archiveOpen, setArchiveOpen] = useState(false);

  const loadDaily = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/daily?date=${encodeURIComponent(todayKey)}`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        todayEntry: DailyEntry;
        archive: DailyEntry[];
        dailySettings: DailySettings;
        coverPolaroids: CoverPolaroid[];
        confessions: string[];
        kiraTemplates: string[];
      };

      setTodayEntry(data.todayEntry ?? { date: todayKey });
      setArchive(data.archive ?? []);
      setDailySettings(data.dailySettings ?? { autoFrom100ForKira: true });
      setCoverPolaroids(data.coverPolaroids ?? []);
      setConfessions(data.confessions ?? []);
      setKiraTemplates(data.kiraTemplates ?? []);

      if (data.todayEntry?.fromEgor) {
        if (typeof data.todayEntry.fromEgor.presetIndex === "number") {
          setSelectedPresetIdx(data.todayEntry.fromEgor.presetIndex);
        }
        if (data.todayEntry.fromEgor.source === "manual") {
          setEgorTab("manual");
        }
        setEgorDraft(data.todayEntry.fromEgor.text);
      }
      if (data.todayEntry?.fromKira) {
        setKiraDraft(data.todayEntry.fromKira.text);
      }
    } finally {
      setLoading(false);
    }
  }, [todayKey]);

  useEffect(() => {
    void loadDaily();
  }, [loadDaily]);

  function showSavedToast(msg: string) {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3000);
  }

  async function handleMarkOpened(targetAuthor: "egor" | "kira") {
    const res = await fetch("/api/daily", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "mark_opened",
        date: todayKey,
        targetAuthor,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { todayEntry: DailyEntry };
      setTodayEntry(data.todayEntry);
      onActivityChange?.();
    }
  }

  async function handleToggleHeart(targetAuthor: "egor" | "kira") {
    setHeartAnimating(true);
    setTimeout(() => setHeartAnimating(false), 400);
    const res = await fetch("/api/daily", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_heart",
        date: todayKey,
        targetAuthor,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { todayEntry: DailyEntry };
      setTodayEntry(data.todayEntry);
      onActivityChange?.();
    }
  }

  async function handleSaveEgorPreset(indexToSave: number) {
    setSaving(true);
    try {
      const res = await fetch("/api/daily", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_message",
          date: todayKey,
          source: "preset",
          presetIndex: indexToSave,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { todayEntry: DailyEntry };
        setTodayEntry(data.todayEntry);
        setSelectedPresetIdx(indexToSave);
        setPickerOpen(false);
        showSavedToast("Признание поставлено на сегодня для Киры.");
        onActivityChange?.();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveEgorManual(e: React.FormEvent) {
    e.preventDefault();
    if (!egorDraft.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/daily", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_message",
          date: todayKey,
          source: "manual",
          text: egorDraft,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { todayEntry: DailyEntry };
        setTodayEntry(data.todayEntry);
        showSavedToast("Твоё сообщение сохранено для Киры.");
        onActivityChange?.();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveKiraMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!kiraDraft.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/daily", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_message",
          date: todayKey,
          source: "manual",
          text: kiraDraft,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { todayEntry: DailyEntry };
        setTodayEntry(data.todayEntry);
        showSavedToast("Записка отправлена Егору.");
        onActivityChange?.();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleAutoDaily() {
    const next = !dailySettings.autoFrom100ForKira;
    const res = await fetch("/api/daily", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_settings",
        autoFrom100ForKira: next,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { dailySettings: DailySettings };
      setDailySettings(data.dailySettings);
    }
  }

  async function handleUploadPolaroid(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      const res = await fetch("/api/daily", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_polaroid",
          dataUrl,
          caption: photoCaption,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { coverPolaroids: CoverPolaroid[] };
        setCoverPolaroids(data.coverPolaroids ?? []);
        setPhotoCaption("");
        onActivityChange?.();
      }
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleRemovePolaroid(polaroidId: string) {
    const res = await fetch("/api/daily", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "remove_polaroid",
        polaroidId,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { coverPolaroids: CoverPolaroid[] };
      setCoverPolaroids(data.coverPolaroids ?? []);
    }
  }

  function pickRandomConfession() {
    if (confessions.length <= 1) return;
    let next = Math.floor(Math.random() * confessions.length);
    if (next === selectedPresetIdx) {
      next = (next + 1) % confessions.length;
    }
    setSelectedPresetIdx(next);
  }

  const filteredConfessions = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return confessions
      .map((text, idx) => ({ text, idx }))
      .filter((item) => !q || item.text.toLowerCase().includes(q));
  }, [confessions, pickerQuery]);

  if (loading) {
    return (
      <div className="album-spread mx-auto max-w-4xl animate-pulse rounded-2xl p-8 sm:p-10">
        <div className="h-6 w-44 rounded bg-[var(--bg-btn-ghost)]" />
        <div className="mt-6 h-48 rounded-2xl bg-[var(--bg-btn-ghost)]" />
      </div>
    );
  }

  const egorMsg = todayEntry.fromEgor;
  const kiraMsg = todayEntry.fromKira;
  const isSealedForKira = userId === "kira" && egorMsg && !egorMsg.openedAt;
  const pastEntries = archive.filter((item) => item.date !== todayKey);

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* 1. Главная страница сегодняшнего дня */}
      <section className="album-spread relative rounded-2xl px-6 py-8 sm:px-11 sm:py-10">
        {/* Верхняя строчка страницы */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-2.5">
            <Heart className="h-4 w-4 fill-[var(--rose-accent)] text-[var(--rose-accent)]" />
            <span className="font-jura text-lg font-semibold capitalize text-[var(--text-primary)] sm:text-xl">
              {formatRussianDate(todayKey)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {egorMsg && userId === "egor" && (
              <span
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  egorMsg.openedAt
                    ? "bg-[var(--rose-soft)] text-[var(--rose-text)]"
                    : "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                }`}
              >
                {egorMsg.openedAt ? "Кира прочитала" : "Ждёт Киру"}
              </span>
            )}
            {egorMsg && (
              <span className="theme-btn rounded-full px-3 py-1 text-xs text-[var(--text-secondary)]">
                {egorMsg.source === "manual"
                  ? "Написано Егором"
                  : typeof egorMsg.presetIndex === "number"
                    ? `Признание №${egorMsg.presetIndex + 1} из 100`
                    : "Из 100 признаний"}
              </span>
            )}
          </div>
        </div>

        <div className="mt-7 grid items-center gap-9 md:grid-cols-12">
          {/* Левая колонка */}
          <div className="md:col-span-7">
            {!egorMsg ? (
              <div className="py-8">
                <p className="font-jura text-2xl font-semibold text-[var(--text-primary)]">
                  На сегодня страница ещё пустая
                </p>
                <p className="font-body mt-2 text-sm text-[var(--text-secondary)]">
                  {userId === "egor"
                    ? "Выбери признание из 100 ниже или напиши от себя."
                    : "Егор скоро оставит здесь сегодняшнее признание для тебя."}
                </p>
              </div>
            ) : isSealedForKira ? (
              <div className="animate-envelope-reveal relative my-3 rounded-2xl border border-[#E5CAD7]/60 bg-[#F8E2EA] p-6 text-center text-[#2E1923] shadow-lg sm:p-8">
                <WashiTape
                  tone="lavender"
                  className="absolute -top-2.5 left-1/2 -translate-x-1/2 -rotate-2"
                />
                <div className="mx-auto mt-2 flex h-14 w-14 items-center justify-center rounded-full bg-[#C8527A] text-white shadow-md">
                  <MailOpen className="h-6 w-6" />
                </div>
                <h2 className="font-jura mt-4 text-2xl font-bold text-[#2E1923]">
                  Кира, для тебя есть записка на сегодня
                </h2>
                <p className="font-body mt-1.5 text-sm text-[#6E4A5C]">
                  Открой, чтобы прочитать сегодняшние слова от Егора.
                </p>
                <button
                  type="button"
                  onClick={() => handleMarkOpened("egor")}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#C8527A] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#B13F66]"
                >
                  <Heart className="h-4 w-4" />
                  Открыть записку
                </button>
              </div>
            ) : (
              <div className="animate-envelope-reveal relative">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--rose-text)]">
                  Для моей Киры
                </p>

                <blockquote className="font-jura mt-3 text-2xl leading-[1.48] font-medium text-[var(--text-primary)] sm:text-[28px]">
                  «{egorMsg.text}»
                </blockquote>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5">
                  <span className="font-jura text-xl font-semibold text-[var(--accent-text)]">
                    Твой Егор
                  </span>

                  {userId === "kira" ? (
                    <button
                      type="button"
                      onClick={() => handleToggleHeart("egor")}
                      className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                        egorMsg.heart
                          ? "border-[var(--rose-accent)] bg-[var(--rose-soft)] text-[var(--rose-text)]"
                          : "theme-btn"
                      } ${heartAnimating ? "animate-heart-pop" : ""}`}
                    >
                      <Heart
                        className={`h-4 w-4 transition ${
                          egorMsg.heart
                            ? "fill-[var(--rose-accent)] text-[var(--rose-accent)]"
                            : ""
                        }`}
                      />
                      {egorMsg.heart ? "И я тебя люблю" : "Отправить сердечко"}
                    </button>
                  ) : (
                    egorMsg.heart && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--rose-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--rose-text)]">
                        <Heart className="h-3.5 w-3.5 fill-[var(--rose-accent)] text-[var(--rose-accent)]" />
                        Кира отправила сердечко
                      </span>
                    )
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Правая колонка: Полароиды со скотчем */}
          <div className="md:col-span-5">
            <div className="relative mx-auto max-w-[270px]">
              {coverPolaroids.length === 0 ? (
                <div className="polaroid-frame relative rotate-[2deg] rounded-xs p-3 pb-7 transition duration-300 hover:rotate-0">
                  <WashiTape
                    tone="pink"
                    className="absolute -top-2.5 left-1/2 -translate-x-1/2 -rotate-3"
                  />
                  <div className="aspect-square overflow-hidden bg-[#1D1721]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/polaroid-walk.jpg"
                      alt="Прогулка вдвоём"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <p className="font-jura mt-2.5 text-center text-base font-semibold text-[#36263A]">
                    рядом с тобой
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {coverPolaroids.slice(0, 2).map((photo, idx) => (
                    <div
                      key={photo.id}
                      style={{ transform: `rotate(${photo.tilt}deg)` }}
                      className="polaroid-frame group relative rounded-xs p-2.5 pb-6 transition duration-300 hover:rotate-0"
                    >
                      <WashiTape
                        tone={idx % 2 === 0 ? "pink" : "lavender"}
                        className="absolute -top-2.5 left-1/2 -translate-x-1/2 rotate-2"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemovePolaroid(photo.id)}
                        title="Убрать фото с обложки"
                        aria-label="Убрать фото"
                        className="absolute right-1.5 top-1.5 z-10 rounded-full bg-black/65 p-1 text-white opacity-0 transition group-hover:opacity-100"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                      <div className="aspect-[4/3] overflow-hidden bg-[#1D1721]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo.dataUrl}
                          alt={photo.caption || "Наше фото"}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <p className="font-jura mt-2 text-center text-sm font-semibold text-[#36263A]">
                        {photo.caption ||
                          (photo.author === "egor" ? "от Егора" : "от Киры")}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Загрузить своё фото */}
              <div className="mt-5 space-y-2 text-center">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadPolaroid}
                  className="hidden"
                />
                <input
                  type="text"
                  value={photoCaption}
                  onChange={(e) => setPhotoCaption(e.target.value)}
                  placeholder="Подпись к фото (необяз.)"
                  className="theme-input w-full rounded-lg px-2.5 py-1.5 text-center text-xs outline-none"
                />
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  className="theme-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition disabled:opacity-50"
                >
                  <Camera className="h-3.5 w-3.5 text-[var(--rose-accent)]" />
                  {uploadingPhoto ? "Вклеиваем..." : "Вклеить ваше фото"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Ответная записка от Киры (видна Егору) */}
      {userId === "egor" && kiraMsg && (
        <section className="animate-envelope-reveal relative mx-auto max-w-2xl -rotate-[0.5deg] rounded-2xl border border-[#E4C2CE] bg-[#F8E2EA] p-6 text-[#2E1923] shadow-lg transition hover:rotate-0">
          <WashiTape
            tone="cream"
            className="absolute -top-2.5 left-10 -rotate-3"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#9E3559]">
              Ответная записка от Киры
            </span>
            <button
              type="button"
              onClick={() => handleToggleHeart("kira")}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                kiraMsg.heart
                  ? "border-[#794596] bg-[#EADFF5] text-[#4C295E]"
                  : "border-[#D7B2C0] bg-white/75 text-[#5C3A48] hover:bg-white"
              }`}
            >
              <Heart
                className={`h-3.5 w-3.5 ${
                  kiraMsg.heart ? "fill-[#794596] text-[#794596]" : ""
                }`}
              />
              {kiraMsg.heart ? "Сердечко отправлено" : "Поставить сердечко"}
            </button>
          </div>
          <p className="font-jura mt-3 text-2xl leading-relaxed font-medium text-[#2E1923]">
            {kiraMsg.text}
          </p>
          <span className="font-jura mt-2 block text-base font-semibold text-[#9E3559]">
            Твоя Кира
          </span>
        </section>
      )}

      {/* 3. Блок автора */}
      {userId === "egor" ? (
        <section className="album-panel rounded-2xl p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-jura text-2xl font-bold text-[var(--text-primary)]">
                Что показать Кире сегодня
              </h2>
              <p className="font-body mt-0.5 text-xs text-[var(--text-secondary)]">
                Выбери признание из 100 заготовленных заранее или напиши своё.
              </p>
            </div>

            <label className="inset-box flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={dailySettings.autoFrom100ForKira}
                onChange={handleToggleAutoDaily}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              Автоподбор на новый день
            </label>
          </div>

          <div className="inset-box mt-5 inline-flex rounded-xl p-1">
            <button
              type="button"
              onClick={() => setEgorTab("preset")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                egorTab === "preset"
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Выбрать из 100 признаний
            </button>
            <button
              type="button"
              onClick={() => setEgorTab("manual")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                egorTab === "manual"
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <PenLine className="h-3.5 w-3.5" />
              Написать самому
            </button>
          </div>

          {egorTab === "preset" ? (
            <div className="mt-5 space-y-4">
              <div className="inset-box rounded-xl p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                  <span className="font-semibold text-[var(--accent-text)]">
                    Признание №{selectedPresetIdx + 1} из {confessions.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="font-semibold text-[var(--rose-text)] underline-offset-2 hover:underline"
                  >
                    Открыть весь список (100)
                  </button>
                </div>
                <p className="font-jura mt-2.5 text-lg leading-relaxed font-medium text-[var(--text-primary)]">
                  {confessions[selectedPresetIdx] ?? ""}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={pickRandomConfession}
                  className="theme-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition"
                >
                  <Dices className="h-4 w-4 text-[var(--rose-accent)]" />
                  Другое из 100
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveEgorPreset(selectedPresetIdx)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--rose-accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--rose-hover)] disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" />
                  {saving ? "Сохраняем..." : "Показать это Кире сегодня"}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveEgorManual} className="mt-5 space-y-4">
              <textarea
                rows={4}
                value={egorDraft}
                onChange={(e) => setEgorDraft(e.target.value)}
                placeholder="Напиши Кире своими словами..."
                className="theme-input font-body w-full rounded-xl p-4 text-sm leading-relaxed outline-none"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving || !egorDraft.trim()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--rose-accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--rose-hover)] disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {saving ? "Сохраняем..." : "Поставить на сегодня"}
                </button>
              </div>
            </form>
          )}

          {feedback && (
            <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-emerald-500">
              <Check className="h-4 w-4" />
              {feedback}
            </p>
          )}
        </section>
      ) : (
        <section className="album-panel rounded-2xl p-6 sm:p-7">
          <div>
            <h2 className="font-jura text-2xl font-bold text-[var(--text-primary)]">
              Написать Егору в ответ
            </h2>
            <p className="font-body mt-0.5 text-xs text-[var(--text-secondary)]">
              Напиши от себя пару слов или выбери быстрый шаблон и подправь под
              себя.
            </p>
          </div>

          {kiraTemplates.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {kiraTemplates.map((tpl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setKiraDraft(tpl)}
                  className="rounded-full border border-[var(--rose-accent)]/35 bg-[var(--rose-soft)] px-3 py-1.5 text-left text-xs text-[var(--rose-text)] transition hover:opacity-85"
                >
                  {tpl.length > 44 ? `${tpl.slice(0, 44)}…` : tpl}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSaveKiraMessage} className="mt-4 space-y-3">
            <textarea
              rows={3}
              value={kiraDraft}
              onChange={(e) => setKiraDraft(e.target.value)}
              placeholder="Напиши что-нибудь тёплое для Егора..."
              className="theme-input font-body w-full rounded-xl p-4 text-sm leading-relaxed outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              {kiraMsg?.heart ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-text)]">
                  <Heart className="h-3.5 w-3.5 fill-[var(--rose-accent)] text-[var(--rose-accent)]" />
                  Егор уже прочитал и поставил сердечко
                </span>
              ) : (
                <span />
              )}
              <button
                type="submit"
                disabled={saving || !kiraDraft.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--rose-accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--rose-hover)] disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {saving ? "Отправляем..." : "Отправить Егору"}
              </button>
            </div>

            {feedback && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-500">
                <Check className="h-4 w-4" />
                {feedback}
              </p>
            )}
          </form>
        </section>
      )}

      {/* 4. Архив прошлых дней */}
      {pastEntries.length > 0 && (
        <section className="album-panel rounded-2xl px-6 py-4">
          <button
            type="button"
            onClick={() => setArchiveOpen((prev) => !prev)}
            className="flex w-full items-center justify-between text-left"
          >
            <div>
              <h3 className="font-jura text-xl font-bold text-[var(--text-primary)]">
                Архив прошлых дней
              </h3>
              <p className="font-body text-xs text-[var(--text-secondary)]">
                Сохранённых дней: {pastEntries.length}
              </p>
            </div>
            {archiveOpen ? (
              <ChevronUp className="h-5 w-5 text-[var(--text-secondary)]" />
            ) : (
              <ChevronDown className="h-5 w-5 text-[var(--text-secondary)]" />
            )}
          </button>

          {archiveOpen && (
            <div className="mt-4 space-y-3 border-t border-[var(--border-subtle)] pt-4">
              {pastEntries.map((item) => (
                <div key={item.date} className="inset-box rounded-xl p-4">
                  <div className="text-xs font-semibold capitalize text-[var(--text-secondary)]">
                    {formatRussianDate(item.date)}
                  </div>
                  {item.fromEgor && (
                    <div className="mt-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-text)]">
                        Егор:
                      </span>
                      <p className="font-jura mt-0.5 text-base leading-relaxed text-[var(--text-primary)]">
                        {item.fromEgor.text}
                      </p>
                    </div>
                  )}
                  {item.fromKira && (
                    <div className="mt-2.5 border-t border-[var(--border-subtle)] pt-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--rose-text)]">
                        Кира:
                      </span>
                      <p className="font-jura mt-0.5 text-base leading-relaxed text-[var(--text-primary)]">
                        {item.fromKira.text}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Модальное окно со всеми 100 признаниями */}
      {pickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 py-6 backdrop-blur-[2px]">
          <div className="scrap-modal animate-envelope-reveal flex max-h-[86vh] w-full max-w-2xl flex-col rounded-2xl p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-jura text-2xl font-bold text-[var(--text-primary)]">
                  Все 100 признаний
                </h3>
                <p className="font-body text-xs text-[var(--text-secondary)]">
                  Нажми на любое, чтобы поставить его Кире на сегодня.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Закрыть список"
                className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-btn-ghost)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative mt-4">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={pickerQuery}
                onChange={(e) => setPickerQuery(e.target.value)}
                placeholder="Поиск по слову (например: будущее, улыбка, всю жизнь)..."
                className="theme-input w-full rounded-xl py-2.5 pl-10 pr-4 text-sm outline-none"
              />
            </div>

            <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto pr-1">
              {filteredConfessions.map((item) => (
                <button
                  key={item.idx}
                  type="button"
                  onClick={() => handleSaveEgorPreset(item.idx)}
                  className={`w-full rounded-xl border p-3.5 text-left transition ${
                    selectedPresetIdx === item.idx
                      ? "border-[var(--rose-accent)] bg-[var(--rose-soft)]"
                      : "inset-box hover:border-[var(--accent)]"
                  }`}
                >
                  <span className="text-[11px] font-semibold text-[var(--rose-text)]">
                    №{item.idx + 1}
                  </span>
                  <p className="font-jura mt-1 text-base leading-relaxed text-[var(--text-primary)]">
                    {item.text}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
