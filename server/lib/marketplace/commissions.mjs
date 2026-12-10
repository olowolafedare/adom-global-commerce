import { computeCommission } from "./money.mjs";

export const DEFAULT_COMMISSION_BPS = 1000; 


export function resolveCommissionRate({ defaultRateBps, categoryRateBps, overrideEnabled }) {
  const fallback = Number.isInteger(defaultRateBps) ? defaultRateBps : DEFAULT_COMMISSION_BPS;
  if (overrideEnabled && Number.isInteger(categoryRateBps) && categoryRateBps >= 0) {
    return { rateBps: categoryRateBps, source: "category" };
  }
  return { rateBps: fallback, source: "default" };
}

export function commissionSnapshot({ eligibleMinorUnits, defaultRateBps, categoryRateBps, overrideEnabled }) {
  const { rateBps, source } = resolveCommissionRate({
    defaultRateBps,
    categoryRateBps,
    overrideEnabled,
  });
  const { commissionMinor, entitlementMinor } = computeCommission(eligibleMinorUnits, rateBps);
  return {
    eligibleMinorUnits: Number(eligibleMinorUnits) || 0,
    rateBps,
    source,
    commissionMinorUnits: commissionMinor,
    entitlementMinorUnits: entitlementMinor,
  };
}
