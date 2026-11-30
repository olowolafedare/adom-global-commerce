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
    ordersSource.includes("exists (select 1 from products p where p.id = $2)"),
    "must not insert cart items whose product does not exist (FK violation)",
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
    ordersSource.includes("where c.customer_id = $1"),
    "inserts must be scoped to the authenticated customer",
  );
});