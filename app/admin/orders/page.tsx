"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";

const statusColors: Record<string, string> = {
  placed: "bg-[#EEF0E4] text-[#2C4636]",
  confirmed: "bg-blue-100 text-blue-800",
  packed: "bg-amber-100 text-amber-800",
  shipped: "bg-indigo-100 text-indigo-800",
  delivered: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-red-100 text-red-800",
};

const statusOptions = [
  { value: "all", label: "All statuses" },
  { value: "placed", label: "Placed" },
  { value: "confirmed", label: "Confirmed" },
  { value: "packed", label: "Packed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

export default function AdminOrdersPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState(searchParams.get("status") ?? "all");
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [pageNum, setPageNum] = useState(Math.max(1, parseInt(searchParams.get("page") ?? "1", 10)));
  const qInputRef = useState<HTMLInputElement | null>(null);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (status !== "all") params.set("status", status);
      if (q) params.set("q", q);
      params.set("page", pageNum.toString());
      const res = await fetch(`/api/admin/orders?${params.toString()}`);
      const data = await res.json();
      setOrders(data.orders || []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
    } catch (error) {
      console.error("Failed to fetch orders:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [status, q, pageNum]);

  const handleFilter = (newStatus?: string, newQ?: string, newPage?: number) => {
    const params = new URLSearchParams(searchParams);
    if (newStatus !== undefined) {
      if (newStatus === "all") params.delete("status");
      else params.set("status", newStatus);
    }
    if (newQ !== undefined) {
      if (newQ) params.set("q", newQ);
      else params.delete("q");
    }
    if (newPage !== undefined) params.set("page", newPage.toString());
    router.push(`/admin/orders?${params.toString()}`);
  };

  return (
      <div className="flex min-h-screen flex-col">
        <main className="flex-1">
          <nav className="border-b border-[#DCE4D9] bg-white" aria-label="Admin navigation">
            <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
              <ul className="flex flex-wrap gap-1 overflow-x-auto pb-2" role="tablist">
                <li role="presentation"><Link href="/admin" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Overview</Link></li>
                <li role="presentation"><Link href="/admin/products" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Products</Link></li>
                <li role="presentation"><Link href="/admin/orders" className="whitespace-nowrap rounded-lg bg-[#EAF2E8] px-4 py-2 text-sm font-medium text-emerald-800" role="tab" aria-selected="true">Orders</Link></li>
                <li role="presentation"><Link href="/admin/sellers" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Sellers</Link></li>
                <li role="presentation"><Link href="/admin/customers" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Customers</Link></li>
                <li role="presentation"><Link href="/admin/commissions" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Commissions</Link></li>
                <li role="presentation"><Link href="/admin/payments" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Payments</Link></li><li role="presentation"><Link href="/admin/payouts" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Payouts</Link></li>
                <li role="presentation"><Link href="/admin/refunds" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Refunds</Link></li>
                <li role="presentation"><Link href="/admin/disputes" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Disputes</Link></li>
                <li role="presentation"><Link href="/admin/categories" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Categories</Link></li>
                <li role="presentation"><Link href="/admin/settings" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Settings</Link></li>
              </ul>
            </div>
          </nav>
          <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-[#183B27]">Orders</h1>
                <p className="mt-1 text-[#6A7D70]">Manage customer orders</p>
              </div>
            </div>

            <div className="mb-6 flex flex-wrap gap-3">
              <form onSubmit={(e) => { e.preventDefault(); handleFilter(status, qInputRef[0]?.value); }} className="flex items-center gap-2">
                <input
                  ref={qInputRef[1]}
                  type="search"
                  defaultValue={q}
                  placeholder="Search orders, customers..."
                  className="rounded-lg border border-[#D5DECF] px-3 py-2 text-sm outline-none focus:border-[#047857] focus:ring-1 focus:ring-[#047857] w-64"
                />
                <select
                  value={status}
                  onChange={(e) => handleFilter(e.target.value, qInputRef[0]?.value)}
                  className="rounded-lg border border-[#D5DECF] px-3 py-2 text-sm outline-none focus:border-[#047857] focus:ring-1 focus:ring-[#047857]"
                >
                  {statusOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <button type="submit" className="sr-only">Filter</button>
              </form>
            </div>

            {loading ? (
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-12 text-center">
                <p className="text-[#6A7D70]">Loading...</p>
              </div>
            ) : orders.length === 0 ? (
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-12 text-center">
                <p className="text-[#6A7D70]">No orders found.</p>
              </div>
            ) : (
              <>
                <div className="rounded-xl border border-[#DCE4D9] bg-white overflow-hidden">
                  <table className="w-full" role="table">
                    <thead className="bg-[#EEF0E4]">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Order</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Customer</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Date</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Items</th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Total</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3E9DC]">
                      {orders.map((order: any) => (
                        <tr key={order.id} className="hover:bg-[#EEF0E4]">
                          <td className="px-6 py-4">
                            <Link href={`/admin/orders/${order.id}`} className="font-medium text-emerald-700 hover:underline">
                              {order.reference}
                            </Link>
                            <p className="text-xs text-[#6A7D70]">#{order.id.slice(0, 8)}</p>
                          </td>
                          <td className="px-6 py-4 text-sm text-[#3E5648]">
                            {order.customer?.name ?? "—"}
                            <p className="text-xs text-[#6A7D70]">{order.customer?.email ?? ""}</p>
                          </td>
                          <td className="px-6 py-4 text-sm text-[#3E5648]">
                            {new Date(order.createdAt).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[order.status] ?? "bg-[#EEF0E4] text-[#2C4636]"}`}>
                              {order.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right text-sm text-[#3E5648]">{order.itemCount}</td>
                          <td className="px-6 py-4 text-right text-sm font-medium text-[#183B27]">₦{order.total.toLocaleString()}</td>
                          <td className="px-6 py-4 text-right">
                            <Link href={`/admin/orders/${order.id}`} className="text-sm font-medium text-emerald-700 hover:underline">View</Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {totalPages > 1 && (
                  <nav className="mt-6 flex items-center justify-center gap-2" aria-label="Pagination">
                    {pageNum > 1 && (
                      <button onClick={() => handleFilter(undefined, undefined, pageNum - 1)} className="rounded-lg border border-[#D5DECF] px-3 py-2 text-sm hover:bg-[#EEF0E4]">Previous</button>
                    )}
                    <span className="px-3 py-2 text-sm text-[#3E5648]">Page {pageNum} of {totalPages}</span>
                    {pageNum < totalPages && (
                      <button onClick={() => handleFilter(undefined, undefined, pageNum + 1)} className="rounded-lg border border-[#D5DECF] px-3 py-2 text-sm hover:bg-[#EEF0E4]">Next</button>
                    )}
                  </nav>
                )}
              </>
            )}
          </div>
        </main>
      </div>
  );
}