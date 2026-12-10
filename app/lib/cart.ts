"use client";

export interface CartLine {
  id: string;
  qty: number;
}

// Same storage key/shape as the legacy storefront so existing carts survive
// the Next.js migration untouched (directive: do not discard the cart).
export const CART_KEY = "adom.cart.v2";
export const CART_EVENT = "adom:cart-changed";

export function readCart(): CartLine[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((line) => line && typeof line.id === "string" && line.id.length > 0)
      .map((line) => ({
        id: line.id as string,
        qty: Math.min(20, Math.max(1, Math.floor(Number(line.qty) || 1))),
      }));
  } catch {
    return [];
  }
}

export function writeCart(lines: CartLine[]): void {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(lines));
  } catch {
    // Storage unavailable (private mode/quota): cart stays in memory only.
  }
  window.dispatchEvent(new Event(CART_EVENT));
}

export function addToCart(id: string, qty = 1): CartLine[] {
  const lines = readCart();
  const existing = lines.find((line) => line.id === id);
  if (existing) existing.qty = Math.min(20, existing.qty + qty);
  else lines.push({ id, qty: Math.min(20, Math.max(1, qty)) });
  writeCart(lines);
  return lines;
}

/** Best-effort server cart sync for signed-in users (local cart remains the
 *  source of truth; the server validates availability/stock at checkout). */
export async function syncCartToServer(lines: CartLine[]): Promise<void> {
  try {
    await fetch("/api/cart", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        items: lines.map((line) => ({ productId: line.id, quantity: line.qty })),
      }),
      credentials: "same-origin",
    });
  } catch {
    // Offline/unauthenticated: keep the local cart authoritative.
  }
}
