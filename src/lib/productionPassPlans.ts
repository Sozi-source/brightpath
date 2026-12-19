export const PRODUCTION_PASS_PLANS = [
  { id: "production_7d", label: "7 days", days: 7, amountKes: 150 },
  { id: "production_30d", label: "30 days", days: 30, amountKes: 399 },
  { id: "production_90d", label: "90 days", days: 90, amountKes: 899 },
] as const;

export type ProductionPassDays = (typeof PRODUCTION_PASS_PLANS)[number]["days"];
export type ProductionPassPlan = (typeof PRODUCTION_PASS_PLANS)[number];

export function getProductionPassPlan(days: number | string | null | undefined) {
  const parsed = Number(days);
  return PRODUCTION_PASS_PLANS.find((plan) => plan.days === parsed) || null;
}
