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
  Trash2,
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
import {
  CutoutKissSticker,
  WashiTape,
} from "./CollageDecor";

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

  // Photo upload modal/input
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [photoCaption, setPhotoCaption] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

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
    }
  }

  async function handleReaction(
    action: "toggle_heart" | "toggle_kiss",
    targetAuthor: "egor" | "kira"
  ) {
    const res = await fetch("/api/daily", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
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
        showSavedToast("Признание вклеено на сегодняшнюю страницу.");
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
        showSavedToast("Записка вклеена для Егора 💜");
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
        <div className="h-6 w-44 rounded bg-white/10" />
        <div className="mt-6 h-48 rounded-2xl bg-white/5" />
      </div>
    );
  }

  const egorMsg = todayEntry.fromEgor;
  const kiraMsg = todayEntry.fromKira;
  const isSealedForKira = userId === "kira" && egorMsg && !egorMsg.openedAt;
  const pastEntries = archive.filter((item) => item.date !== todayKey);

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* 1. ГЛАВНЫЙ РАЗВОРОТ АЛЬБОМА */}
      <section className="album-spread relative rounded-2xl px-6 py-8 sm:px-11 sm:py-10">
        {/* Реальные вырезанные поцелуйчики */}
        <CutoutKissSticker
          variant="rose"
          className="pointer-events-none absolute -bottom-6 right-8 z-20 hidden h-24 w-28 -rotate-[12deg] sm:block"
        />
        <CutoutKissSticker
          variant="plum"
          className="pointer-events-none absolute -top-6 right-24 z-20 hidden h-20 w-24 rotate-[14deg] sm:block"
        />

        {/* Верхняя строчка страницы */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <Heart className="h-4 w-4 fill-[#D84D74] text-[#D84D74]" />
            <span className="font-chalk text-lg text-[#EBDCE6] sm:text-xl">
              {formatRussianDate(todayKey)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {egorMsg && userId === "egor" && (
              <span
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  egorMsg.openedAt
                    ? "bg-[#D84D74]/25 text-[#F6BFD0]"
                    : "bg-[#6E3E82]/35 text-[#DEC3EC]"
                }`}
              >
                {egorMsg.openedAt ? "Кира прочитала" : "Ждёт Киру"}
              </span>
            )}
            {egorMsg && (
              <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-[#CBBCC9]">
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
          {/* Левая колонка: Белый почерк / запечатанный листочек */}
          <div className="md:col-span-7">
            {!egorMsg ? (
              <div className="py-8">
                <p className="font-chalk text-2xl text-[#FAF3F7]">
                  На сегодня страница ещё пустая
                </p>
                <p className="mt-2 text-sm text-[#BFB0C2]">
                  {userId === "egor"
                    ? "Выбери признание из 100 ниже или напиши от себя."
                    : "Егор скоро оставит здесь сегодняшнее признание для тебя."}
                </p>
              </div>
            ) : isSealedForKira ? (
              <div className="relative my-3 rounded-xl border border-[#E5CAD7]/40 bg-[#F8E2EA] p-6 text-center text-[#251B28] shadow-xl sm:p-8">
                <WashiTape
                  tone="lavender"
                  className="absolute -top-2.5 left-1/2 -translate-x-1/2 -rotate-2"
                />
                <div className="mx-auto mt-2 flex h-14 w-14 items-center justify-center rounded-full bg-[#6E3E82] text-white shadow-md">
                  <MailOpen className="h-6 w-6" />
                </div>
                <h2 className="font-chalk mt-4 text-2xl text-[#251B28]">
                  Кира, для тебя есть записка на сегодня
                </h2>
                <p className="mt-1.5 text-sm text-[#5C4454]">
                  Открой, чтобы прочитать сегодняшние слова от Егора.
                </p>
                <button
                  type="button"
                  onClick={() => handleMarkOpened("egor")}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#C84E73] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#B23F63]"
                >
                  <Heart className="h-4 w-4" />
                  Развернуть записку
                </button>
              </div>
            ) : (
              <div className="relative">
                <p className="font-chalk text-sm tracking-wide text-[#E9A6BA]">
                  для моей Киры —
                </p>

                <blockquote className="font-chalk mt-3 text-2xl leading-[1.55] text-[#FAF3F7] sm:text-[28px]">
                  {egorMsg.text}
                </blockquote>

                {/* Если Кира (или Егор) оставила поцелуйчик — появляется вырезка прямо возле текста! */}
                {egorMsg.kissed && (
                  <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#D84D74]/20 px-3 py-1 text-xs text-[#F7C7D5]">
                    <CutoutKissSticker
                      variant="rose"
                      className="h-8 w-10 -rotate-6"
                    />
                    Кира оставила поцелуйчик на этой странице
                  </div>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
                  <span className="font-hand text-2xl text-[#D8B8EE]">
                    твой Егор
                  </span>

                  {userId === "kira" ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleReaction("toggle_kiss", "egor")}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                          egorMsg.kissed
                            ? "border-[#E9A6BA] bg-[#F8E2EA] text-[#8E2B4B]"
                            : "border-white/15 bg-white/5 text-[#F2DCE4] hover:border-[#E9A6BA]/60"
                        }`}
                      >
                        💋 {egorMsg.kissed ? "Поцелуйчик приклеен" : "Приклеить поцелуйчик"}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleReaction("toggle_heart", "egor")}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                          egorMsg.heart
                            ? "border-[#CBB3E2] bg-[#EADFF5] text-[#4C295E]"
                            : "border-white/15 bg-white/5 text-[#E5D8E9] hover:border-[#CBB3E2]/60"
                        }`}
                      >
                        <Heart
                          className={`h-3.5 w-3.5 ${
                            egorMsg.heart ? "fill-[#6E3E82] text-[#6E3E82]" : ""
                          }`}
                        />
                        {egorMsg.heart ? "Люблю тебя" : "Сердечко"}
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      {egorMsg.heart && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6E3E82]/35 px-3 py-1 text-xs text-[#EBD6F7]">
                          <Heart className="h-3.5 w-3.5 fill-[#E98CA6] text-[#E98CA6]" />
                          Кира поставила сердечко
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Правая колонка: Полароиды со скотчем (как в референсе) */}
          <div className="md:col-span-5">
            <div className="relative mx-auto max-w-[270px]">
              {coverPolaroids.length === 0 ? (
                <div className="polaroid-frame relative rotate-[2.2deg] rounded-xs p-3 pb-7">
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
                  <p className="font-hand mt-2.5 text-center text-lg text-[#36263A]">
                    рядом с тобой
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {coverPolaroids.slice(0, 2).map((photo, idx) => (
                    <div
                      key={photo.id}
                      style={{ transform: `rotate(${photo.tilt}deg)` }}
                      className="polaroid-frame group relative rounded-sm p-2.5 pb-6 transition hover:rotate-0"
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
                      <p className="font-hand mt-2 text-center text-lg leading-tight text-[#36263A]">
                        {photo.caption ||
                          (photo.author === "egor" ? "от Егора" : "от Киры")}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Кнопка вклеить своё фото */}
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
                  className="w-full rounded-lg border border-white/12 bg-black/30 px-2.5 py-1.5 text-center text-xs text-[#FAF3F7] outline-none placeholder:text-[#8E7D93] focus:border-[#E9A6BA]"
                />
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3.5 py-2 text-xs font-medium text-[#EFE3EA] transition hover:bg-white/14 disabled:opacity-50"
                >
                  <Camera className="h-3.5 w-3.5 text-[#E9A6BA]" />
                  {uploadingPhoto ? "Вклеиваем..." : "Вклеить ваше фото"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Вклеенная розовая записка от Киры (видна Егору) */}
      {userId === "egor" && kiraMsg && (
        <section className="relative mx-auto max-w-2xl -rotate-[0.6deg] rounded-xl border border-[#E4C2CE] bg-[#F8E2EA] p-6 text-[#251B28] shadow-xl">
          <WashiTape
            tone="cream"
            className="absolute -top-2.5 left-10 -rotate-3"
          />
          <CutoutKissSticker
            variant="rose"
            className="pointer-events-none absolute -right-4 -top-5 h-16 w-20 rotate-[14deg]"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#8C3B57]">
              Ответная записка от Киры
            </span>
            <button
              type="button"
              onClick={() => handleReaction("toggle_heart", "kira")}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                kiraMsg.heart
                  ? "border-[#6E3E82] bg-[#EADFF5] text-[#4C295E]"
                  : "border-[#D7B2C0] bg-white/70 text-[#5C3A48] hover:bg-white"
              }`}
            >
              <Heart
                className={`h-3.5 w-3.5 ${
                  kiraMsg.heart ? "fill-[#6E3E82] text-[#6E3E82]" : ""
                }`}
              />
              {kiraMsg.heart ? "Сердечко отправлено" : "Поставить сердечко"}
            </button>
          </div>
          <p className="font-chalk mt-3 text-2xl leading-relaxed text-[#251B28]">
            {kiraMsg.text}
          </p>
          <span className="font-hand mt-2 block text-xl text-[#8C3B57]">
            Твоя Кира
          </span>
        </section>
      )}

      {/* 3. Блок управления: у Егора — 100 признаний или своё; у Киры — своя записка + шаблоны */}
      {userId === "egor" ? (
        <section className="album-panel rounded-2xl p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-chalk text-2xl text-[#FAF3F7]">
                Что показать Кире на развороте
              </h2>
              <p className="mt-0.5 text-xs text-[#BFB0C2]">
                Выбери признание из 100 заготовленных заранее или напиши своё.
              </p>
            </div>

            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/12 bg-black/25 px-3 py-2 text-xs text-[#DFD0E3]">
              <input
                type="checkbox"
                checked={dailySettings.autoFrom100ForKira}
                onChange={handleToggleAutoDaily}
                className="h-4 w-4 accent-[#D84D74]"
              />
              Автоподбор на новый день
            </label>
          </div>

          <div className="mt-5 inline-flex rounded-xl border border-white/12 bg-black/30 p-1">
            <button
              type="button"
              onClick={() => setEgorTab("preset")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium transition ${
                egorTab === "preset"
                  ? "bg-[#6E3E82] text-white"
                  : "text-[#CBBCC9] hover:text-white"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Выбрать из 100 признаний
            </button>
            <button
              type="button"
              onClick={() => setEgorTab("manual")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium transition ${
                egorTab === "manual"
                  ? "bg-[#6E3E82] text-white"
                  : "text-[#CBBCC9] hover:text-white"
              }`}
            >
              <PenLine className="h-3.5 w-3.5" />
              Написать самому
            </button>
          </div>

          {egorTab === "preset" ? (
            <div className="mt-5 space-y-4">
              <div className="rounded-xl border border-white/12 bg-black/30 p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 text-xs text-[#CBBCC9]">
                  <span className="font-medium text-[#D8B8EE]">
                    Признание №{selectedPresetIdx + 1} из {confessions.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="font-medium text-[#E9A6BA] underline-offset-2 hover:underline"
                  >
                    Открыть весь список (100)
                  </button>
                </div>
                <p className="font-chalk mt-2.5 text-lg leading-relaxed text-[#FAF3F7]">
                  {confessions[selectedPresetIdx] ?? ""}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={pickRandomConfession}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-[#EAD9EE] transition hover:bg-white/10"
                >
                  <Dices className="h-4 w-4 text-[#E9A6BA]" />
                  Другое из 100
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveEgorPreset(selectedPresetIdx)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#C84E73] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#B23F63] disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" />
                  {saving ? "Вклеиваем..." : "Показать это Кире сегодня"}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveEgorManual} className="mt-5 space-y-4">
              <textarea
                rows={4}
                value={egorDraft}
                onChange={(e) => setEgorDraft(e.target.value)}
                placeholder="Напиши Кире своими словами прямо в альбом..."
                className="w-full rounded-xl border border-white/15 bg-[#120E14] p-4 text-sm leading-relaxed text-[#FAF3F7] outline-none placeholder:text-[#7D6E82] focus:border-[#D84D74]"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving || !egorDraft.trim()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#C84E73] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#B23F63] disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {saving ? "Сохраняем..." : "Поставить на сегодня"}
                </button>
              </div>
            </form>
          )}

          {feedback && (
            <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-emerald-300">
              <Check className="h-4 w-4" />
              {feedback}
            </p>
          )}
        </section>
      ) : (
        <section className="album-panel rounded-2xl p-6 sm:p-7">
          <div>
            <h2 className="font-chalk text-2xl text-[#FAF3F7]">
              Вклеить записку для Егора
            </h2>
            <p className="mt-0.5 text-xs text-[#BFB0C2]">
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
                  className="rounded-full border border-[#E9A6BA]/35 bg-[#D84D74]/15 px-3 py-1.5 text-left text-xs text-[#F5CED9] transition hover:bg-[#D84D74]/25"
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
              className="w-full rounded-xl border border-white/15 bg-[#120E14] p-4 text-sm leading-relaxed text-[#FAF3F7] outline-none placeholder:text-[#7D6E82] focus:border-[#E9A6BA]"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              {kiraMsg?.heart ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D8B8EE]">
                  <Heart className="h-3.5 w-3.5 fill-[#E98CA6] text-[#E98CA6]" />
                  Егор уже прочитал и поставил сердечко
                </span>
              ) : (
                <span />
              )}
              <button
                type="submit"
                disabled={saving || !kiraDraft.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#C84E73] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#B23F63] disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {saving ? "Отправляем..." : "Вклеить для Егора"}
              </button>
            </div>

            {feedback && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                <Check className="h-4 w-4" />
                {feedback}
              </p>
            )}
          </form>
        </section>
      )}

      {/* 4. Архив прошлых страниц */}
      {pastEntries.length > 0 && (
        <section className="album-panel rounded-2xl px-6 py-4">
          <button
            type="button"
            onClick={() => setArchiveOpen((prev) => !prev)}
            className="flex w-full items-center justify-between text-left"
          >
            <div>
              <h3 className="font-chalk text-xl text-[#FAF3F7]">
                Прошлые страницы альбома
              </h3>
              <p className="text-xs text-[#BFB0C2]">
                Сохранённых дней: {pastEntries.length}
              </p>
            </div>
            {archiveOpen ? (
              <ChevronUp className="h-5 w-5 text-[#BFB0C2]" />
            ) : (
              <ChevronDown className="h-5 w-5 text-[#BFB0C2]" />
            )}
          </button>

          {archiveOpen && (
            <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
              {pastEntries.map((item) => (
                <div
                  key={item.date}
                  className="rounded-xl border border-white/10 bg-black/25 p-4"
                >
                  <div className="text-xs font-medium capitalize text-[#CBBCC9]">
                    {formatRussianDate(item.date)}
                  </div>
                  {item.fromEgor && (
                    <div className="mt-2">
                      <span className="text-[11px] font-medium uppercase tracking-wider text-[#D8B8EE]">
                        Егор:
                      </span>
                      <p className="mt-0.5 text-sm leading-relaxed text-[#FAF3F7]">
                        {item.fromEgor.text}
                      </p>
                    </div>
                  )}
                  {item.fromKira && (
                    <div className="mt-2.5 border-t border-white/10 pt-2">
                      <span className="text-[11px] font-medium uppercase tracking-wider text-[#E9A6BA]">
                        Кира:
                      </span>
                      <p className="mt-0.5 text-sm leading-relaxed text-[#FAF3F7]">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 py-6 backdrop-blur-[2px]">
          <div className="scrap-modal flex max-h-[86vh] w-full max-w-2xl flex-col rounded-2xl p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-chalk text-2xl text-[#FAF3F7]">
                  Все 100 признаний
                </h3>
                <p className="text-xs text-[#BFB0C2]">
                  Нажми на любое, чтобы поставить его Кире на сегодня.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Закрыть список"
                className="rounded-full p-1.5 text-[#BFB0C2] hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative mt-4">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E7D93]" />
              <input
                type="text"
                value={pickerQuery}
                onChange={(e) => setPickerQuery(e.target.value)}
                placeholder="Поиск по слову (например: будущее, улыбка, всю жизнь)..."
                className="w-full rounded-xl border border-white/15 bg-[#120E14] py-2.5 pl-10 pr-4 text-sm text-[#FAF3F7] outline-none placeholder:text-[#7D6E82] focus:border-[#D84D74]"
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
                      ? "border-[#D84D74] bg-[#D84D74]/20"
                      : "border-white/10 bg-black/25 hover:border-[#CBB3E2]/50 hover:bg-white/8"
                  }`}
                >
                  <span className="text-[11px] font-semibold text-[#E9A6BA]">
                    №{item.idx + 1}
                  </span>
                  <p className="mt-1 text-sm leading-relaxed text-[#FAF3F7]">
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
