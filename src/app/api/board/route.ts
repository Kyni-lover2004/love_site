import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
import { getCurrentUser } from "@/lib/auth";
import { pushPartnerNotification, sendTelegramAlert } from "@/lib/notifications";
import { mutateStore, readStore } from "@/lib/storage";
import type { BoardNote, NoteColor, NoteTag } from "@/lib/types";

const ALLOWED_COLORS: NoteColor[] = ["blush", "lavender", "vellum", "mauve"];
const ALLOWED_TAGS: NoteTag[] = ["Важное", "Событие", "Напоминание", "Мелочь"];

function sortBoardNotes(notes: BoardNote[]): BoardNote[] {
  return [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

function isSafeImageDataUrl(val: unknown): val is string {
  return (
    typeof val === "string" &&
    val.startsWith("data:image/") &&
    val.length < 700_000
  );
}

export async function GET() {
  const userId = await getCurrentUser();
  if (!userId) {
    return NextResponse.json({ error: "Нужно войти в аккаунт." }, { status: 401 });
  }

  const store = await readStore();
  return NextResponse.json({ notes: sortBoardNotes(store.boardNotes) });
}

export async function POST(req: Request) {
  const userId = await getCurrentUser();
  if (!userId) {
    return NextResponse.json({ error: "Нужно войти в аккаунт." }, { status: 401 });
  }

  const body = (await req.json()) as {
    title?: string;
    content?: string;
    color?: NoteColor;
    tag?: NoteTag;
    eventDate?: string;
    photoDataUrl?: string;
    pinned?: boolean;
  };

  const title = (body.title ?? "").trim().slice(0, 120);
  const content = (body.content ?? "").trim().slice(0, 1500);
  const photoDataUrl = isSafeImageDataUrl(body.photoDataUrl)
    ? body.photoDataUrl
    : undefined;

  if (!title && !content && !photoDataUrl) {
    return NextResponse.json(
      { error: "Напиши заголовок, текст или прикрепи фото." },
      { status: 400 }
    );
  }

  const color = ALLOWED_COLORS.includes(body.color as NoteColor)
    ? (body.color as NoteColor)
    : "blush";
  const tag = ALLOWED_TAGS.includes(body.tag as NoteTag)
    ? (body.tag as NoteTag)
    : "Важное";
  const eventDate =
    body.eventDate && /^\d{4}-\d{2}-\d{2}$/.test(body.eventDate)
      ? body.eventDate
      : undefined;

  const now = new Date().toISOString();
  const tilts = [-2.3, -1.4, -0.8, 0.9, 1.5, 2.2];
  const note: BoardNote = {
    id: randomUUID(),
    title: title || "Заметка",
    content,
    author: userId,
    color,
    tag,
    eventDate,
    photoDataUrl,
    pinned: Boolean(body.pinned),
    tilt: tilts[Math.floor(Math.random() * tilts.length)],
    createdAt: now,
    updatedAt: now,
  };

  const result = await mutateStore((state) => {
    state.boardNotes.unshift(note);
    const notif = pushPartnerNotification(state, {
      actor: userId,
      kind: "note_added",
      title:
        userId === "egor"
          ? "Егор прикрепил новый листочек на доску"
          : "Кира прикрепила новый листочек на доску",
      preview: `${note.title}${note.content ? ` — ${note.content}` : ""}`,
      targetTab: "board",
    });
    return { notes: sortBoardNotes(state.boardNotes), notif };
  });

  await sendTelegramAlert(result.notif);
  return NextResponse.json({ note, notes: result.notes }, { status: 201 });
}

export async function PATCH(req: Request) {
  const userId = await getCurrentUser();
  if (!userId) {
    return NextResponse.json({ error: "Нужно войти в аккаунт." }, { status: 401 });
  }

  const body = (await req.json()) as {
    id?: string;
    title?: string;
    content?: string;
    color?: NoteColor;
    tag?: NoteTag;
    eventDate?: string | null;
    photoDataUrl?: string | null;
    pinned?: boolean;
  };

  if (!body.id) {
    return NextResponse.json({ error: "Не указан id заметки." }, { status: 400 });
  }

  const result = await mutateStore((state) => {
    const idx = state.boardNotes.findIndex((n) => n.id === body.id);
    if (idx === -1) return null;

    const current = state.boardNotes[idx];
    const updated: BoardNote = {
      ...current,
      title:
        typeof body.title === "string"
          ? body.title.trim().slice(0, 120) || current.title
          : current.title,
      content:
        typeof body.content === "string"
          ? body.content.trim().slice(0, 1500)
          : current.content,
      color:
        body.color && ALLOWED_COLORS.includes(body.color)
          ? body.color
          : current.color,
      tag:
        body.tag && ALLOWED_TAGS.includes(body.tag) ? body.tag : current.tag,
      eventDate:
        body.eventDate === null || body.eventDate === ""
          ? undefined
          : body.eventDate && /^\d{4}-\d{2}-\d{2}$/.test(body.eventDate)
            ? body.eventDate
            : current.eventDate,
      photoDataUrl:
        body.photoDataUrl === null || body.photoDataUrl === ""
          ? undefined
          : isSafeImageDataUrl(body.photoDataUrl)
            ? body.photoDataUrl
            : current.photoDataUrl,
      pinned: typeof body.pinned === "boolean" ? body.pinned : current.pinned,
      updatedAt: new Date().toISOString(),
    };

    state.boardNotes[idx] = updated;
    return { updated, notes: sortBoardNotes(state.boardNotes) };
  });

  if (!result) {
    return NextResponse.json({ error: "Листочек не найден." }, { status: 404 });
  }

  return NextResponse.json(result);
}

export async function DELETE(req: Request) {
  const userId = await getCurrentUser();
  if (!userId) {
    return NextResponse.json({ error: "Нужно войти в аккаунт." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Не указан id заметки." }, { status: 400 });
  }

  const notes = await mutateStore((state) => {
    state.boardNotes = state.boardNotes.filter((n) => n.id !== id);
    return sortBoardNotes(state.boardNotes);
  });

  return NextResponse.json({ notes });
}
