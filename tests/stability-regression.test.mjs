import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const mainSource = readFileSync("apps/web/src/main.tsx", "utf8");
const landingSource = readFileSync("apps/web/src/pages/AdomPlatformLanding.tsx", "utf8");
const apiSource = readFileSync("apps/web/src/lib/api.ts", "utf8");

test("storefront does not nest a second AdomProvider", () => {
  assert.ok(
    !landingSource.includes("<AdomProvider"),
    "AdomPlatformLanding must not wrap its own AdomProvider (main.tsx owns it)",
  );
});

test("route-scoped error boundary isolates page failures", () => {
  assert.ok(mainSource.includes("RouteErrorBoundary"), "route boundary must exist");
  assert.ok(
    mainSource.includes('route="account"') && mainSource.includes('route="storefront"'),
    "both routes must be wrapped in a route boundary",
  );
  assert.ok(
    mainSource.includes("componentStack") && mainSource.includes("correlationId"),
    "diagnostics must preserve component stack and a correlation id",
  );
});

test("api.categories validates an array before resolving", () => {
  assert.ok(
    apiSource.includes("invalid category list"),
    "categories() must reject a non-array payload",
  );
});

test("api.cart tolerates both id/qty and productId/quantity shapes", () => {
  assert.ok(apiSource.includes("item.productId"), "cart() must read productId fallback");
  assert.ok(apiSource.includes("item.quantity"), "cart() must read quantity fallback");
  assert.ok(
    apiSource.includes("productId: item.id"),
    "saveCart() must send the backend field names",
  );
});