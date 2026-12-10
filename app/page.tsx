import Link from "next/link";

import { listCategories, listPublicProducts } from "./lib/catalog";
import { ProductCard } from "./components/ProductCard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [products, categories] = await Promise.all([
    listPublicProducts(24).catch(() => []),
    listCategories().catch(() => []),
  ]);

  const byCategory = new Map<string, typeof products>();
  for (const product of products) {
    const list = byCategory.get(product.category) ?? [];
    if (list.length < 8) list.push(product);
    byCategory.set(product.category, list);
  }
  const featured = products.slice(0, 12);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <section className="mt-6 overflow-hidden rounded-3xl bg-emerald-800 px-6 py-10 text-white sm:px-10">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-200">
          Nigeria&apos;s growing marketplace
        </p>
        <h1 className="mt-2 max-w-2xl text-3xl font-extrabold leading-tight sm:text-4xl">
          Shop from independent sellers, checkout once, securely.
        </h1>
        <p className="mt-3 max-w-xl text-emerald-100">
          Products from many approved sellers in one cart. Adom collects your payment
          centrally; each seller delivers their own items and you confirm delivery.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/search"
            className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-emerald-900 hover:bg-emerald-50"
          >
            Browse products
          </Link>
          <Link
            href="/sell"
            className="rounded-xl border border-emerald-300 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700"
          >
            Sell on Adom
          </Link>
        </div>
      </section>

      {categories.length ? (
        <section className="mt-8" aria-label="Categories">
          <h2 className="text-lg font-bold text-slate-900">Shop by category</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {categories.map((category) => (
              <Link
                key={category.slug}
                href={`/category/${category.slug}`}
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:border-emerald-600 hover:text-emerald-800"
              >
                {category.name}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-10" aria-label="Featured products">
        <div className="flex items-end justify-between">
          <h2 className="text-xl font-bold text-slate-900">Featured products</h2>
          <Link href="/search" className="text-sm font-semibold text-emerald-700 hover:text-emerald-900">
            View all
          </Link>
        </div>
        {featured.length ? (
          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center text-slate-500">
            New approved products from our sellers will appear here soon.
          </p>
        )}
      </section>

      {[...byCategory.entries()]
        .filter(([slug, list]) => list.length > 0 && !(featured.length > 0 && list.every((p) => featured.some((f) => f.id === p.id))))
        .slice(0, 3)
        .map(([slug, list]) => (
          <section key={slug} className="mt-10" aria-label={`${slug} products`}>
            <div className="flex items-end justify-between">
              <h2 className="text-xl font-bold capitalize text-slate-900">{slug}</h2>
              <Link
                href={`/category/${slug}`}
                className="text-sm font-semibold text-emerald-700 hover:text-emerald-900"
              >
                Shop {slug}
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
              {list.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        ))}

      <section className="mb-12 mt-12 rounded-3xl border border-emerald-200 bg-emerald-50 px-6 py-8 sm:px-10">
        <h2 className="text-xl font-bold text-emerald-900">Are you a seller?</h2>
        <p className="mt-2 max-w-2xl text-emerald-800">
          Individuals and registered businesses can open a seller account instantly with
          their Adom login. List products, get admin approval, sell, and get paid after
          confirmed delivery.
        </p>
        <Link
          href="/seller/register"
          className="mt-4 inline-block rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800"
        >
          Register as a seller
        </Link>
      </section>
    </div>
  );
}
