import { useCallback, useEffect, useState } from "react";
import { Package, RefreshCw, Search, X } from "lucide-react";
import { toast } from "sonner";

import { EmptyState, Panel, StatusPill, TableSkeleton } from "@/components/admin/ui";
import { api, type ApiAdminProduct } from "@/lib/api";
import { formatNaira } from "@/lib/catalog";
import { cn } from "@/lib/utils";

const STATUS_FILTERS = ["all", "active", "draft"] as const;

export function AdminProducts() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<ApiAdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await api.adminProducts({ status: statusFilter, q: query.trim() });
      setProducts(result.products);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load the catalogue.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, query]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, query ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [load, query]);

  const togglePublished = async (product: ApiAdminProduct) => {
    if (savingId) return;
    const next = product.status === "active" ? "draft" : "active";
    setSavingId(product.id);
    try {
      await api.adminSetProductStatus(product.id, next);
      setProducts((current) =>
        current.flatMap((item) => {
          if (item.id !== product.id) return [item];
          if (statusFilter !== "all" && next !== statusFilter) return [];
          return [{ ...item, status: next }];
        }),
      );
      toast.success(next === "active" ? "Published to the storefront" : "Moved to draft", {
        description: product.name,
      });
    } catch (cause) {
      toast.error("Could not update this product", {
        description: cause instanceof Error ? cause.message : "Please try again.",
      });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <section>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl tracking-[-0.02em] sm:text-[28px]">Catalogue</h1>
          <p className="mt-1 text-sm text-slate-600">
            Control what shoppers see and keep an eye on price and stock.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="flex h-10 w-fit items-center gap-2 rounded-full border border-[#047857]/15 bg-white px-4 text-[14px] font-semibold text-[#047857] transition hover:bg-[#047857]/6 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw className={cn("size-4", loading && "animate-spin")} />
          Refresh
        </button>
      </div>

      <Panel className="mt-5 p-4 sm:p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by product, seller or category"
            aria-label="Search the catalogue"
            className="h-11 w-full rounded-xl border border-[#047857]/15 bg-[#F8FAFC]/60 pl-9 pr-9 text-sm text-[#0F172A] outline-none transition placeholder:text-slate-400 focus:border-[#047857] focus:bg-white focus:ring-2 focus:ring-[#047857]/10"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setStatusFilter(option)}
              className={cn(
                "h-8 rounded-full px-3 text-xs font-semibold capitalize transition",
                statusFilter === option
                  ? "bg-[#047857] text-[#F8FAFC] shadow-sm"
                  : "bg-[#F8FAFC] text-slate-600 hover:bg-[#047857]/8 hover:text-[#0F172A]",
              )}
            >
              {option === "all" ? "All products" : option}
            </button>
          ))}
        </div>
      </Panel>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <Panel className="mt-4 text-center">
          <p className="text-sm font-medium text-[#B42225]">{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="mt-4 h-10 rounded-full bg-[#047857] px-4 text-sm font-semibold text-white transition hover:bg-[#065F46]"
          >
            Try again
          </button>
        </Panel>
      ) : products.length === 0 ? (
        <Panel className="mt-4">
          <EmptyState
            icon={Package}
            title="Nothing in this shelf"
            body="No products match this search or status. Try another filter, or clear the search."
          />
        </Panel>
      ) : (
        <>
          <div className="mt-4 hidden overflow-hidden rounded-3xl border border-[#047857]/10 bg-white shadow-sm lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="bg-[#F8FAFC] text-[11px] uppercase tracking-[0.12em] text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Product</th>
                    <th className="px-5 py-3 font-semibold">Category</th>
                    <th className="px-5 py-3 font-semibold">Price</th>
                    <th className="px-5 py-3 font-semibold">Stock</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Storefront</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#047857]/8">
                  {products.map((product) => (
                    <tr key={product.id} className="align-middle transition hover:bg-[#F8FAFC]/70">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {product.image ? (
                            <img
                              src={product.image}
                              alt=""
                              loading="lazy"
                              className="size-11 shrink-0 rounded-xl border border-[#047857]/10 object-cover"
                            />
                          ) : (
                            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#ECFDF5] text-[#047857]">
                              <Package className="size-5" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="max-w-[260px] truncate font-medium text-[#0F172A]">
                              {product.name}
                            </p>
                            <p className="max-w-[260px] truncate text-xs text-slate-500">
                              {product.seller}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 capitalize text-slate-600">
                        {product.category.replace(/-/g, " ")}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#0F172A]">{formatNaira(product.price)}</p>
                        {product.oldPrice ? (
                          <p className="text-xs text-slate-400 line-through">
                            {formatNaira(product.oldPrice)}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-5 py-4 text-slate-600">{product.stock}</td>
                      <td className="px-5 py-4">
                        <StatusPill status={product.status} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => void togglePublished(product)}
                          disabled={savingId === product.id}
                          className={cn(
                            "h-9 rounded-full px-3.5 text-xs font-semibold transition disabled:cursor-wait disabled:opacity-60",
                            product.status === "active"
                              ? "border border-[#047857]/15 text-[#047857] hover:bg-[#047857]/6"
                              : "bg-[#047857] text-[#F8FAFC] hover:bg-[#065F46]",
                          )}
                        >
                          {savingId === product.id
                            ? "Saving…"
                            : product.status === "active"
                              ? "Unpublish"
                              : "Publish"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 space-y-3 lg:hidden">
            {products.map((product) => (
              <div
                key={product.id}
                className="rounded-3xl border border-[#047857]/10 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  {product.image ? (
                    <img
                      src={product.image}
                      alt=""
                      loading="lazy"
                      className="size-14 shrink-0 rounded-xl border border-[#047857]/10 object-cover"
                    />
                  ) : (
                    <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-[#ECFDF5] text-[#047857]">
                      <Package className="size-6" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-[#0F172A]">{product.name}</p>
                    <p className="truncate text-xs text-slate-500">{product.seller}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <StatusPill status={product.status} />
                      <span className="text-xs capitalize text-slate-500">
                        {product.category.replace(/-/g, " ")}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#047857]/8 pt-3">
                  <div>
                    <p className="font-semibold text-[#0F172A]">{formatNaira(product.price)}</p>
                    <p className="text-xs text-slate-500">{product.stock} in stock</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void togglePublished(product)}
                    disabled={savingId === product.id}
                    className={cn(
                      "h-9 rounded-full px-3.5 text-xs font-semibold transition disabled:cursor-wait disabled:opacity-60",
                      product.status === "active"
                        ? "border border-[#047857]/15 text-[#047857] hover:bg-[#047857]/6"
                        : "bg-[#047857] text-[#F8FAFC] hover:bg-[#065F46]",
                    )}
                  >
                    {savingId === product.id
                      ? "Saving…"
                      : product.status === "active"
                        ? "Unpublish"
                        : "Publish"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
