import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const headerSource = readFileSync("apps/web/src/components/adom/SiteHeader.tsx", "utf8");
const ordersSource = readFileSync("api/orders/index.mjs", "utf8");

test("SiteHeader guards nullable user name/email before slice", () => {
  assert.ok(
    !headerSource.includes("(user.name || user.email).slice"),
    "must not call .slice on a possibly-null name/email",
  );
  assert.ok(
    headerSource.includes('user.email || "Adom member"'),
    "user initial must fall back when name and email are null",
  );
});

test("PUT /api/cart creates the cart and skips unknown products", () => {
  assert.ok(
    ordersSource.includes("insert into carts (customer_id)"),
    "must ensure a carts row exists before inserting items",
  );
  assert.ok(
    ordersSource.includes("from product_variants") &&
      ordersSource.includes("if (!variant) continue;"),
    "must resolve a variant (FK to products) before inserting, skipping unknown products",
  );
  assert.ok(
    ordersSource.includes("on conflict (customer_id) do nothing"),
    "cart creation must be idempotent per customer",
  );
});

test("PUT /api/cart validates item quantity and ownership scope", () => {
  assert.ok(
    ordersSource.includes("Number.isInteger(quantity)"),
    "quantity must be validated before insert",
  );
  assert.ok(
    ordersSource.includes("select id from carts where customer_id = $1"),
    "the cart must be resolved for the authenticated customer",
  );
  assert.ok(
    ordersSource.includes("delete from cart_items where cart_id = $1") &&
      ordersSource.includes("insert into cart_items (cart_id, variant_id, quantity)"),
    "cart item writes must target only the resolved customer's cart",
  );
});