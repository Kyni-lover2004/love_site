import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
import { getCurrentUser } from "@/lib/auth";
import { EGOR_CONFESSIONS, KIRA_TEMPLATES } from "@/lib/confessions";
import { pushPartnerNotification, sendTelegramAlert } from "@/lib/notifications";
import { mutateStore, readStore } from "@/lib/storage";
import type { CoverPolaroid, DailyEntry, PartnerMessage } from "@/lib/types";

function getValidDate(raw: string | null): string {
  if (raw && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }
  return new Date().toISOString().slice(0, 10);
}

function pickDefaultConfessionIndex(date: string): number {
  let hash = 0;
  for (let i = 0; i < date.length; i++) {
    hash = (hash * 31 + date.charCodeAt(i)) >>> 0;
  }
  return hash % EGOR_CONFESSIONS.length;
}

function isSafeImageDataUrl(val: unknown): val is string {
  return (
    typeof val === "string" &&
    val.startsWith("data:image/") &&
    val.length < 700_000
  );
}

export async function GET(req: Request) {
  const userId = await getCurrentUser();
  if (!userId) {
    return NextResponse.json({ error: "Нужно войти в аккаунт." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const date = getValidDate(searchParams.get("date"));

  const store = await readStore();
  let todayEntry: DailyEntry | undefined = store.dailyEntries[date];

  if (
    (!todayEntry || !todayEntry.fromEgor) &&
    store.dailySettings.autoFrom100ForKira
  ) {
    const presetIndex = pickDefaultConfessionIndex(date);
    todayEntry = await mutateStore((state) => {
      const current = state.dailyEntries[date] ?? { date };
      if (!current.fromEgor) {
        current.fromEgor = {
          text: EGOR_CONFESSIONS[presetIndex],
          source: "preset",
          presetIndex,
          updatedAt: new Date().toISOString(),
        };
        state.dailyEntries[date] = current;
      }
      return current;
    });
  }

  const latestStore = await readStore();
  const archive = Object.values(latestStore.dailyEntries)
    .filter((entry) => entry.date < date)
    .sort((a, b) => b.date.localeCompare(a.date));

  return NextResponse.json({
    todayEntry: latestStore.dailyEntries[date] ?? { date },
    archive,
    dailySettings: latestStore.dailySettings,
    coverPolaroids: latestStore.coverPolaroids,
    confessions: userId === "egor" ? EGOR_CONFESSIONS : [],
    kiraTemplates: userId === "kira" ? KIRA_TEMPLATES : [],
  });
}

export async function POST(req: Request) {
  const userId = await getCurrentUser();
  if (!userId) {
    return NextResponse.json({ error: "Нужно войти в аккаунт." }, { status: 401 });
  }

  const body = (await req.json()) as {
    action?:
      | "save_message"
      | "mark_opened"
      | "toggle_heart"
      | "toggle_kiss"
      | "update_settings"
      | "add_polaroid"
      | "remove_polaroid";
    date?: string;
    text?: string;
    source?: "manual" | "preset" | "template";
    presetIndex?: number;
    targetAuthor?: "egor" | "kira";
    autoFrom100ForKira?: boolean;
    dataUrl?: string;
    caption?: string;
    polaroidId?: string;
  };

  const date = getValidDate(body.date ?? null);
  const action = body.action;

  if (action === "add_polaroid") {
    if (!isSafeImageDataUrl(body.dataUrl)) {
      return NextResponse.json(
        { error: "Выбери картинку поменьше (PNG/JPEG)." },
        { status: 400 }
      );
    }

    const tilts = [-4, -2.5, 2.2, 3.8];
    const polaroid: CoverPolaroid = {
      id: randomUUID(),
      dataUrl: body.dataUrl,
      caption: (body.caption ?? "").trim().slice(0, 70),
      author: userId,
      tilt: tilts[Math.floor(Math.random() * tilts.length)],
      createdAt: new Date().toISOString(),
    };

    const result = await mutateStore((state) => {
      if (state.coverPolaroids.length >= 4) return null;
      state.coverPolaroids.unshift(polaroid);
      const notif = pushPartnerNotification(state, {
        actor: userId,
        kind: "photo_added",
        title:
          userId === "egor"
            ? "Егор вклеил новое фото в альбом"
            : "Кира вклеила новое фото в альбом",
        preview: polaroid.caption || "Новый полароид на первой странице",
        targetTab: "today",
      });
      return { coverPolaroids: state.coverPolaroids, notif };
    });

    if (!result) return NextResponse.json({ error: "На обложке уже четыре фото. Сначала убери одно из них." }, { status: 409 });
    await sendTelegramAlert(result.notif);
    return NextResponse.json({ coverPolaroids: result.coverPolaroids });
  }

  if (action === "remove_polaroid") {
    const coverPolaroids = await mutateStore((state) => {
      state.coverPolaroids = state.coverPolaroids.filter(
        (p) => p.id !== body.polaroidId
      );
      return state.coverPolaroids;
    });
    return NextResponse.json({ coverPolaroids });
  }

  if (action === "update_settings") {
    if (userId !== "egor") {
      return NextResponse.json(
        { error: "Настройки показа меняет Егор." },
        { status: 403 }
      );
    }

    const dailySettings = await mutateStore((state) => {
      if (typeof body.autoFrom100ForKira === "boolean") {
        state.dailySettings.autoFrom100ForKira = body.autoFrom100ForKira;
      }
      return state.dailySettings;
    });

    return NextResponse.json({ dailySettings });
  }

  if (action === "save_message") {
    let text = (body.text ?? "").trim();
    const source = body.source ?? "manual";
    let presetIndex = body.presetIndex;

    if (userId === "egor" && source === "preset") {
      const idx =
        typeof presetIndex === "number" &&
        presetIndex >= 0 &&
        presetIndex < EGOR_CONFESSIONS.length
          ? presetIndex
          : pickDefaultConfessionIndex(date);
      presetIndex = idx;
      text = EGOR_CONFESSIONS[idx];
    }

    if (!text) {
      return NextResponse.json(
        { error: "Напиши хотя бы пару слов." },
        { status: 400 }
      );
    }

    const result = await mutateStore((state) => {
      const entry = state.dailyEntries[date] ?? { date };
      const existing = userId === "egor" ? entry.fromEgor : entry.fromKira;

      const msg: PartnerMessage = {
        text: text.slice(0, 1200),
        source: userId === "kira" && source === "preset" ? "template" : source,
        presetIndex: source === "preset" ? presetIndex : undefined,
        updatedAt: new Date().toISOString(),
        heart: existing?.heart,
        kissed: existing?.kissed,
      };

      if (userId === "egor") {
        entry.fromEgor = msg;
      } else {
        entry.fromKira = msg;
      }
      state.dailyEntries[date] = entry;

      const notif = pushPartnerNotification(state, {
        actor: userId,
        kind: "love_message",
        title:
          userId === "egor"
            ? "Егор оставил тебе новое признание"
            : "Кира написала тебе тёплую записку",
        preview: msg.text,
        targetTab: "today",
      });

      return { entry, notif };
    });

    await sendTelegramAlert(result.notif);
    return NextResponse.json({ todayEntry: result.entry });
  }

  if (action === "mark_opened") {
    const targetAuthor =
      body.targetAuthor ?? (userId === "kira" ? "egor" : "kira");

    const result = await mutateStore((state) => {
      const entry = state.dailyEntries[date];
      if (!entry) return null;
      const msg = targetAuthor === "egor" ? entry.fromEgor : entry.fromKira;
      if (!msg) return null;
      let notif = null;
      if (!msg.openedAt) {
        msg.openedAt = new Date().toISOString();
        notif = pushPartnerNotification(state, {
          actor: userId,
          kind: "opened",
          title:
            userId === "kira"
              ? "Кира прочитала твоё сегодняшнее признание"
              : "Егор прочитал твою записку",
          preview: msg.text,
          targetTab: "today",
        });
      }
      return { entry, notif };
    });

    if (result?.notif) {
      await sendTelegramAlert(result.notif);
    }

    return NextResponse.json({ todayEntry: result?.entry ?? { date } });
  }

  if (action === "toggle_heart" || action === "toggle_kiss") {
    const targetAuthor =
      body.targetAuthor ?? (userId === "kira" ? "egor" : "kira");

    const result = await mutateStore((state) => {
      const entry = state.dailyEntries[date];
      if (!entry) return null;
      const msg = targetAuthor === "egor" ? entry.fromEgor : entry.fromKira;
      if (!msg) return null;

      if (!msg.openedAt) {
        msg.openedAt = new Date().toISOString();
      }

      let activated = false;
      if (action === "toggle_kiss") {
        msg.kissed = !msg.kissed;
        activated = msg.kissed;
      } else {
        msg.heart = !msg.heart;
        activated = msg.heart;
      }

      const notif = activated
        ? pushPartnerNotification(state, {
            actor: userId,
            kind: action === "toggle_kiss" ? "kiss" : "heart",
            title:
              action === "toggle_kiss"
                ? userId === "kira"
                  ? "Кира оставила тебе поцелуйчик на странице"
                  : "Егор оставил тебе поцелуйчик на странице"
                : userId === "kira"
                  ? "Кира поставила сердечко твоему признанию"
                  : "Егор поставил сердечко твоей записке",
            preview: msg.text,
            targetTab: "today",
          })
        : null;

      return { entry, notif };
    });

    if (!result) {
      return NextResponse.json(
        { error: "Записка за этот день ещё не создана." },
        { status: 404 }
      );
    }

    if (result.notif) {
      await sendTelegramAlert(result.notif);
    }

    return NextResponse.json({ todayEntry: result.entry });
  }

  return NextResponse.json({ error: "Неизвестное действие." }, { status: 400 });
}
