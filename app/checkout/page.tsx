"use client";

import { useEffect, useState } from "react";

import { readCart } from "@/lib/cart";
import { CheckoutForm } from "./checkout-form";
import { CheckoutSummary } from "./checkout-summary";

interface ApiProduct {
  id: string;
  name: string;
  price: number;
  seller: string | null;
}

interface CheckoutLine {
  id: string;
  qty: number;
  name: string;
  price: number;
  seller: string;
}

export default function CheckoutPage() {
  const [lines, setLines] = useState<CheckoutLine[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const cart = readCart();
      if (!cart.length) {
        if (!cancelled) setLines([]);
        return;
      }
      const enriched = await Promise.all(
        cart.map(async (line) => {
          let product: ApiProduct | null = null;
          try {
            const res = await fetch(`/api/products/${encodeURIComponent(line.id)}`, {
              credentials: "same-origin",
            });
            if (res.ok) product = (await res.json()) as ApiProduct;
          } catch {
            product = null;
          }
          return {
            id: line.id,
            qty: line.qty,
            name: product?.name ?? `Product ${line.id}`,
            price: product?.price ?? 0,
            seller: product?.seller ?? "Unknown seller",
          } satisfies CheckoutLine;
        }),
      );
      if (!cancelled) setLines(enriched);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (lines === null) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <div className="text-center px-4">
          <p className="text-[#6A7D70]">Loading checkout…</p>
        </div>
      </main>
    );
  }

  if (!lines.length) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <div className="text-center px-4">
          <p className="text-[#6A7D70]">Your cart is empty.</p>
          <a href="/cart" className="mt-4 inline-block text-emerald-700 underline">Back to cart</a>
        </div>
      </main>
    );
  }

  const subtotal = lines.reduce((sum, l) => sum + l.qty * l.price, 0);
  const estimatedDelivery = subtotal >= 150000 ? 0 : 3500;
  const total = subtotal + estimatedDelivery;

  return (
    <main className="flex-1">
      <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-[#183B27]">Checkout</h1>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <section className="lg:col-span-2 space-y-6">
            <CheckoutForm cart={lines} subtotal={subtotal} estimatedDelivery={estimatedDelivery} total={total} />
          </section>

          <aside className="space-y-4">
            <CheckoutSummary cart={lines} subtotal={subtotal} estimatedDelivery={estimatedDelivery} total={total} />
          </aside>
        </div>
      </div>
    </main>
  );
}
