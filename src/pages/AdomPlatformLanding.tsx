import { useEffect, useState } from "react";
import {supabase} from "@/lib/supabase";
import XedruoIdentityGate from "@/components/XedruoIdentityGate";
import { Search, ShoppingBag, Store, Truck, MapPin, Heart, Plus, LogIn, Package, UserCircle2 } from "lucide-react";

const categories = ["All", "Phones & Electronics", "Fashion", "Home", "Beauty", "Food & Groceries", "Vehicles", "Services"];
const products = [
  { id: 1, name: "Smartphone Pro 256GB", price: "₦485,000", seller: "Adom Tech Store", location: "Lagos", category: "Phones & Electronics", badge: "Verified" },
  { id: 2, name: "Premium Sneakers", price: "₦58,000", seller: "Urban Steps", location: "Ikeja", category: "Fashion", badge: "Top seller" },
  { id: 3, name: "4-Burner Gas Cooker", price: "₦145,000", seller: "HomePlus", location: "Lekki", category: "Home", badge: "Fast delivery" },
  { id: 4, name: "Weekly Grocery Box", price: "₦42,500", seller: "Fresh Basket", location: "Yaba", category: "Food & Groceries", badge: "Nearby" },
  { id: 5, name: "Wireless Headphones", price: "₦39,900", seller: "Sound Hub", location: "Surulere", category: "Phones & Electronics", badge: "Verified" },
  { id: 6, name: "Designer Handbag", price: "₦72,000", seller: "Adom Fashion", location: "Victoria Island", category: "Fashion", badge: "New" },
];

export default function AdomLanding() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [showSell, setShowSell] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [showIdentityLogin, setShowIdentityLogin] = useState(false);
  const [xedruoId, setXedruoId] = useState("");
  const [identityPassword, setIdentityPassword] = useState("");

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUserEmail(data.user?.email ?? null));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setUserEmail(session?.user?.email ?? null));
    return () => listener.subscription.unsubscribe();
  }, []);

  const filtered = products.filter(p =>
    (category === "All" || p.category === category) &&
    `${p.name} ${p.seller} ${p.location}`.toLowerCase().includes(query.toLowerCase())
  );

  const loginWithGoogle = async () => {
    setError(""); setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin + "/" }
      });
      if (error) throw error;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Google sign-in failed. Please try again.");
      setBusy(false);
    }
  };

  const loginWithXedruoId = async () => {
    setError(""); setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("xedruo-id-login", { body: { company_slug: "adom-global-commerce", xedruo_id: xedruoId.trim().toUpperCase(), password: identityPassword } });
      if (error) throw new Error(error.message || "Xedruo ID sign-in failed.");
      if (!data?.access_token || !data?.refresh_token || data?.company !== "adom-global-commerce") throw new Error(data?.error || "Xedruo ID or password is incorrect.");
      const { error: sessionError } = await supabase.auth.setSession({ access_token: data.access_token, refresh_token: data.refresh_token });
      if (sessionError) throw sessionError;
      setShowIdentityLogin(false); setXedruoId(""); setIdentityPassword("");
    } catch (e) { setError(e instanceof Error ? e.message : "Xedruo ID sign-in failed."); }
    finally { setBusy(false); }
  };

  const logout = async () => { await supabase.auth.signOut(); setUserEmail(null); };

  return <div className="min-h-screen bg-slate-50 text-slate-900"><XedruoIdentityGate/>
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center gap-5 px-4 py-3 lg:px-8">
        <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="text-2xl font-black tracking-tight text-emerald-700">ADOM</button>
        <div className="hidden md:flex flex-1 max-w-2xl relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search products, stores and services" className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 outline-none focus:border-emerald-500" /></div>
        <div className="ml-auto flex items-center gap-2">
          {userEmail ? <><span className="hidden md:inline text-sm text-slate-600">{userEmail}</span><button onClick={logout} className="rounded-xl border px-3 py-2 font-semibold text-slate-700">Sign out</button></> : <><button onClick={loginWithGoogle} disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-700 disabled:opacity-60"><LogIn className="h-4 w-4" />{busy ? "Opening…" : "Login with Google"}</button><button onClick={() => setShowIdentityLogin(true)} className="rounded-xl border border-emerald-200 px-3 py-2 text-sm font-semibold text-emerald-700">Use Xedruo ID</button></>}
          <button onClick={() => setShowSell(true)} className="hidden sm:inline-flex items-center gap-2 rounded-xl px-3 py-2 font-semibold text-emerald-700 hover:bg-emerald-50"><Plus className="h-4 w-4" />Sell</button>
        </div>
      </div>
      <div className="md:hidden px-4 pb-3"><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search products, stores and services" className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 outline-none"/></div></div>
    </header>
    <main>
      <section className="bg-emerald-700 text-white"><div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 lg:grid-cols-2 lg:px-8 lg:py-20">
        <div><span className="inline-flex rounded-full bg-yellow-300 px-3 py-1 text-sm font-bold text-emerald-950">Buy · Sell · Deliver</span><h1 className="mt-5 text-5xl font-black leading-tight sm:text-6xl">Your marketplace for buying and selling.</h1><p className="mt-5 max-w-xl text-lg leading-8 text-white/85">Shop products and local stores, sell your own items, order from nearby merchants and track delivery — all through Adom.</p><div className="mt-8 flex flex-wrap gap-3"><button onClick={() => document.getElementById("marketplace")?.scrollIntoView({ behavior: "smooth" })} className="rounded-2xl bg-yellow-300 px-7 py-4 font-extrabold text-emerald-950 hover:bg-yellow-200">Get Started</button>{!userEmail && <button onClick={loginWithGoogle} className="rounded-2xl border border-white/30 bg-white/10 px-7 py-4 font-bold hover:bg-white/15">Login with Google</button>}</div>{error && <div className="mt-4 rounded-xl bg-white/10 p-3 text-sm">{error}</div>}</div>
        <div className="rounded-3xl border border-white/15 bg-black/10 p-5"><div className="grid grid-cols-2 gap-4">{[["Buy","Browse products & stores",ShoppingBag],["Sell","List products & manage sales",Store],["Local","Find nearby merchants",MapPin],["Delivery","Track every order",Truck]].map(([title,desc,Icon]) => <div key={title as string} className="rounded-2xl bg-white/10 p-5"><Icon className="h-6 w-6 text-yellow-300"/><div className="mt-4 text-xl font-extrabold">{title as string}</div><p className="mt-1 text-sm text-white/70">{desc as string}</p></div>)}</div></div>
      </div></section>
      <section id="marketplace" className="mx-auto max-w-7xl px-4 py-10 lg:px-8"><div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><h2 className="text-3xl font-black">Shop on Adom</h2><p className="mt-1 text-slate-500">Products, stores and local sellers.</p></div><button onClick={() => setShowSell(true)} className="inline-flex w-fit items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 font-bold text-white"><Plus className="h-4 w-4"/>Start Selling</button></div>
      <div className="mt-6 flex gap-2 overflow-x-auto pb-2">{categories.map(c => <button key={c} onClick={() => setCategory(c)} className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${category===c?"bg-emerald-600 text-white":"border border-slate-200 bg-white text-slate-600 hover:bg-emerald-50"}`}>{c}</button>)}</div>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{filtered.map(p => <article key={p.id} className="overflow-hidden rounded-3xl border border-slate-200 bg-white"><div className="relative grid h-48 place-items-center bg-emerald-50"><ShoppingBag className="h-12 w-12 text-emerald-300"/><button aria-label="Save product" className="absolute right-3 top-3 rounded-full bg-white p-2"><Heart className="h-4 w-4 text-slate-500"/></button><span className="absolute left-3 top-3 rounded-full bg-yellow-300 px-2 py-1 text-xs font-bold text-emerald-950">{p.badge}</span></div><div className="p-5"><h3 className="text-lg font-bold">{p.name}</h3><div className="mt-2 text-xl font-black text-emerald-700">{p.price}</div><div className="mt-3 flex items-center gap-2 text-sm text-slate-500"><Store className="h-4 w-4"/>{p.seller}</div><div className="mt-1 flex items-center gap-2 text-sm text-slate-500"><MapPin className="h-4 w-4"/>{p.location}</div><button onClick={() => userEmail ? setError("Product checkout will be available when Adom's live catalogue is connected.") : loginWithGoogle()} className="mt-4 w-full rounded-xl bg-emerald-600 py-3 font-bold text-white hover:bg-emerald-700">View product</button></div></article>)}</div>
      {!filtered.length && <div className="rounded-3xl border bg-white p-10 text-center text-slate-500">No matching products yet. Try another search or category.</div>}</section>
      <section className="border-y border-slate-200 bg-white"><div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 md:grid-cols-3 lg:px-8">{[["Buyer","Search, compare, order and track purchases.",Package],["Seller","Create listings, manage stock and receive orders.",Store],["Delivery","Connect orders with local delivery and tracking.",Truck]].map(([title,desc,Icon])=><div key={title as string} className="rounded-2xl bg-slate-50 p-6"><Icon className="h-7 w-7 text-emerald-600"/><h3 className="mt-4 text-xl font-bold">{title as string}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{desc as string}</p></div>)}</div></section>
    </main>
    {showIdentityLogin && <div className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4" onClick={() => setShowIdentityLogin(false)}><section role="dialog" aria-modal="true" aria-label="Sign in with Xedruo ID" onClick={e => e.stopPropagation()} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"><div className="flex items-center justify-between"><h2 className="text-2xl font-black">Sign in with Xedruo ID</h2><button onClick={() => setShowIdentityLogin(false)} className="text-slate-400">✕</button></div><p className="mt-2 text-sm text-slate-500">Your shared Xedruo identity will sign you into Adom without leaving this app.</p><label className="mt-5 block text-sm font-semibold">Xedruo ID<input required value={xedruoId} onChange={e => setXedruoId(e.target.value.toUpperCase())} placeholder="NG-1234567890" autoComplete="username" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"/></label><label className="mt-4 block text-sm font-semibold">Password<input required type="password" value={identityPassword} onChange={e => setIdentityPassword(e.target.value)} autoComplete="current-password" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"/></label><button disabled={busy || !xedruoId.trim() || !identityPassword} onClick={loginWithXedruoId} className="mt-5 w-full rounded-xl bg-emerald-600 py-3 font-bold text-white disabled:opacity-60">{busy ? "Signing in…" : "Sign in"}</button>{error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}</section></div>}
    {showSell && <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={() => setShowSell(false)}><div onClick={e=>e.stopPropagation()} className="w-full max-w-md rounded-3xl bg-white p-6"><div className="flex items-center justify-between"><h2 className="text-2xl font-black">Start selling on Adom</h2><button onClick={()=>setShowSell(false)} className="text-slate-400">✕</button></div><p className="mt-2 text-sm text-slate-500">Sign in with your Xedruo account to create your seller profile, list products and manage orders.</p><button onClick={loginWithGoogle} className="mt-6 w-full rounded-xl bg-emerald-600 py-3 font-bold text-white">Continue with Google</button></div></div>}
    <footer className="border-t border-slate-200 bg-white px-4 py-7 text-center text-sm text-slate-500">Adom Global Commerce · Powered by Xedruo</footer>
  </div>;
}
