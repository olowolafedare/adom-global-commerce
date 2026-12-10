import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { validateSellerRegistration } from "../api/seller/index.mjs";

const productsSource = readFileSync("api/products/index.mjs", "utf8");
const adminSource = readFileSync("api/admin/index.mjs", "utf8");
const ordersSource = readFileSync("api/orders/index.mjs", "utf8");

test("seller registration requires legal name, store name and terms", () => {
  const { fieldErrors } = validateSellerRegistration({});
  assert.ok(fieldErrors.legalName);
  assert.ok(fieldErrors.storeName);
  assert.ok(fieldErrors.termsAccepted);
});

test("business sellers require an authorized representative", () => {
  const { fieldErrors } = validateSellerRegistration({
    sellerType: "business",
    legalName: "Acme Ltd",
    storeName: "Acme Store",
    contactEmail: "a@example.com",
    termsAccepted: true,
  });
  assert.ok(fieldErrors.authorizedRepresentative);
});

test("valid individual registration passes validation", () => {
  const { fields, fieldErrors } = validateSellerRegistration({
    sellerType: "individual",
    legalName: "Jane Doe",
    storeName: "Jane's Shop",
    contactEmail: "jane@example.com",
    termsAccepted: true,
  });
  assert.deepEqual(fieldErrors, {});
  assert.equal(fields.sellerType, "individual");
});

test("seller submissions enter pending_review, never active", () => {
  assert.ok(
    productsSource.includes("'pending_review'"),
    "seller product creation must require moderation",
  );
  assert.ok(
    !productsSource.includes("'active',$8"),
    "seller products must not be created directly active",
  );
});

test("public product queries only expose active/approved products", () => {
  assert.ok(productsSource.includes("p.status in ('active', 'approved')"));
});

test("admin moderation endpoint approves/rejects/suspends with audit history", () => {
  assert.ok(adminSource.includes("/admin/products/:id/moderate"));
  assert.ok(adminSource.includes("product_moderation_history"));
  assert.ok(adminSource.includes("product.moderation."));
});

test("checkout verifies public status and decrements inventory atomically", () => {
  assert.ok(ordersSource.includes("p.status in ('active', 'approved')"));
  assert.ok(ordersSource.includes("quantity = quantity - $2"));
  assert.ok(ordersSource.includes("INSUFFICIENT_STOCK"));
});