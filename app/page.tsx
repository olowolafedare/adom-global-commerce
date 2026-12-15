import Link from "next/link";
import {
  ArrowRight,
  Car,
  Grid2X2,
  Search,
  ShieldCheck,
  Shirt,
  ShoppingBasket,
  Smartphone,
  Sofa,
  Sparkles,
  Truck,
  Utensils,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import { currentUser } from "./lib/auth";
import { listCategories, listPublicProducts, searchProducts, type Product } from "./lib/catalog";
import { query } from "./lib/db";
import { ProductCard } from "./components/ProductCard";
import { Reveal } from "./components/primitives";
import { SiteHeader } from "./components/SiteHeader";

export const dynamic = "force-dynamic";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  electronics: Smartphone,
  phones: Smartphone,
  "phones-electronics": Smartphone,
  smartphones: Smartphone,
  fashion: Shirt,
  home: Sofa,
  "home-living": Sofa,
  food: Utensils,
  groceries: ShoppingBasket,
  supermarket: ShoppingBasket,
  beauty: Sparkles,
  vehicles: Car,
  cars: Car,
  services: Wrench,
};

export default async function HomePage() {
  const user = await currentUser().catch(() => null);
  const [pool, categories, latestRes, popularRes] = await Promise.all([
    listPublicProducts(48).catch(() => []),
    listCategories().catch(() => []),
    searchProducts({ limit: 24 }).catch(() => ({ products: [] as Product[], total: 0 })),
    searchProducts({ sort: "rating", limit: 24 }).catch(() => ({ products: [] as Product[], total: 0 })),
  ]);
  const isSeller = user
    ? await query(`select 1 as one from seller_members where user_id = $1 and is_active = true limit 1`, [user.id])
        .then((r) => r.length > 0)
        .catch(() => false)
    : false;

  const shown = new Set<string>();
  const take = (list: Product[], n: number) => {
    const out: Product[] = [];
    for (const p of list) {
      if (out.length >= n) break;
      if (shown.has(p.id)) continue;
      shown.add(p.id);
      out.push(p);
    }
    return out;
  };

  const flashDeals = take(pool.filter((p) => p.oldPrice != null && p.oldPrice > p.price), 8);
  const featured = take(pool, 12);
  const latest = take(latestRes.products, 8);
  const popular = take(popularRes.products.filter((p) => p.rating > 0), 8);

  const byCategory = new Map<string, Product[]>();
  for (const product of pool) {
    if (shown.has(product.id)) continue;
    const list = byCategory.get(product.category) ?? [];
    if (list.length < 8) list.push(product);
    byCategory.set(product.category, list);
  }

  const section = (
    title: string,
    eyebrow: string,
    href: string,
    linkLabel: string,
    items: Product[],
    aria: string,
  ) =>
    items.length ? (
      <section key={title} className="mt-10" aria-label={aria}>
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#64816D]">{eyebrow}</p>
            <h2 className="mt-0.5 text-lg font-bold text-[#183B27] sm:text-xl">{title}</h2>
          </div>
          <Link href={href} className="text-xs font-semibold text-[#065F46] hover:underline">
            {linkLabel}
          </Link>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((product, index) => (
            <ProductCard key={product.id} product={product} index={index} />
          ))}
        </div>
      </section>
    ) : null;

  const allShownCount = shown.size;

  return (
    <>
      <SiteHeader
        user={user ? { id: user.id, name: user.name, email: user.email, role: user.role } : null}
        isSeller={isSeller}
        categories={categories}
      />
      <div className="mx-auto max-w-[1240px] px-4 pb-24 sm:px-8 sm:pb-12">
      <section className="adom-canvas relative mt-4 overflow-hidden rounded-3xl bg-[#050706] text-white">
        <div className="adom-topo absolute inset-0" aria-hidden="true" />
        <div className="relative px-5 py-10 sm:px-10 sm:py-14">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-emerald-300">
            Nigeria&apos;s growing marketplace
          </p>
          <h1 className="mt-3 max-w-2xl font-display text-[clamp(1.9rem,5vw,3.2rem)] font-bold leading-[1.05] tracking-[-0.02em]">
            Shop from independent sellers, checkout once, securely.
          </h1>
          <p className="mt-3 max-w-xl text-[15px] text-white/60">
            Products from many approved sellers in one cart. Adom collects your payment
            centrally; each seller delivers their own items and you confirm delivery.
          </p>

          <form
            action="/search"
            method="get"
            role="search"
            className="mt-6 flex max-w-xl items-center gap-2 rounded-full border border-white/10 bg-[#151917] p-1.5 pl-4"
          >
            <Search className="size-4 shrink-0 text-white/45" aria-hidden="true" />
            <input
              name="q"
              type="search"
              aria-label="Search products"
              placeholder="Search phones, cars, fashion and more"
              className="h-10 min-w-0 flex-1 bg-transparent text-[13px] text-white outline-none placeholder:text-white/40"
            />
            <button
              type="submit"
              aria-label="Search"
              className="grid size-9 shrink-0 place-items-center rounded-full bg-[#EAF2E8]0 text-[#041008] transition hover:bg-emerald-400"
            >
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </form>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/search"
              className="inline-flex items-center gap-2 rounded-full bg-[#047857] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#065F46]"
            >
              Browse products
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/seller/register"
              className="inline-flex items-center rounded-full border border-white/25 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10"
            >
              Sell on Adom
            </Link>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4 text-[11px] text-white/45">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-emerald-400" aria-hidden="true" /> Shop confidently
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck className="size-3.5 text-emerald-400" aria-hidden="true" /> Seller-managed delivery
            </span>
          </div>
        </div>
      </section>

      <Reveal className="mt-5">
        <section className="adom-canvas relative overflow-hidden rounded-2xl border border-[#D8C7A4] bg-[#F1E7D5] shadow-sm">
          <div className="adom-topo absolute inset-0 opacity-60" aria-hidden="true" />
          <div className="relative flex min-h-[148px] items-center px-5 py-5 sm:min-h-[180px] sm:px-10">
            <div className="max-w-[80%] sm:max-w-[48%]">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#356344]">Adom Aura</p>
              <h2 className="mt-1 font-display text-[clamp(1.5rem,4vw,2.4rem)] font-bold leading-[1.02] text-[#173B27]">
                Wedding Collection
              </h2>
              <p className="mt-2 hidden text-sm text-[#425747] sm:block">
                Discover wedding fashion from Adom sellers.
              </p>
              <Link
                href="/category/fashion"
                className="mt-3 inline-flex h-9 items-center gap-2 rounded-full bg-[#047857] px-4 text-xs font-bold text-white transition hover:bg-[#065F46]"
              >
                Explore Aura <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </Reveal>

      {categories.length ? (
        <section id="categories" className="mt-8 scroll-mt-24" aria-label="Categories">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#183B27] sm:text-lg">Shop by category</h2>
            <Link href="/search" className="text-xs font-semibold text-[#065F46] hover:underline">
              View all
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-5">
            {categories.map((category) => {
              const Icon = CATEGORY_ICONS[category.slug] ?? Grid2X2;
              return (
                <Link
                  key={category.slug}
                  href={`/category/${category.slug}`}
                  className="flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-xl border border-[#E5E9DF] bg-white px-2 py-3 text-center shadow-sm transition hover:border-[#065F46]/40 hover:shadow-md sm:min-h-[112px]"
                >
                  <span className="grid size-9 place-items-center rounded-lg bg-[#EAF2E8] text-[#047857]">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-semibold leading-tight text-[#173B27] sm:text-sm">
                    {category.name}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {section("Flash deals", "Real discounts from sellers", "/search?sort=low", "View deals", flashDeals, "Flash deals")}
      {section("Featured products", "Adom marketplace", "/search", "View all", featured, "Featured products")}
      {section("Latest listings", "Newest approved", "/search?sort=newest", "View all", latest, "Latest listings")}
      {section("Popular right now", "Top rated by shoppers", "/search?sort=rating", "View all", popular, "Popular products")}

      {!allShownCount ? (
        <p className="mt-10 rounded-2xl border border-dashed border-[#CBD8CB] bg-white px-6 py-10 text-center text-[#6A7D70]">
          New approved products from our sellers will appear here soon.
        </p>
      ) : null}

      {[...byCategory.entries()]
        .filter(([, list]) => list.length > 0)
        .slice(0, 3)
        .map(([slug, list]) => (
          <section key={slug} className="mt-10" aria-label={`${slug} products`}>
            <div className="flex items-end justify-between gap-2">
              <h2 className="text-lg font-bold capitalize text-[#183B27] sm:text-xl">{slug}</h2>
              <Link
                href={`/category/${slug}`}
                className="text-xs font-semibold text-[#065F46] hover:underline"
              >
                Shop {slug}
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {list.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))}
            </div>
          </section>
        ))}

      <Reveal className="mt-12">
        <section className="adom-canvas relative mb-12 overflow-hidden rounded-3xl bg-[#065F46] px-6 py-8 text-white sm:px-10">
          <div className="adom-topo absolute inset-0" aria-hidden="true" />
          <div className="relative">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-emerald-200">
              For sellers
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold sm:text-3xl">Are you a seller?</h2>
            <p className="mt-2 max-w-2xl text-emerald-50/85">
              Individuals and registered businesses can open a seller account instantly with
              their Adom login. List products, get admin approval, sell, and get paid after
              confirmed delivery.
            </p>
            <Link
              href="/seller/register"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-[#065F46] transition hover:bg-[#EAF2E8]"
            >
              Register as a seller
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </Reveal>
      </div>
    </>
  );
}
