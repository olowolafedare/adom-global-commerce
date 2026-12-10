import { toMinorUnits } from "./money.mjs";
import { commissionSnapshot } from "./commissions.mjs";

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
    const snapshot = commissionSnapshot({
      eligibleMinorUnits: group.subtotalMinorUnits,
      defaultRateBps: commissionConfig.defaultRateBps,
      categoryRateBps: commissionConfig.categoryRateBps,
      overrideEnabled: commissionConfig.overrideEnabled,
    });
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
