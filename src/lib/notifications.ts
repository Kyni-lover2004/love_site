import { randomUUID } from "node:crypto";
import type {
  AppTab,
  PartnerNotification,
  StoreState,
  UserId,
} from "./types";

export function pushPartnerNotification(
  state: StoreState,
  params: {
    actor: UserId;
    kind: PartnerNotification["kind"];
    title: string;
    preview: string;
    targetTab: AppTab;
  }
): PartnerNotification {
  const recipient: UserId = params.actor === "egor" ? "kira" : "egor";
  const item: PartnerNotification = {
    id: randomUUID(),
    recipient,
    actor: params.actor,
    kind: params.kind,
    title: params.title,
    preview: params.preview.slice(0, 140),
    targetTab: params.targetTab,
    read: false,
    createdAt: new Date().toISOString(),
  };

  state.notifications.unshift(item);
  if (state.notifications.length > 80) {
    state.notifications = state.notifications.slice(0, 80);
  }
  return item;
}

export async function sendTelegramAlert(
  notification: PartnerNotification
): Promise<void> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) return;

  const chatId =
    notification.recipient === "egor"
      ? process.env.EGOR_TELEGRAM_CHAT_ID
      : process.env.KIRA_TELEGRAM_CHAT_ID;

  if (!chatId) return;

  const text = `${notification.title}\n\n${notification.preview}`;
  try {
    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
      }),
    });
  } catch {
    // Non-fatal: in-app notification is already saved
  }
}

export function isTelegramConfigured(): boolean {
  return Boolean(
    process.env.TELEGRAM_BOT_TOKEN &&
      (process.env.EGOR_TELEGRAM_CHAT_ID || process.env.KIRA_TELEGRAM_CHAT_ID)
  );
}
