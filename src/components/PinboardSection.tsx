"use client";

import { albumRequest } from "@/lib/album-request";
import {
  ArrowUpRight,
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

interface PinboardSectionProps {
  onActivityChange?: () => void;
}

const COLOR_STYLES: Record<
  NoteColor,
  { bg: string; border: string; label: string }
> = {
  blush: {
    bg: "bg-[#FBF0F4]",
    border: "border-[#E9C9D5]",
    label: "Пыльная роза",
  },
  lavender: {
    bg: "bg-[#F3ECFA]",
    border: "border-[#D9C7EC]",
    label: "Лаванда",
  },
  vellum: {
    bg: "bg-[#FCF6EE]",
    border: "border-[#E8D8C3]",
    label: "Пергамент",
  },
  mauve: {
    bg: "bg-[#F6E8F1]",
    border: "border-[#DFC2D4]",
    label: "Пион",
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

  const [loadError, setLoadError] = useState(false);
  const loadNotes = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await albumRequest("/api/board");
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { notes: BoardNote[] };
      setNotes(data.notes ?? []);
    } catch {
      setLoadError(true);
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
    try {
      setPhotoDataUrl(await compressImageToDataUrl(file, 640, 0.76));
    } catch {
      window.alert("Не удалось прочитать фото. Попробуй другой файл.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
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

      const res = await albumRequest("/api/board", {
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
    const res = await albumRequest("/api/board", {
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
    if (!window.confirm("Удалить листочек? Вернуть его не получится.")) return;
    const res = await albumRequest(`/api/board?id=${encodeURIComponent(id)}`, {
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

  if (loadError) return (
    <div role="alert" className="mx-auto max-w-lg px-5 py-16 text-center">
      Не удалось загрузить записи.
      <button className="theme-btn ml-3 rounded-full px-4 py-2" onClick={loadNotes}>Повторить</button>
    </div>
  );

  return (
    <div>
      {/* Editorial Top Bar */}
      <section className="relative mx-auto max-w-6xl px-5 pb-8 pt-8 sm:px-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/chrome-butterfly.png"
          alt=""
          aria-hidden="true"
          className="animate-chrome-float chrome-sculpture pointer-events-none absolute left-1/2 top-3 hidden w-24 -translate-x-1/2 rotate-12 opacity-90 lg:block"
        />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-jura text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-text)]">
              Наши мелочи
            </p>
            <h2 className="font-jura mt-1 text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
              Доска листочков и событий
            </h2>
            <p className="font-body mt-1.5 text-sm text-[var(--text-secondary)]">
              Записывайте важные даты, памятки, мысли и прикрепляйте фото.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="group inline-flex items-center gap-3 rounded-full bg-[var(--accent)] py-2 pl-5 pr-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)]"
          >
            <Plus className="h-4 w-4" />
            <span>Прикрепить листочек</span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </button>
        </div>

        {/* Filters */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {(["Все", "Закреплено", ...TAGS] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilterTag(item)}
              className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                filterTag === item
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "theme-btn"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </section>

      {/* Full-bleed VYNE Band */}
      <section className="vyne-band relative overflow-x-clip py-12 sm:py-16">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/chrome-swirl.png"
          alt=""
          aria-hidden="true"
          className="chrome-sculpture pointer-events-none absolute -left-4 -top-7 hidden w-24 -rotate-12 opacity-90 sm:block"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/chrome-sakura.png"
          alt=""
          aria-hidden="true"
          className="chrome-sculpture pointer-events-none absolute -bottom-8 right-6 hidden w-24 rotate-12 opacity-90 sm:block"
        />
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-64 animate-pulse rounded-3xl bg-white/15"
                />
              ))}
            </div>
          ) : visibleNotes.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-jura text-2xl font-bold">
                На доске пока пусто
              </p>
              <p className="font-body mt-2 text-sm opacity-85">
                Прикрепи первый листочек с чем-то важным для вас двоих.
              </p>
            </div>
          ) : (
            <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {visibleNotes.map((note) => {
                const palette = COLOR_STYLES[note.color] ?? COLOR_STYLES.blush;
                const dateBadge = formatEventDate(note.eventDate);

                return (
                  <article
                    key={note.id}
                    className={`group flex flex-col justify-between rounded-t-[44px] rounded-b-3xl border p-6 text-[#24191E] shadow-lg transition duration-300 hover:-translate-y-1 ${palette.bg} ${palette.border}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#68565F] shadow-2xs">
                          {note.tag}
                        </span>

                        <div className="flex items-center gap-0.5 opacity-80 transition group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => handleTogglePin(note)}
                            title={
                              note.pinned ? "Открепить" : "Закрепить сверху"
                            }
                            aria-label={
                              note.pinned ? "Открепить" : "Закрепить сверху"
                            }
                            className={`rounded-full p-1.5 transition hover:bg-white ${
                              note.pinned ? "text-[#8C4F5F]" : "text-[#7A687E]"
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
                            className="rounded-full p-1.5 text-[#7A687E] transition hover:bg-white hover:text-[#24191E]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(note.id)}
                            aria-label="Удалить листочек"
                            className="rounded-full p-1.5 text-[#7A687E] transition hover:bg-white hover:text-[#A13B56]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {note.photoDataUrl && (
                        <div className="mt-4 overflow-hidden rounded-t-[60px] rounded-b-2xl border-4 border-white bg-white shadow-xs">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={note.photoDataUrl}
                            alt={note.title}
                            className="max-h-48 w-full object-cover"
                          />
                        </div>
                      )}

                      <h3 className="font-jura mt-4 text-xl leading-snug font-bold text-[#24191E]">
                        {note.title}
                      </h3>

                      {note.content && (
                        <p className="font-body mt-2 whitespace-pre-line text-sm leading-relaxed text-[#4F3B44]">
                          {note.content}
                        </p>
                      )}
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-2 border-t border-black/10 pt-3.5 text-xs text-[#68565F]">
                      <span className="font-semibold">
                        {note.author === "egor" ? "от Егора" : "от Киры"}
                      </span>
                      {dateBadge && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#68565F]">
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
      </section>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 py-6 backdrop-blur-[2px]">
          <div className="scrap-modal animate-envelope-reveal max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6 sm:p-7">
            <div className="flex items-center justify-between">
              <h3 className="font-jura text-2xl font-bold text-[var(--text-primary)]">
                {editingNote ? "Редактировать листочек" : "Новый листочек"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Закрыть"
                className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-pill-ghost)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNote} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Оттенок карточки
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(Object.keys(COLOR_STYLES) as NoteColor[]).map((key) => {
                    const st = COLOR_STYLES[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setColor(key)}
                        className={`rounded-full border px-2 py-2 text-xs font-medium text-[#24191E] transition ${st.bg} ${
                          color === key
                            ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/60"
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
                    className="theme-input w-full rounded-full px-3.5 py-2.5 text-sm outline-none"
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
                    className="theme-input w-full rounded-full px-3.5 py-2 text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Заголовок
                </label>
                <input
                  type="text"
                  maxLength={120} value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Например: Важная дата или смешная мысль"
                  className="theme-input w-full rounded-full px-4 py-2.5 text-sm outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Заметка
                </label>
                <textarea
                  rows={4}
                  maxLength={1500} value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Запиши сюда то, что важно запомнить..."
                  className="theme-input font-body w-full rounded-2xl p-4 text-sm leading-relaxed outline-none"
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
                      className="max-h-36 rounded-2xl border-2 border-white"
                    />
                    <button
                      type="button"
                      onClick={() => setPhotoDataUrl("")}
                      aria-label="Убрать фото"
                      className="absolute -right-2 -top-2 rounded-full bg-[var(--accent)] p-1 text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="theme-btn inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium"
                  >
                    <Camera className="h-4 w-4 text-[var(--accent-text)]" />
                    Прикрепить фото
                  </button>
                )}
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                Закрепить в самом верху доски
              </label>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="theme-btn rounded-full px-5 py-2.5 text-sm font-medium"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={saving || (!title.trim() && !content.trim() && !photoDataUrl)}
                  className="rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
                >
                  {saving ? "Сохраняем..." : "Сохранить листочек"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
