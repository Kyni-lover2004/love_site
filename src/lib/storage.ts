import { Redis } from "@upstash/redis";
import { mkdir, readFile, writeFile, rename, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import type { StorageBackend, StoreState } from "./types";

const REDIS_STORE_KEY = "kira_site:store:v2";
const SUPABASE_ROW_ID = "main";

function getLocalFilePath(): string {
  if (process.env.VERCEL === "1") {
    return path.join("/tmp", "kira-site-store.json");
  }
  return path.join(process.cwd(), ".data", "store.json");
}

function cleanEnv(val: string | undefined): string {
  return (val || "").trim().replace(/^["']|["']$/g, "");
}

function getSupabaseConfig(): { url: string; key: string } | null {
  let url = cleanEnv(
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  ).replace(/\/+$/, "");
  const key = cleanEnv(
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (!url || !key) {
    return null;
  }
  if (!/^https?:\/\//i.test(url)) {
    url = `https://${url}`;
  }
  // Handle users pasting the Data API URL (e.g. https://xxx.supabase.co/rest/v1)
  url = url.replace(/\/rest\/v1.*$/i, "").replace(/\/+$/, "");
  return { url, key };
}

function buildSupabaseHeaders(key: string): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: key,
  };
  // Legacy JWT keys (eyJ...) require Authorization: Bearer; new sb_secret_... keys must NOT be sent as Bearer JWT
  if (key.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

function getRedisClient(): Redis | null {
  const url = (
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    ""
  ).trim();
  const token = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    ""
  ).trim();

  if (!url || !token) {
    return null;
  }

  return new Redis({ url, token });
}

export function getStorageBackend(): StorageBackend {
  if (getSupabaseConfig()) {
    return "supabase";
  }
  if (getRedisClient()) {
    return "upstash";
  }
  if (process.env.VERCEL === "1") {
    return "ephemeral-tmp";
  }
  return "local-file";
}

async function supabaseRead(): Promise<StoreState | null> {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;

  const res = await fetch(
    `${cfg.url}/rest/v1/kira_store?id=eq.${SUPABASE_ROW_ID}&select=data`,
    {
      headers: {
        ...buildSupabaseHeaders(cfg.key),
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Supabase read failed (${res.status}): ${errText}`);
  }

  const rows = (await res.json()) as Array<{ data?: Partial<StoreState> }>;
  if (!rows || rows.length === 0 || !rows[0].data) {
    return null;
  }
  return normalizeStore(rows[0].data);
}

async function supabaseWrite(state: StoreState): Promise<void> {
  const cfg = getSupabaseConfig();
  if (!cfg) return;

  const res = await fetch(`${cfg.url}/rest/v1/kira_store`, {
    method: "POST",
    headers: {
      ...buildSupabaseHeaders(cfg.key),
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify({
      id: SUPABASE_ROW_ID,
      data: state,
      updated_at: new Date().toISOString(),
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Supabase write failed (${res.status}): ${errText}`);
  }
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
  if (getSupabaseConfig()) {
    const existing = await supabaseRead();
    if (!existing) {
      const initial = createInitialStore();
      await supabaseWrite(initial);
      return initial;
    }
    return existing;
  }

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
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return createInitialStore();
  }
}

export async function mutateStore<T>(
  mutator: (state: StoreState) => Promise<T> | T
): Promise<T> {
  const task = writeChain.then(async () => {
    const current = await readStore();
    const result = await mutator(current);

    if (getSupabaseConfig()) {
      await supabaseWrite(current);
    } else {
      const redis = getRedisClient();
      if (redis) {
        await redis.set(REDIS_STORE_KEY, current);
      } else {
        const filePath = getLocalFilePath();
        await mkdir(path.dirname(filePath), { recursive: true });
        const temp = filePath + "." + randomUUID();
        try {
          await writeFile(temp, JSON.stringify(current, null, 2), "utf8");
          await rename(temp, filePath);
        } finally {
          await unlink(temp).catch(() => undefined);
        }
      }
    }

    return result;
  });

  writeChain = task.then(
    () => undefined,
    () => undefined
  );

  return task;
}
