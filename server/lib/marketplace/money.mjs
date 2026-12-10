/**
 * Money helpers.
 *
 * Adom amounts are stored as numeric(12,2) naira. All marketplace financial
 * arithmetic is performed in integer minor units (kobo) to avoid binary
 * floating-point error. Conversion goes through the decimal string form so
 * values like "0.10" + "0.20" never produce 0.30000000000000004.
 */

const MINOR_PER_MAJOR = 100n;

/**
 * Convert a naira amount (number or decimal string) to integer kobo.
 * Rounds half-up at the third decimal place.
 */
export function toMinorUnits(value) {
  if (value === null || value === undefined) return 0;
  const text = String(value).trim();
  if (!text || text === "-" || text === "+") return 0;

  const negative = text.startsWith("-");
  const unsigned = text.replace(/^[+-]/, "");
  const [wholePart = "0", fractionPart = ""] = unsigned.split(".");
  const whole = BigInt(wholePart === "" ? "0" : wholePart.replace(/[^0-9]/g, "") || "0");

  // Take the first two fraction digits (kobo), round up on the third.
  const padded = (fractionPart.replace(/[^0-9]/g, "") + "000").slice(0, 3);
  let minor = whole * MINOR_PER_MAJOR + BigInt(padded.slice(0, 2));
  if (Number(padded[2]) >= 5) minor += 1n;

  const result = Number(minor);
  return negative ? -result : result;
}

/** Convert integer kobo back to a canonical naira decimal string ("123.45"). */
export function fromMinorUnits(minorUnits) {
  const value = BigInt(Math.trunc(Number(minorUnits) || 0));
  const negative = value < 0n;
  const abs = negative ? -value : value;
  const whole = abs / MINOR_PER_MAJOR;
  const fraction = String(abs % MINOR_PER_MAJOR).padStart(2, "0");
  return `${negative ? "-" : ""}${whole.toString()}.${fraction}`;
}

/**
 * Commission on an eligible amount, expressed in basis points (1% = 100 bps).
 * Commission base is the eligible item amount only (excludes delivery/tax) —
 * see commissions.mjs for the accounting rule. Integer arithmetic throughout.
 */
export function computeCommission(eligibleMinorUnits, rateBps) {
  const eligible = BigInt(Math.trunc(Number(eligibleMinorUnits) || 0));
  const bps = BigInt(Math.trunc(Number(rateBps) || 0));
  if (eligible <= 0n || bps <= 0n) {
    return { commissionMinor: 0, entitlementMinor: Number(eligible) };
  }
  // Round half-up: (eligible * bps + 5000) / 10000
  const commission = (eligible * bps + 5000n) / 10000n;
  return {
    commissionMinor: Number(commission),
    entitlementMinor: Number(eligible - commission),
  };
}
