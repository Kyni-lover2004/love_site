import { NextResponse } from "next/server";
import {
  getCurrentUser,
  hashPassword,
  isUsingDefaultPassword,
  verifyUserPassword,
} from "@/lib/auth";
import { isTelegramConfigured } from "@/lib/notifications";
import { getStorageBackend, mutateStore } from "@/lib/storage";

export async function GET() {
  const userId = await getCurrentUser();
  if (!userId) {
    return NextResponse.json({
      userId: null,
      storageBackend: getStorageBackend(),
      telegramConfigured: isTelegramConfigured(),
    });
  }

  return NextResponse.json({
    userId,
    isDefaultPassword: await isUsingDefaultPassword(userId),
    storageBackend: getStorageBackend(),
    telegramConfigured: isTelegramConfigured(),
  });
}

export async function PATCH(req: Request) {
  const userId = await getCurrentUser();
  if (!userId) {
    return NextResponse.json({ error: "Нужно войти в аккаунт." }, { status: 401 });
  }

  const body = (await req.json()) as {
    currentPassword?: string;
    newPassword?: string;
  };

  const currentPassword = body.currentPassword ?? "";
  const newPassword = (body.newPassword ?? "").trim();

  if (newPassword.length < 4) {
    return NextResponse.json(
      { error: "Новый пароль должен быть не короче 4 символов." },
      { status: 400 }
    );
  }

  const valid = await verifyUserPassword(userId, currentPassword);
  if (!valid) {
    return NextResponse.json(
      { error: "Текущий пароль указан неверно." },
      { status: 401 }
    );
  }

  await mutateStore((state) => {
    state.passwords[userId] = hashPassword(newPassword);
  });

  return NextResponse.json({ ok: true });
}
