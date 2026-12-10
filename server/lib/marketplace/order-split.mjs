import { computeCommission, toMinorUnits } from "./money.mjs";
import { commissionSnapshot, DEFAULT_COMMISSION_BPS } from "./commissions.mjs";

/**
 * Split a validated checkout's lines into a parent order plus one seller
 * order per seller. Delivery is seller-managed: each seller order carries its
 * own delivery fee and independent fulfilment state, while the customer pays
 * once centrally (directive Part 11).
 *
 * Input lines are already server-validated (price/stock from the DB):
 *   { productId, variantId, sku, productName, quantity,
 *     unitPrice (naira decimal), sellerKey, sellerId, categorySlug,
 *     deliveryFee (naira decimal | null), deliveryMode }
 */
export function splitLinesBySeller(lines, { fallbackDeliveryFeeMinor = 0, commissionConfig = {} } = {}) {
  const groups = new Map();

  for (const line of lines) {
    const sellerKey = line.sellerKey || line.sellerId || line.productId;
    if (!groups.has(sellerKey)) {
      groups.set(sellerKey, {
        sellerKey,
        sellerId: line.sellerId ?? null,
        items: [],
        subtotalMinorUnits: 0,
        deliveryFeeMinorUnits: 0,
      });
    }
    const group = groups.get(sellerKey);
    const unitMinor = toMinorUnits(line.unitPrice);
    const lineMinor = unitMinor * Number(line.quantity);
    group.items.push({
      productId: line.productId,
      variantId: line.variantId ?? null,
      sku: line.sku,
      productName: line.productName,
      quantity: Number(line.quantity),
      unitPriceMinorUnits: unitMinor,
      lineTotalMinorUnits: lineMinor,
      categorySlug: line.categorySlug ?? null,
    });
    group.subtotalMinorUnits += lineMinor;

    // Per-seller delivery fee: max of the seller's item fees (pickup = 0),
    // falling back to the platform fee when the seller sets none.
    const feeMinor =
      line.deliveryMode === "pickup"
        ? 0
        : line.deliveryFee === null || line.deliveryFee === undefined
          ? fallbackDeliveryFeeMinor
          : toMinorUnits(line.deliveryFee);
    group.deliveryFeeMinorUnits = Math.max(group.deliveryFeeMinorUnits, feeMinor);
  }

  const sellerOrders = [...groups.values()].map((group) => {
    const categoryRates = commissionConfig.categoryRates;
    let snapshot;
    if (categoryRates && typeof categoryRates === "object") {
      // Hybrid model per item (directive Part 13): each line uses its
      // category override when enabled, otherwise the platform default.
      // The seller-order snapshot aggregates the per-item results.
      const defaultRateBps = Number.isInteger(commissionConfig.defaultRateBps)
        ? commissionConfig.defaultRateBps
        : DEFAULT_COMMISSION_BPS;
      let commissionMinorUnits = 0;
      let entitlementMinorUnits = 0;
      let usedCategoryOverride = false;
      for (const item of group.items) {
        const override = item.categorySlug ? categoryRates[item.categorySlug] : undefined;
        const rateBps = Number.isInteger(override) && override >= 0 ? override : defaultRateBps;
        if (rateBps !== defaultRateBps) usedCategoryOverride = true;
        const result = computeCommission(item.lineTotalMinorUnits, rateBps);
        commissionMinorUnits += result.commissionMinor;
        entitlementMinorUnits += result.entitlementMinor;
      }
      snapshot = {
        eligibleMinorUnits: group.subtotalMinorUnits,
        rateBps:
          group.subtotalMinorUnits > 0
            ? Math.round((commissionMinorUnits * 10000) / group.subtotalMinorUnits)
            : defaultRateBps,
        source: usedCategoryOverride ? "category" : "default",
        commissionMinorUnits,
        entitlementMinorUnits,
      };
    } else {
      snapshot = commissionSnapshot({
        eligibleMinorUnits: group.subtotalMinorUnits,
        defaultRateBps: commissionConfig.defaultRateBps,
        categoryRateBps: commissionConfig.categoryRateBps,
        overrideEnabled: commissionConfig.overrideEnabled,
      });
    }
    return {
      ...group,
      commission: snapshot,
      totalMinorUnits: group.subtotalMinorUnits + group.deliveryFeeMinorUnits,
    };
  });

  const parentSubtotalMinorUnits = sellerOrders.reduce((sum, s) => sum + s.subtotalMinorUnits, 0);
  const parentDeliveryFeeMinorUnits = sellerOrders.reduce((sum, s) => sum + s.deliveryFeeMinorUnits, 0);

  return {
    parentSubtotalMinorUnits,
    parentDeliveryFeeMinorUnits,
    parentTotalMinorUnits: parentSubtotalMinorUnits + parentDeliveryFeeMinorUnits,
    sellerOrders,
  };
}
