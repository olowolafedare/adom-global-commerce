import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useAdom } from "@/context/adom";
import { api } from "@/lib/api";
import { formatNaira } from "@/lib/catalog";

export default function CartPage() {
  const { user, addToCart, cartLines, cartCount, subtotal, deliveryFee, total } = useAdom();
  const navigate = useNavigate();
  const [serverCartItems, setServerCartItems] = useState<{
    productId: string;
    quantity: number;
    name: string;
    priceKobo: number;
  }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .cart()
      .then((result) => {
        const items = result.items.map((item) => ({
          productId: item.id,
          quantity: item.qty,
          name: item.name ?? "Product",
          priceKobo: item.priceKobo ?? 0,
        }));
        setServerCartItems(items);
        setError(null);
      })
      .catch(() => {
        // Server cart unavailable; local cart remains usable
      })
      .finally(() => setLoading(false));
  }, [user]);

  const handleContinueShopping = () => {
    navigate("/");
  };

  const handleCheckout = () => {
    if (!user) {
      navigate("/account?next=/checkout");
      return;
    }
    navigate("/checkout");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <header className="border-b border-[#047857]/10 bg-white">
        <div className="mx-auto max-w-[1240px] px-6 sm:px-10">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-3">
              <h1 className="font-display text-xl font-medium tracking-[-0.02em]">
                Your Cart
              </h1>
            </div>
            <button
              type="button"
              onClick={handleContinueShopping}
              className="flex h-10 items-center gap-2 rounded-full border border-[#047857]/12 px-4 text-[14px] font-semibold text-[#047857] transition hover:bg-[#047857]/6"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1240px] px-6 sm:px-10 py-10">
        {cartCount === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="grid size-16 place-items-center rounded-full border border-dashed border-[#047857]/25 text-slate-400">
              <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M2 11c0-1.1.9-2 2-2h5.5L5 12l2.5 3L2 19v-5zM7 19L5 17l2-2V7H5v2H3V5h5v2H3v10h2z" />
                <circle cx="19" cy="16" r="2" />
                <circle cx="19" cy="12" r="2" />
              </svg>
            </div>
            <h3 className="mt-4 font-medium text-[#0F172A]">Your cart is empty</h3>
            <p className="mt-1 text-sm text-slate-600">
              Browse products and add items to your pack.
            </p>
            <button
              type="button"
              onClick={handleContinueShopping}
              className="mt-5 flex h-10 items-center justify-center gap-2 rounded-full bg-[#047857] px-5 text-[14px] font-semibold text-[#F8FAFC] transition hover:bg-[#065F46]"
            >
              Continue Shopping
            </button>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-4 lg:gap-8">
            <div className="col-span-full lg:col-span-3">
              <div className="space-y-3">
                {serverCartItems.length > 0 ? (
                  serverCartItems.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-center justify-between gap-4 rounded-xl border border-[#047857]/10 bg-white p-3"
                    >
                      <div className="flex-1">
                        <p className="font-medium text-sm text-[#0F172A]">
                          {item.name}
                        </p>
                        <p className="text-sm text-slate-600">
                          {formatNaira(item.priceKobo / 100)} each
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-sm text-[#0F172A]">
                          {formatNaira((item.priceKobo * item.quantity) / 100)}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  cartLines.map((line) => (
                    <div
                      key={line.product.id}
                      className="flex items-center justify-between gap-4 rounded-xl border border-[#047857]/10 bg-white p-3"
                    >
                      <div className="flex-1">
                        <p className="font-medium text-sm text-[#0F172A]">
                          {line.product.name}
                        </p>
                        <p className="text-sm text-slate-600">
                          {formatNaira(line.product.price)} each
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-sm text-[#0F172A]">
                          {formatNaira(line.product.price * line.qty)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="col-span-full lg:col-span-1">
              <div className="rounded-3xl border border-[#047857]/10 bg-white p-6 sm:p-8 shadow-sm">
                <h2 className="mb-4 font-display text-lg font-medium tracking-[-0.02em] sm:text-xl">
                  Summary
                </h2>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Subtotal</span>
                    <span className="font-medium text-[#0F172A]">{formatNaira(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Delivery</span>
                    <span className="font-medium text-[#0F172A]">
                      {deliveryFee === 0 ? "FREE" : formatNaira(deliveryFee)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t pt-3 text-sm">
                    <span className="font-medium text-[#0F172A]">Total</span>
                    <span className="font-bold text-[#047857]">{formatNaira(total)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCheckout}
                  className="mt-6 flex w-full h-12 items-center justify-center rounded-full bg-[#047857] px-5 text-[15px] font-semibold text-[#F8FAFC] transition hover:bg-[#065F46] disabled:opacity-60"
                  disabled={cartCount === 0}
                >
                  {user ? "Checkout" : "Sign in to checkout"}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
