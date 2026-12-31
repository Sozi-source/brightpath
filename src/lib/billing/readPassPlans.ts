export type ReadPassScope = "single" | "all_notes";

export type ReadPassPlanId =
  | "single_24h"
  | "all_24h"
  | "all_3d"
  | "all_7d"
  | "all_30d";

export interface ReadPassPricingInput {
  singleNoteKes: number;
  fullNotesKes: number;
  durationHours: number;
}

export interface ReadPassPlan {
  id: ReadPassPlanId;
  scope: ReadPassScope;
  label: string;
  durationLabel: string;
  durationHours: number;
  amountKes: number;
  badge?: string;
}

/**
 * Returns flexible student reading pass packages derived from admin base rates
 * (default: KES 10 single 24h; KES 50 / 100 / 180 / 350 for 24h / 3d / 7d / 30d all-notes).
 */
export function getReadPassPlans(pricing: ReadPassPricingInput): {
  single: ReadPassPlan;
  allNotes: ReadPassPlan[];
} {
  const baseSingle = Math.max(1, Math.round(pricing.singleNoteKes || 10));
  const baseDaily = Math.max(1, Math.round(pricing.fullNotesKes || 50));
  const baseHours = Math.max(1, Math.round(pricing.durationHours || 24));
  const dayLabel = baseHours === 24 ? "24h" : `${baseHours}h`;

  const single: ReadPassPlan = {
    id: "single_24h",
    scope: "single",
    label: "1 Study Note",
    durationLabel: dayLabel,
    durationHours: baseHours,
    amountKes: baseSingle,
  };

  const allNotes: ReadPassPlan[] = [
    {
      id: "all_24h",
      scope: "all_notes",
      label: "All Notes",
      durationLabel: dayLabel,
      durationHours: baseHours,
      amountKes: baseDaily,
    },
    {
      id: "all_3d",
      scope: "all_notes",
      label: "All Notes",
      durationLabel: "3 days",
      durationHours: 72,
      amountKes: Math.round(baseDaily * 2),
      badge: "Save 33%",
    },
    {
      id: "all_7d",
      scope: "all_notes",
      label: "All Notes",
      durationLabel: "7 days",
      durationHours: 168,
      amountKes: Math.round(baseDaily * 3.6),
      badge: "Popular",
    },
    {
      id: "all_30d",
      scope: "all_notes",
      label: "All Notes",
      durationLabel: "30 days",
      durationHours: 720,
      amountKes: Math.round(baseDaily * 7),
      badge: "Best value",
    },
  ];

  return { single, allNotes };
}

export function clampReadQuantity(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return 1;
  return Math.max(1, Math.min(30, Math.round(parsed)));
}

export function resolveReadPassPlan(params: {
  readScope: ReadPassScope;
  readPlanId?: string | null;
  quantity?: number;
  pricing: ReadPassPricingInput;
}): ReadPassPlan {
  const { single, allNotes } = getReadPassPlans(params.pricing);
  if (params.readScope === "single") {
    const qty = clampReadQuantity(params.quantity);
    if (qty === 1) return single;
    const totalHours = single.durationHours * qty;
    const durationLabel =
      totalHours % 24 === 0 ? `${totalHours / 24} days` : `${totalHours}h`;
    return {
      ...single,
      durationLabel,
      durationHours: totalHours,
      amountKes: single.amountKes * qty,
    };
  }
  const matched = params.readPlanId
    ? allNotes.find((plan) => plan.id === params.readPlanId)
    : undefined;
  return matched || allNotes[0];
}
