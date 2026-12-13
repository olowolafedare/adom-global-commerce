"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Trash2, Plus, Minus, ShoppingBag, Truck } from "lucide-react";

import { readCart, writeCart, CART_EVENT, syncCartToServer, type CartLine } from "@/lib/cart";
import { formatPrice } from "@/lib/catalog";

interface CartProduct {
  id: string;
  name: string;
  price: number;
  seller: string | null;
  image: string | null;
  stock: number;
}

interface CartContentProps {
  cart: (CartLine & { name: string; price: number; seller?: string; stock: number; image: string | null })[];
  subtotal: number;
  estimatedDelivery: number;
  total: number;
}

export function CartContent({ cart, subtotal, estimatedDelivery, total }: CartContentProps) {
  const [lines, setLines] = useState(cart);
  const [isServerSynced, setIsServerSynced] = useState(false);

  useEffect(() => {
    const handleChange = () => {
      const localCart = readCart();
      // Merge local cart quantities with server-enriched product data
      const merged = localCart.map((localLine) => {
        const serverLine = lines.find((l) => l.id === localLine.id);
        if (serverLine) {
          return { ...serverLine, qty: localLine.qty };
        }
        return { ...localLine, name: "", price: 0, seller: "", stock: 0, image: null };
      });
      setLines(merged);
    };
    window.addEventListener(CART_EVENT, handleChange);
    window.addEventListener("storage", handleChange);
    return () => {
      window.removeEventListener(CART_EVENT, handleChange);
      window.removeEventListener("storage", handleChange);
    };
  }, [lines]);

  useEffect(() => {
    if (!isServerSynced) {
      syncCartToServer(lines).then(() => setIsServerSynced(true));
    }
  }, [lines, isServerSynced]);

  if (!lines.length) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <ShoppingBag className="mx-auto size-16 text-slate-300" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Your cart is empty</h1>
        <p className="mt-2 text-slate-500">Looks like you haven&apos;t added anything yet.</p>
        <Link
          href="/search"
          className="mt-6 inline-block rounded-xl bg-emerald-700 px-6 py-3 text-base font-bold text-white hover:bg-emerald-800"
        >
          Start shopping
        </Link>
      </div>
    );
  }

  async function updateQty(id: string, qty: number) {
    const newQty = Math.max(1, Math.min(20, qty));
    const updated = lines.map((l) => (l.id === id ? { ...l, qty: newQty } : l));
    setLines(updated);
    writeCart(updated.map(({ id, qty }) => ({ id, qty })));
  }

  async function removeItem(id: string) {
    const updated = lines.filter((l) => l.id !== id);
    setLines(updated);
    writeCart(updated.map(({ id, qty }) => ({ id, qty })));
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-slate-900">Your Cart</h1>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <ul className="space-y-3" role="list" aria-label="Cart items">
            {lines.map((line) => (
              <li key={line.id} className="flex gap-4 rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex-shrink-0 size-20 overflow-hidden rounded-lg bg-slate-50">
                  {line.image ? (
                    <img src={line.image} alt={line.name} className="size-full object-cover" loading="lazy" />
                  ) : (
                    <div className="size-full flex items-center justify-center text-slate-400">
                      <ShoppingBag className="size-8" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <Link
                    href={`/product/${line.id}`}
                    className="font-medium text-slate-900 hover:text-emerald-700 line-clamp-1"
                  >
                    {line.name || `Product ${line.id}`}
                  </Link>
                  <p className="mt-1 text-sm text-slate-500">{line.seller || "Unknown seller"}</p>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="inline-flex items-center rounded-lg border border-slate-300">
                      <button
                        type="button"
                        onClick={() => updateQty(line.id, line.qty - 1)}
                        className="flex h-8 w-8 items-center justify-center text-slate-700 hover:bg-slate-50"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="size-4" aria-hidden="true" />
                      </button>
                      <span className="w-8 text-center font-medium text-slate-900">{line.qty}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(line.id, line.qty + 1)}
                        className="flex h-8 w-8 items-center justify-center text-slate-700 hover:bg-slate-50"
                        aria-label="Increase quantity"
                      >
                        <Plus className="size-4" aria-hidden="true" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(line.id)}
                      className="text-sm font-medium text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-slate-900">{formatPrice(line.price * line.qty)}</p>
                  <p className="text-sm text-slate-500">{formatPrice(line.price)} each</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <aside className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-slate-900">Order summary</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Subtotal</dt>
                <dd className="font-medium text-slate-900">{formatPrice(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Estimated delivery</dt>
                <dd className="font-medium text-slate-900">
                  {estimatedDelivery === 0 ? "Free" : formatPrice(estimatedDelivery)}
                </dd>
              </div>
              {subtotal < 150000 && (
                <p className="text-xs text-emerald-700">
                  Add {formatPrice(150000 - subtotal)} more for free delivery!
                </p>
              )}
              <hr className="border-slate-200" />
              <div className="flex justify-between text-lg font-bold">
                <dt>Total</dt>
                <dd>{formatPrice(total)}</dd>
              </div>
            </dl>
            <Link
              href="/checkout"
              className="mt-6 block w-full rounded-xl bg-emerald-700 py-3 text-center text-base font-bold text-white hover:bg-emerald-800"
            >
              Proceed to checkout
            </Link>
            <p className="mt-3 text-center text-xs text-slate-500">
              <Truck className="inline size-3" aria-hidden="true" />
              &nbsp;Seller-managed delivery &mdash; each seller ships their own items
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <h3 className="font-semibold text-emerald-900">Secure checkout</h3>
            <p className="mt-1 text-sm text-emerald-800">
              Adom collects your payment centrally. Sellers only receive their entitlement
              after you confirm delivery.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}