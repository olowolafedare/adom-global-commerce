import { formatPrice } from "@/lib/catalog";
import { readCart } from "@/lib/cart";
import { getCartProducts } from "@/lib/cart-products";
import { CartContent } from "./cart-content";

export const dynamic = "force-dynamic";

export default async function CartPage() {
  const cart = readCart();

  if (!cart.length) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <p className="text-slate-500">Your cart is empty.</p>
          <a href="/search" className="mt-4 inline-block rounded-xl bg-emerald-700 px-6 py-3 text-base font-bold text-white hover:bg-emerald-800">
            Start shopping
          </a>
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
      stock: product?.stock ?? 0,
      image: product?.image ?? null,
    };
  });

  const subtotal = lines.reduce((sum, l) => sum + l.qty * l.price, 0);
  const estimatedDelivery = subtotal >= 150000 ? 0 : 3500;
  const total = subtotal + estimatedDelivery;

  return (
    <main className="flex-1">
      <CartContent cart={lines} subtotal={subtotal} estimatedDelivery={estimatedDelivery} total={total} />
    </main>
  );
}