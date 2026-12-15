"use client";

import { useEffect, useState } from "react";

import { readCart } from "@/lib/cart";
import { CartContent } from "./cart-content";

interface ApiProduct {
  id: string;
  name: string;
  price: number;
  seller: string | null;
  stock: number;
  image: string | null;
}

interface EnrichedLine {
  id: string;
  qty: number;
  name: string;
  price: number;
  seller: string;
  stock: number;
  image: string | null;
}

export default function CartPage() {
  const [lines, setLines] = useState<EnrichedLine[] | null>(null);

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
            stock: product?.stock ?? 0,
            image: product?.image ?? null,
          } satisfies EnrichedLine;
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
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <p className="text-slate-500">Loading your cart…</p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1">
      <CartContent cart={lines} />
    </main>
  );
}
