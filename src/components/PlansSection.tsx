"use client";

import {
  CheckCircle2,
  Circle,
  Compass,
  Dices,
  Edit3,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type {
  PlanChecklistItem,
  PlanHorizon,
  PlanItem,
  PlanStatus,
} from "@/lib/types";
import { WashiTape } from "./CollageDecor";

interface PlansSectionProps {
  onActivityChange?: () => void;
}

const HORIZON_META: Record<
  PlanHorizon,
  { label: string; badge: string; paper: string; tape: "pink" | "lavender" | "cream" }
> = {
  soon: {
    label: "Ближайшее",
    badge: "bg-[#D84D74]/15 text-[#932D4D]",
    paper: "bg-[#F9E6ED] border-[#E3BDCB]",
    tape: "lavender",
  },
  month: {
    label: "В этом месяце",
    badge: "bg-[#6E3E82]/15 text-[#532B66]",
    paper: "bg-[#EFE4F6] border-[#CEBBE3]",
    tape: "pink",
  },
  travel: {
    label: "Поездки и мечты",
    badge: "bg-[#B88B58]/20 text-[#755027]",
    paper: "bg-[#FBF3E7] border-[#E4D1B8]",
    tape: "pink",
  },
  someday: {
    label: "На всю жизнь",
    badge: "bg-[#9E467A]/15 text-[#6E2852]",
    paper: "bg-[#F4DFEB] border-[#D8B6CB]",
    tape: "cream",
  },
};

const STATUS_META: Record<
  PlanStatus,
  { label: string; next: PlanStatus; pill: string }
> = {
  idea: {
    label: "Идея",
    next: "planned",
    pill: "border-black/15 bg-white/75 text-[#5C4960]",
  },
  planned: {
    label: "В планах",
    next: "done",
    pill: "border-[#6E3E82]/35 bg-[#E7D8F2] text-[#4C265E]",
  },
  done: {
    label: "Сбылось ✨",
    next: "idea",
    pill: "border-[#C84E73]/40 bg-[#F7D7E2] text-[#8E2B4B]",
  },
};

export function PlansSection({ onActivityChange }: PlansSectionProps) {
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [horizonFilter, setHorizonFilter] = useState<"all" | PlanHorizon>(
    "all"
  );
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<PlanItem | null>(null);
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [horizon, setHorizon] = useState<PlanHorizon>("soon");
  const [targetLabel, setTargetLabel] = useState("");
  const [status, setStatus] = useState<PlanStatus>("idea");
  const [checklist, setChecklist] = useState<PlanChecklistItem[]>([]);
  const [newStepText, setNewStepText] = useState("");
  const [saving, setSaving] = useState(false);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/plans");
      if (!res.ok) return;
      const data = (await res.json()) as { plans: PlanItem[] };
      setPlans(data.plans ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  function openCreateModal() {
    setEditingPlan(null);
    setTitle("");
    setDetails("");
    setHorizon(horizonFilter === "all" ? "soon" : horizonFilter);
    setTargetLabel("");
    setStatus("idea");
    setChecklist([]);
    setNewStepText("");
    setModalOpen(true);
  }

  function openEditModal(plan: PlanItem) {
    setEditingPlan(plan);
    setTitle(plan.title);
    setDetails(plan.details);
    setHorizon(plan.horizon);
    setTargetLabel(plan.targetLabel ?? "");
    setStatus(plan.status);
    setChecklist(plan.checklist ?? []);
    setNewStepText("");
    setModalOpen(true);
  }

  function addChecklistStep() {
    const t = newStepText.trim();
    if (!t) return;
    setChecklist((prev) => [
      ...prev,
      { id: `step-${Date.now()}-${Math.random()}`, text: t, done: false },
    ]);
    setNewStepText("");
  }

  async function handleSavePlan(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const method = editingPlan ? "PATCH" : "POST";
      const payload = editingPlan
        ? {
            id: editingPlan.id,
            title,
            details,
            horizon,
            targetLabel: targetLabel || null,
            status,
            checklist,
          }
        : {
            title,
            details,
            horizon,
            targetLabel: targetLabel || undefined,
            status,
            checklist,
          };

      const res = await fetch("/api/plans", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = (await res.json()) as { plans: PlanItem[] };
        setPlans(data.plans);
        setModalOpen(false);
        onActivityChange?.();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleCycleStatus(plan: PlanItem) {
    const nextStatus = STATUS_META[plan.status].next;
    const res = await fetch("/api/plans", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: plan.id, status: nextStatus }),
    });
    if (res.ok) {
      const data = (await res.json()) as { plans: PlanItem[] };
      setPlans(data.plans);
      if (nextStatus === "done") {
        onActivityChange?.();
      }
    }
  }

  async function handleToggleChecklistItem(plan: PlanItem, itemId: string) {
    const nextChecklist = plan.checklist.map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item
    );
    const res = await fetch("/api/plans", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: plan.id, checklist: nextChecklist }),
    });
    if (res.ok) {
      const data = (await res.json()) as { plans: PlanItem[] };
      setPlans(data.plans);
    }
  }

  async function handleDeletePlan(id: string) {
    const res = await fetch(`/api/plans?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = (await res.json()) as { plans: PlanItem[] };
      setPlans(data.plans);
    }
  }

  function pickRandomPlan() {
    const candidates = plans.filter((p) => p.status !== "done");
    if (candidates.length === 0) return;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    setHorizonFilter("all");
    setHighlightedId(chosen.id);
    setTimeout(() => setHighlightedId(null), 4000);
  }

  const doneCount = plans.filter((p) => p.status === "done").length;
  const activeCount = plans.length - doneCount;
  const visiblePlans = plans.filter(
    (p) => horizonFilter === "all" || p.horizon === horizonFilter
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-jura text-3xl font-bold text-[var(--text-primary)]">
            Наши планы на будущее
          </h2>
          <p className="font-body mt-1 text-sm text-[var(--text-secondary)]">
            Впереди: {activeCount} · Сбылось вместе: {doneCount} ✨
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeCount > 1 && (
            <button
              type="button"
              onClick={pickRandomPlan}
              className="theme-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition"
            >
              <Dices className="h-4 w-4 text-[var(--rose-accent)]" />
              Выбрать случайный
            </button>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-hover)]"
          >
            <Plus className="h-4 w-4" />
            Добавить план
          </button>
        </div>
      </div>

      {/* Horizon filter pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setHorizonFilter("all")}
          className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
            horizonFilter === "all"
              ? "border-[var(--rose-accent)] bg-[var(--rose-accent)] text-white"
              : "theme-btn"
          }`}
        >
          Все ({plans.length})
        </button>
        {(Object.keys(HORIZON_META) as PlanHorizon[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setHorizonFilter(key)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              horizonFilter === key
                ? "border-[var(--rose-accent)] bg-[var(--rose-accent)] text-white"
                : "theme-btn"
            }`}
          >
            {HORIZON_META[key].label}
          </button>
        ))}
      </div>

      <div className="album-spread relative rounded-2xl p-6 sm:p-10">
        {loading ? (
          <div className="grid gap-6 md:grid-cols-2">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-48 animate-pulse rounded-xl bg-[var(--bg-btn-ghost)]"
              />
            ))}
          </div>
        ) : visiblePlans.length === 0 ? (
          <div className="py-14 text-center">
            <Compass className="mx-auto h-9 w-9 text-[var(--rose-accent)]" />
            <p className="font-jura mt-3 text-2xl font-bold text-[var(--text-primary)]">
              В этом разделе пока нет планов
            </p>
            <p className="font-body mt-1.5 text-sm text-[var(--text-secondary)]">
              Запишите сюда первую идею — от уютного вечера до поездки мечты.
            </p>
          </div>
        ) : (
          <div className="grid gap-7 md:grid-cols-2">
            {visiblePlans.map((plan, idx) => {
              const hMeta = HORIZON_META[plan.horizon];
              const sMeta = STATUS_META[plan.status];
              const isHighlighted = highlightedId === plan.id;

              return (
                <article
                  key={plan.id}
                  style={{
                    transform: `rotate(${idx % 2 === 0 ? "-0.7" : "0.8"}deg)`,
                  }}
                  className={`sticky-note relative flex flex-col justify-between rounded-md border p-6 text-[#2E1923] ${hMeta.paper} ${
                    isHighlighted ? "ring-4 ring-[var(--rose-accent)]" : ""
                  }`}
                >
                  <WashiTape
                    tone={hMeta.tape}
                    className={`absolute -top-2.5 left-10 ${
                      idx % 2 === 0 ? "-rotate-2" : "rotate-2"
                    }`}
                  />

                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${hMeta.badge}`}
                        >
                          {hMeta.label}
                        </span>
                        {plan.targetLabel && (
                          <span className="text-xs text-[#6B5870]">
                            · {plan.targetLabel}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCycleStatus(plan)}
                        title="Нажми, чтобы поменять статус"
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition hover:opacity-85 ${sMeta.pill}`}
                      >
                        {sMeta.label}
                      </button>
                    </div>

                    <h3
                      className={`font-jura mt-3 text-xl leading-snug font-bold text-[#2E1923] ${
                        plan.status === "done" ? "line-through opacity-75" : ""
                      }`}
                    >
                      {plan.title}
                    </h3>

                    {plan.details && (
                      <p className="font-body mt-2 whitespace-pre-line text-sm leading-relaxed text-[#46313E]">
                        {plan.details}
                      </p>
                    )}

                    {plan.checklist && plan.checklist.length > 0 && (
                      <ul className="mt-4 space-y-1.5 border-t border-black/10 pt-3">
                        {plan.checklist.map((step) => (
                          <li key={step.id}>
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleChecklistItem(plan, step.id)
                              }
                              className="flex w-full items-center gap-2 rounded-lg px-1 py-1 text-left text-xs text-[#3C2D40] transition hover:bg-white/60"
                            >
                              {step.done ? (
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C84E73]" />
                              ) : (
                                <Circle className="h-4 w-4 shrink-0 text-[#9B87A1]" />
                              )}
                              <span
                                className={
                                  step.done ? "line-through opacity-65" : ""
                                }
                              >
                                {step.text}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-black/10 pt-3 text-xs text-[#6B5870]">
                    <span>
                      {plan.author === "egor"
                        ? "предложил Егор"
                        : "предложила Кира"}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(plan)}
                        aria-label="Редактировать план"
                        className="rounded-lg p-1.5 hover:bg-white/70 hover:text-[#2E1923]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePlan(plan.id)}
                        aria-label="Удалить план"
                        className="rounded-lg p-1.5 hover:bg-white/70 hover:text-[#A13B56]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal for creating/editing plan */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 py-6 backdrop-blur-[2px]">
          <div className="scrap-modal animate-envelope-reveal max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl p-6 sm:p-7">
            <div className="flex items-center justify-between">
              <h3 className="font-jura text-2xl font-bold text-[var(--text-primary)]">
                {editingPlan ? "Редактировать план" : "Новый план на будущее"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Закрыть"
                className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-btn-ghost)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSavePlan} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Что хотим сделать
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  placeholder="Например: Поехать на пару дней к морю"
                  className="theme-input w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Раздел
                  </label>
                  <select
                    value={horizon}
                    onChange={(e) => setHorizon(e.target.value as PlanHorizon)}
                    className="theme-input w-full rounded-xl px-3 py-2.5 text-sm outline-none"
                  >
                    {(Object.keys(HORIZON_META) as PlanHorizon[]).map((k) => (
                      <option key={k} value={k}>
                        {HORIZON_META[k].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Когда примерно
                  </label>
                  <input
                    type="text"
                    value={targetLabel}
                    onChange={(e) => setTargetLabel(e.target.value)}
                    placeholder="Например: Весна 2027"
                    className="theme-input w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Подробности
                </label>
                <textarea
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Детали, места, атмосфера..."
                  className="theme-input font-body w-full rounded-xl p-3.5 text-sm leading-relaxed outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Шаги подготовки (необязательно)
                </label>
                {checklist.length > 0 && (
                  <div className="mb-2 space-y-1.5">
                    {checklist.map((step, idx) => (
                      <div
                        key={step.id}
                        className="inset-box flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-xs text-[var(--text-primary)]"
                      >
                        <span>{step.text}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setChecklist((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          aria-label="Убрать шаг"
                          className="text-[var(--text-muted)] hover:text-[var(--rose-accent)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newStepText}
                    onChange={(e) => setNewStepText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addChecklistStep();
                      }
                    }}
                    placeholder="Добавить маленький шаг..."
                    className="theme-input flex-1 rounded-xl px-3 py-2 text-sm outline-none"
                  />
                  <button
                    type="button"
                    onClick={addChecklistStep}
                    className="theme-btn rounded-xl px-3.5 py-2 text-xs font-medium"
                  >
                    + Шаг
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="theme-btn rounded-xl px-4 py-2.5 text-sm font-medium"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={saving || !title.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" />
                  {saving ? "Сохраняем..." : "Сохранить план"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
