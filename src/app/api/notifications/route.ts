import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
import { getCurrentUser } from "@/lib/auth";
import { mutateStore, readStore } from "@/lib/storage";

export async function GET() {
  const userId = await getCurrentUser();
  if (!userId) {
    return NextResponse.json({ error: "Нужно войти в аккаунт." }, { status: 401 });
  }

  const store = await readStore();
  const mine = store.notifications.filter((n) => n.recipient === userId);
  const unreadCount = mine.filter((n) => !n.read).length;

  return NextResponse.json({
    notifications: mine.slice(0, 30),
    unreadCount,
  });
}

export async function PATCH(req: Request) {
  const userId = await getCurrentUser();
  if (!userId) {
    return NextResponse.json({ error: "Нужно войти в аккаунт." }, { status: 401 });
  }

  const body = (await req.json()) as {
    id?: string;
    markAll?: boolean;
  };

  const result = await mutateStore((state) => {
    for (const item of state.notifications) {
      if (item.recipient !== userId) continue;
      if (body.markAll || (body.id && item.id === body.id)) {
        item.read = true;
      }
    }
    const mine = state.notifications.filter((n) => n.recipient === userId);
    return {
      notifications: mine.slice(0, 30),
      unreadCount: mine.filter((n) => !n.read).length,
    };
  });

  return NextResponse.json(result);
}
