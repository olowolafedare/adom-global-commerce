import { useEffect, useMemo, useState } from "react";
import { Toaster } from "sonner";
import {
  ArrowRight,
  ArrowUpRight,
  Bike,
  Car,
  Check,
  ChevronRight,
  LayoutGrid,
  MapPin,
  Package,
  Search,
  ShieldCheck,
  Shirt,
  ShoppingBasket,
  Smartphone,
  Sofa,
  Sparkles,
  Store,
  Timer,
  Truck,
  Wrench,
  X,
} from "lucide-react";

import { AdomProvider, useAdom } from "@/context/adom";
import { api, type ApiCategory } from "@/lib/api";
import {
  CATEGORY_LIST,
  FREE_DELIVERY_FROM,
  PRODUCT_CATALOGUE,
  SELLER_NAMES,
  formatNaira,
  type Product,
} from "@/lib/catalog";
import { AuthDialog } from "@/components/adom/AuthDialog";
import { CartDrawer } from "@/components/adom/CartDrawer";
import { Hero } from "@/components/adom/Hero";
import { HowItWorks } from "@/components/adom/HowItWorks";
import { ProductCard } from "@/components/adom/ProductCard";
import { ProductArt } from "@/components/adom/ProductArt";
import { SiteHeader } from "@/components/adom/SiteHeader";
import {
  AdomMark,
  Counter,
  Eyebrow,
  GoogleMark,
  Marquee,
  Reveal,
} from "@/components/adom/primitives";
import { cn } from "@/lib/utils";

const CATEGORY_ICONS: Record<string, typeof Store> = {
  all: LayoutGrid,
  electronics: Smartphone,
  fashion: Shirt,
  home: Sofa,
  groceries: ShoppingBasket,
  beauty: Sparkles,
  services: Wrench,
  vehicles: Car,
};

const STATS: { value: number; suffix: string; label: string; decimals?: number }[] = [
  { value: 5000, suffix: "+", label: "Verified sellers" },
  { value: 32, suffix: "", label: "Cities on the map" },
  { value: 28, suffix: " min", label: "Average delivery" },
  { value: 1.2, suffix: "M", label: "Orders delivered", decimals: 1 },
];

export default function AdomPlatformLanding() {
  return (
    <AdomProvider>
      <div className="min-h-screen overflow-x-clip bg-[#F8FAFC] text-[#0F172A] antialiased">
        <SiteHeader />
        <Hero />
        <StatsBand />
        <Catalogue />
        <HowItWorks />
        <SellAndRide />
        <ClosingCta />
        <SiteFooter />
        <MobileTabBar />

        <AuthDialog />
        <CartDrawer />
        <Toaster
          position="top-center"
          closeButton
          toastOptions={{
            style: {
              background: "#047857",
              color: "#F8FAFC",
              border: "1px solid rgba(253,224,71,0.18)",
              borderRadius: "14px",
              fontSize: "13px",
            },
          }}
        />
      </div>
    </AdomProvider>
  );
}

/* ------------------------------- stats band -------------------------------- */

function StatsBand() {
  return (
    <section className="border-b border-[#047857]/10 bg-[#F8FAFC]">
      <div className="mx-auto grid max-w-[1240px] grid-cols-2 gap-y-8 px-5 py-10 sm:grid-cols-4 sm:px-8">
        {STATS.map((stat, index) => (
          <div
            key={stat.label}
            className={cn(
              "px-2 sm:px-6",
              index > 0 && "sm:border-l sm:border-[#047857]/10",
              index % 2 === 1 && "border-l border-[#047857]/10 sm:border-l",
            )}
          >
            <p className="font-display text-[clamp(1.9rem,3.2vw,2.6rem)] font-medium leading-none tracking-[-0.04em]">
              <Counter value={stat.value} suffix={stat.suffix} decimals={stat.decimals ?? 0} />
            </p>
            <p className="mt-2 text-[12px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              {stat.label}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* -------------------------------- catalogue -------------------------------- */

function Catalogue() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>(CATEGORY_LIST.filter((item) => item.id !== "all"));
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [expressOnly, setExpressOnly] = useState(false);
  const [catalogueState, setCatalogueState] = useState<"loading" | "database" | "preview" | "error">("loading");

  useEffect(() => {
    let alive = true;
    Promise.allSettled([api.products(), api.categories()]).then(([productResult, categoryResult]) => {
      if (!alive) return;
      if (categoryResult.status === "fulfilled") setCategories(categoryResult.value.categories);
      if (productResult.status === "fulfilled") {
        setProducts(productResult.value.products);
        setCatalogueState(productResult.value.source === "database" ? "database" : "preview");
      } else {
        setProducts(PRODUCT_CATALOGUE);
        setCatalogueState("error");
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const product of products) {
      map.set(product.category, (map.get(product.category) ?? 0) + 1);
    }
    return map;
  }, [products]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return products.filter((product) => {
      if (category !== "all" && product.category !== category) return false;
      if (expressOnly && !product.express) return false;
      if (!needle) return true;
      return `${product.name} ${product.seller} ${product.location} ${product.category}`
        .toLowerCase()
        .includes(needle);
    });
  }, [category, expressOnly, products, query]);

  const reset = () => {
    setCategory("all");
    setQuery("");
    setExpressOnly(false);
  };

  return (
    <section id="catalogue" className="relative bg-[#F8FAFC] py-20 sm:py-24">
      <div className="mx-auto max-w-[1240px] px-6 sm:px-10">
        <Reveal className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Eyebrow tone="light">The catalogue</Eyebrow>
            <h2 className="mt-4 max-w-[18ch] font-display text-[clamp(2.2rem,4.7vw,3.7rem)] font-normal leading-[1.02] tracking-[-0.032em]">
              Shopping that feels local.
            </h2>
          </div>
          <div className="flex items-center gap-2 text-[13px] text-slate-600">
            <span
              className={cn(
                "size-1.5 rounded-full",
                catalogueState === "database" ? "animate-pulse bg-emerald-500" : "bg-[#047857]/25",
              )}
            />
            {catalogueState === "loading" && "Loading catalogue�"}
            {catalogueState === "database" && "Live catalogue � Neon"}
            {catalogueState === "preview" && "Catalogue preview � local sample"}
            {catalogueState === "error" && "Preview � catalogue service unavailable"}
            <span className="mx-1 h-3 w-px bg-[#047857]/15" />
            {products.length} products
          </div>
        </Reveal>

        <Reveal delay={0.08} className="mt-8">
          <div className="grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(104px,1fr))]">
            {[{ id: "all", label: "All" }, ...categories].filter(
              (item) => item.id === "all" || (counts.get(item.id) ?? 0) > 0,
            ).map((item) => {
              const Icon = CATEGORY_ICONS[item.id] ?? LayoutGrid;
              const active = category === item.id;
              const count =
                item.id === "all" ? products.length : (counts.get(item.id) ?? 0);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCategory(item.id)}
                  aria-pressed={active}
                  className={cn(
                    "group flex flex-col items-start gap-2 rounded-2xl border p-3 text-left transition duration-300",
                    active
                      ? "border-[#047857] bg-[#047857] text-[#F8FAFC]"
                      : "border-[#047857]/10 bg-white/55 text-[#0F172A] hover:-translate-y-0.5 hover:border-[#047857]/30 hover:bg-white",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-8 place-items-center rounded-lg transition",
                      active ? "bg-[#FDE047] text-[#0F172A]" : "bg-[#ECFDF5] text-[#047857]",
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  <span className="text-[12.5px] font-semibold leading-tight">
                    {item.label}
                  </span>
                  <span
                    className={cn(
                      "text-[11px]",
                      active ? "text-[#F8FAFC]/70" : "text-slate-500",
                    )}
                  >
                    {count} {count === 1 ? "item" : "items"}
                  </span>
                </button>
              );
            })}
          </div>
        </Reveal>

        <Reveal delay={0.12} className="mt-6">
          <div className="flex flex-col gap-3 rounded-2xl border border-[#047857]/10 bg-white/55 p-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
              <input
                id="catalogue-search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search products, stores or cities…"
                className="h-11 w-full rounded-xl border border-transparent bg-white pl-10 pr-9 text-[15px] outline-none transition placeholder:text-slate-500 focus:border-[#047857]/25 focus:ring-4 focus:ring-[#047857]/6"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-slate-500 hover:bg-[#047857]/6 hover:text-[#0F172A]"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setExpressOnly((value) => !value)}
                aria-pressed={expressOnly}
                className={cn(
                  "flex h-11 items-center gap-2 rounded-xl border px-3.5 text-[13.5px] font-semibold transition",
                  expressOnly
                    ? "border-[#047857] bg-[#047857] text-[#FDE047]"
                    : "border-[#047857]/12 bg-white text-slate-700 hover:border-[#047857]/30",
                )}
              >
                <Truck className="size-3.5" />
                Express only
              </button>
              <span className="hidden whitespace-nowrap px-1 text-[13px] text-slate-500 sm:block">
                {filtered.length} showing
              </span>
            </div>
          </div>
        </Reveal>

        {filtered.length ? (
          <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} />
            ))}
          </div>
        ) : (
          <div className="mt-5 flex flex-col items-center justify-center rounded-[22px] border border-dashed border-[#047857]/20 bg-white/40 px-6 py-16 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-[#ECFDF5] text-[#047857]">
              <Search className="size-5" />
            </span>
            <h3 className="mt-4 font-display text-xl font-medium tracking-[-0.02em]">
              Nothing on this trail yet
            </h3>
            <p className="mt-1.5 max-w-[280px] text-[14.5px] text-slate-600">
              {catalogueState === "loading"
                ? "The catalogue is loading. Products will appear here when ready."
                : catalogueState === "database" && products.length === 0
                  ? "There are no published products yet. Please check back soon."
                  : "Try another search or clear the filters � the full catalogue is one tap away."}
            </p>
            <button
              type="button"
              onClick={reset}
              className="mt-5 flex h-10 items-center gap-2 rounded-full bg-[#047857] px-5 text-[14px] font-semibold text-[#F8FAFC]"
            >
              Reset filters
              <ArrowRight className="size-3.5" />
            </button>
          </div>
        )}

        <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-slate-500">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="size-3.5" /> Checks on every order
          </span>
          <span className="flex items-center gap-1.5">
            <Truck className="size-3.5" /> Free delivery over {formatNaira(FREE_DELIVERY_FROM)}
          </span>
          <span className="flex items-center gap-1.5">
            <Timer className="size-3.5" /> Same-day dispatch before 4pm
          </span>
        </p>
      </div>
    </section>
  );
}

/* -------------------------------- sell/ride -------------------------------- */

function SellAndRide() {
  const { user, openAuth } = useAdom();

  const sellerCta = () => {
    if (user) {
      document.getElementById("closing-cta")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    openAuth("signup");
  };

  return (
    <section id="sell" className="bg-[#F8FAFC] pb-20 sm:pb-24">
      <div className="mx-auto max-w-[1240px] px-6 sm:px-10">
        <Reveal className="max-w-2xl">
          <Eyebrow tone="light">Buy · sell · deliver</Eyebrow>
          <h2 className="mt-4 font-display text-[clamp(2.2rem,4.7vw,3.7rem)] font-normal leading-[1.02] tracking-[-0.032em]">
            Built for both sides
            <br className="hidden sm:block" /> of the <span className="text-slate-500">counter.</span>
          </h2>
        </Reveal>

        <div className="mt-10 grid gap-4 lg:grid-cols-[1.08fr_0.92fr]">
          <Reveal>
            <div className="relative flex h-full flex-col overflow-hidden rounded-[26px] bg-[#047857] p-6 text-[#F8FAFC] sm:p-9">
              <div className="adom-grain absolute inset-0" aria-hidden="true" />
              <div
                className="pointer-events-none absolute -right-24 -top-24 size-[26rem] rounded-full bg-[radial-gradient(circle,rgba(250,204,21,0.18),transparent_65%)] blur-2xl"
                aria-hidden="true"
              />
              <div className="relative">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/12 px-3 py-1 text-[11.5px] font-semibold uppercase tracking-[0.18em] text-[#F8FAFC]/75">
                  <Store className="size-3 text-[#FDE047]" />
                  For sellers
                </span>
                <h3 className="mt-5 max-w-[22ch] font-display text-[clamp(1.6rem,3vw,2.3rem)] font-normal leading-[1.06] tracking-[-0.04em]">
                  Your storefront, live before your coffee cools.
                </h3>
                <p className="mt-3 max-w-[44ch] text-[15px] leading-relaxed text-[#F8FAFC]/70">
                  List products, set prices and get paid. Adom brings the buyers, the checkout and
                  the rider — you keep the craft.
                </p>

                <ul className="mt-6 space-y-2.5">
                  {[
                    "Unlimited listings with photos and specs",
                    "Orders, stock and payouts in one dashboard",
                    "Seller protection on every disputed order",
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2.5 text-[14px] text-[#F8FAFC]/90">
                      <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-[#FDE047] text-[#0F172A]">
                        <Check className="size-2.5" strokeWidth={3} />
                      </span>
                      {line}
                    </li>
                  ))}
                </ul>

                <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={sellerCta}
                    className="group flex h-11 items-center justify-center gap-2 rounded-full bg-[#FDE047] px-5 text-[14.5px] font-bold text-[#0F172A] transition hover:bg-[#FACC15]"
                  >
                    {user ? "Seller dashboard" : "Open a store"}
                    <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </button>
                  <span className="text-[12.5px] text-[#F8FAFC]/60">
                    No setup fee · no monthly subscription
                  </span>
                </div>

                <div className="mt-8 space-y-2 rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                  {PRODUCT_CATALOGUE.slice(0, 2).map((product) => (
                    <div key={product.id} className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-2">
                      <ProductArt
                        product={product}
                        className="size-9 rounded-lg"
                        iconClassName="size-4"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium">{product.name}</p>
                        <p className="text-[11px] text-[#F8FAFC]/60">{product.seller}</p>
                      </div>
                      <span className="shrink-0 text-[13px] font-semibold text-[#FDE047]">
                        {formatNaira(product.price)}
                      </span>
                      <span className="rounded-full bg-emerald-400/12 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-300">
                        Live
                      </span>
                    </div>
                  ))}
                  <p className="px-1 pt-1 text-[11px] uppercase tracking-[0.16em] text-[#F8FAFC]/50">
                    Recently listed by sellers near you
                  </p>
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div
              id="ride"
              className="relative flex h-full flex-col overflow-hidden rounded-[26px] border border-[#047857]/10 bg-white/60 p-6 sm:p-9"
            >
              <div className="absolute inset-0 adom-topo opacity-40" aria-hidden="true" />
              <div className="relative flex h-full flex-col">
                <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#047857]/12 bg-white px-3 py-1 text-[11.5px] font-semibold uppercase tracking-[0.18em] text-slate-600">
                  <Bike className="size-3 text-[#047857]" />
                  For riders
                </span>
                <h3 className="mt-5 max-w-[22ch] font-display text-[clamp(1.6rem,3vw,2.3rem)] font-normal leading-[1.06] tracking-[-0.04em]">
                  Turn the route you know into income.
                </h3>
                <p className="mt-3 max-w-[40ch] text-[15px] leading-relaxed text-slate-600">
                  Accept nearby pickups, follow the in-app route and get paid the same day. Bike,
                  keke or car — if it moves, it earns.
                </p>

                <div className="mt-7 grid grid-cols-2 gap-2">
                  <div className="rounded-2xl border border-[#047857]/10 bg-white p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Average week
                    </p>
                    <p className="mt-1.5 font-display text-[24px] font-medium tracking-[-0.03em]">
                      ₦18,450
                    </p>
                    <p className="text-[12px] text-emerald-600">12 deliveries</p>
                  </div>
                  <div className="rounded-2xl border border-[#047857]/10 bg-white p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Payouts
                    </p>
                    <p className="mt-1.5 font-display text-[24px] font-medium tracking-[-0.03em]">
                      Instant
                    </p>
                    <p className="text-[12px] text-slate-500">Xedruo wallet</p>
                  </div>
                </div>

                <div className="relative mt-3 overflow-hidden rounded-2xl bg-[#047857] p-4 text-[#F8FAFC]">
                  <div className="adom-dotgrid absolute inset-0 opacity-30" aria-hidden="true" />
                  <div className="relative flex items-center justify-between">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FDE047]/80">
                        Live request
                      </p>
                      <p className="mt-1 text-[14px] font-semibold">Fresh Basket → Yaba</p>
                      <p className="mt-1 flex items-center gap-1.5 text-[11.5px] text-[#F8FAFC]/70">
                        <MapPin className="size-3" /> 2.4 km · 14 min · ₦1,250
                      </p>
                    </div>
                    <span className="grid size-9 place-items-center rounded-full bg-[#FDE047] text-[#0F172A]">
                      <ChevronRight className="size-4" />
                    </span>
                  </div>
                </div>

                <div className="mt-auto flex flex-col gap-2 pt-7 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={() => (user ? undefined : openAuth("signup"))}
                    className="group flex h-11 items-center justify-center gap-2 rounded-full bg-[#047857] px-5 text-[14.5px] font-semibold text-[#F8FAFC] transition hover:bg-[#065F46]"
                  >
                    {user ? "Rider hub" : "Become a rider"}
                    <ChevronRight className="size-4 text-[#FDE047] transition-transform group-hover:translate-x-0.5" />
                  </button>
                  <span className="text-[12.5px] text-slate-500">
                    Weekly payouts · flexible hours
                  </span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------- closing CTA ------------------------------- */

function ClosingCta() {
  const { user, openAuth } = useAdom();

  return (
    <section
      id="closing-cta"
      className="relative overflow-hidden bg-[#047857] py-20 text-center text-[#F8FAFC] sm:py-28"
    >
      <div className="adom-grain absolute inset-0" aria-hidden="true" />
      <div
        className="pointer-events-none absolute left-1/2 top-full h-[38rem] w-[80rem] -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-[radial-gradient(circle,rgba(250,204,21,0.2),transparent_65%)] blur-2xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none opacity-[0.05]"
        aria-hidden="true"
      >
        <p className="adom-outline-text whitespace-nowrap font-display text-[16vw] font-semibold leading-none tracking-[-0.06em]">
          LAGOS · NAIROBI · ACCRA
        </p>
      </div>

      <div className="relative mx-auto max-w-[720px] px-6">
        <Reveal>
          <Eyebrow className="justify-center">Get started</Eyebrow>
          <h2 className="mt-5 font-display text-[clamp(2.3rem,5.3vw,4.2rem)] font-normal leading-[1.02] tracking-[-0.035em]">
            {user ? (
              <>
                You&apos;re in.
                <br />
                <span className="text-[#FDE047]">Let&apos;s go shopping.</span>
              </>
            ) : (
              <>
                The next delivery is
                <br />
                <span className="text-[#FDE047]">already on its way.</span>
              </>
            )}
          </h2>
          <p className="mx-auto mt-5 max-w-[46ch] text-[16px] leading-relaxed text-[#F8FAFC]/70">
            {user
              ? `Signed in as ${user.email}. Your pack, orders and storefront live under this one account.`
              : "Create one Adom account for buying, selling and delivering. Google takes about four seconds."}
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() =>
                    document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" })
                  }
                  className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#FDE047] px-6 text-[15px] font-bold text-[#0F172A] transition hover:bg-[#FACC15]"
                >
                  Back to the catalogue
                  <ArrowRight className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openAuth("signup")}
                  className="flex h-12 items-center justify-center gap-2 rounded-full border border-white/15 px-6 text-[15px] font-semibold text-[#F8FAFC]/95 transition hover:bg-white/6"
                >
                  Add another account
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openAuth("signup")}
                  className="flex h-12 w-full items-center justify-center gap-3 rounded-full bg-white px-6 text-[15px] font-semibold text-[#0F172A] transition hover:bg-[#F8FAFC] active:scale-[0.99] sm:w-auto"
                >
                  <GoogleMark />
                  Continue with Google
                </button>
                <button
                  type="button"
                  onClick={() => openAuth("signup")}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-white/15 px-6 text-[15px] font-semibold text-[#F8FAFC] transition hover:bg-white/6 sm:w-auto"
                >
                  Use email instead
                  <ArrowRight className="size-4" />
                </button>
              </>
            )}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12.5px] text-[#F8FAFC]/60">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="size-3.5" /> Buyer protection
            </span>
            <span className="flex items-center gap-1.5">
              <Package className="size-3.5" /> Free returns in 7 days
            </span>
            <span className="flex items-center gap-1.5">
              <Store className="size-3.5" /> 5,000+ sellers
            </span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------------------------------- footer -------------------------------- */

const FOOTER_LINKS = [
  {
    title: "Marketplace",
    links: [
      { label: "Browse products", href: "#catalogue" },
      { label: "Express delivery", href: "#catalogue" },
      { label: "Top sellers", href: "#catalogue" },
      { label: "Your pack", href: "#catalogue" },
    ],
  },
  {
    title: "Earn with Adom",
    links: [
      { label: "Open a storefront", href: "#sell" },
      { label: "Become a rider", href: "#ride" },
      { label: "How payouts work", href: "#sell" },
      { label: "Seller protection", href: "#sell" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "How it works", href: "#how" },
      { label: "Cities we serve", href: "#how" },
      { label: "Xedruo ecosystem", href: "#how" },
      { label: "Contact support", href: "#closing-cta" },
    ],
  },
];

function SiteFooter() {
  const { setCartOpen } = useAdom();

  return (
    <footer className="relative overflow-hidden bg-[#064E3B] pb-20 pt-16 text-[#F8FAFC] md:pb-0">
      <div className="mx-auto max-w-[1240px] px-6 sm:px-10">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_2fr]">
          <div>
            <AdomMark tone="light" />
            <p className="mt-4 max-w-[34ch] text-[15px] leading-relaxed text-[#F8FAFC]/65">
              The global marketplace and local delivery network. Buy, sell and move things — one
              trail, one account.
            </p>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="mt-5 flex h-10 w-fit items-center gap-2 rounded-full border border-white/12 px-4 text-[13.5px] font-semibold text-[#F8FAFC]/90 transition hover:border-white/25 hover:text-[#F8FAFC]"
            >
              Open your pack
              <ArrowRight className="size-3.5 text-[#FDE047]" />
            </button>

            <div className="mt-6 flex flex-wrap gap-2">
              {SELLER_NAMES.slice(0, 4).map((seller) => (
                <span
                  key={seller}
                  className="rounded-full border border-white/8 px-2.5 py-1 text-[11.5px] text-[#F8FAFC]/60"
                >
                  {seller}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {FOOTER_LINKS.map((column) => (
              <div key={column.title}>
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.2em] text-[#F8FAFC]/55">
                  {column.title}
                </p>
                <ul className="mt-3.5 space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        className="text-[14px] text-[#F8FAFC]/85 transition hover:text-[#FDE047]"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 select-none border-t border-white/8 pt-6" aria-hidden="true">
          <p className="adom-outline-text font-display text-[clamp(4rem,14vw,11rem)] font-semibold leading-[0.8] tracking-[-0.06em]">
            adom.
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-4 border-t border-white/8 py-6 text-[12.5px] text-[#F8FAFC]/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Adom — a Xedruo company. Trail ready, worldwide.</p>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span>Privacy</span>
            <span>Terms</span>
            <span>Cookies</span>
            <span className="flex items-center gap-1.5 text-[#F8FAFC]/70">
              <span className="size-1.5 rounded-full bg-emerald-400" />
              All systems operational
            </span>
          </p>
        </div>
      </div>

      <Marquee
        items={["Buy", "Sell", "Deliver"]}
        duration={40}
        className="border-t border-white/8 py-3"
        itemClassName="text-[11.5px] uppercase tracking-[0.3em] text-[#F8FAFC]/20"
      />
    </footer>
  );
}

/* ------------------------------- mobile nav -------------------------------- */

function MobileTabBar() {
  const { cartCount, setCartOpen, user, openAuth } = useAdom();

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#064E3B]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      <div className="mx-auto flex h-14 max-w-md items-center justify-around px-3 text-[#F8FAFC]">
        {[
          { icon: Store, label: "Shop", action: () => scrollTo("catalogue") },
          { icon: Bike, label: "Ride", action: () => scrollTo("ride") },
          { icon: Package, label: "Pack", action: () => setCartOpen(true), badge: cartCount },
          {
            icon: Sparkles,
            label: user ? "You" : "Join",
            action: () => (user ? scrollTo("closing-cta") : openAuth("signup")),
          },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.action}
            className="relative flex min-w-[68px] flex-col items-center gap-1 rounded-xl py-1.5 text-[11.5px] font-medium text-[#F8FAFC]/85 transition active:text-[#FDE047]"
          >
            <item.icon className="size-[18px]" />
            {item.label}
            {Boolean(item.badge) && (
              <span className="absolute right-3 top-0.5 grid size-4 place-items-center rounded-full bg-[#FDE047] text-[10.5px] font-bold text-[#0F172A]">
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
