import { useEffect, useMemo, useState } from "react";
import { Toaster } from "sonner";
import { ArrowRight, Car, Grid2X2, Heart, MessageCircle, Search, Shirt, ShoppingBasket, Smartphone, Sofa, Sparkles, Store, UserRound, Wrench, Utensils, X } from "lucide-react";
import { useAdom } from "@/context/adom";
import { api } from "@/lib/api";
import { PRODUCT_CATALOGUE, type Product } from "@/lib/catalog";
import { AuthDialog } from "@/components/adom/AuthDialog";
import { CartDrawer } from "@/components/adom/CartDrawer";
import { ProductCard } from "@/components/adom/ProductCard";
import { SiteHeader } from "@/components/adom/SiteHeader";

const CATEGORIES = [
  { id: "all", label: "All", icon: Grid2X2 },
  { id: "electronics", label: "Phones & Electronics", icon: Smartphone },
  { id: "fashion", label: "Fashion", icon: Shirt },
  { id: "home", label: "Home & Living", icon: Sofa },
  { id: "food", label: "Food & Meals", icon: Utensils },
  { id: "groceries", label: "Supermarket & Groceries", icon: ShoppingBasket },
  { id: "beauty", label: "Beauty", icon: Sparkles },
  { id: "vehicles", label: "Vehicles", icon: Car },
  { id: "services", label: "Services", icon: Wrench },
];
const SAVED_KEY = "adom.saved-products.v1";
function readSaved(): string[] {
  try { const value = JSON.parse(localStorage.getItem(SAVED_KEY) || "[]"); return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : []; } catch { return []; }
}
export default function AdomPlatformLanding() {
  return <div className="min-h-screen bg-[#F7F8F2] pb-24 text-[#17251D] antialiased"><SiteHeader /><Catalogue /><AuthDialog /><CartDrawer /><Toaster position="top-center" closeButton /></div>;
}
function Catalogue() {
  const [products, setProducts] = useState<Product[]>(PRODUCT_CATALOGUE);
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [savedIds, setSavedIds] = useState<string[]>(readSaved);
  const [activeTab, setActiveTab] = useState("Home");
  const [catalogueReady, setCatalogueReady] = useState(false);
  const { user, openAuth } = useAdom();
  useEffect(() => { let alive = true; api.products().then(({ products: live }) => { if (alive && live.length) setProducts(live); }).catch(() => {}).finally(() => { if (alive) setCatalogueReady(true); }); return () => { alive = false; }; }, []);
  useEffect(() => { try { localStorage.setItem(SAVED_KEY, JSON.stringify(savedIds)); } catch {} }, [savedIds]);
  const toggleSaved = (product: Product) => setSavedIds((current) => current.includes(product.id) ? current.filter((id) => id !== product.id) : [...current, product.id]);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return products.filter((product) => {
      if (activeTab === "Saved" && !savedIds.includes(product.id)) return false;
      if (category === "food" && product.category !== "food") return false;
      if (category !== "all" && category !== "food" && product.category !== category) return false;
      return !needle || [product.name, product.seller, product.location, product.category, product.blurb].join(" ").toLowerCase().includes(needle);
    });
  }, [activeTab, category, products, query, savedIds]);
  const goTab = (tab: string) => {
    setActiveTab(tab);
    if (tab === "Home") { setCategory("all"); setQuery(""); window.scrollTo({ top: 0, behavior: "smooth" }); }
    else if (tab === "Categories") document.getElementById("adom-categories")?.scrollIntoView({ behavior: "smooth" });
    else if (tab === "Saved") { setCategory("all"); setQuery(""); document.getElementById("adom-products")?.scrollIntoView({ behavior: "smooth" }); }
    else if (tab === "Messages") { if (!user) openAuth("signin"); else window.location.assign("/account?section=messages"); }
    else if (tab === "Profile") { if (!user) openAuth("signin"); else window.location.assign("/account"); }
  };
  const chooseCategory = (id: string) => { setActiveTab("Categories"); setCategory(id); setQuery(""); document.getElementById("adom-products")?.scrollIntoView({ behavior: "smooth" }); };
  const heading = activeTab === "Saved" ? "Your saved items" : category === "all" ? "Shop all products" : CATEGORIES.find((item) => item.id === category)?.label || "Shop products";
  return <>
    <main className="mx-auto max-w-[1240px] px-3 pb-8 pt-3 sm:px-6 sm:pt-5">
      <section className="relative mb-5 overflow-hidden rounded-2xl border border-[#D8C7A4] bg-[#F1E7D5] shadow-sm">
        <img src="/images/adom-aura-wedding.svg" alt="Adom Aura wedding collection with a bridal gown only" className="absolute inset-0 h-full w-full object-cover" />
        <div className="relative z-10 flex min-h-[174px] items-center px-5 py-5 sm:min-h-[210px] sm:px-10"><div className="max-w-[54%] sm:max-w-[48%]">
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#356344]">Adom Aura</p>
          <h1 className="mt-1 font-display text-[clamp(1.65rem,4vw,2.8rem)] font-bold leading-[1.02] text-[#173B27]">Wedding Collection</h1>
          <p className="mt-2 hidden text-sm text-[#425747] sm:block">Find your wedding look from Adom sellers.</p>
          <button onClick={() => { setCategory("fashion"); setActiveTab("Categories"); setQuery("wedding"); }} className="mt-3 inline-flex h-9 items-center gap-2 rounded-full bg-[#07552F] px-4 text-xs font-bold text-white">Explore Aura <ArrowRight className="size-3.5" /></button>
        </div></div>
      </section>
      <section id="adom-categories" className="scroll-mt-4">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-base font-bold text-[#183B27] sm:text-lg">Shop by category</h2><button onClick={() => { setCategory("all"); setActiveTab("Categories"); }} className="text-xs font-semibold text-[#17643B]">View all</button></div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">
          {CATEGORIES.map((item) => { const Icon = item.icon; const active = category === item.id; return <button key={item.id} type="button" onClick={() => chooseCategory(item.id)} aria-pressed={active} className={"group relative flex min-h-[104px] flex-col items-center justify-end overflow-hidden rounded-xl border bg-white p-2 text-center shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:min-h-[132px] " + (active ? "border-[#17643B] ring-2 ring-[#17643B]/15" : "border-[#E5E9DF")}>
            <img src={"/images/adom-category-" + item.id + ".svg"} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
            <span className="relative z-10 w-full rounded-lg bg-white/90 px-1.5 py-1 text-[11px] font-bold leading-tight text-[#173B27] backdrop-blur-sm sm:text-sm">{item.label}</span><Icon className="absolute right-2 top-2 z-10 size-4 text-[#145B35]" />
          </button>; })}
        </div>
      </section>
      <section id="adom-products" className="scroll-mt-5 pt-7">
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#64816D]">{activeTab === "Saved" ? "Your collection" : "Adom marketplace"}</p><h2 className="mt-0.5 text-lg font-bold text-[#183B27] sm:text-xl">{heading}</h2></div>
          <div className="relative w-full sm:max-w-[360px]"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#6A7D70]" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products, sellers and brands" className="h-11 w-full rounded-xl border border-[#DCE4D9] bg-white pl-10 pr-10 text-sm text-[#173B27] outline-none placeholder:text-[#91A096] focus:border-[#17643B] focus:ring-2 focus:ring-[#17643B]/10" />{query && <button onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-[#718277]"><X className="size-4" /></button>}</div>
        </div>
        {filtered.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{filtered.map((product, index) => <ProductCard key={product.id} product={product} index={index} saved={savedIds.includes(product.id)} onToggleSaved={() => toggleSaved(product)} />)}</div> :
          <div className="rounded-2xl border border-dashed border-[#CBD8CB] bg-white px-5 py-12 text-center"><div className="mx-auto grid size-11 place-items-center rounded-full bg-[#EAF2E8] text-[#17643B]">{activeTab === "Saved" ? <Heart className="size-5" /> : <Search className="size-5" />}</div><h3 className="mt-3 font-semibold text-[#183B27]">{activeTab === "Saved" ? "No saved products yet" : category === "food" ? "Food listings are coming soon" : "No products found"}</h3><p className="mx-auto mt-1 max-w-sm text-sm text-[#68796D]">{activeTab === "Saved" ? "Tap the heart on any product to save it here for later." : category === "food" ? "Food & Meals is kept as a separate category. Food vendor listings will appear here once the seller catalogue supports food listings." : "Try another category or search term."}</p><button onClick={() => { setCategory("all"); setActiveTab("Home"); setQuery(""); }} className="mt-4 rounded-full bg-[#07552F] px-4 py-2 text-xs font-bold text-white">Browse all products</button></div>}
        {!catalogueReady && <p className="mt-4 text-center text-xs text-[#829087]">Refreshing the live seller catalogue…</p>}
      </section>
    </main>
    <MobileTabBar activeTab={activeTab} onNavigate={goTab} />
  </>;
}
function MobileTabBar({ activeTab, onNavigate }: { activeTab: string; onNavigate: (tab: string) => void }) {
  const items = [{ label: "Home", icon: Store }, { label: "Categories", icon: Grid2X2 }, { label: "Saved", icon: Heart }, { label: "Messages", icon: MessageCircle }, { label: "Profile", icon: UserRound }];
  return <nav aria-label="Main navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-[#DDE5DA] bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-5px_20px_rgba(12,47,27,0.12)] backdrop-blur-xl"><div className="mx-auto flex h-[66px] max-w-lg items-center justify-around px-1 text-[#53665A]">{items.map(({ label, icon: Icon }) => <button key={label} type="button" onClick={() => onNavigate(label)} aria-label={label} aria-current={activeTab === label ? "page" : undefined} className={"flex min-w-0 flex-1 flex-col items-center justify-center gap-1 py-2 text-[10px] font-semibold transition active:scale-95 " + (activeTab === label ? "text-[#07552F]" : "text-[#708075] hover:text-[#07552F]")}><Icon className="size-[21px]" strokeWidth={activeTab === label ? 2.5 : 1.9} /><span>{label}</span></button>)}</div></nav>;
}