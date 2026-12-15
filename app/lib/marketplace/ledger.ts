export interface LedgerEntryInput {
  sellerId: string;
  sellerOrderId: string;
  orderId: string;
  paymentId: string;
  entryType: string;
  direction: string;
  amountMinor: number;
  currency: string;
  description: string;
  idempotencyKey: string;
}

export function buildEntitlementConfirmedEntry(params: {
  sellerOrderId: string;
  sellerId: string;
  amountMinor: number;
  currency: string;
  paymentId: string;
  idempotencyKey: string;
}): LedgerEntryInput {
  return {
    sellerId: params.sellerId,
    sellerOrderId: params.sellerOrderId,
    orderId: "",
    paymentId: params.paymentId,
    entryType: "entitlement_confirmed",
    direction: "credit",
    amountMinor: params.amountMinor,
    currency: params.currency,
    description: "Entitlement confirmed - customer confirmed delivery",
    idempotencyKey: params.idempotencyKey,
  };
}

export function buildReversalEntry(params: {
  sellerOrderId: string;
  sellerId: string;
  amountMinor: number;
  currency: string;
  paymentId?: string;
  reason: string;
  idempotencyKey: string;
}): LedgerEntryInput {
  return {
    sellerId: params.sellerId,
    sellerOrderId: params.sellerOrderId,
    orderId: "",
    paymentId: params.paymentId ?? "",
    entryType: "reversal",
    direction: "debit",
    amountMinor: params.amountMinor,
    currency: params.currency,
    description: `Reversal: ${params.reason}`,
    idempotencyKey: params.idempotencyKey,
  };
}

export function buildOrderConfirmedEntries(params: {
  orderId: string;
  sellerOrders: Array<{
    sellerOrderId: string;
    sellerId: string;
    commissionAmountMinor: number;
    currency: string;
  }>;
  paymentId: string;
}): LedgerEntryInput[] {
  return params.sellerOrders.map((so) => ({
    sellerId: so.sellerId,
    sellerOrderId: so.sellerOrderId,
    orderId: params.orderId,
    paymentId: params.paymentId,
    entryType: "commission_earned",
    direction: "credit",
    amountMinor: so.commissionAmountMinor,
    currency: so.currency,
    description: "Platform commission earned on confirmed order",
    idempotencyKey: `commission-${params.orderId}-${so.sellerOrderId}`,
  }));
}