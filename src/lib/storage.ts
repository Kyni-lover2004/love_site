import { Redis } from "@upstash/redis";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { StorageBackend, StoreState } from "./types";

const REDIS_STORE_KEY = "kira_site:store:v2";

function getLocalFilePath(): string {
  if (process.env.VERCEL === "1") {
    return path.join("/tmp", "kira-site-store.json");
  }
  return path.join(process.cwd(), ".data", "store.json");
}

function getRedisClient(): Redis | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";

  if (!url || !token) {
    return null;
  }

  return new Redis({ url, token });
}

export function getStorageBackend(): StorageBackend {
  if (getRedisClient()) {
    return "upstash";
  }
  if (process.env.VERCEL === "1") {
    return "ephemeral-tmp";
  }
  return "local-file";
}

export function createInitialStore(): StoreState {
  const now = new Date().toISOString();
  return {
    passwords: {},
    dailySettings: {
      autoFrom100ForKira: true,
    },
    dailyEntries: {},
    coverPolaroids: [],
    boardNotes: [
      {
        id: "note-welcome-1",
        title: "Наше место для важного",
        content:
          "Сюда можно вклеивать любые листочки: важные даты, смешные фразы, о чём не забыть или просто записки друг другу.",
        author: "egor",
        color: "lavender",
        tag: "Важное",
        pinned: true,
        tilt: -1.6,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "note-welcome-2",
        title: "Не забыть распечатать фото",
        content:
          "Выбрать 5–6 любимых наших кадров и сделать карточки в альбом или под чехол телефона.",
        author: "egor",
        color: "blush",
        tag: "Напоминание",
        pinned: false,
        tilt: 1.4,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "note-welcome-3",
        title: "Тёплый чай и плед вечером",
        content:
          "Если кто-то из нас сильно устанет на неделе — отменяем лишние дела и просто смотрим фильм в обнимку.",
        author: "kira",
        color: "vellum",
        tag: "Мелочь",
        pinned: false,
        tilt: -0.9,
        createdAt: now,
        updatedAt: now,
      },
    ],
    plans: [
      {
        id: "plan-1",
        title: "Устроить вечер без телефонов",
        details:
          "Взять вкусной еды, включить любимый плейлист, зажечь свечу и просто поболтать или поиграть в настолку.",
        horizon: "soon",
        targetLabel: "Ближайшие выходные",
        status: "planned",
        author: "egor",
        checklist: [
          { id: "c1", text: "Выбрать фильм или настолку", done: true },
          { id: "c2", text: "Купить любимые вкусняшки Киры", done: false },
        ],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "plan-2",
        title: "Фотопрогулка на закате",
        details:
          "Найти красивое тихое место, взять горячий кофе и сделать побольше живых кадров вдвоём.",
        horizon: "month",
        targetLabel: "В этом месяце",
        status: "idea",
        author: "kira",
        checklist: [],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "plan-3",
        title: "Маленькая поездка на 2–3 дня",
        details:
          "Сменить обстановку: уютный домик или новый город, завтраки без будильника и много прогулок.",
        horizon: "travel",
        targetLabel: "Когда совпадут выходные",
        status: "idea",
        author: "egor",
        checklist: [
          { id: "c3", text: "Выбрать направление вместе", done: false },
          { id: "c4", text: "Присмотреть уютное жильё", done: false },
        ],
        createdAt: now,
        updatedAt: now,
      },
    ],
    notifications: [],
  };
}

let writeChain: Promise<void> = Promise.resolve();

function normalizeStore(raw: Partial<StoreState> | null | undefined): StoreState {
  const initial = createInitialStore();
  if (!raw) return initial;
  return {
    passwords: raw.passwords ?? {},
    dailySettings: {
      ...initial.dailySettings,
      ...(raw.dailySettings ?? {}),
    },
    dailyEntries: raw.dailyEntries ?? {},
    coverPolaroids: Array.isArray(raw.coverPolaroids)
      ? raw.coverPolaroids
      : [],
    boardNotes: Array.isArray(raw.boardNotes)
      ? raw.boardNotes
      : initial.boardNotes,
    plans: Array.isArray(raw.plans) ? raw.plans : initial.plans,
    notifications: Array.isArray(raw.notifications) ? raw.notifications : [],
  };
}

export async function readStore(): Promise<StoreState> {
  const redis = getRedisClient();
  if (redis) {
    const data = await redis.get<StoreState>(REDIS_STORE_KEY);
    if (!data) {
      const initial = createInitialStore();
      await redis.set(REDIS_STORE_KEY, initial);
      return initial;
    }
    return normalizeStore(data);
  }

  const filePath = getLocalFilePath();
  try {
    const content = await readFile(filePath, "utf8");
    return normalizeStore(JSON.parse(content) as Partial<StoreState>);
  } catch {
    const initial = createInitialStore();
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
}

export async function mutateStore<T>(
  mutator: (state: StoreState) => Promise<T> | T
): Promise<T> {
  const task = writeChain.then(async () => {
    const current = await readStore();
    const result = await mutator(current);

    const redis = getRedisClient();
    if (redis) {
      await redis.set(REDIS_STORE_KEY, current);
    } else {
      const filePath = getLocalFilePath();
      await mkdir(path.dirname(filePath), { recursive: true });
      await writeFile(filePath, JSON.stringify(current, null, 2), "utf8");
    }

    return result;
  });

  writeChain = task.then(
    () => undefined,
    () => undefined
  );

  return task;
}
