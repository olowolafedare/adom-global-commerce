import { useEffect, useMemo, useState } from "react";
import { Toaster } from "sonner";
import {
  ArrowRight,
  Car,
  LayoutGrid,
  Heart,
  MessageCircle,
  PlusSquare,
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
  UserRound,
  Wrench,
  X,
} from "lucide-react";

import { useAdom } from "@/context/adom";
import { api, type ApiCategory } from "@/lib/api";
import {
  CATEGORY_LIST,
  FREE_DELIVERY_FROM,
  PRODUCT_CATALOGUE,
  formatNaira,
  type Product,
} from "@/lib/catalog";
import { AuthDialog } from "@/components/adom/AuthDialog";
import { CartDrawer } from "@/components/adom/CartDrawer";
import { Hero } from "@/components/adom/Hero";
import { HowItWorks } from "@/components/adom/HowItWorks";
import { ProductCard } from "@/components/adom/ProductCard";
import { SiteHeader } from "@/components/adom/SiteHeader";
import {
  AdomMark,
  Eyebrow,
  GoogleMark,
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

export default function AdomPlatformLanding() {
  return (
    <div className="min-h-screen overflow-x-clip bg-[#050706] pb-24 text-white antialiased">
      <SiteHeader />
      <Hero />
      <Catalogue />
      <HowItWorks />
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

  const displayCategories = useMemo(() => {
    const merged = new Map(
      CATEGORY_LIST.filter((item) => item.id !== "all").map((item) => [item.id, item]),
    );
    for (const item of categories) {
      if (item.id !== "all" && !merged.has(item.id)) merged.set(item.id, item);
    }
    return [{ id: "all", label: "All" }, ...merged.values()];
  }, [categories]);

  const weddingProducts = useMemo(
    () => products.filter((product) =>
      product.category === "fashion" &&
      /wedding|bridal|bride|gown|dress|suit|tuxedo|aso.?ebi|veil/i.test(
        `${product.name} ${product.blurb} ${product.specs.join(" ")}`,
      ),
    ),
    [products],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return products.filter((product) => {
      if (category !== "all" && product.category !== category) return false;
      if (expressOnly && !product.express) return false;
      if (!needle) return true;
      return `${product.name} ${product.seller} ${product.location} ${product.category} ${product.blurb} ${product.specs.join(" ")}`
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
    <section id="catalogue" className="relative bg-[#050706] pb-10 pt-5 sm:pb-16 sm:pt-8">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-8">
        <Reveal className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Eyebrow tone="light">Browse categories</Eyebrow>
            <h2 className="mt-1 max-w-[18ch] font-display text-[clamp(1.7rem,4vw,2.8rem)] font-semibold leading-tight tracking-[-0.02em] text-white">
              Shop the marketplace
            </h2>
          </div>
          <div className="flex items-center gap-2 text-[12px] text-white/60">
            <span
              className={cn(
                "size-1.5 rounded-full",
                catalogueState === "database" ? "animate-pulse bg-emerald-400" : "bg-white/30",
              )}
            />
            {catalogueState === "loading" && "Loading catalogue…"}
            {catalogueState === "database" && "Live catalogue · Neon"}
            {catalogueState === "preview" && "Catalogue preview · local sample"}
            {catalogueState === "error" && "Preview · catalogue service unavailable"}
            <span className="mx-1 h-3 w-px bg-white/15" />
            {products.length} products
          </div>
        </Reveal>

        <Reveal delay={0.04} className="mt-6">
          <section className="relative overflow-hidden rounded-[24px] border border-[#C9A66B]/30 bg-[linear-gradient(115deg,#17251E_0%,#234C39_58%,#C9A66B_150%)] p-5 text-white shadow-[0_22px_50px_-32px_rgba(0,0,0,0.8)] sm:p-7">
            <div className="relative z-10 max-w-[620px]">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#E8D6B5]/35 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#E8D6B5]">
                <Sparkles className="size-3" /> Adom Aura · Wedding edit
              </span>
              <h2 className="mt-4 max-w-[18ch] font-display text-[clamp(1.65rem,4vw,2.65rem)] font-semibold leading-[1.05] tracking-[-0.03em]">
                Your day. Your forever look.
              </h2>
              <p className="mt-2 max-w-[44ch] text-[13px] leading-relaxed text-white/75">
                Discover bridal gowns, wedding suits, bridesmaid dresses and finishing touches listed by Adom sellers.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => { setCategory("fashion"); setQuery("wedding"); }}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-[#E8D6B5] px-4 text-[12px] font-bold text-[#18221D] transition hover:bg-white">
                  Explore wedding listings <ArrowRight className="size-3.5" />
                </button>
                <span className="text-[11px] text-white/60">
                  {weddingProducts.length} wedding {weddingProducts.length === 1 ? "listing" : "listings"} available
                </span>
              </div>
            </div>
            <div className="pointer-events-none absolute -right-8 -top-10 hidden size-64 rounded-full border border-white/10 sm:block" />
            <div className="pointer-events-none absolute -right-1 -bottom-24 hidden size-72 rounded-full border border-[#E8D6B5]/20 sm:block" />
          </section>
          {weddingProducts.length > 0 ? (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {weddingProducts.slice(0, 3).map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))}
            </div>
          ) : (
            <p className="mt-3 text-[11px] leading-relaxed text-white/55">
              No wedding listings have been published yet. Real bridal products will appear here as Adom sellers list them.
            </p>
          )}
        </Reveal>

        <Reveal delay={0.08} className="mt-8">
          <div className="grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(104px,1fr))]">
            {displayCategories.map((item) => {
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
                    "group flex min-w-0 flex-col items-center gap-2 rounded-2xl border p-2.5 text-center transition duration-300",
                    active
                      ? "border-emerald-400/60 bg-emerald-500/15 text-white"
                      : "border-white/10 bg-[#151917] text-white/90 hover:border-emerald-400/40 hover:bg-[#1c2420]",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-8 place-items-center rounded-lg transition",
                      active ? "bg-emerald-400 text-[#06110b]" : "bg-white/10 text-emerald-300",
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
          <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#151917] p-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-white/45" />
              <input
                id="catalogue-search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search products or categoriesâ€¦"
                className="h-11 w-full rounded-xl border border-white/10 bg-[#080b09] pl-10 pr-9 text-[15px] text-white outline-none transition placeholder:text-white/40 focus:border-emerald-400/50 focus:ring-4 focus:ring-emerald-400/10"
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
                    ? "border-emerald-400 bg-emerald-500/15 text-emerald-300"
                    : "border-white/10 bg-[#080b09] text-white/75 hover:border-emerald-400/40",
                )}
              >
                <Truck className="size-3.5" />
                Express only
              </button>
              <span className="hidden whitespace-nowrap px-1 text-[13px] text-white/50 sm:block">
                {filtered.length} showing
              </span>
            </div>
          </div>
        </Reveal>

        {filtered.length ? (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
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
                : category !== "all" && (counts.get(category) ?? 0) === 0
                  ? "No listings in this category yet. The category will stay here while sellers add products."
                  : catalogueState === "database" && products.length === 0
                    ? "There are no published products yet. Please check back soon."
                    : "Try another search or clear the filters; the full catalogue is one tap away."}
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

        <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-white/50">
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

/* -------------------------------- closing CTA ------------------------------- */

function ClosingCta() {
  const { user, openAuth } = useAdom();

  return (
    <section
      id="closing-cta"
      className="relative overflow-hidden bg-[#047857] py-20 text-center text-[#F8FAFC] sm:py-28"
    >



      <div className="relative mx-auto max-w-[720px] px-6">
        <Reveal>
          <Eyebrow className="justify-center">Get started</Eyebrow>
          <h2 className="mt-5 font-display text-[clamp(2.3rem,5.3vw,4.2rem)] font-normal leading-[1.02] tracking-[-0.035em]">
            {user ? (
              <>
                You&apos;re in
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
              ? `Signed in as ${user.email} Your pack and orders live under this one account.`
              : "Create an Adom account to browse products, shop sellers and manage your orders."}
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => (window.location.href = "/account")}
                  className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#FDE047] px-6 text-[15px] font-bold text-[#0F172A] transition hover:bg-[#FACC15]"
                >
                  Your account
                  <UserRound className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" })
                  }
                  className="flex h-12 items-center justify-center gap-2 rounded-full border border-[#047857]/12 px-6 text-[15px] font-semibold text-[#0F172A] transition hover:bg-[#047857]/6"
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

       </Reveal>
      </div>
    </section>
  );
}

/* ---------------------------------- footer -------------------------------- */

const FOOTER_LINKS = [
  {
    title: "Shop",
    links: [
      { label: "Browse products", href: "#catalogue" },
      { label: "Express delivery", href: "#catalogue" },
      { label: "Shop by category", href: "#catalogue" },
      { label: "Your pack", href: "#catalogue" },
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
              The global store and local delivery network Shop everyday essentials and move
              anything, one trail, one account
            </p>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="mt-5 flex h-10 w-fit items-center gap-2 rounded-full border border-white/12 px-4 text-[13.5px] font-semibold text-[#F8FAFC]/90 transition hover:border-white/25 hover:text-[#F8FAFC]"
            >
              Open your pack
              <ArrowRight className="size-3.5 text-[#FDE047]" />
            </button>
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

        <div className="mt-8 flex flex-col gap-4 border-t border-white/8 py-6 text-[12.5px] text-[#F8FAFC]/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Adom, a Xedruo company. Trail ready, worldwide.</p>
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


    </footer>
  );
}

/* ------------------------------- mobile nav -------------------------------- */

function MobileTabBar() {
  const { setCartOpen, user, openAuth } = useAdom();
  const goHome = () => window.scrollTo({ top: 0, behavior: "smooth" });
  const openAccount = () => user ? (window.location.href = "/account") : openAuth("signin");
  const openMemberAction = () => user ? (window.location.href = "/account") : openAuth("signup");

  const items = [
    { icon: Store, label: "Home", action: goHome, active: true },
    { icon: Heart, label: "Saved", action: openMemberAction },
    { icon: PlusSquare, label: "Sell", action: openMemberAction },
    { icon: MessageCircle, label: "Messages", action: openAccount },
    { icon: UserRound, label: "Profile", action: openAccount },
  ];

  return (
    <nav aria-label="Main navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#090d0b]/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_rgba(0,0,0,0.35)] backdrop-blur-xl md:hidden">
      <div className="mx-auto flex h-[68px] max-w-lg items-center justify-around px-1 text-white">
        {items.map((item) => (
          <button key={item.label} type="button" onClick={item.action} aria-label={item.label}
            className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1.5 py-2 text-[10.5px] font-medium text-white/65 transition hover:text-emerald-300 active:scale-95">
            <item.icon className={item.active ? "size-[21px] text-emerald-400" : "size-[21px]"} strokeWidth={2} />
            <span>{item.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
