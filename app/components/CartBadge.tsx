"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";

import { CART_EVENT, readCart } from "../lib/cart";

export function CartBadge() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const update = () => setCount(readCart().reduce((sum, l) => sum + l.qty, 0));
    update();
    window.addEventListener(CART_EVENT, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(CART_EVENT, update);
      window.removeEventListener("storage", update);
    };
  }, []);
  return (
    <Link
      href="/cart"
      className="relative inline-flex items-center gap-2 rounded-full border border-[#DCE4D9] bg-white px-3.5 py-2 text-sm font-semibold text-[#183B27] transition hover:border-[#065F46]/40 hover:bg-[#EAF2E8]"
      aria-label={`Cart, ${count} items`}
    >
      <ShoppingCart className="size-5" aria-hidden="true" />
      <span className="hidden sm:inline">Cart</span>
      {count > 0 ? (
        <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-emerald-700 px-1 text-[11px] font-bold text-white">
          {count}
        </span>
      ) : null}
    </Link>
  );
}
