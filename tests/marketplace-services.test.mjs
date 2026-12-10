import assert from "node:assert/strict";
import { test } from "node:test";

import { toMinorUnits, fromMinorUnits, computeCommission } from "../server/lib/marketplace/money.mjs";
import { resolveCommissionRate, commissionSnapshot } from "../server/lib/marketplace/commissions.mjs";
import {
  buildOrderConfirmedEntries,
  buildEntitlementConfirmedEntry,
  LEDGER_ENTRY_TYPES,
} from "../server/lib/marketplace/ledger.mjs";
import {
  canTransitionProduct,
  isPublicProductStatus,
  moderationTargetStatus,
} from "../server/lib/marketplace/moderation.mjs";
import { splitLinesBySeller } from "../server/lib/marketplace/order-split.mjs";

// ---------------------------------------------------------------------------
// Money
// ---------------------------------------------------------------------------

test("toMinorUnits converts decimal naira to integer kobo without float error", () => {
  assert.equal(toMinorUnits("1234.56"), 123456);
  assert.equal(toMinorUnits("0.10"), 10);
  assert.equal(toMinorUnits(19.99), 1999);
  assert.equal(toMinorUnits("100"), 10000);
  assert.equal(toMinorUnits(null), 0);
  assert.equal(toMinorUnits("2.005"), 201); // half-up at third decimal
});

test("fromMinorUnits renders canonical decimal strings", () => {
  assert.equal(fromMinorUnits(123456), "1234.56");
  assert.equal(fromMinorUnits(5), "0.05");
  assert.equal(fromMinorUnits(10000), "100.00");
});

test("computeCommission uses integer arithmetic and splits entitlement", () => {
  const { commissionMinor, entitlementMinor } = computeCommission(10000_00, 1000); // ₦10,000 @ 10%
  assert.equal(commissionMinor, 1000_00);
  assert.equal(entitlementMinor, 9000_00);
  assert.equal(commissionMinor + entitlementMinor, 10000_00);
});

// ---------------------------------------------------------------------------
// Hybrid commissions
// ---------------------------------------------------------------------------

test("category override wins over the platform default when enabled", () => {
  assert.deepEqual(
    resolveCommissionRate({ defaultRateBps: 1000, categoryRateBps: 500, overrideEnabled: true }),
    { rateBps: 500, source: "category" },
  );
  assert.deepEqual(
    resolveCommissionRate({ defaultRateBps: 1000, categoryRateBps: 500, overrideEnabled: false }),
    { rateBps: 1000, source: "default" },
  );
});

test("commissionSnapshot freezes rate, source and amounts", () => {
  const snapshot = commissionSnapshot({
    eligibleMinorUnits: 5000_00,
    defaultRateBps: 1000,
    categoryRateBps: 800,
    overrideEnabled: true,
  });
  assert.equal(snapshot.rateBps, 800);
  assert.equal(snapshot.source, "category");
  assert.equal(snapshot.commissionMinorUnits, 400_00);
  assert.equal(snapshot.entitlementMinorUnits, 4600_00);
});

// ---------------------------------------------------------------------------
// Ledger
// ---------------------------------------------------------------------------

test("buildOrderConfirmedEntries emits idempotent commission + pending entitlement", () => {
  const entries = buildOrderConfirmedEntries({
    orderId: "ord-1",
    paymentId: "pay-1",
    sellerOrders: [
      { sellerOrderId: "so-1", sellerId: "seller-a", grossMinorUnits: 100000, commissionMinorUnits: 10000, entitlementMinorUnits: 90000 },
    ],
  });
  assert.equal(entries.length, 2);
  const keys = entries.map((e) => e.idempotencyKey);
  assert.equal(new Set(keys).size, entries.length, "idempotency keys must be unique");
  assert.ok(entries.some((e) => e.type === LEDGER_ENTRY_TYPES.COMMISSION));
  assert.ok(entries.some((e) => e.type === LEDGER_ENTRY_TYPES.SELLER_ENTITLEMENT_PENDING && e.status === "pending"));
});

test("entitlement confirmation is a distinct compensating entry", () => {
  const entry = buildEntitlementConfirmedEntry({
    orderId: "ord-1",
    sellerOrderId: "so-1",
    sellerId: "seller-a",
    entitlementMinorUnits: 90000,
  });
  assert.equal(entry.type, LEDGER_ENTRY_TYPES.ENTITLEMENT_CONFIRMED);
  assert.equal(entry.amountMinorUnits, 90000);
});

// ---------------------------------------------------------------------------
// Moderation state machine
// ---------------------------------------------------------------------------

test("product moderation transitions are validated", () => {
  assert.equal(canTransitionProduct("pending_review", "approved"), true);
  assert.equal(canTransitionProduct("pending_review", "rejected"), true);
  assert.equal(canTransitionProduct("draft", "approved"), false, "drafts cannot skip review");
  assert.equal(canTransitionProduct("pending_review", "active"), false);
  assert.equal(canTransitionProduct("approved", "suspended"), true);
  assert.equal(isPublicProductStatus("pending_review"), false);
  assert.equal(isPublicProductStatus("approved"), true);
  assert.equal(moderationTargetStatus("approve"), "approved");
  assert.equal(moderationTargetStatus("reject"), "rejected");
});

// ---------------------------------------------------------------------------
// Multi-seller order split
// ---------------------------------------------------------------------------

test("splitLinesBySeller groups by seller with independent delivery fees", () => {
  const result = splitLinesBySeller(
    [
      { productId: "a1", variantId: "v1", sku: "A1", productName: "A", quantity: 2, unitPrice: "100.00", sellerKey: "seller-a", sellerId: "sa", deliveryFee: "10.00", deliveryMode: "delivery" },
      { productId: "b1", variantId: "v2", sku: "B1", productName: "B", quantity: 1, unitPrice: "50.00", sellerKey: "seller-b", sellerId: "sb", deliveryFee: null, deliveryMode: "delivery" },
      { productId: "a2", variantId: "v3", sku: "A2", productName: "A2", quantity: 1, unitPrice: "25.00", sellerKey: "seller-a", sellerId: "sa", deliveryFee: "5.00", deliveryMode: "delivery" },
    ],
    { fallbackDeliveryFeeMinor: 3500_00, commissionConfig: { defaultRateBps: 1000, overrideEnabled: false } },
  );

  assert.equal(result.sellerOrders.length, 2);
  const sellerA = result.sellerOrders.find((s) => s.sellerKey === "seller-a");
  const sellerB = result.sellerOrders.find((s) => s.sellerKey === "seller-b");
  assert.equal(sellerA.items.length, 2);
  assert.equal(sellerA.subtotalMinorUnits, 20000 + 2500);
  assert.equal(sellerA.deliveryFeeMinorUnits, 1000, "seller A fee is the max of its item fees");
  assert.equal(sellerB.deliveryFeeMinorUnits, 3500_00, "seller B falls back to the platform fee");
  assert.equal(result.parentTotalMinorUnits, result.parentSubtotalMinorUnits + result.parentDeliveryFeeMinorUnits);
  assert.ok(sellerA.commission.commissionMinorUnits > 0, "commission snapshot must be computed");
});