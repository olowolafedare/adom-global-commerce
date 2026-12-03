import { useCallback, useEffect, useState } from "react";
import { ClipboardList, RefreshCw, Search, X } from "lucide-react";
import { toast } from "sonner";

import { EmptyState, Panel, StatusPill, TableSkeleton } from "@/components/admin/ui";
import { api, type ApiAdminOrder } from "@/lib/api";
import { formatNaira } from "@/lib/catalog";
import { cn } from "@/lib/utils";

const STATUS_FILTERS = [
  "all",
  "placed",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
] as const;

const ORDER_STATUSES = [
  "placed",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
] as const;

const formatDate = (value: string) => {
  if (!value) return "Unknown date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export function AdminOrders() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [orders, setOrders] = useState<ApiAdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await api.adminOrders({ status: statusFilter, q: query.trim() });
      setOrders(result.orders);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load orders.");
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

  const changeStatus = async (order: ApiAdminOrder, next: string) => {
    if (next === order.status || savingId) return;
    setSavingId(order.id);
    try {
      await api.adminSetOrderStatus(order.id, next);
      setOrders((current) =>
        current.flatMap((item) => {
          if (item.id !== order.id) return [item];
          if (statusFilter !== "all" && next !== statusFilter) return [];
          return [{ ...item, status: next }];
        }),
      );
      toast.success(`Order ${order.reference} updated`, {
        description: `Now marked ${next}.`,
      });
    } catch (cause) {
      toast.error("Could not update this order", {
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
          <h1 className="font-display text-2xl tracking-[-0.02em] sm:text-[28px]">Orders</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track fulfilment and move each order through the delivery stages.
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
            placeholder="Search by reference, customer or email"
            aria-label="Search orders"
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
              {option}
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
      ) : orders.length === 0 ? (
        <Panel className="mt-4">
          <EmptyState
            icon={ClipboardList}
            title="No orders here yet"
            body="Orders will appear as soon as customers check out. Try another status or clear the search."
          />
        </Panel>
      ) : (
        <>
          <div className="mt-4 hidden overflow-hidden rounded-3xl border border-[#047857]/10 bg-white shadow-sm lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="bg-[#F8FAFC] text-[11px] uppercase tracking-[0.12em] text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Order</th>
                    <th className="px-5 py-3 font-semibold">Customer</th>
                    <th className="px-5 py-3 font-semibold">Items</th>
                    <th className="px-5 py-3 font-semibold">Total</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#047857]/8">
                  {orders.map((order) => (
                    <tr key={order.id} className="align-top transition hover:bg-[#F8FAFC]/70">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#0F172A]">#{order.reference}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {formatDate(order.createdAt)}
                        </p>
                      </td>
                      <td className="max-w-[240px] px-5 py-4">
                        <p className="truncate font-medium text-[#0F172A]">
                          {order.customer.name || "Adom customer"}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {order.customer.email || "No email on file"}
                        </p>
                        <p className="mt-1 truncate text-xs text-slate-500">
                          {order.address}, {order.city}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {order.itemCount} {order.itemCount === 1 ? "item" : "items"}
                      </td>
                      <td className="px-5 py-4 font-semibold text-[#0F172A]">
                        {formatNaira(order.total)}
                      </td>
                      <td className="px-5 py-4">
                        <StatusPill status={order.status} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <select
                          value={order.status}
                          disabled={savingId === order.id}
                          onChange={(event) => void changeStatus(order, event.target.value)}
                          aria-label={`Update status for ${order.reference}`}
                          className="h-9 rounded-xl border border-[#047857]/15 bg-white px-2.5 text-xs font-semibold text-[#0F172A] outline-none transition focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/10 disabled:cursor-wait disabled:opacity-60"
                        >
                          {ORDER_STATUSES.map((option) => (
                            <option key={option} value={option}>
                              {option.charAt(0).toUpperCase() + option.slice(1)}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 space-y-3 lg:hidden">
            {orders.map((order) => (
              <div
                key={order.id}
                className="rounded-3xl border border-[#047857]/10 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#0F172A]">#{order.reference}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <StatusPill status={order.status} />
                </div>
                <div className="mt-3 space-y-1 text-sm">
                  <p className="truncate font-medium text-[#0F172A]">
                    {order.customer.name || "Adom customer"}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {order.customer.email || "No email on file"}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {order.address}, {order.city}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#047857]/8 pt-3">
                  <div>
                    <p className="font-semibold text-[#0F172A]">{formatNaira(order.total)}</p>
                    <p className="text-xs text-slate-500">
                      {order.itemCount} {order.itemCount === 1 ? "item" : "items"}
                    </p>
                  </div>
                  <select
                    value={order.status}
                    disabled={savingId === order.id}
                    onChange={(event) => void changeStatus(order, event.target.value)}
                    aria-label={`Update status for ${order.reference}`}
                    className="h-9 rounded-xl border border-[#047857]/15 bg-white px-2.5 text-xs font-semibold text-[#0F172A] outline-none transition focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/10 disabled:cursor-wait disabled:opacity-60"
                  >
                    {ORDER_STATUSES.map((option) => (
                      <option key={option} value={option}>
                        {option.charAt(0).toUpperCase() + option.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
