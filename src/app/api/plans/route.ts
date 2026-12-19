import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
import { getCurrentUser } from "@/lib/auth";
import { pushPartnerNotification, sendTelegramAlert } from "@/lib/notifications";
import { mutateStore, readStore } from "@/lib/storage";
import type {
  PlanChecklistItem,
  PlanHorizon,
  PlanItem,
  PlanStatus,
} from "@/lib/types";

const ALLOWED_HORIZONS: PlanHorizon[] = ["soon", "month", "travel", "someday"];
const ALLOWED_STATUSES: PlanStatus[] = ["idea", "planned", "done"];

function sortPlans(plans: PlanItem[]): PlanItem[] {
  const statusRank: Record<PlanStatus, number> = {
    planned: 0,
    idea: 1,
    done: 2,
  };
  return [...plans].sort((a, b) => {
    if (statusRank[a.status] !== statusRank[b.status]) {
      return statusRank[a.status] - statusRank[b.status];
    }
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

function sanitizeChecklist(raw: unknown): PlanChecklistItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const rec = item as Partial<PlanChecklistItem>;
      const text =
        typeof rec.text === "string" ? rec.text.trim().slice(0, 140) : "";
      if (!text) return null;
      return {
        id: typeof rec.id === "string" && rec.id ? rec.id : randomUUID(),
        text,
        done: Boolean(rec.done),
      };
    })
    .filter((item): item is PlanChecklistItem => item !== null)
    .slice(0, 15);
}

export async function GET() {
  const userId = await getCurrentUser();
  if (!userId) {
    return NextResponse.json({ error: "Нужно войти в аккаунт." }, { status: 401 });
  }

  const store = await readStore();
  return NextResponse.json({ plans: sortPlans(store.plans) });
}

export async function POST(req: Request) {
  const userId = await getCurrentUser();
  if (!userId) {
    return NextResponse.json({ error: "Нужно войти в аккаунт." }, { status: 401 });
  }

  const body = (await req.json()) as {
    title?: string;
    details?: string;
    horizon?: PlanHorizon;
    targetLabel?: string;
    status?: PlanStatus;
    checklist?: PlanChecklistItem[];
  };

  const title = (body.title ?? "").trim().slice(0, 140);
  if (!title) {
    return NextResponse.json(
      { error: "Напиши название плана или мечты." },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const plan: PlanItem = {
    id: randomUUID(),
    title,
    details: (body.details ?? "").trim().slice(0, 1000),
    horizon: ALLOWED_HORIZONS.includes(body.horizon as PlanHorizon)
      ? (body.horizon as PlanHorizon)
      : "soon",
    targetLabel: (body.targetLabel ?? "").trim().slice(0, 60) || undefined,
    status: ALLOWED_STATUSES.includes(body.status as PlanStatus)
      ? (body.status as PlanStatus)
      : "idea",
    author: userId,
    checklist: sanitizeChecklist(body.checklist),
    createdAt: now,
    updatedAt: now,
  };

  const result = await mutateStore((state) => {
    state.plans.unshift(plan);
    const notif = pushPartnerNotification(state, {
      actor: userId,
      kind: "plan_added",
      title:
        userId === "egor"
          ? "Егор добавил новый план на будущее"
          : "Кира добавила новый план на будущее",
      preview: plan.title,
      targetTab: "plans",
    });
    return { plans: sortPlans(state.plans), notif };
  });

  await sendTelegramAlert(result.notif);
  return NextResponse.json({ plan, plans: result.plans }, { status: 201 });
}

export async function PATCH(req: Request) {
  const userId = await getCurrentUser();
  if (!userId) {
    return NextResponse.json({ error: "Нужно войти в аккаунт." }, { status: 401 });
  }

  const body = (await req.json()) as {
    id?: string;
    title?: string;
    details?: string;
    horizon?: PlanHorizon;
    targetLabel?: string | null;
    status?: PlanStatus;
    checklist?: PlanChecklistItem[];
  };

  if (!body.id) {
    return NextResponse.json({ error: "Не указан id плана." }, { status: 400 });
  }

  const result = await mutateStore((state) => {
    const idx = state.plans.findIndex((p) => p.id === body.id);
    if (idx === -1) return null;

    const current = state.plans[idx];
    const nextStatus =
      body.status && ALLOWED_STATUSES.includes(body.status)
        ? body.status
        : current.status;

    const updated: PlanItem = {
      ...current,
      title:
        typeof body.title === "string"
          ? body.title.trim().slice(0, 140) || current.title
          : current.title,
      details:
        typeof body.details === "string"
          ? body.details.trim().slice(0, 1000)
          : current.details,
      horizon:
        body.horizon && ALLOWED_HORIZONS.includes(body.horizon)
          ? body.horizon
          : current.horizon,
      targetLabel:
        body.targetLabel === null || body.targetLabel === ""
          ? undefined
          : typeof body.targetLabel === "string"
            ? body.targetLabel.trim().slice(0, 60)
            : current.targetLabel,
      status: nextStatus,
      checklist:
        body.checklist !== undefined
          ? sanitizeChecklist(body.checklist)
          : current.checklist,
      updatedAt: new Date().toISOString(),
    };

    state.plans[idx] = updated;

    const notif =
      current.status !== "done" && nextStatus === "done"
        ? pushPartnerNotification(state, {
            actor: userId,
            kind: "plan_done",
            title:
              userId === "egor"
                ? "Егор отметил, что ваш план сбылся"
                : "Кира отметила, что ваш план сбылся",
            preview: updated.title,
            targetTab: "plans",
          })
        : null;

    return { updated, plans: sortPlans(state.plans), notif };
  });

  if (!result) {
    return NextResponse.json({ error: "План не найден." }, { status: 404 });
  }

  if (result.notif) {
    await sendTelegramAlert(result.notif);
  }

  return NextResponse.json({ updated: result.updated, plans: result.plans });
}

export async function DELETE(req: Request) {
  const userId = await getCurrentUser();
  if (!userId) {
    return NextResponse.json({ error: "Нужно войти в аккаунт." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Не указан id плана." }, { status: 400 });
  }

  const plans = await mutateStore((state) => {
    state.plans = state.plans.filter((p) => p.id !== id);
    return sortPlans(state.plans);
  });

  return NextResponse.json({ plans });
}
