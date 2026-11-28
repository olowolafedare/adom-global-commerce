const FIXED_DESTINATIONS = new Set([
  "/",
  "/account",
  "/orders",
  "/cart",
  "/addresses",
]);

export function getSafeAuthReturnTo(
  value: unknown,
  fallback = "/",
): string {
  if (typeof value !== "string" || value.length > 500) return fallback;
  if (value === "/") return fallback;
  if (FIXED_DESTINATIONS.has(value)) {
    return value;
  }
  return fallback;
}
