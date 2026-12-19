import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { pushPartnerNotification, sendTelegramAlert } from "@/lib/notifications";
import { mutateStore } from "@/lib/storage";

export async function POST() {
  const actor = await getCurrentUser();
  if (!actor) return NextResponse.json({ error: "Нужно войти в аккаунт." }, { status: 401 });

  const result = await mutateStore(state => {
    const previous = state.notifications.find(n => n.kind === "miss_you" && n.actor === actor);
    if (previous) {
      const remaining = Date.parse(previous.createdAt) + 30000 - Date.now();
      if (remaining > 0) return { retryAfter: Math.ceil(remaining / 1000) };
    }
    const notification = pushPartnerNotification(state, {
      actor,
      kind: "miss_you",
      title: actor === "egor" ? "Кира, Егор скучает по тебе 💜" : "Егор, Кира скучает по тебе 💜",
      preview: "Если бы можно было обнять через экран, я бы уже тебя не отпускал" +
        (actor === "kira" ? "а" : "") + " 🫂",
      targetTab: "us",
    });
    return { notification };
  });

  if (!result.notification) {
    return NextResponse.json({ retryAfter: result.retryAfter }, { status: 429 });
  }
  const telegram = await sendTelegramAlert(result.notification);
  return NextResponse.json({ telegram });
}
