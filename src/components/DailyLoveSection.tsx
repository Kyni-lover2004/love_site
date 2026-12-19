"use client";

import { albumRequest } from "@/lib/album-request";
import {
  ArrowUpRight,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Dices,
  Heart,
  MailOpen,
  PenLine,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { compressImageToDataUrl } from "@/lib/image-utils";
import type {
  AppTab,
  CoverPolaroid,
  DailyEntry,
  DailySettings,
  UserId,
} from "@/lib/types";
import { useTheme } from "./ThemeProvider";

interface DailyLoveSectionProps {
  userId: UserId;
  onActivityChange?: () => void;
  onNavigateTab?: (tab: AppTab) => void;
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
  onNavigateTab,
}: DailyLoveSectionProps) {
  const { theme } = useTheme();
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

  const [egorTab, setEgorTab] = useState<"preset" | "manual">("preset");
  const [selectedPresetIdx, setSelectedPresetIdx] = useState<number>(0);
  const [egorDraft, setEgorDraft] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");

  const [kiraDraft, setKiraDraft] = useState("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bandRef = useRef<HTMLElement | null>(null);
  const editorRef = useRef<HTMLDivElement | null>(null);
  const [photoCaption, setPhotoCaption] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [heartAnimating, setHeartAnimating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [archiveQuery, setArchiveQuery] = useState("");
  const [archiveLimit, setArchiveLimit] = useState(10);
  const [archiveOpen, setArchiveOpen] = useState(false);

  const [loadError, setLoadError] = useState(false);
  const loadDaily = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await albumRequest(`/api/daily?date=${encodeURIComponent(todayKey)}`);
      if (!res.ok) throw new Error();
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
    } catch {
      setLoadError(true);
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
    const res = await albumRequest("/api/daily", {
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
    const res = await albumRequest("/api/daily", {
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
      const res = await albumRequest("/api/daily", {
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
      const res = await albumRequest("/api/daily", {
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
      const res = await albumRequest("/api/daily", {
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
    const res = await albumRequest("/api/daily", {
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
      const res = await albumRequest("/api/daily", {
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
        setPhotoIndex(0);
        setPhotoCaption("");
        onActivityChange?.();
      }
    } catch {
      window.alert("Не удалось добавить фото. Попробуй другой файл.");
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleRemovePolaroid(polaroidId: string) {
    if (!window.confirm("Удалить снимок с обложки? Вернуть его не получится.")) return;
    const res = await albumRequest("/api/daily", {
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

  if (loadError) return (
    <div role="alert" className="mx-auto max-w-lg px-5 py-16 text-center">
      Не удалось загрузить записи.
      <button className="theme-btn ml-3 rounded-full px-4 py-2" onClick={loadDaily}>Повторить</button>
    </div>
  );

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-5 py-16">
        <div className="h-72 animate-pulse rounded-3xl bg-[var(--bg-pill-ghost)]" />
      </div>
    );
  }

  const egorMsg = todayEntry.fromEgor;
  const kiraMsg = todayEntry.fromKira;
  const isSealedForKira = userId === "kira" && egorMsg && !egorMsg.openedAt;
  const pastEntries = archive.filter((item) => item.date !== todayKey);
  const currentIndex = Math.min(photoIndex, Math.max(0, coverPolaroids.length - 1));
  const featuredPhoto = coverPolaroids[currentIndex];
  const query = archiveQuery.trim().toLowerCase();
  const matches = pastEntries.filter(item => !query ||
    [item.date, formatRussianDate(item.date), item.fromEgor?.text, item.fromKira?.text]
      .some(value => value?.toLowerCase().includes(query))
  );

  return (
    <div>
      {/* 1. VYNE Editorial Hero */}
      <section className="album-cover mx-auto max-w-6xl px-5 pb-7 pt-3 sm:px-8 sm:pt-6">
        <div className="relative flex flex-col items-center justify-center py-2">
          {/* Small floating chrome accents around hero */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/chrome-butterfly.png"
            alt=""
            aria-hidden="true"
            className="animate-chrome-float chrome-sculpture pointer-events-none absolute left-2 top-8 z-10 w-16 -rotate-12 opacity-90 sm:left-10 sm:w-24"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/chrome-swirl.png"
            alt=""
            aria-hidden="true"
            className="animate-chrome-float chrome-sculpture pointer-events-none absolute bottom-4 right-2 z-10 w-16 rotate-12 opacity-90 sm:right-12 sm:w-24"
            style={{ animationDelay: "-2.5s" }}
          />

          {/* Oversized backdrop title like VYNE */}
          <div
            aria-hidden="true"
            className="font-jura pointer-events-none select-none text-center text-[min(15vw,80px)] leading-none font-bold tracking-tighter text-[var(--accent-text)] opacity-25 sm:text-[130px]"
          >
            FOR KIRA
          </div>

          <div className="animate-chrome-float relative z-10 -mt-10 w-44 sm:-mt-16 sm:w-60">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={
                theme === "light"
                  ? "/images/chrome-heart-light.png"
                  : "/images/chrome-heart-dark.png"
              }
              alt="Хромированное сердце"
              className="chrome-sculpture h-auto w-full object-contain"
            />
          </div>
        </div>

        <div className="cover-caption">
          <div>
            <p className="font-body text-sm text-[var(--text-secondary)] first-letter:uppercase">
              {formatRussianDate(todayKey)}
            </p>
            <h1 className="font-jura mt-1 text-2xl font-bold sm:text-3xl">
              {userId === "kira"
                ? isSealedForKira ? "Кира, тебе письмо" : "Для тебя, Кира"
                : kiraMsg ? "Кира ответила" : egorMsg ? "Твоё письмо Кире" : "Что напишем Кире?"}
            </h1>
          </div>
          <button type="button" className="cover-action"
            onClick={() => {
              if (isSealedForKira) void handleMarkOpened("egor");
              const destination = userId === "egor" && !egorMsg && !kiraMsg ? editorRef : bandRef;
              destination.current?.scrollIntoView();
            }}>
            {isSealedForKira ? "Открыть письмо" : userId === "egor" && !egorMsg && !kiraMsg ? "Написать письмо" : "К запискам дня"}
            <ChevronDown size={18} />
          </button>
        </div>
      </section>

      {/* 2. VYNE Full-Bleed Mauve / Deep-Plum Showcase Band */}
      <section ref={bandRef} className="vyne-band relative overflow-x-clip py-12 sm:py-16">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/chrome-swirl.png"
          alt=""
          aria-hidden="true"
          className="chrome-sculpture pointer-events-none absolute -left-4 -top-8 hidden w-24 -rotate-12 opacity-90 sm:block"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/chrome-butterfly.png"
          alt=""
          aria-hidden="true"
          className="chrome-sculpture pointer-events-none absolute -bottom-7 right-6 hidden w-24 rotate-12 opacity-90 sm:block"
        />
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-xs tracking-wider uppercase sm:gap-6">
              <span className="opacity-65">От Егора</span>
              <h2 className="font-jura text-lg font-bold tracking-[0.14em] sm:text-xl">
                ПРИЗНАНИЕ ДНЯ
              </h2>
              <span className="opacity-65">Для Киры</span>
            </div>

            {egorMsg && (
              <div className="flex items-center gap-2">
                {userId === "egor" && (
                  <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
                    {egorMsg.openedAt ? "Кира прочитала" : "Ждёт Киру"}
                  </span>
                )}
                <span className="rounded-full border border-white/25 px-3 py-1 text-xs opacity-90">
                  {egorMsg.source === "manual"
                    ? "Написано вручную"
                    : typeof egorMsg.presetIndex === "number"
                      ? `№${egorMsg.presetIndex + 1} из 100`
                      : "Из 100 признаний"}
                </span>
              </div>
            )}
          </div>

          {/* 3 Arch-Inspired VYNE Cards */}
          <div className="mt-10 grid gap-6 lg:grid-cols-12">
            {/* Arch 1: Today's Love Message */}
            <div className="vyne-arch flex flex-col justify-between p-7 pt-12 text-center sm:p-9 sm:pt-14 lg:col-span-5">
              {!egorMsg ? (
                <div className="my-auto py-8">
                  <p className="font-jura text-xl font-bold">
                    На сегодня ещё нет текста
                  </p>
                  <p className="font-body mt-2 text-xs opacity-80">
                    {userId === "egor"
                      ? "Выбери из 100 признаний или напиши ниже."
                      : "Егор скоро оставит записку."}
                  </p>
                </div>
              ) : isSealedForKira ? (
                <div className="animate-envelope-reveal my-auto py-6">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/25">
                    <MailOpen className="h-6 w-6" />
                  </div>
                  <h3 className="font-jura mt-4 text-2xl font-bold">
                    Кира, тебе записка
                  </h3>
                  <p className="font-body mt-2 text-xs opacity-85">
                    Нажми, чтобы прочитать сегодняшние слова от Егора.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleMarkOpened("egor")}
                    className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-xs font-bold text-[#24191E] shadow-sm transition hover:scale-[1.02]"
                  >
                    Открыть записку
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="animate-envelope-reveal flex h-full flex-col justify-between">
                  <div>
                    <span className="inline-block rounded-full bg-white/20 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest">
                      Сегодня
                    </span>
                    <blockquote className="font-jura mt-5 text-xl leading-relaxed font-semibold sm:text-2xl">
                      «{egorMsg.text}»
                    </blockquote>
                  </div>

                  <div className="mt-7 flex flex-col items-center gap-3 border-t border-white/20 pt-5">
                    <span className="font-jura text-sm font-bold tracking-wider uppercase opacity-90">
                      Твой Егор
                    </span>

                    {userId === "kira" ? (
                      <button
                        type="button"
                        onClick={() => handleToggleHeart("egor")}
                        className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition ${
                          egorMsg.heart
                            ? "bg-white text-[#8C4F5F]"
                            : "bg-white/20 text-white hover:bg-white/30"
                        } ${heartAnimating ? "animate-heart-pop" : ""}`}
                      >
                        <Heart
                          className={`h-3.5 w-3.5 ${
                            egorMsg.heart ? "fill-[#B57C8A] text-[#B57C8A]" : ""
                          }`}
                        />
                        {egorMsg.heart ? "И я тебя люблю" : "Отправить сердечко"}
                      </button>
                    ) : (
                      egorMsg.heart && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3.5 py-1.5 text-xs font-semibold">
                          <Heart className="h-3.5 w-3.5 fill-white" />
                          Кира отправила сердечко
                        </span>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Arch 2: Photo Showcase (Polaroid / Couple Photo) */}
            <div className="vyne-arch flex flex-col justify-between p-6 pt-8 text-center lg:col-span-4">
              <div className="relative mx-auto w-full max-w-[240px]">
                <span className="mb-3 inline-block rounded-full bg-white/20 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest">
                  Наш момент
                </span>
                <div className="relative aspect-[4/5] overflow-hidden rounded-t-full rounded-b-2xl border-4 border-white/80 bg-black/20 shadow-md">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      featuredPhoto
                        ? featuredPhoto.dataUrl
                        : "/images/polaroid-walk.jpg"
                    }
                    alt={featuredPhoto?.caption || "Прогулка вдвоём"}
                    className="h-full w-full object-cover"
                  />
                  {featuredPhoto && (
                    <button
                      type="button"
                      onClick={() => handleRemovePolaroid(featuredPhoto.id)}
                      title="Убрать фото"
                      aria-label="Убрать фото"
                      className="absolute right-2 bottom-2 rounded-full bg-black/60 p-2.5 text-white transition hover:bg-black/80"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <p className="font-jura mt-3 text-sm font-semibold">
                  {featuredPhoto?.caption || "Рядом с тобой"}
                </p>
              </div>

              {coverPolaroids.length > 1 && (
                <div className="mt-3 flex items-center justify-center gap-4">
                  <button type="button" className="rounded-full bg-white/15 p-2.5" aria-label="Предыдущее фото"
                    onClick={() => setPhotoIndex((currentIndex + coverPolaroids.length - 1) % coverPolaroids.length)}>
                    <ChevronLeft size={18} />
                  </button>
                  <span aria-live="polite" className="font-body text-sm">{currentIndex + 1} / {coverPolaroids.length}</span>
                  <button type="button" className="rounded-full bg-white/15 p-2.5" aria-label="Следующее фото"
                    onClick={() => setPhotoIndex((currentIndex + 1) % coverPolaroids.length)}>
                    <ChevronRight size={18} />
                  </button>
                </div>
              )}
              {coverPolaroids.length >= 4 ? (
                <p className="font-body mt-4 text-sm">Все четыре места заняты. Чтобы добавить фото, убери один снимок.</p>
              ) : (
              <div className="mt-4 space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadPolaroid}
                  className="hidden"
                />
                <input
                  type="text"
                  maxLength={70} value={photoCaption}
                  onChange={(e) => setPhotoCaption(e.target.value)}
                  placeholder="Подпись к фото..."
                  className="w-full rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-center text-xs text-white placeholder:text-white/65 outline-none focus:bg-white/20"
                />
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#24191E] transition hover:scale-[1.02] disabled:opacity-60"
                >
                  <Camera className="h-3.5 w-3.5" />
                  {uploadingPhoto ? "Загружаем..." : "Добавить фото"}
                </button>
              </div>
              )}
            </div>

            {/* Arch 3: Kira's Note / Quick Shortcuts */}
            <div className="vyne-arch flex flex-col justify-between p-7 pt-12 text-center lg:col-span-3">
              <div>
                <span className="inline-block rounded-full bg-white/20 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest">
                  От Киры
                </span>
                {kiraMsg ? (
                  <div className="mt-5">
                    <p className="font-jura text-lg leading-relaxed font-semibold">
                      «{kiraMsg.text}»
                    </p>
                    {userId === "egor" && (
                      <button
                        type="button"
                        onClick={() => handleToggleHeart("kira")}
                        className={`mt-4 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                          kiraMsg.heart
                            ? "bg-white text-[#8C4F5F]"
                            : "bg-white/20 text-white hover:bg-white/30"
                        }`}
                      >
                        <Heart
                          className={`h-3.5 w-3.5 ${
                            kiraMsg.heart ? "fill-[#B57C8A] text-[#B57C8A]" : ""
                          }`}
                        />
                        {kiraMsg.heart ? "Сердечко" : "Поставить сердечко"}
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="font-body mt-6 text-xs leading-relaxed opacity-85">
                    {userId === "kira"
                      ? "Оставь тёплый ответ для Егора в блоке ниже — ему сразу придёт уведомление."
                      : "Здесь появится ответная записка от Киры, когда она напишет её сегодня."}
                  </p>
                )}
              </div>

              <div className="mt-6 space-y-2 border-t border-white/20 pt-4">
                <button
                  type="button"
                  onClick={() =>
                    editorRef.current?.scrollIntoView({ behavior: "smooth" })
                  }
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#24191E] transition hover:scale-[1.02]"
                >
                  {userId === "egor" ? "Моё признание" : kiraMsg ? "Изменить ответ" : "Написать ответ"}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
                {onNavigateTab && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab("plans")}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/25"
                  >
                    Наши планы
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Bottom VYNE Editorial Split: Controls Left + 3D Chrome Sakura Sculpture Right */}
      <section
        ref={editorRef}
        className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16"
      >
        <div className="grid items-center gap-10 lg:grid-cols-12">
          {/* Left: Author Editor */}
          <div className="space-y-6 lg:col-span-7">
            {userId === "egor" ? (
              <div className="vyne-surface rounded-3xl p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-jura text-2xl font-bold text-[var(--text-primary)]">
                      Письмо для Киры
                    </h2>
                    <p className="font-body mt-0.5 text-xs text-[var(--text-secondary)]">
                      Выбери готовое из 100 или напиши от себя.
                    </p>
                  </div>

                  <label className="inset-box flex cursor-pointer items-center gap-2 rounded-full px-3.5 py-2 text-xs text-[var(--text-secondary)]">
                    <input
                      type="checkbox"
                      checked={dailySettings.autoFrom100ForKira}
                      onChange={handleToggleAutoDaily}
                      className="h-4 w-4 accent-[var(--accent)]"
                    />
                    Автоподбор на новый день
                  </label>
                </div>

                <div className="inset-box mt-5 inline-flex rounded-full p-1">
                  <button
                    type="button"
                    onClick={() => setEgorTab("preset")}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                      egorTab === "preset"
                        ? "bg-[var(--accent)] text-white"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Из 100 признаний
                  </button>
                  <button
                    type="button"
                    onClick={() => setEgorTab("manual")}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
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
                    <div className="inset-box rounded-2xl p-4 sm:p-5">
                      <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                        <span className="font-semibold text-[var(--accent-text)]">
                          Признание №{selectedPresetIdx + 1} из{" "}
                          {confessions.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPickerOpen(true)}
                          className="font-semibold text-[var(--accent-text)] underline-offset-2 hover:underline"
                        >
                          Открыть все 100
                        </button>
                      </div>
                      <p className="font-jura mt-2.5 text-base leading-relaxed font-medium text-[var(--text-primary)]">
                        {confessions[selectedPresetIdx] ?? ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={pickRandomConfession}
                        className="theme-btn inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition"
                      >
                        <Dices className="h-4 w-4 text-[var(--accent-text)]" />
                        Другое из 100
                      </button>

                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSaveEgorPreset(selectedPresetIdx)}
                        className="group inline-flex items-center gap-2 rounded-full bg-[var(--accent)] py-2 pl-5 pr-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
                      >
                        <span>
                          {saving ? "Сохраняем..." : "Сохранить на сегодня"}
                        </span>
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
                          <Sparkles className="h-3.5 w-3.5" />
                        </span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSaveEgorManual} className="mt-5 space-y-4">
                    <textarea
                      rows={4}
                      maxLength={1200} value={egorDraft}
                      onChange={(e) => setEgorDraft(e.target.value)}
                      placeholder="Напиши Кире своими словами..."
                      className="theme-input font-body w-full rounded-2xl p-4 text-sm leading-relaxed outline-none"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={saving || !egorDraft.trim()}
                        className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] py-2 pl-5 pr-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
                      >
                        <span>
                          {saving ? "Сохраняем..." : "Сохранить на сегодня"}
                        </span>
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </span>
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
              </div>
            ) : (
              <div className="vyne-surface rounded-3xl p-6 sm:p-8">
                <h2 className="font-jura text-2xl font-bold text-[var(--text-primary)]">
                  Написать Егору в ответ
                </h2>
                <p className="font-body mt-0.5 text-xs text-[var(--text-secondary)]">
                  Напиши пару тёплых слов или выбери шаблон и подправь под себя.
                </p>

                {kiraTemplates.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {kiraTemplates.map((tpl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setKiraDraft(tpl)}
                        className="rounded-full border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3 py-1.5 text-left text-xs text-[var(--accent-text)] transition hover:opacity-85"
                      >
                        {tpl.length > 42 ? `${tpl.slice(0, 42)}…` : tpl}
                      </button>
                    ))}
                  </div>
                )}

                <form onSubmit={handleSaveKiraMessage} className="mt-4 space-y-3">
                  <textarea
                    rows={3}
                    maxLength={1200} value={kiraDraft}
                    onChange={(e) => setKiraDraft(e.target.value)}
                    placeholder="Напиши что-нибудь тёплое для Егора..."
                    className="theme-input font-body w-full rounded-2xl p-4 text-sm leading-relaxed outline-none"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    {kiraMsg?.heart ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-text)]">
                        <Heart className="h-3.5 w-3.5 fill-[var(--accent)] text-[var(--accent)]" />
                        Егор поставил сердечко
                      </span>
                    ) : (
                      <span />
                    )}
                    <button
                      type="submit"
                      disabled={saving || !kiraDraft.trim()}
                      className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] py-2 pl-5 pr-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
                    >
                      <span>{saving ? "Отправляем..." : "Отправить Егору"}</span>
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </button>
                  </div>

                  {feedback && (
                    <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-500">
                      <Check className="h-4 w-4" />
                      {feedback}
                    </p>
                  )}
                </form>
              </div>
            )}

            {/* Archive toggle */}
            {pastEntries.length > 0 && (
              <div className="vyne-panel rounded-3xl px-6 py-4">
                <button
                  type="button"
                  onClick={() => setArchiveOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between text-left"
                >
                  <div>
                    <h3 className="font-jura text-lg font-bold text-[var(--text-primary)]">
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
                    <input type="search" className="theme-input w-full rounded-xl px-4 py-3"
                      aria-label="Поиск по архиву" placeholder="Слова из письма или дата"
                      value={archiveQuery} onChange={event => {
                        setArchiveQuery(event.target.value);
                        setArchiveLimit(10);
                      }} />
                    {!matches.length && <p role="status">Таких записей пока нет.</p>}
                    {matches.slice(0, archiveLimit).map((item) => (
                      <div key={item.date} className="inset-box rounded-2xl p-4">
                        <div className="text-xs font-semibold capitalize text-[var(--text-secondary)]">
                          {formatRussianDate(item.date)} {item.date.slice(0, 4)}
                        </div>
                        {item.fromEgor && (
                          <p className="font-jura mt-1.5 text-sm leading-relaxed text-[var(--text-primary)]">
                            <span className="font-bold text-[var(--accent-text)]">
                              Егор:{" "}
                            </span>
                            {item.fromEgor.text}
                          </p>
                        )}
                        {item.fromKira && (
                          <p className="font-jura mt-1.5 text-sm leading-relaxed text-[var(--text-primary)]">
                            <span className="font-bold text-[var(--rose-text)]">
                              Кира:{" "}
                            </span>
                            {item.fromKira.text}
                          </p>
                        )}
                      </div>
                    ))}
                    {matches.length > archiveLimit && (
                      <button type="button" className="theme-btn rounded-full px-5 py-2" onClick={() => setArchiveLimit(n => n + 10)}>Показать ещё</button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Y2K Chrome Sakura Blossom Sculpture */}
          <div className="flex flex-col items-center justify-center lg:col-span-5">
            <div className="animate-chrome-float relative w-64 sm:w-80">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/chrome-sakura.png"
                alt="Хромированная сакура"
                className="chrome-sculpture h-auto w-full object-contain"
              />
            </div>
            <p className="font-jura mt-3 text-center text-[11px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
              Навсегда вместе · Егор &amp; Кира
            </p>
          </div>
        </div>
      </section>

      {/* Модальное окно со всеми 100 признаниями */}
      {pickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 py-6 backdrop-blur-[2px]">
          <div className="scrap-modal animate-envelope-reveal flex max-h-[86vh] w-full max-w-2xl flex-col rounded-3xl p-6">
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
                className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-pill-ghost)]"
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
                className="theme-input w-full rounded-full py-2.5 pl-10 pr-4 text-sm outline-none"
              />
            </div>

            <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto pr-1">
              {filteredConfessions.map((item) => (
                <button
                  key={item.idx}
                  type="button"
                  onClick={() => handleSaveEgorPreset(item.idx)}
                  className={`w-full rounded-2xl border p-3.5 text-left transition ${
                    selectedPresetIdx === item.idx
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "inset-box hover:border-[var(--accent)]"
                  }`}
                >
                  <span className="text-[11px] font-semibold text-[var(--accent-text)]">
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
