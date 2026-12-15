/** Client-safe formatting helpers (no server/db imports). */
export function formatPrice(value: number): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}
