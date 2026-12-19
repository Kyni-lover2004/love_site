"use client";

import { albumRequest } from "@/lib/album-request";
import {
  ArrowUpRight,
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

interface PlansSectionProps {
  onActivityChange?: () => void;
}

const HORIZON_META: Record<
  PlanHorizon,
  { label: string; badge: string; card: string }
> = {
  soon: {
    label: "Ближайшее",
    badge: "bg-[#B57C8A]/20 text-[#7A3F4F]",
    card: "bg-[#FBF0F4] border-[#E8C8D4]",
  },
  month: {
    label: "В этом месяце",
    badge: "bg-[#7F4A93]/18 text-[#562B66]",
    card: "bg-[#F3ECFA] border-[#D9C7EC]",
  },
  travel: {
    label: "Поездки и мечты",
    badge: "bg-[#B88B58]/20 text-[#755027]",
    card: "bg-[#FCF6EE] border-[#E8D8C3]",
  },
  someday: {
    label: "На всю жизнь",
    badge: "bg-[#9E467A]/18 text-[#6E2852]",
    card: "bg-[#F6E8F1] border-[#DFC2D4]",
  },
};

const STATUS_META: Record<
  PlanStatus,
  { label: string; next: PlanStatus; pill: string }
> = {
  idea: {
    label: "Идея",
    next: "planned",
    pill: "border-black/10 bg-white text-[#5C4960]",
  },
  planned: {
    label: "В планах",
    next: "done",
    pill: "border-[#7F4A93]/30 bg-[#EAE0F3] text-[#4C265E]",
  },
  done: {
    label: "Сбылось ✨",
    next: "idea",
    pill: "border-[#B57C8A]/40 bg-[#F7DCE4] text-[#7A3F4F]",
  },
};

export function PlansSection({ onActivityChange }: PlansSectionProps) {
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [horizonFilter, setHorizonFilter] = useState<"all" | PlanHorizon>(
    "all"
  );
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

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

  const [loadError, setLoadError] = useState(false);
  const loadPlans = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await albumRequest("/api/plans");
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { plans: PlanItem[] };
      setPlans(data.plans ?? []);
    } catch {
      setLoadError(true);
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
    if (!t || checklist.length >= 15) return;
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

      const res = await albumRequest("/api/plans", {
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
    const res = await albumRequest("/api/plans", {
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
    const res = await albumRequest("/api/plans", {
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
    if (!window.confirm("Удалить план со всеми шагами? Вернуть его не получится.")) return;
    const res = await albumRequest(`/api/plans?id=${encodeURIComponent(id)}`, {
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

  }

  useEffect(() => {
    if (!highlightedId) return;
    document.getElementById("plan-" + highlightedId)?.scrollIntoView({ block: "center" });
    const timer = setTimeout(() => setHighlightedId(null), 4000);
    return () => clearTimeout(timer);
  }, [highlightedId]);

  const doneCount = plans.filter((p) => p.status === "done").length;
  const activeCount = plans.length - doneCount;
  const visiblePlans = plans.filter(
    (p) => horizonFilter === "all" || p.horizon === horizonFilter
  );

  if (loadError) return (
    <div role="alert" className="mx-auto max-w-lg px-5 py-16 text-center">
      Не удалось загрузить записи.
      <button className="theme-btn ml-3 rounded-full px-4 py-2" onClick={loadPlans}>Повторить</button>
    </div>
  );

  return (
    <div>
      {/* Editorial Top Bar */}
      <section className="relative mx-auto max-w-6xl px-5 pb-8 pt-8 sm:px-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/chrome-swirl.png"
          alt=""
          aria-hidden="true"
          className="animate-chrome-float chrome-sculpture pointer-events-none absolute left-1/2 top-2 hidden w-24 -translate-x-1/2 -rotate-12 opacity-90 lg:block"
        />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-jura text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-text)]">
              Вместе
            </p>
            <h2 className="font-jura mt-1 text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
              Наши планы на будущее
            </h2>
            <p className="font-body mt-1.5 text-sm text-[var(--text-secondary)]">
              Впереди: {activeCount} · Сбылось вместе: {doneCount} ✨
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeCount > 1 && (
              <button
                type="button"
                onClick={pickRandomPlan}
                className="theme-btn inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition"
              >
                <Dices className="h-4 w-4 text-[var(--accent-text)]" />
                Выбрать случайный
              </button>
            )}
            <button
              type="button"
              onClick={openCreateModal}
              className="group inline-flex items-center gap-3 rounded-full bg-[var(--accent)] py-2 pl-5 pr-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)]"
            >
              <Plus className="h-4 w-4" />
              <span>Добавить план</span>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </button>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setHorizonFilter("all")}
            className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
              horizonFilter === "all"
                ? "border-[var(--accent)] bg-[var(--accent)] text-white"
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
              className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                horizonFilter === key
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "theme-btn"
              }`}
            >
              {HORIZON_META[key].label}
            </button>
          ))}
        </div>
      </section>

      {/* Full-bleed VYNE Band */}
      <section className="vyne-band relative overflow-x-clip py-12 sm:py-16">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/chrome-sakura.png"
          alt=""
          aria-hidden="true"
          className="chrome-sculpture pointer-events-none absolute -left-4 -top-8 hidden w-24 -rotate-12 opacity-90 sm:block"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/chrome-butterfly.png"
          alt=""
          aria-hidden="true"
          className="chrome-sculpture pointer-events-none absolute -bottom-7 right-6 hidden w-24 rotate-12 opacity-90 sm:block"
        />
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          {loading ? (
            <div className="grid gap-6 md:grid-cols-2">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-56 animate-pulse rounded-3xl bg-white/15"
                />
              ))}
            </div>
          ) : visiblePlans.length === 0 ? (
            <div className="py-16 text-center">
              <Compass className="mx-auto h-9 w-9 opacity-90" />
              <p className="font-jura mt-3 text-2xl font-bold">
                В этом разделе пока нет планов
              </p>
              <p className="font-body mt-2 text-sm opacity-85">
                Запишите сюда первую идею — от уютного вечера до поездки мечты.
              </p>
            </div>
          ) : (
            <div className="grid gap-7 md:grid-cols-2">
              {visiblePlans.map((plan) => {
                const hMeta = HORIZON_META[plan.horizon];
                const sMeta = STATUS_META[plan.status];
                const isHighlighted = highlightedId === plan.id;

                return (
                  <article
                    key={plan.id} id={"plan-" + plan.id}
                    className={`flex flex-col justify-between rounded-t-[44px] rounded-b-3xl border p-6 text-[#24191E] shadow-lg transition duration-300 hover:-translate-y-1 ${hMeta.card} ${
                      isHighlighted ? "ring-4 ring-white" : ""
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-3 py-0.5 text-[11px] font-bold ${hMeta.badge}`}
                          >
                            {hMeta.label}
                          </span>
                          {plan.targetLabel && (
                            <span className="text-xs text-[#68565F]">
                              · {plan.targetLabel}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCycleStatus(plan)}
                          title="Нажми, чтобы поменять статус"
                          className={`rounded-full border px-3.5 py-1 text-xs font-semibold transition hover:opacity-85 ${sMeta.pill}`}
                        >
                          {sMeta.label}
                        </button>
                      </div>

                      <h3
                        className={`font-jura mt-4 text-xl leading-snug font-bold text-[#24191E] ${
                          plan.status === "done" ? "line-through opacity-70" : ""
                        }`}
                      >
                        {plan.title}
                      </h3>

                      {plan.details && (
                        <p className="font-body mt-2 whitespace-pre-line text-sm leading-relaxed text-[#4F3B44]">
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
                                className="flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left text-xs text-[#3C2D40] transition hover:bg-white/70"
                              >
                                {step.done ? (
                                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#B57C8A]" />
                                ) : (
                                  <Circle className="h-4 w-4 shrink-0 text-[#9B87A1]" />
                                )}
                                <span
                                  className={
                                    step.done ? "line-through opacity-60" : ""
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

                    <div className="mt-6 flex items-center justify-between border-t border-black/10 pt-3.5 text-xs text-[#68565F]">
                      <span className="font-semibold">
                        {plan.author === "egor"
                          ? "предложил Егор"
                          : "предложила Кира"}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(plan)}
                          aria-label="Редактировать план"
                          className="rounded-full p-1.5 hover:bg-white hover:text-[#24191E]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePlan(plan.id)}
                          aria-label="Удалить план"
                          className="rounded-full p-1.5 hover:bg-white hover:text-[#A13B56]"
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
      </section>

      {/* Modal for creating/editing plan */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 py-6 backdrop-blur-[2px]">
          <div className="scrap-modal animate-envelope-reveal max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6 sm:p-7">
            <div className="flex items-center justify-between">
              <h3 className="font-jura text-2xl font-bold text-[var(--text-primary)]">
                {editingPlan ? "Редактировать план" : "Новый план на будущее"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Закрыть"
                className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-pill-ghost)]"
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
                  maxLength={140} value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  placeholder="Например: Поехать на пару дней к морю"
                  className="theme-input w-full rounded-full px-4 py-2.5 text-sm outline-none"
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
                    className="theme-input w-full rounded-full px-3.5 py-2.5 text-sm outline-none"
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
                    maxLength={60} value={targetLabel}
                    onChange={(e) => setTargetLabel(e.target.value)}
                    placeholder="Например: Весна 2027"
                    className="theme-input w-full rounded-full px-4 py-2.5 text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Подробности
                </label>
                <textarea
                  rows={3}
                  maxLength={1000} value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Детали, места, атмосфера..."
                  className="theme-input font-body w-full rounded-2xl p-4 text-sm leading-relaxed outline-none"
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
                        className="inset-box flex items-center justify-between gap-2 rounded-full px-3.5 py-1.5 text-xs text-[var(--text-primary)]"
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
                          className="text-[var(--text-muted)] hover:text-[var(--accent-text)]"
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
                    disabled={checklist.length >= 15} maxLength={140} value={newStepText}
                    onChange={(e) => setNewStepText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addChecklistStep();
                      }
                    }}
                    placeholder="Добавить маленький шаг..."
                    className="theme-input flex-1 rounded-full px-4 py-2 text-sm outline-none"
                  />
                  <button
                    type="button"
                    disabled={checklist.length >= 15} onClick={addChecklistStep}
                    className="theme-btn rounded-full px-4 py-2 text-xs font-semibold"
                  >
                    + Шаг
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="theme-btn rounded-full px-5 py-2.5 text-sm font-medium"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={saving || !title.trim()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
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
