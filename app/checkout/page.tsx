import { formatPrice } from "@/lib/catalog";
import { readCart } from "@/lib/cart";
import { getCartProducts } from "@/lib/cart-products";
import { CheckoutForm } from "./checkout-form";
import { CheckoutSummary } from "./checkout-summary";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const cart = readCart();

  if (!cart.length) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <div className="text-center px-4">
          <p className="text-slate-500">Your cart is empty.</p>
          <a href="/cart" className="mt-4 inline-block text-emerald-700 underline">Back to cart</a>
        </div>
      </main>
    );
  }

  const productIds = cart.map((l) => l.id);
  const products = await getCartProducts(productIds);
  const productMap = new Map(products.map((p) => [p.id, p]));

  const lines = cart.map((l) => {
    const product = productMap.get(l.id);
    return {
      id: l.id,
      qty: l.qty,
      name: product?.name ?? `Product ${l.id}`,
      price: product?.price ?? 0,
      seller: product?.seller ?? "Unknown seller",
    };
  });

  const subtotal = lines.reduce((sum, l) => sum + l.qty * l.price, 0);
  const estimatedDelivery = subtotal >= 150000 ? 0 : 3500;
  const total = subtotal + estimatedDelivery;

  return (
    <main className="flex-1">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900">Checkout</h1>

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