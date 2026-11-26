import { useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { SiteHeader, SiteFooter } from "@/components/site";
import { ProductCard } from "@/components/ProductCard";
import { CATEGORIES, CATEGORY_MAP } from "@/lib/adom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Filter, Search, SlidersHorizontal, Store } from "lucide-react";
import { Link, useSearchParams } from "react-router";

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const category = params.get("category") ?? "all";
  const q = params.get("q") ?? "";
  const condition = params.get("condition") ?? "all";
  const express = params.get("express") === "1";
  const minRating = params.get("rating") ?? "any";
  const maxPrice = params.get("max") ?? "";
  const storeId = params.get("store") ?? "";
  const [searchDraft, setSearchDraft] = useState(q);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const products = useQuery(api.products.list, {
    search: q || undefined,
    category: category !== "all" ? category : undefined,
    condition: condition !== "all" ? condition : undefined,
    expressOnly: express || undefined,
    minRating: minRating !== "any" ? Number(minRating) : undefined,
    maxPrice: maxPrice ? Number(maxPrice) : undefined,
    storeId: (storeId as never) || undefined,
  });
  const store = useQuery(
    api.stores.byId,
    storeId ? ({ id: storeId } as never) : "skip",
  );

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value === null || value === "" || value === "all" || value === "any") {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setParams(next, { replace: true });
  };

  const activeCategory = category !== "all" ? CATEGORY_MAP.get(category as never) : undefined;
  const currency = (store as { currency?: string } | undefined)?.currency;

  const toggleExpress = () => setParam("express", express ? null : "1");

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        {/* Search + filter row */}
        <div className="flex items-center gap-3">
          <form
            className="relative flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              setParam("q", searchDraft || null);
            }}
          >
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              placeholder="Search products, brands, stores…"
              className="h-11 rounded-xl bg-card pl-9"
            />
          </form>
          <Button
            variant="outline"
            className="h-11 shrink-0 rounded-xl"
            onClick={() => setFiltersOpen((v) => !v)}
          >
            <SlidersHorizontal className="mr-2 size-4" />
            Filters
          </Button>
        </div>

        {/* Category chips */}
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          <button
            onClick={() => setParam("category", null)}
            className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
              category === "all"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:border-primary/40"
            }`}
          >
            All
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setParam("category", cat.id)}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                category === cat.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:border-primary/40"
              }`}
            >
              <cat.icon className="size-3.5" />
              {cat.label}
            </button>
          ))}
        </div>

        {/* Filter panel */}
        {filtersOpen && (
          <Card className="mt-4 border-border/70 shadow-none">
            <CardContent className="grid gap-5 p-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Condition
                </Label>
                <div className="mt-2 space-y-2">
                  {["new", "used"].map((c) => (
                    <label key={c} className="flex items-center gap-2 text-sm capitalize">
                      <Checkbox
                        checked={condition === c}
                        onCheckedChange={() => setParam("condition", condition === c ? null : c)}
                      />
                      {c === "used" ? "Used / pre-loved" : "Brand new"}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Max price (USD)
                </Label>
                <Input
                  type="number"
                  min={0}
                  placeholder="e.g. 50"
                  className="mt-2"
                  value={maxPrice}
                  onChange={(e) => setParam("max", e.target.value || null)}
                />
              </div>
              <div>
                <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Minimum rating
                </Label>
                <Select value={minRating} onValueChange={(v) => setParam("rating", v)}>
                  <SelectTrigger className="mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">Any rating</SelectItem>
                    <SelectItem value="4.5">★ 4.5 & up</SelectItem>
                    <SelectItem value="4">★ 4.0 & up</SelectItem>
                    <SelectItem value="3.5">★ 3.5 & up</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Delivery
                </Label>
                <label className="mt-2 flex items-center gap-2 text-sm">
                  <Checkbox checked={express} onCheckedChange={toggleExpress} />
                  Express delivery available
                </label>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Heading */}
        <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              {activeCategory ? activeCategory.label : q ? `Results for “${q}”` : "All products"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {activeCategory?.blurb ?? "Everything on the market, from nearby and worldwide"}
            </p>
          </div>
          <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Filter className="size-4" />
            {products?.length ?? 0} products
          </span>
        </div>

        {storeId && store && (
          <div className="mt-3 flex items-center justify-between rounded-xl border border-primary/30 bg-secondary px-4 py-2.5 text-sm">
            <span className="flex items-center gap-2">
              <Store className="size-4 text-primary" />
              Showing products from <strong>{(store as { name?: string }).name}</strong>
            </span>
            <Button variant="ghost" size="sm" onClick={() => setParam("store", null)}>
              Clear
            </Button>
          </div>
        )}

        {/* Grid */}
        {products === undefined ? (
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-2xl bg-muted" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="mt-16 text-center">
            <p className="text-4xl">🧭</p>
            <p className="mt-3 font-display text-lg font-bold">No products found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try clearing filters or searching a different trail.
            </p>
            <Button className="mt-4" variant="outline" onClick={() => setParams({}, { replace: true })}>
              Reset filters
            </Button>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p._id} product={p} currency={currency} />
            ))}
          </div>
        )}

        {/* Sell CTA */}
        <div className="mt-12 rounded-2xl border border-dashed border-primary/40 bg-secondary/60 p-6 text-center">
          <p className="font-display text-lg font-bold">Have something to sell?</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Open your own Adom storefront in minutes — list new or used items and services.
          </p>
          <Button className="mt-4" asChild>
            <Link to="/sell">Start selling</Link>
          </Button>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
