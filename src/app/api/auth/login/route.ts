import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyUserPassword,
} from "@/lib/auth";
import type { UserId } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      userId?: string;
      password?: string;
    };

    const userId = body.userId;
    const password = body.password ?? "";

    if (userId !== "egor" && userId !== "kira") {
      return NextResponse.json(
        { error: "Выбери, кто заходит: Егор или Кира." },
        { status: 400 }
      );
    }

    if (!password) {
      return NextResponse.json(
        { error: "Введи пароль." },
        { status: 400 }
      );
    }

    const valid = await verifyUserPassword(userId as UserId, password);
    if (!valid) {
      return NextResponse.json(
        { error: "Пароль не подошёл. Попробуй ещё раз." },
        { status: 401 }
      );
    }

    const token = signSessionToken(userId);
    const res = NextResponse.json({ ok: true, userId });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Login error:", message);
    return NextResponse.json(
      {
        error: message.includes("Supabase")
          ? `Ошибка подключения к Supabase: ${message}`
          : "Не получилось выполнить вход.",
      },
      { status: 500 }
    );
  }
}
