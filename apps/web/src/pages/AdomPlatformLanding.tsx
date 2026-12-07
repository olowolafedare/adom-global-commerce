import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Toaster } from "sonner";
import { ArrowRight, Car, Grid2X2, Heart, Search, Shirt, ShoppingBasket, Smartphone, Sofa, Sparkles, Store, UserRound, Wrench, Utensils, MapPin } from "lucide-react";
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
  const navigate=useNavigate();
  const [products,setProducts]=useState<Product[]>(PRODUCT_CATALOGUE);
  const [query,setQuery]=useState("");
  const [location,setLocation]=useState("");
  const [minPrice,setMinPrice]=useState("");
  const [maxPrice,setMaxPrice]=useState("");
  const [priceType,setPriceType]=useState("all");
  const [sort,setSort]=useState("newest");
  const [savedIds,setSavedIds]=useState<string[]>(readSaved);
  const [activeTab,setActiveTab]=useState("Home");
  const [catalogueReady,setCatalogueReady]=useState(false);
  const {user,openAuth}=useAdom();
  useEffect(()=>{let alive=true;api.products().then(({products:live})=>{if(alive&&live.length)setProducts(live);}).catch(()=>{}).finally(()=>{if(alive)setCatalogueReady(true);});return()=>{alive=false;};},[]);
  useEffect(()=>{try{localStorage.setItem(SAVED_KEY,JSON.stringify(savedIds));}catch{}},[savedIds]);
  const toggleSaved=(product:Product)=>setSavedIds(current=>current.includes(product.id)?current.filter(id=>id!==product.id):[...current,product.id]);
  const filtered=useMemo(()=>{
    const needle=query.trim().toLowerCase();
    const rows=products.filter(product=>
      (activeTab!=="Saved"||savedIds.includes(product.id)) &&
      (!needle||[product.name,product.seller,product.location,product.category,product.blurb].join(" ").toLowerCase().includes(needle)) &&
      (!location||product.location.toLowerCase().includes(location.toLowerCase())) &&
      (!minPrice||product.price>=Number(minPrice)) &&
      (!maxPrice||product.price<=Number(maxPrice)) &&
      (priceType==="all"||(priceType==="negotiable"?product.priceType==="negotiable":product.priceType!=="negotiable"))
    );
    return rows.sort((a,b)=>sort==="low"?a.price-b.price:sort==="high"?b.price-a.price:0);
  },[products,query,location,minPrice,maxPrice,priceType,sort,activeTab,savedIds]);
  const goTab=(tab:string)=>{
    setActiveTab(tab);
    if(tab==="Home"){setQuery("");window.scrollTo({top:0,behavior:"smooth"});}
    if(tab==="Categories")document.getElementById("adom-categories")?.scrollIntoView({behavior:"smooth"});
    if(tab==="Saved")document.getElementById("adom-products")?.scrollIntoView({behavior:"smooth"});
    if(tab==="Sell")navigate("/sell");
    if(tab==="Profile"){if(!user)openAuth("signin");else navigate("/account");}
  };
  return <>
    <main className="mx-auto max-w-[1240px] px-3 pb-8 pt-3 sm:px-6 sm:pt-5">
      <section className="mb-4 rounded-2xl border border-[#DCE4D9] bg-white p-3 shadow-sm">
        <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#6A7D70]"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search phones, cars, fashion, groceries…" className="h-12 w-full rounded-xl border border-[#DCE4D9] bg-[#FBFCFA] pl-10 pr-4 text-sm outline-none focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/10"/></div>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <label className="relative"><MapPin className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"/><input value={location} onChange={e=>setLocation(e.target.value)} placeholder="Location" className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-2 text-sm outline-none focus:border-[#047857]"/></label>
          <input value={minPrice} onChange={e=>setMinPrice(e.target.value)} type="number" min="0" placeholder="Min price ₦" className="h-10 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-[#047857]"/>
          <input value={maxPrice} onChange={e=>setMaxPrice(e.target.value)} type="number" min="0" placeholder="Max price ₦" className="h-10 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-[#047857]"/>
          <select value={priceType} onChange={e=>setPriceType(e.target.value)} className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"><option value="all">Fixed & negotiable</option><option value="fixed">Fixed price</option><option value="negotiable">Negotiable</option></select>
        </div>
        <div className="mt-2 flex justify-end"><select value={sort} onChange={e=>setSort(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs"><option value="newest">Newest first</option><option value="low">Lowest price</option><option value="high">Highest price</option></select></div>
      </section>
      <section className="relative mb-5 overflow-hidden rounded-2xl border border-[#D8C7A4] bg-[#F1E7D5] shadow-sm">
        <img src="/images/adom-aura-wedding.svg" alt="Adom Aura bridal gown collection" className="absolute inset-0 h-full w-full object-cover"/>
        <div className="relative z-10 flex min-h-[148px] items-center px-5 py-5 sm:min-h-[180px] sm:px-10"><div className="max-w-[54%] sm:max-w-[48%]"><p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#356344]">Adom Aura</p><h1 className="mt-1 font-display text-[clamp(1.5rem,4vw,2.4rem)] font-bold leading-[1.02] text-[#173B27]">Wedding Collection</h1><p className="mt-2 hidden text-sm text-[#425747] sm:block">Discover wedding fashion from Adom sellers.</p><button onClick={()=>navigate("/category/fashion")} className="mt-3 inline-flex h-9 items-center gap-2 rounded-full bg-[#047857] px-4 text-xs font-bold text-white">Explore Aura <ArrowRight className="size-3.5"/></button></div></div>
      </section>
      <section id="adom-categories" className="scroll-mt-4">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-base font-bold text-[#183B27] sm:text-lg">Shop by category</h2><button onClick={()=>navigate("/category/all")} className="text-xs font-semibold text-[#065F46]">View all</button></div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">
          {CATEGORIES.map(item=>{const Icon=item.icon;return <button key={item.id} type="button" onClick={()=>navigate(`/category/${item.id}`)} className="group relative flex min-h-[92px] flex-col items-center justify-end overflow-hidden rounded-xl border border-[#E5E9DF] bg-white p-2 text-center shadow-sm transition hover:border-[#065F46]/40 hover:shadow-md sm:min-h-[112px]"><img src={`/images/adom-category-${item.id}.svg`} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover"/><span className="relative z-10 w-full rounded-lg bg-white/95 px-1.5 py-1 text-[11px] font-bold leading-tight text-[#173B27] sm:text-sm">{item.label}</span><Icon className="absolute right-2 top-2 z-10 size-4 text-[#145B35]"/></button>;})}
        </div>
      </section>
      <section id="adom-products" className="scroll-mt-5 pt-7">
        <div className="mb-3 flex items-end justify-between gap-2"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#64816D]">{activeTab==="Saved"?"Your collection":"Adom marketplace"}</p><h2 className="mt-0.5 text-lg font-bold text-[#183B27] sm:text-xl">{activeTab==="Saved"?"Your saved items":"Latest listings"}</h2></div><span className="text-xs text-slate-500">{filtered.length} items</span></div>
        {filtered.length?<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{filtered.map((product,index)=><ProductCard key={product.id} product={product} index={index} saved={savedIds.includes(product.id)} onToggleSaved={()=>toggleSaved(product)}/>)}</div>:<div className="rounded-2xl border border-dashed border-[#CBD8CB] bg-white px-5 py-12 text-center"><Heart className="mx-auto size-6 text-[#047857]"/><h3 className="mt-3 font-semibold text-[#183B27]">{activeTab==="Saved"?"No saved products yet":"No products match these filters"}</h3><p className="mt-1 text-sm text-[#68796D]">Change your search or filters, or browse another category.</p><button onClick={()=>{setQuery("");setLocation("");setMinPrice("");setMaxPrice("");setPriceType("all");setActiveTab("Home");}} className="mt-4 rounded-full bg-[#047857] px-4 py-2 text-xs font-bold text-white">Clear filters</button></div>}
        {!catalogueReady&&<p className="mt-4 text-center text-xs text-[#829087]">Refreshing the live seller catalogue…</p>}
      </section>
    </main>
    <MobileTabBar activeTab={activeTab} onNavigate={goTab}/>
  </>;
}
function MobileTabBar({activeTab,onNavigate}:{activeTab:string;onNavigate:(tab:string)=>void}){
 const items=[{label:"Home",icon:Store},{label:"Categories",icon:Grid2X2},{label:"Sell",icon:Store},{label:"Saved",icon:Heart},{label:"Profile",icon:UserRound}];
 return <nav aria-label="Main navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-[#DDE5DA] bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-5px_20px_rgba(12,47,27,0.12)] backdrop-blur-xl"><div className="mx-auto flex h-[66px] max-w-lg items-center justify-around px-1 text-[#53665A]">{items.map(({label,icon:Icon})=><button key={label} type="button" onClick={()=>onNavigate(label)} aria-label={label} aria-current={activeTab===label?"page":undefined} className={"flex min-w-0 flex-1 flex-col items-center justify-center gap-1 py-2 text-[10px] font-semibold transition active:scale-95 "+(activeTab===label?"text-[#047857]":"text-[#708075] hover:text-[#047857]")}><Icon className="size-[21px]" strokeWidth={activeTab===label?2.5:1.9}/><span>{label}</span></button>)}</div></nav>;
}
