export const PRODUCTION_PASS_PLANS = [
  { id: "production_7d", label: "7 days", days: 7, amountKes: 150 },
  { id: "production_30d", label: "30 days", days: 30, amountKes: 399 },
  { id: "production_90d", label: "90 days", days: 90, amountKes: 899 },
] as const;

export type ProductionPassDays = (typeof PRODUCTION_PASS_PLANS)[number]["days"];
export type ProductionPassPlan = (typeof PRODUCTION_PASS_PLANS)[number];

export interface ProductionPassSettings {
  production_pass_7d_kes?: number | null;
  production_pass_30d_kes?: number | null;
  production_pass_90d_kes?: number | null;
}

export function getProductionPassPlans(settings?: ProductionPassSettings | null): ProductionPassPlan[] {
  const prices = [
    settings?.production_pass_7d_kes,
    settings?.production_pass_30d_kes,
    settings?.production_pass_90d_kes,
  ];
  return PRODUCTION_PASS_PLANS.map((plan, index) => ({
    ...plan,
    amountKes: Number.isFinite(Number(prices[index])) && Number(prices[index]) > 0
      ? Math.round(Number(prices[index]))
      : plan.amountKes,
  })) as ProductionPassPlan[];
}

export function getProductionPassPlan(days: number | string | null | undefined, settings?: ProductionPassSettings | null) {
  const parsed = Number(days);
  return getProductionPassPlans(settings).find((plan) => plan.days === parsed) || null;
}
