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
import { WashiTape } from "./CollageDecor";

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
          <h2 className="font-jura text-3xl font-bold text-[var(--text-primary)]">
            Доска листочков и событий
          </h2>
          <p className="font-body mt-1 text-sm text-[var(--text-secondary)]">
            Вклеивайте сюда важные даты, записки на память и фото-моменты.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--rose-accent)] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--rose-hover)]"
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
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              filterTag === item
                ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                : "theme-btn"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {/* Board surface */}
      <div className="album-spread relative rounded-2xl p-6 sm:p-10">
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-48 animate-pulse rounded-xl bg-[var(--bg-btn-ghost)]"
              />
            ))}
          </div>
        ) : visibleNotes.length === 0 ? (
          <div className="py-14 text-center">
            <p className="font-jura text-2xl font-bold text-[var(--text-primary)]">
              На доске пока пусто
            </p>
            <p className="font-body mt-1.5 text-sm text-[var(--text-secondary)]">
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
                  className={`sticky-note group relative flex flex-col justify-between rounded-md border p-5 text-[#2E1923] ${palette.bg} ${palette.border}`}
                >
                  <WashiTape
                    tone={palette.tape}
                    className={`absolute -top-2.5 left-1/2 -translate-x-1/2 ${
                      idx % 2 === 0 ? "-rotate-2" : "rotate-2"
                    }`}
                  />

                  <div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="rounded-full bg-white/75 px-2.5 py-0.5 text-[11px] font-semibold text-[#5A445E]">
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
                          className="rounded-lg p-1.5 text-[#7A687E] transition hover:bg-white/70 hover:text-[#2E1923]"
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

                    <h3 className="font-jura mt-3 text-xl leading-snug font-bold text-[#2E1923]">
                      {note.title}
                    </h3>

                    {note.content && (
                      <p className="font-body mt-2 whitespace-pre-line text-sm leading-relaxed text-[#46313E]">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 py-6 backdrop-blur-[2px]">
          <div className="scrap-modal animate-envelope-reveal max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl p-6 sm:p-7">
            <div className="flex items-center justify-between">
              <h3 className="font-jura text-2xl font-bold text-[var(--text-primary)]">
                {editingNote ? "Редактировать листочек" : "Новый листочек"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Закрыть"
                className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-btn-ghost)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNote} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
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
                        className={`rounded-xl border px-2 py-2 text-xs font-medium text-[#2E1923] transition ${st.bg} ${
                          color === key
                            ? "border-[var(--rose-accent)] ring-2 ring-[var(--rose-accent)]/60"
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
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Категория
                  </label>
                  <select
                    value={tag}
                    onChange={(e) => setTag(e.target.value as NoteTag)}
                    className="theme-input w-full rounded-xl px-3 py-2.5 text-sm outline-none"
                  >
                    {TAGS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Дата события (необязательно)
                  </label>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="theme-input w-full rounded-xl px-3 py-2 text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Заголовок
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Например: Важная дата или смешная мысль"
                  className="theme-input w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Заметка
                </label>
                <textarea
                  rows={4}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Запиши сюда то, что важно запомнить..."
                  className="theme-input font-body w-full rounded-xl p-3.5 text-sm leading-relaxed outline-none"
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
                      className="absolute -right-2 -top-2 rounded-full bg-[var(--rose-accent)] p-1 text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="theme-btn inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium"
                  >
                    <Camera className="h-4 w-4 text-[var(--rose-accent)]" />
                    Прикрепить фото к листочку
                  </button>
                )}
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="h-4 w-4 accent-[var(--rose-accent)]"
                />
                Закрепить в самом верху доски
              </label>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="theme-btn rounded-xl px-4 py-2.5 text-sm font-medium"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={saving || (!title.trim() && !content.trim() && !photoDataUrl)}
                  className="rounded-xl bg-[var(--rose-accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--rose-hover)] disabled:opacity-60"
                >
                  {saving ? "Крепим..." : "Сохранить листочек"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
