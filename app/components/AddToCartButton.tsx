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
      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[#DCE4D9] bg-white px-4 text-[13px] font-semibold text-[#065F46] transition hover:border-[#065F46] hover:bg-[#EAF2E8] hover:text-[#047857] active:scale-95 disabled:cursor-not-allowed disabled:border-[#DCE4D9] disabled:bg-slate-100 disabled:text-slate-400"
    >
      {added ? "Added ✓" : label}
    </button>
  );
}
