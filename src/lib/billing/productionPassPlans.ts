export const PRODUCTION_PASS_PLANS = [
  { id: "production_7d", label: "7 days", days: 7, amountKes: 299, polishLimit: 25 },
  { id: "production_30d", label: "30 days", days: 30, amountKes: 499, polishLimit: 100 },
  { id: "production_90d", label: "90 days", days: 90, amountKes: 899, polishLimit: 250 },
] as const;

export type ProductionPassDays = (typeof PRODUCTION_PASS_PLANS)[number]["days"];
export type ProductionPassPlan = {
  id: (typeof PRODUCTION_PASS_PLANS)[number]["id"];
  label: string;
  days: ProductionPassDays;
  amountKes: number;
  polishLimit: number;
};

export interface ProductionPassSettings {
  production_pass_7d_kes?: number | null;
  production_pass_30d_kes?: number | null;
  production_pass_90d_kes?: number | null;
  /** Present once balanced quota migration has updated platform_settings defaults. */
  referral_reward_kes?: number | null;
}

export function getProductionPassPlans(settings?: ProductionPassSettings | null): ProductionPassPlan[] {
  const hasBalancedMigration =
    settings != null && typeof settings.referral_reward_kes !== "undefined";
  const rawPrices = [
    settings?.production_pass_7d_kes,
    settings?.production_pass_30d_kes,
    settings?.production_pass_90d_kes,
  ];
  return PRODUCTION_PASS_PLANS.map((plan, index) => {
    const candidate = Number(rawPrices[index]);
    const isLegacyPreMigrationDefault =
      !hasBalancedMigration &&
      ((plan.days === 7 && candidate === 150) || (plan.days === 30 && candidate === 399));
    return {
      ...plan,
      amountKes:
        !isLegacyPreMigrationDefault && Number.isFinite(candidate) && candidate > 0
          ? Math.round(candidate)
          : plan.amountKes,
    };
  });
}

export function getProductionPassPlan(
  days: number | string | null | undefined,
  settings?: ProductionPassSettings | null
): ProductionPassPlan | null {
  const parsed = Number(days);
  return getProductionPassPlans(settings).find((plan) => plan.days === parsed) || null;
}
