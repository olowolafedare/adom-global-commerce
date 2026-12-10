"use client";

import { useState } from "react";

import { addToCart, syncCartToServer } from "../lib/cart";

export function AddToCartButton({
  productId,
  disabled = false,
  label = "Add to cart",
}: {
  productId: string;
  disabled?: boolean;
  label?: string;
}) {
  const [added, setAdded] = useState(false);
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        const lines = addToCart(productId, 1);
        void syncCartToServer(lines);
        setAdded(true);
        window.setTimeout(() => setAdded(false), 1600);
      }}
      className="inline-flex items-center justify-center rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300"
    >
      {added ? "Added ✓" : label}
    </button>
  );
}
