import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { SiteHeader, SiteFooter } from "@/components/site";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CATEGORIES, formatMoney, timeAgo, stageLabel } from "@/lib/adom";
import { useAuth } from "@/hooks/use-auth";
import { Box, CircleDollarSign, Eye, EyeOff, Package, Plus, Store, Trash2, TrendingUp } from "lucide-react";
import { toast } from "sonner";

const EMOJIS = ["🧭", "🎒", "🎧", "🍛", "🥬", "👟", "🧥", "📱", "🔋", "🧴", "🪢", "📚", "🛠️", "🫙", "🧺", "🍳"];
const STORE_EMOJIS = ["🛍️", "🏕️", "🍲", "🎧", "🧵", "🥬", "📱", "🔧"];
const CURRENCY_CODES = ["USD", "NGN", "KES", "GHS", "GBP", "EUR"];

export default function Seller() {
  const { user } = useAuth();
  const store = useQuery(api.stores.myStore, {});
  const products = useQuery(api.stores.productsByStore, store ? ({ storeId: store._id } as never) : "skip");
  const orders = useQuery(api.orders.forSeller, {});
  const updateMe = useMutation(api.profile.updateMe);
  const createStore = useMutation(api.stores.create);
  const addProduct = useMutation(api.products.add);
  const updateProduct = useMutation(api.products.update);
  const removeProduct = useMutation(api.products.remove);
  const advance = useMutation(api.orders.advance);

  const [tab, setTab] = useState<string>("overview");

  const [sName, setSName] = useState("");
  const [sTagline, setSTagline] = useState("");
  const [sCity, setSCity] = useState(user?.city ?? "Lagos");
  const [sCountry, setSCountry] = useState(user?.country ?? "Nigeria");
  const [sEmoji, setSEmoji] = useState("🛍️");
  const [sCurrency, setSCurrency] = useState(user?.currency ?? "USD");
  const [creating, setCreating] = useState(false);

  const [pName, setPName] = useState("");
  const [pDesc, setPDesc] = useState("");
  const [pCat, setPCat] = useState("electronics");
  const [pPrice, setPPrice] = useState("");
  const [pOldPrice, setPOldPrice] = useState("");
  const [pStock, setPStock] = useState("10");
  const [pEmoji, setPEmoji] = useState("🧭");
  const [pCondition, setPCondition] = useState<"new" | "used">("new");
  const [pIsService, setPIsService] = useState(false);
  const [pExpress, setPExpress] = useState(true);
  const [pBrand, setPBrand] = useState("");
  const [pSpecs, setPSpecs] = useState("");
  const [adding, setAdding] = useState(false);

  const active = (products ?? []).filter((p) => p.active !== false);
  const outOfStock = active.filter((p) => p.stock === 0);
  const lowStock = active.filter((p) => p.stock > 0 && p.stock <= 5);
  const deliveredRevenue = (orders ?? []).filter((o) => o.stage === "delivered").reduce((s, o) => s + o.total, 0);
  const pipeline = (orders ?? []).filter((o) => o.stage !== "delivered").reduce((s, o) => s + o.total, 0);

  const handleCreateStore = async () => {
    if (!sName.trim()) { toast.error("Give your store a name."); return; }
    setCreating(true);
    try {
      await updateMe({ city: sCity, country: sCountry, currency: sCurrency });
      await createStore({ name: sName, tagline: sTagline || undefined, emoji: sEmoji, city: sCity, country: sCountry, currency: sCurrency });
      toast.success("Storefront live! 🎉");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create store.");
    } finally {
      setCreating(false);
    }
  };

  const handleAddProduct = async () => {
    if (!pName.trim() || !pPrice) { toast.error("Product name and price are required."); return; }
    setAdding(true);
    try {
      await addProduct({
        name: pName,
        description: pDesc || pName,
        category: pCat,
        brand: pBrand || undefined,
        condition: pCondition,
        kind: pIsService ? "service" : "product",
        price: Number(pPrice),
        oldPrice: pOldPrice ? Number(pOldPrice) : undefined,
        stock: Number(pStock || "0"),
        emoji: pEmoji,
        specs: pSpecs ? pSpecs.split("\n").map((s) => s.trim()).filter(Boolean) : undefined,
        express: pExpress,
      });
      toast.success("Product listed 🧭");
      setPName(""); setPDesc(""); setPPrice(""); setPOldPrice(""); setPSpecs("");
      setTab("products");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add product.");
    } finally {
      setAdding(false);
    }
  };

  if (store === undefined) {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="flex flex-1 items-center justify-center">
          <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </main>
      </div>
    );
  }

  if (store === null) {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-12">
          <div className="adom-topo rounded-3xl bg-adom-deep p-8 text-primary-foreground">
            <span className="text-4xl">🏪</span>
            <h1 className="mt-3 font-display text-2xl font-bold">Open your storefront</h1>
            <p className="mt-1 text-sm/6 text-primary-foreground/80">
              List products, reach buyers near and far, and let Adom riders handle delivery.
            </p>
          </div>
          <Card className="-mt-6 mx-4 rounded-3xl shadow-lg sm:mx-8">
            <CardContent className="grid gap-4 p-6">
              <div>
                <Label htmlFor="s-name">Store name</Label>
                <Input id="s-name" className="mt-1.5" placeholder="e.g. Trailhouse Lagos" value={sName} onChange={(e) => setSName(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="s-tagline">Tagline</Label>
                <Input id="s-tagline" className="mt-1.5" placeholder="What do you sell?" value={sTagline} onChange={(e) => setSTagline(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="s-city">City</Label>
                  <Input id="s-city" className="mt-1.5" value={sCity} onChange={(e) => setSCity(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="s-country">Country</Label>
                  <Input id="s-country" className="mt-1.5" value={sCountry} onChange={(e) => setSCountry(e.target.value)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Currency</Label>
                  <Select value={sCurrency} onValueChange={setSCurrency}>
                    <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CURRENCY_CODES.map((c) => (<SelectItem key={c} value={c}>{c}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Store icon</Label>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {STORE_EMOJIS.map((e) => (
                      <button key={e} onClick={() => setSEmoji(e)} className={`flex size-9 items-center justify-center rounded-lg border text-lg ${sEmoji === e ? "border-primary bg-secondary" : "border-border"}`}>{e}</button>
                    ))}
                  </div>
                </div>
              </div>
              <Button size="lg" className="mt-1" disabled={creating} onClick={handleCreateStore}>
                {creating ? "Setting up…" : "Create storefront"}
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                Verification (KYC) and payouts are handled by Xedruo Bank in v1.
              </p>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  const tabs = [
    { id: "overview", label: "Overview", icon: TrendingUp },
    { id: "add", label: "Add product", icon: Plus },
    { id: "products", label: "Inventory", icon: Box },
    { id: "orders", label: "Orders", icon: Package },
    { id: "profile", label: "Store profile", icon: Store },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-2xl">{store.emoji ?? "🛍️"}</span>
            <div>
              <h1 className="flex items-center gap-2 font-display text-2xl font-bold tracking-tight">
                {store.name}
                {store.verified && <Badge className="bg-primary">Verified</Badge>}
              </h1>
              <p className="text-sm text-muted-foreground">{store.tagline} · {store.city}, {store.country}</p>
            </div>
          </div>
          <Badge variant="outline" className="text-xs">Seller · KYC via Xedruo Bank</Badge>
        </div>

        <div className="mt-6 flex gap-1.5 overflow-x-auto border-b border-border/70 pb-px [scrollbar-width:none]">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-t-lg px-3.5 py-2 text-sm font-medium transition ${tab === t.id ? "border-b-2 border-primary bg-secondary/50 text-primary" : "text-muted-foreground hover:text-foreground"}`}
            >
              <t.icon className="size-4" /> {t.label}
            </button>
          ))}
        </div>

        {tab === "overview" && (
          <div className="mt-6 space-y-5">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                { label: "Products listed", value: String(active.length), icon: Box },
                { label: "Orders", value: String(orders?.length ?? 0), icon: Package },
                { label: "Delivered revenue", value: formatMoney(deliveredRevenue, store.currency), icon: CircleDollarSign },
                { label: "In pipeline", value: formatMoney(pipeline, store.currency), icon: TrendingUp },
              ].map((s) => (
                <Card key={s.label} className="border-border/70 shadow-none">
                  <CardContent className="p-4">
                    <s.icon className="size-4 text-primary" />
                    <p className="mt-2 font-display text-xl font-extrabold">{s.value}</p>
                    <p className="text-xs text-muted-foreground">{s.label}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="border-border/70 shadow-none">
                <CardHeader className="pb-2"><CardTitle className="text-base">Recent orders</CardTitle></CardHeader>
                <CardContent className="space-y-2">
                  {(orders ?? []).slice(0, 4).map((o) => (
                    <div key={o._id} className="flex items-center gap-3 rounded-xl border border-border/60 p-3 text-sm">
                      <span className="text-lg">{o.items?.[0]?.emoji ?? "📦"}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{o.ref}</p>
                        <p className="text-xs text-muted-foreground">{timeAgo(o.createdAt)}</p>
                      </div>
                      <span className="font-semibold">{formatMoney(o.total, store.currency)}</span>
                      <Badge variant="secondary">{stageLabel(o.stage)}</Badge>
                    </div>
                  ))}
                  {(orders ?? []).length === 0 && (
                    <p className="py-6 text-center text-sm text-muted-foreground">No orders yet — list products and share your store.</p>
                  )}
                </CardContent>
              </Card>
              <Card className="border-border/70 shadow-none">
                <CardHeader className="pb-2"><CardTitle className="text-base">Stock alerts</CardTitle></CardHeader>
                <CardContent className="space-y-2">
                  {outOfStock.slice(0, 3).map((p) => (
                    <div key={p._id} className="flex items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm">
                      <span className="text-lg">{p.emoji ?? "📦"}</span>
                      <p className="flex-1 truncate">{p.name}</p>
                      <Badge variant="destructive">Out</Badge>
                    </div>
                  ))}
                  {lowStock.slice(0, 3).map((p) => (
                    <div key={p._id} className="flex items-center gap-3 rounded-xl border border-adom-amber/40 bg-adom-amber/10 p-3 text-sm">
                      <span className="text-lg">{p.emoji ?? "📦"}</span>
                      <p className="flex-1 truncate">{p.name}</p>
                      <Badge className="bg-adom-amber font-bold text-adom-deep">{p.stock} left</Badge>
                    </div>
                  ))}
                  {outOfStock.length === 0 && lowStock.length === 0 && (
                    <p className="py-6 text-center text-sm text-muted-foreground">Stock levels look healthy 🌿</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {tab === "add" && (
          <Card className="mt-6 border-border/70 shadow-none">
            <CardHeader><CardTitle>List a new item</CardTitle></CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="p-name">Product name</Label>
                <Input id="p-name" className="mt-1.5" value={pName} onChange={(e) => setPName(e.target.value)} placeholder="e.g. Basecamp Trekking Backpack 45L" />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="p-desc">Description</Label>
                <Textarea id="p-desc" className="mt-1.5" rows={3} value={pDesc} onChange={(e) => setPDesc(e.target.value)} placeholder="What makes it great?" />
              </div>
              <div>
                <Label>Category</Label>
                <Select value={pCat} onValueChange={setPCat}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (<SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="p-brand">Brand (optional)</Label>
                <Input id="p-brand" className="mt-1.5" value={pBrand} onChange={(e) => setPBrand(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="p-price">Price (USD)</Label>
                <Input id="p-price" type="number" min={0} step="0.01" className="mt-1.5" value={pPrice} onChange={(e) => setPPrice(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="p-old">Compare-at price (optional)</Label>
                <Input id="p-old" type="number" min={0} step="0.01" className="mt-1.5" value={pOldPrice} onChange={(e) => setPOldPrice(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="p-stock">Stock</Label>
                <Input id="p-stock" type="number" min={0} className="mt-1.5" value={pStock} onChange={(e) => setPStock(e.target.value)} />
              </div>
              <div>
                <Label>Type</Label>
                <div className="mt-1.5 flex gap-2">
                  <button onClick={() => setPIsService(false)} className={`rounded-lg border px-3.5 py-2 text-sm font-medium ${!pIsService ? "border-primary bg-secondary text-primary" : "border-border text-muted-foreground"}`}>Product</button>
                  <button onClick={() => setPIsService(true)} className={`rounded-lg border px-3.5 py-2 text-sm font-medium ${pIsService ? "border-primary bg-secondary text-primary" : "border-border text-muted-foreground"}`}>Service</button>
                  {!pIsService && (
                    <>
                      <button onClick={() => setPCondition("new")} className={`rounded-lg border px-3.5 py-2 text-sm font-medium capitalize ${pCondition === "new" ? "border-primary bg-secondary text-primary" : "border-border text-muted-foreground"}`}>New</button>
                      <button onClick={() => setPCondition("used")} className={`rounded-lg border px-3.5 py-2 text-sm font-medium capitalize ${pCondition === "used" ? "border-primary bg-secondary text-primary" : "border-border text-muted-foreground"}`}>Used</button>
                    </>
                  )}
                </div>
              </div>
              <div>
                <Label>Icon</Label>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {EMOJIS.map((e) => (
                    <button key={e} onClick={() => setPEmoji(e)} className={`flex size-9 items-center justify-center rounded-lg border text-lg ${pEmoji === e ? "border-primary bg-secondary" : "border-border"}`}>{e}</button>
                  ))}
                </div>
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="p-specs">Specs (one per line)</Label>
                <Textarea id="p-specs" className="mt-1.5" rows={2} value={pSpecs} onChange={(e) => setPSpecs(e.target.value)} placeholder={"45L volume\nRain cover included"} />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={pExpress} onCheckedChange={setPExpress} />
                Offer express local delivery
              </label>
              <div className="sm:col-span-2">
                <Button size="lg" disabled={adding} onClick={handleAddProduct}>
                  <Plus className="mr-2 size-4" /> {adding ? "Listing…" : "List product"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {tab === "products" && (
          <div className="mt-6 space-y-3">
            {(products ?? []).length === 0 && (
              <Card className="border-dashed shadow-none">
                <CardContent className="p-10 text-center">
                  <Box className="mx-auto size-10 text-muted-foreground" />
                  <p className="mt-3 font-display font-bold">No products yet</p>
                  <Button className="mt-4" onClick={() => setTab("add")}><Plus className="mr-2 size-4" /> Add your first product</Button>
                </CardContent>
              </Card>
            )}
            {(products ?? []).map((p) => (
              <Card key={p._id} className="border-border/70 py-0 shadow-none">
                <CardContent className="flex flex-wrap items-center gap-3 p-4">
                  <span className="flex size-12 items-center justify-center rounded-xl bg-secondary text-xl">{p.emoji ?? "📦"}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{p.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatMoney(p.price, store.currency)} · stock {p.stock} · {p.condition}{p.kind === "service" ? " · service" : ""} · ★ {p.rating?.toFixed(1) ?? "—"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      {p.active !== false ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                      <Switch checked={p.active !== false} onCheckedChange={(v) => void updateProduct({ id: p._id, active: v })} />
                    </label>
                    <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" aria-label="Delete product" onClick={() => void removeProduct({ id: p._id })}>
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {tab === "orders" && (
          <div className="mt-6 space-y-3">
            {(orders ?? []).length === 0 && (
              <Card className="border-dashed shadow-none">
                <CardContent className="p-10 text-center">
                  <Package className="mx-auto size-10 text-muted-foreground" />
                  <p className="mt-3 font-display font-bold">No orders yet</p>
                </CardContent>
              </Card>
            )}
            {(orders ?? []).map((o) => (
              <Card key={o._id} className="border-border/70 py-0 shadow-none">
                <CardContent className="p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-secondary text-xl">{o.items?.[0]?.emoji ?? "📦"}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold">{o.ref} · {formatMoney(o.total, store.currency)}</p>
                      <p className="text-xs text-muted-foreground">{(o.items ?? []).map((it) => `${it.name} ×${it.qty}`).join(", ")}</p>
                      <p className="text-xs text-muted-foreground">Ship to {o.address}, {o.city} · {timeAgo(o.createdAt)}</p>
                    </div>
                    <Badge variant="secondary">{stageLabel(o.stage)}</Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-border/60 pt-3">
                    {o.stage === "placed" && (
                      <Button size="sm" onClick={() => void advance({ orderId: o._id, nextStage: "seller_confirmed" })}>Confirm order</Button>
                    )}
                    {o.stage === "seller_confirmed" && (
                      <Button size="sm" onClick={() => void advance({ orderId: o._id, nextStage: "preparing" })}>Start preparing</Button>
                    )}
                    {o.stage === "preparing" && !o.riderId && (
                      <p className="text-xs text-muted-foreground">Waiting for a rider to accept pickup…</p>
                    )}
                    {o.stage === "preparing" && o.riderId && (
                      <Button size="sm" onClick={() => void advance({ orderId: o._id, nextStage: "picked_up" })}>Hand to rider</Button>
                    )}
                    {o.stage === "picked_up" && (<p className="text-xs text-muted-foreground">Rider has the pack — tracking live.</p>)}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {tab === "profile" && (
          <Card className="mt-6 border-border/70 shadow-none">
            <CardHeader><CardTitle>Store profile</CardTitle></CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 text-sm text-muted-foreground">
                <p><strong className="text-foreground">Name:</strong> {store.name}</p>
                <p><strong className="text-foreground">Tagline:</strong> {store.tagline ?? "—"}</p>
                <p><strong className="text-foreground">Location:</strong> {store.city}, {store.country}</p>
                <p><strong className="text-foreground">Currency:</strong> {store.currency ?? "USD"}</p>
                <p><strong className="text-foreground">Rating:</strong> ★ {store.rating?.toFixed(1) ?? "—"}</p>
                <p><strong className="text-foreground">Verification:</strong> {store.verified ? "Verified seller" : "Pending review"}</p>
              </div>
              <div className="rounded-2xl border border-dashed border-primary/40 bg-secondary/50 p-4 text-sm">
                <p className="font-semibold">Coming in v2</p>
                <ul className="mt-2 space-y-1 text-muted-foreground">
                  <li>• Promotions & discount codes</li>
                  <li>• Delivery settings & service radius</li>
                  <li>• Payout account management</li>
                  <li>• Review replies</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
