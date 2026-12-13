"use client";

import { useState, FormEvent } from "react";
import { CreditCard } from "lucide-react";

interface CheckoutFormProps {
  cart: { id: string; name: string; price: number; qty: number }[];
  subtotal: number;
  estimatedDelivery: number;
  total: number;
}

export function CheckoutForm({ cart, subtotal, estimatedDelivery, total }: CheckoutFormProps) {
  const [paymentMethod, setPaymentMethod] = useState("paystack");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const items = cart.map((item) => ({
      productId: item.id,
      quantity: item.qty,
    }));

    formData.append("items", JSON.stringify(items));

    const response = await fetch("/api/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        items,
        address: formData.get("address"),
        city: formData.get("city"),
        phone: formData.get("phone"),
      }),
      credentials: "same-origin",
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: "Checkout failed" }));
      alert(error.error || "Checkout failed");
      return;
    }

    const data = await response.json();
    if (data.order?.id) {
      window.location.href = `/account/orders/${data.order.id}`;
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">Delivery address</h2>
        <p className="mt-2 text-sm text-slate-500">Select or enter your delivery address.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="recipient" className="block text-sm font-medium text-slate-700">Recipient name</label>
            <input id="recipient" name="recipient" type="text" required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-slate-700">Phone number</label>
            <input id="phone" name="phone" type="tel" required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="address" className="block text-sm font-medium text-slate-700">Street address</label>
            <input id="address" name="address" type="text" required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="city" className="block text-sm font-medium text-slate-700">City</label>
            <input id="city" name="city" type="text" required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="region" className="block text-sm font-medium text-slate-700">State/Region</label>
            <input id="region" name="region" type="text" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">Payment</h2>
        <p className="mt-2 text-sm text-slate-500">Adom collects payment centrally. You&apos;ll be redirected to the payment provider.</p>
        <div className="mt-4 space-y-3">
          <label className="flex items-center gap-3 rounded-lg border border-slate-300 p-4 cursor-pointer hover:bg-slate-50">
            <input type="radio" name="payment" value="paystack" checked={paymentMethod === "paystack"} onChange={() => setPaymentMethod("paystack")} className="h-4 w-4 text-emerald-700" />
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                <CreditCard className="size-5 text-emerald-700" aria-hidden="true" />
              </div>
              <div>
                <p className="font-medium text-slate-900">Paystack</p>
                <p className="text-sm text-slate-500">Card, bank transfer, USSD</p>
              </div>
            </div>
          </label>
          <label className="flex items-center gap-3 rounded-lg border border-slate-300 p-4 cursor-pointer hover:bg-slate-50">
            <input type="radio" name="payment" value="flutterwave" checked={paymentMethod === "flutterwave"} onChange={() => setPaymentMethod("flutterwave")} className="h-4 w-4 text-emerald-700" />
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                <CreditCard className="size-5 text-emerald-700" aria-hidden="true" />
              </div>
              <div>
                <p className="font-medium text-slate-900">Flutterwave</p>
                <p className="text-sm text-slate-500">Card, bank transfer, mobile money</p>
              </div>
            </div>
          </label>
          <p className="text-xs text-slate-500">Payment provider integration is pending configuration. In production, you will be redirected to complete payment.</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">Order summary</h2>
        <dl className="mt-4 space-y-2 text-sm">
          {cart.map((item) => (
            <div key={item.id} className="flex justify-between">
              <dt className="text-slate-500">{item.name} × {item.qty}</dt>
              <dd className="font-medium">{new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(item.price * item.qty)}</dd>
            </div>
          ))}
          <hr className="border-slate-200" />
          <div className="flex justify-between">
            <dt className="text-slate-500">Subtotal</dt>
            <dd className="font-medium">{new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Delivery</dt>
            <dd className="font-medium">{estimatedDelivery === 0 ? "Free" : new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(estimatedDelivery)}</dd>
          </div>
          <div className="flex justify-between text-lg font-bold border-t border-slate-200 pt-2">
            <dt>Total</dt>
            <dd>{new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(total)}</dd>
          </div>
        </dl>
      </div>
    </form>
  );
}