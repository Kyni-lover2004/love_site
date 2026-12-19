"use client";

import {
  Calendar,
  Camera,
  Edit3,
  Pin,
  PinOff,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { compressImageToDataUrl } from "@/lib/image-utils";
import type { BoardNote, NoteColor, NoteTag } from "@/lib/types";
import {
  CutoutKissSticker,
  WashiTape,
} from "./CollageDecor";

interface PinboardSectionProps {
  onActivityChange?: () => void;
}

const COLOR_STYLES: Record<
  NoteColor,
  { bg: string; border: string; label: string; tape: "pink" | "lavender" | "cream" }
> = {
  blush: {
    bg: "bg-[#F9E3EB]",
    border: "border-[#E3BAC8]",
    label: "Пыльная роза",
    tape: "lavender",
  },
  lavender: {
    bg: "bg-[#ECE0F5]",
    border: "border-[#CCB7E2]",
    label: "Лаванда",
    tape: "pink",
  },
  vellum: {
    bg: "bg-[#FBF3E7]",
    border: "border-[#E2CEB5]",
    label: "Пергамент",
    tape: "pink",
  },
  mauve: {
    bg: "bg-[#F3DCE9]",
    border: "border-[#D8B4C9]",
    label: "Пион",
    tape: "cream",
  },
};

const TAGS: NoteTag[] = ["Важное", "Событие", "Напоминание", "Мелочь"];

function formatEventDate(dateStr?: string): string | null {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(dt);
}

export function PinboardSection({ onActivityChange }: PinboardSectionProps) {
  const [notes, setNotes] = useState<BoardNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTag, setFilterTag] = useState<"Все" | "Закреплено" | NoteTag>(
    "Все"
  );

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<BoardNote | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [color, setColor] = useState<NoteColor>("blush");
  const [tag, setTag] = useState<NoteTag>("Важное");
  const [eventDate, setEventDate] = useState("");
  const [photoDataUrl, setPhotoDataUrl] = useState<string>("");
  const [pinned, setPinned] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const loadNotes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/board");
      if (!res.ok) return;
      const data = (await res.json()) as { notes: BoardNote[] };
      setNotes(data.notes ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotes();
  }, [loadNotes]);

  function openCreateModal() {
    setEditingNote(null);
    setTitle("");
    setContent("");
    setColor("blush");
    setTag("Важное");
    setEventDate("");
    setPhotoDataUrl("");
    setPinned(false);
    setModalOpen(true);
  }

  function openEditModal(note: BoardNote) {
    setEditingNote(note);
    setTitle(note.title);
    setContent(note.content);
    setColor(note.color);
    setTag(note.tag);
    setEventDate(note.eventDate ?? "");
    setPhotoDataUrl(note.photoDataUrl ?? "");
    setPinned(note.pinned);
    setModalOpen(true);
  }

  async function handlePhotoPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageToDataUrl(file, 640, 0.76);
    setPhotoDataUrl(compressed);
  }

  async function handleSaveNote(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() && !content.trim() && !photoDataUrl) return;
    setSaving(true);
    try {
      const method = editingNote ? "PATCH" : "POST";
      const payload = editingNote
        ? {
            id: editingNote.id,
            title,
            content,
            color,
            tag,
            eventDate: eventDate || null,
            photoDataUrl: photoDataUrl || null,
            pinned,
          }
        : {
            title,
            content,
            color,
            tag,
            eventDate: eventDate || undefined,
            photoDataUrl: photoDataUrl || undefined,
            pinned,
          };

      const res = await fetch("/api/board", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = (await res.json()) as { notes: BoardNote[] };
        setNotes(data.notes);
        setModalOpen(false);
        onActivityChange?.();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePin(note: BoardNote) {
    const res = await fetch("/api/board", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: note.id, pinned: !note.pinned }),
    });
    if (res.ok) {
      const data = (await res.json()) as { notes: BoardNote[] };
      setNotes(data.notes);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/board?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = (await res.json()) as { notes: BoardNote[] };
      setNotes(data.notes);
    }
  }

  const visibleNotes = notes.filter((note) => {
    if (filterTag === "Все") return true;
    if (filterTag === "Закреплено") return note.pinned;
    return note.tag === filterTag;
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-chalk text-3xl text-[#FAF3F7]">
            Страница с листочками и событиями
          </h2>
          <p className="mt-1 text-sm text-[#BFB0C2]">
            Вклеивайте сюда важные даты, записки на память и фото-моменты на
            бумажном скотче.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[#C84E73] px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-[#B23F63]"
        >
          <Plus className="h-4 w-4" />
          Прикрепить листочек
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        {(["Все", "Закреплено", ...TAGS] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilterTag(item)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              filterTag === item
                ? "bg-[#EADFF5] text-[#26182B]"
                : "border border-white/15 bg-white/5 text-[#D8CADC] hover:bg-white/10"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {/* Black photo-album scrapbook page */}
      <div className="album-spread relative rounded-2xl p-6 sm:p-10">
        <CutoutKissSticker
          variant="plum"
          className="pointer-events-none absolute -right-4 -top-5 z-20 hidden h-20 w-24 rotate-[16deg] sm:block"
        />

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-48 animate-pulse rounded-xl bg-white/10"
              />
            ))}
          </div>
        ) : visibleNotes.length === 0 ? (
          <div className="py-14 text-center">
            <p className="font-chalk text-2xl text-[#FAF3F7]">
              На этом развороте пока пусто
            </p>
            <p className="mt-1.5 text-sm text-[#BFB0C2]">
              Прикрепи первый бумажный листочек с чем-то важным для вас двоих.
            </p>
          </div>
        ) : (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {visibleNotes.map((note, idx) => {
              const palette = COLOR_STYLES[note.color] ?? COLOR_STYLES.blush;
              const dateBadge = formatEventDate(note.eventDate);

              return (
                <article
                  key={note.id}
                  style={{ transform: `rotate(${note.tilt}deg)` }}
                  className={`sticky-note group relative flex flex-col justify-between rounded-md border p-5 text-[#251B28] ${palette.bg} ${palette.border}`}
                >
                  {/* Washi tape holding the scrap onto black album paper */}
                  <WashiTape
                    tone={palette.tape}
                    className={`absolute -top-2.5 left-1/2 -translate-x-1/2 ${
                      idx % 2 === 0 ? "-rotate-2" : "rotate-2"
                    }`}
                  />

                  <div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="rounded-full bg-white/75 px-2.5 py-0.5 text-[11px] font-medium text-[#5A445E]">
                        {note.tag}
                      </span>

                      <div className="flex items-center gap-0.5 opacity-80 transition group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => handleTogglePin(note)}
                          title={note.pinned ? "Открепить" : "Закрепить сверху"}
                          aria-label={
                            note.pinned ? "Открепить" : "Закрепить сверху"
                          }
                          className={`rounded-lg p-1.5 transition hover:bg-white/70 ${
                            note.pinned ? "text-[#6E3E82]" : "text-[#7A687E]"
                          }`}
                        >
                          {note.pinned ? (
                            <Pin className="h-3.5 w-3.5 fill-current" />
                          ) : (
                            <PinOff className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(note)}
                          aria-label="Редактировать листочек"
                          className="rounded-lg p-1.5 text-[#7A687E] transition hover:bg-white/70 hover:text-[#251B28]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(note.id)}
                          aria-label="Удалить листочек"
                          className="rounded-lg p-1.5 text-[#7A687E] transition hover:bg-white/70 hover:text-[#A13B56]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {note.photoDataUrl && (
                      <div className="mt-3 overflow-hidden rounded-sm border-4 border-white bg-white shadow-xs">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={note.photoDataUrl}
                          alt={note.title}
                          className="max-h-44 w-full object-cover"
                        />
                      </div>
                    )}

                    <h3 className="font-hand mt-3 text-2xl leading-snug font-bold text-[#251B28]">
                      {note.title}
                    </h3>

                    {note.content && (
                      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#3B2C3E]">
                        {note.content}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-black/10 pt-3 text-xs text-[#6B5870]">
                    <span className="font-medium">
                      {note.author === "egor" ? "от Егора" : "от Киры"}
                    </span>
                    {dateBadge && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/70 px-2 py-0.5 text-[11px] font-medium text-[#5A445E]">
                        <Calendar className="h-3 w-3" />
                        {dateBadge}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 py-6 backdrop-blur-[2px]">
          <div className="scrap-modal max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl p-6 sm:p-7">
            <div className="flex items-center justify-between">
              <h3 className="font-chalk text-2xl text-[#FAF3F7]">
                {editingNote ? "Редактировать листочек" : "Новый листочек"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Закрыть"
                className="rounded-full p-1.5 text-[#BFB0C2] hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNote} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#BFB0C2]">
                  Цвет бумаги
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(Object.keys(COLOR_STYLES) as NoteColor[]).map((key) => {
                    const st = COLOR_STYLES[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setColor(key)}
                        className={`rounded-xl border px-2 py-2 text-xs font-medium text-[#251B28] transition ${st.bg} ${
                          color === key
                            ? "border-[#E9A6BA] ring-2 ring-[#E9A6BA]/70"
                            : st.border
                        }`}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#BFB0C2]">
                    Категория
                  </label>
                  <select
                    value={tag}
                    onChange={(e) => setTag(e.target.value as NoteTag)}
                    className="w-full rounded-xl border border-white/15 bg-[#120E14] px-3 py-2.5 text-sm text-[#FAF3F7] outline-none focus:border-[#D84D74]"
                  >
                    {TAGS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#BFB0C2]">
                    Дата события (необязательно)
                  </label>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#120E14] px-3 py-2 text-sm text-[#FAF3F7] outline-none focus:border-[#D84D74]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#BFB0C2]">
                  Заголовок
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Например: Важная дата или смешная мысль"
                  className="w-full rounded-xl border border-white/15 bg-[#120E14] px-3.5 py-2.5 text-sm text-[#FAF3F7] outline-none placeholder:text-[#7D6E82] focus:border-[#D84D74]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#BFB0C2]">
                  Заметка
                </label>
                <textarea
                  rows={4}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Запиши сюда то, что важно запомнить..."
                  className="w-full rounded-xl border border-white/15 bg-[#120E14] p-3.5 text-sm leading-relaxed text-[#FAF3F7] outline-none placeholder:text-[#7D6E82] focus:border-[#D84D74]"
                />
              </div>

              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoPick}
                  className="hidden"
                />
                {photoDataUrl ? (
                  <div className="relative inline-block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoDataUrl}
                      alt="Прикреплённое фото"
                      className="max-h-36 rounded-lg border-2 border-white"
                    />
                    <button
                      type="button"
                      onClick={() => setPhotoDataUrl("")}
                      aria-label="Убрать фото"
                      className="absolute -right-2 -top-2 rounded-full bg-[#C84E73] p-1 text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#E5D8E9] hover:bg-white/10"
                  >
                    <Camera className="h-4 w-4 text-[#E9A6BA]" />
                    Прикрепить фото к листочку
                  </button>
                )}
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#FAF3F7]">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="h-4 w-4 accent-[#D84D74]"
                />
                Закрепить в самом верху разворота
              </label>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-[#D8CADC] hover:bg-white/10"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={saving || (!title.trim() && !content.trim() && !photoDataUrl)}
                  className="rounded-xl bg-[#C84E73] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#B23F63] disabled:opacity-60"
                >
                  {saving ? "Вклеиваем..." : "Сохранить листочек"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
