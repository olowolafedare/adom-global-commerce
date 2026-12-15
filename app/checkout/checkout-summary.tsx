"use client";

import { Shield, Truck, UserCheck } from "lucide-react";

interface CheckoutSummaryProps {
  cart: { id: string; name: string; price: number; qty: number }[];
  subtotal: number;
  estimatedDelivery: number;
  total: number;
}

export function CheckoutSummary({ cart, subtotal, estimatedDelivery, total }: CheckoutSummaryProps) {
  const formatPrice = (value: number) => {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(value);
  };

  return (
    <div className="rounded-xl border border-[#DCE4D9] bg-white p-6 sticky top-24">
      <h2 className="text-lg font-semibold text-[#183B27]">What happens next?</h2>
      <ol className="mt-4 space-y-3 text-sm">
        <li className="flex gap-3">
          <span className="flex-shrink-0 size-6 rounded-full bg-emerald-700 flex items-center justify-center text-xs font-bold text-white">1</span>
          <span className="pt-1">Enter delivery details and choose payment</span>
        </li>
        <li className="flex gap-3">
          <span className="flex-shrink-0 size-6 rounded-full bg-emerald-700 flex items-center justify-center text-xs font-bold text-white">2</span>
          <span className="pt-1">Complete payment on the provider&apos;s secure page</span>
        </li>
        <li className="flex gap-3">
          <span className="flex-shrink-0 size-6 rounded-full bg-emerald-700 flex items-center justify-center text-xs font-bold text-white">3</span>
          <span className="pt-1">Adom confirms payment and creates your order</span>
        </li>
        <li className="flex gap-3">
          <span className="flex-shrink-0 size-6 rounded-full bg-emerald-700 flex items-center justify-center text-xs font-bold text-white">4</span>
          <span className="pt-1">Each seller prepares and ships their items</span>
        </li>
        <li className="flex gap-3">
          <span className="flex-shrink-0 size-6 rounded-full bg-emerald-700 flex items-center justify-center text-xs font-bold text-white">5</span>
          <span className="pt-1">Confirm delivery to release seller earnings</span>
        </li>
      </ol>

      <div className="mt-6 rounded-xl border-t border-[#DCE4D9] pt-6">
        <h3 className="font-semibold text-[#183B27]">Your protections</h3>
        <ul className="mt-3 space-y-2 text-sm text-slate-600">
          <li className="flex gap-2"><Shield className="size-4 text-emerald-700 flex-shrink-0" /> Secure central payment</li>
          <li className="flex gap-2"><Truck className="size-4 text-emerald-700 flex-shrink-0" /> Seller-managed delivery</li>
          <li className="flex gap-2"><UserCheck className="size-4 text-emerald-700 flex-shrink-0" /> You confirm before sellers are paid</li>
        </ul>
      </div>

      <div className="mt-6 rounded-xl border border-[#DCE4D9] bg-white p-4">
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-[#6A7D70]">Subtotal</dt>
            <dd className="font-medium">{formatPrice(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#6A7D70]">Delivery</dt>
            <dd className="font-medium">{estimatedDelivery === 0 ? "Free" : formatPrice(estimatedDelivery)}</dd>
          </div>
          <div className="flex justify-between text-lg font-bold border-t border-[#DCE4D9] pt-2">
            <dt>Total</dt>
            <dd>{formatPrice(total)}</dd>
          </div>
        </dl>
        <form action="/api/orders" method="POST" className="mt-6">
          <input type="hidden" name="items" id="checkout-items" value="" />
          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-700 py-3 text-base font-bold text-white hover:bg-emerald-800"
          >
            Place order &amp; pay {formatPrice(total)}
          </button>
        </form>
      </div>
    </div>
  );
}

function formatPrice(value: number): string {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(value);
}