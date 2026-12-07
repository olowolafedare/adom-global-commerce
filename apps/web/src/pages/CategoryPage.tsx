import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, MapPin, Search, SlidersHorizontal } from "lucide-react";
import { ProductCard } from "@/components/adom/ProductCard";
import { api } from "@/lib/api";
import { CATEGORY_LIST, PRODUCT_CATALOGUE, type Product } from "@/lib/catalog";

export default function CategoryPage() {
  const { categoryId = "all" } = useParams();
  const category = CATEGORY_LIST.find((item) => item.id === categoryId);
  const [products, setProducts] = useState<Product[]>(PRODUCT_CATALOGUE);
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [priceType, setPriceType] = useState("all");
  const [sort, setSort] = useState("newest");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    api.products({ category: categoryId }).then(({ products: live }) => {
      if (alive && live.length) setProducts(live);
    }).catch(() => {}).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [categoryId]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const rows = products.filter((p) => (categoryId === "all" || p.category === categoryId) &&
      (!needle || [p.name, p.seller, p.location, p.blurb].join(" ").toLowerCase().includes(needle)) &&
      (!location || (p.location || "").toLowerCase().includes(location.toLowerCase())) &&
      (!minPrice || p.price >= Number(minPrice)) &&
      (!maxPrice || p.price <= Number(maxPrice)) &&
      (priceType === "all" || (priceType === "negotiable" ? p.priceType === "negotiable" : p.priceType !== "negotiable")));
    return [...rows].sort((a,b) => sort === "low" ? a.price-b.price : sort === "high" ? b.price-a.price : 0);
  }, [products, categoryId, query, location, minPrice, maxPrice, priceType, sort]);

  return <main className="min-h-screen bg-[#F7F8F2] px-3 pb-10 pt-5 text-[#183B27] sm:px-6">
    <div className="mx-auto max-w-6xl">
      <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#047857]"><ArrowLeft className="size-4"/> Back to Adom</Link>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-[#64816D]">Adom marketplace</p><h1 className="mt-1 text-2xl font-bold">{category?.label ?? "Category"}</h1><p className="mt-1 text-sm text-[#68796D]">Products listed by Adom sellers</p></div><Link to="/sell" className="rounded-full bg-[#047857] px-4 py-2.5 text-sm font-bold text-white">Sell an item</Link></div>
      <section className="mt-5 rounded-2xl border border-[#DCE4D9] bg-white p-3 shadow-sm">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <label className="relative lg:col-span-2"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search in this category" className="h-11 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-[#047857]"/></label>
          <label className="relative"><MapPin className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"/><input value={location} onChange={e=>setLocation(e.target.value)} placeholder="Location" className="h-11 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-[#047857]"/></label>
          <input value={minPrice} onChange={e=>setMinPrice(e.target.value)} type="number" min="0" placeholder="Min price (₦)" className="h-11 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#047857]"/>
          <input value={maxPrice} onChange={e=>setMaxPrice(e.target.value)} type="number" min="0" placeholder="Max price (₦)" className="h-11 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#047857]"/>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <select value={priceType} onChange={e=>setPriceType(e.target.value)} className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"><option value="all">Fixed & negotiable</option><option value="fixed">Fixed price</option><option value="negotiable">Negotiable</option></select>
          <select value={sort} onChange={e=>setSort(e.target.value)} className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"><option value="newest">Newest first</option><option value="low">Lowest price</option><option value="high">Highest price</option></select>
          <span className="ml-auto self-center text-xs text-slate-500">{visible.length} listing{visible.length===1?"":"s"}</span>
        </div>
      </section>
      <section className="mt-6">
        {visible.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{visible.map((product,i)=><ProductCard key={product.id} product={product} index={i}/>)}</div> :
          <div className="rounded-2xl border border-dashed border-[#CBD8CB] bg-white px-5 py-16 text-center"><div className="mx-auto grid size-12 place-items-center rounded-full bg-[#EAF2E8]"><SlidersHorizontal className="size-5 text-[#047857]"/></div><h2 className="mt-4 text-lg font-bold">{loading ? "Loading listings…" : "No marketplace listings yet"}</h2><p className="mx-auto mt-2 max-w-md text-sm text-slate-500">{loading ? "Checking the seller catalogue." : "There are no products in this category yet. Be the first seller to list an item on Adom."}</p><Link to="/sell" className="mt-5 inline-flex rounded-full bg-[#047857] px-5 py-3 text-sm font-bold text-white">List the first product</Link></div>}
      </section>
    </div>
  </main>;
}
