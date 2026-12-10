export const LEDGER_ENTRY_TYPES = Object.freeze({
  PAYMENT_RECEIVED: "payment_received",
  SELLER_ENTITLEMENT_PENDING: "seller_entitlement_pending",
  COMMISSION: "commission",
  ENTITLEMENT_CONFIRMED: "entitlement_confirmed",
  PAYOUT: "payout",
  REFUND: "refund",
  REVERSAL: "reversal",
  ADJUSTMENT: "adjustment",
  DISPUTE_HOLD: "dispute_hold",
  DISPUTE_RELEASE: "dispute_release",
});

export const LEDGER_DIRECTIONS = Object.freeze({
  CREDIT: "credit",
  DEBIT: "debit",
});

/**
 * Build the ledger entries for a confirmed multi-seller order.
 *
 * @param {object} args
 * @param {string} args.orderId        Parent order id.
 * @param {string} args.paymentId      Verified payment id.
 * @param {string} args.currency       ISO currency (e.g. "NGN").
 * @param {Array}  args.sellerOrders   [{ sellerOrderId, sellerId, grossMinorUnits, commissionMinorUnits, entitlementMinorUnits }]
 * @param {string} [args.actor]        System/actor source.
 * @returns {Array} Append-only ledger entries (amounts in integer minor units).
 */
export function buildOrderConfirmedEntries({ orderId, paymentId, currency = "NGN", sellerOrders = [], actor = "system" }) {
  const entries = [];

  for (const sellerOrder of sellerOrders) {
    const { sellerOrderId, sellerId, grossMinorUnits = 0, commissionMinorUnits = 0, entitlementMinorUnits = 0 } = sellerOrder;

    if (commissionMinorUnits > 0) {
      entries.push({
        sellerId: null,
        orderId,
        sellerOrderId,
        paymentId,
        type: LEDGER_ENTRY_TYPES.COMMISSION,
        direction: LEDGER_DIRECTIONS.CREDIT,
        amountMinorUnits: commissionMinorUnits,
        currency,
        status: "posted",
        idempotencyKey: `order:${orderId}:seller-order:${sellerOrderId}:commission`,
        actor,
      });
    }

    if (entitlementMinorUnits > 0) {
      entries.push({
        sellerId,
        orderId,
        sellerOrderId,
        paymentId,
        type: LEDGER_ENTRY_TYPES.SELLER_ENTITLEMENT_PENDING,
        direction: LEDGER_DIRECTIONS.CREDIT,
        amountMinorUnits: entitlementMinorUnits,
        currency,
        status: "pending",
        idempotencyKey: `order:${orderId}:seller-order:${sellerOrderId}:entitlement-pending`,
        actor,
      });
    }
  }

  return entries;
}

export function buildEntitlementConfirmedEntry({ orderId, sellerOrderId, sellerId, entitlementMinorUnits, currency = "NGN", actor = "system" }) {
  if (!(entitlementMinorUnits > 0)) return null;
  return {
    sellerId,
    orderId,
    sellerOrderId,
    paymentId: null,
    type: LEDGER_ENTRY_TYPES.ENTITLEMENT_CONFIRMED,
    direction: LEDGER_DIRECTIONS.CREDIT,
    amountMinorUnits: entitlementMinorUnits,
    currency,
    status: "posted",
    idempotencyKey: `seller-order:${sellerOrderId}:entitlement-confirmed`,
    actor,
  };
}

export function buildReversalEntry({ orderId, sellerOrderId, sellerId, amountMinorUnits, reason, currency = "NGN", actor = "system" }) {
  return {
    sellerId: sellerId ?? null,
    orderId,
    sellerOrderId: sellerOrderId ?? null,
    paymentId: null,
    type: LEDGER_ENTRY_TYPES.REVERSAL,
    direction: LEDGER_DIRECTIONS.DEBIT,
    amountMinorUnits: Math.abs(Number(amountMinorUnits) || 0),
    currency,
    status: "posted",
    idempotencyKey: `reversal:${orderId}:${sellerOrderId ?? "order"}:${reason ?? "refund"}`,
    actor,
  };
}
