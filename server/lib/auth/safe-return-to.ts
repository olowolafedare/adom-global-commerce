const FIXED_DESTINATIONS = new Set([
  "/",
  "/account",
  "/orders",
  "/cart",
  "/addresses",
  "/checkout",
  "/sell",
]);

// Internal prefixes a signed-in user may legitimately return to after auth
// (directive Part 5.4: preserve product/checkout/seller context through login).
const ALLOWED_PREFIXES = [
  "/account/",
  "/product/",
  "/products/",
  "/category/",
  "/categories/",
  "/search",
  "/checkout",
  "/seller/",
  "/admin/",
  "/orders/",
  "/wishlist",
];

function isSafeInternalPath(value: string): boolean {
  if (!value.startsWith("/") || value.startsWith("//")) return false;
  if (value.includes("\\")) return false;
  // No control characters or whitespace anywhere in the path.
  // eslint-disable-next-line no-control-regex
  if (/[\s\u0000-\u001f\u007f]/.test(value)) return false;
  return true;
}

export function getSafeAuthReturnTo(
  value: unknown,
  fallback = "/",
): string {
  if (typeof value !== "string" || value.length > 500) return fallback;
  if (FIXED_DESTINATIONS.has(value)) {
    return value;
  }
  if (isSafeInternalPath(value) && ALLOWED_PREFIXES.some((prefix) => value.startsWith(prefix))) {
    return value;
  }
  return fallback;
}
