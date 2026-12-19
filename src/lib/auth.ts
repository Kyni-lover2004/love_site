import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { cookies } from "next/headers";
import { readStore } from "./storage";
import type { UserId } from "./types";

export const SESSION_COOKIE_NAME = "kira_corner_session";

const DEFAULT_DEV_PASSWORDS: Record<UserId, string> = {
  egor: "egor1234",
  kira: "kira1234",
};

function getAuthSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    "local-dev-secret-change-this-in-vercel-env-variables"
  );
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyHashedPassword(
  password: string,
  storedHash: string
): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = scryptSync(password, salt, 64);
  const stored = Buffer.from(keyHex, "hex");
  if (derived.length !== stored.length) return false;
  return timingSafeEqual(derived, stored);
}

function safeEqualText(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, "utf8");
  const bBuf = Buffer.from(b, "utf8");
  if (aBuf.length !== bBuf.length) return false;
  return timingSafeEqual(aBuf, bBuf);
}

export async function verifyUserPassword(
  userId: UserId,
  password: string
): Promise<boolean> {
  const store = await readStore();
  const dbHash = store.passwords[userId];
  if (dbHash) {
    return verifyHashedPassword(password, dbHash);
  }

  const envPassword = (
    userId === "egor" ? process.env.EGOR_PASSWORD : process.env.KIRA_PASSWORD
  )?.trim();

  if (envPassword && envPassword.length > 0) {
    return safeEqualText(password, envPassword);
  }

  return safeEqualText(password, DEFAULT_DEV_PASSWORDS[userId]);
}

export async function isUsingDefaultPassword(userId: UserId): Promise<boolean> {
  const store = await readStore();
  if (store.passwords[userId]) return false;
  const envPassword =
    userId === "egor" ? process.env.EGOR_PASSWORD : process.env.KIRA_PASSWORD;
  return !envPassword;
}

interface SessionPayload {
  userId: UserId;
  exp: number;
}

export function signSessionToken(userId: UserId): string {
  const payload: SessionPayload = {
    userId,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 30, // 30 days
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): UserId | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");

  if (!safeEqualText(sig, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (parsed.exp < Date.now()) return null;
    if (parsed.userId !== "egor" && parsed.userId !== "kira") return null;
    return parsed.userId;
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<UserId | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function getUserDisplayName(userId: UserId): string {
  return userId === "egor" ? "Егор" : "Кира";
}
