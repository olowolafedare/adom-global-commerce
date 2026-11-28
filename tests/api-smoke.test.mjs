import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import { app } from "../server/app.mjs";

const savedDatabaseUrl = process.env.DATABASE_URL;
before(() => {
  delete process.env.DATABASE_URL;
});
after(() => {
  if (savedDatabaseUrl === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = savedDatabaseUrl;
});

test("public catalogue endpoints stay available without a database", async () => {
  const productsResponse = await app.request("/api/products");
  assert.equal(productsResponse.status, 200);
  const products = await productsResponse.json();
  assert.equal(products.source, "bundled");
  assert.ok(Array.isArray(products.products));

  const categoriesResponse = await app.request("/api/categories");
  assert.equal(categoriesResponse.status, 200);
  const categories = await categoriesResponse.json();
  assert.equal(categories.source, "bundled");
  assert.ok(Array.isArray(categories.categories));
});

test("missing products produce a route error rather than an empty application response", async () => {
  const response = await app.request("/api/products/not-a-product");
  assert.equal(response.status, 404);
});

test("customer data routes require authentication", async () => {
  for (const [path, init] of [
    ["/api/cart", {}],
    ["/api/cart", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: [] }) }],
    ["/api/addresses", {}],
    ["/api/orders", {}],
  ]) {
    const response = await app.request(path, init);
    assert.equal(response.status, 401, `${init.method ?? "GET"} ${path}`);
  }
});

test("health reports an unconfigured database without throwing", async () => {
  const response = await app.request("/api/health");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, database: false, centralAuth: false });
});

test("google callback redirects with mutable headers instead of throwing", async () => {
  const response = await app.request("/api/auth/google/callback", {}, { ADOM_FRONTEND_ORIGIN: "https://adom.example" });
  assert.equal(response.status, 302);
  assert.equal(response.headers.get("location"), "https://adom.example/account?auth_error=oauth_failed");
  const setCookies = response.headers.getSetCookie();
  assert.ok(setCookies.length >= 1, "expected state/registration cookies to be cleared");
  assert.ok(setCookies.some((cookie) => cookie.startsWith("adom_application_google_login=")));
});
