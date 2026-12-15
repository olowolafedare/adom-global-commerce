import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "../../lib/auth";
import { getSellerOrders } from "../../lib/seller";
import { SiteHeader } from "../../components/SiteHeader";
import { query } from "../../lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Orders",
  description: "Manage your orders",
};

const statusLabels: Record<string, string> = {
  awaiting_processing: "Awaiting processing",
  processing: "Processing",
  ready_for_dispatch: "Ready for dispatch",
  dispatched: "Dispatched",
  in_transit: "In transit",
  delivered: "Delivered",
  delivery_failed: "Delivery failed",
  cancelled: "Cancelled",
  returned: "Returned",
};

const statusColors: Record<string, string> = {
  awaiting_processing: "bg-slate-100 text-slate-800",
  processing: "bg-blue-100 text-blue-800",
  ready_for_dispatch: "bg-amber-100 text-amber-800",
  dispatched: "bg-indigo-100 text-indigo-800",
  in_transit: "bg-purple-100 text-purple-800",
  delivered: "bg-emerald-100 text-emerald-800",
  delivery_failed: "bg-red-100 text-red-800",
  cancelled: "bg-slate-100 text-slate-800",
  returned: "bg-orange-100 text-orange-800",
};

const deliveryActions: Record<string, { label: string; action: string; color: string }[]> = {
  awaiting_processing: [{ label: "Start processing", action: "process", color: "bg-blue-700 hover:bg-blue-800" }],
  processing: [{ label: "Mark ready", action: "ready", color: "bg-amber-700 hover:bg-amber-800" }],
  ready_for_dispatch: [{ label: "Dispatch", action: "dispatch", color: "bg-indigo-700 hover:bg-indigo-800" }],
  dispatched: [{ label: "Mark in transit", action: "in_transit", color: "bg-purple-700 hover:bg-purple-800" }],
  in_transit: [
    { label: "Mark delivered", action: "delivered", color: "bg-emerald-700 hover:bg-emerald-800" },
    { label: "Delivery failed", action: "delivery_failed", color: "bg-red-700 hover:bg-red-800" },
  ],
  delivered: [],
  delivery_failed: [{ label: "Retry delivery", action: "in_transit", color: "bg-purple-700 hover:bg-purple-800" }],
  cancelled: [],
  returned: [],
};

export default async function SellerOrdersPage(searchParams: Promise<{ page?: string; status?: string }>) {
  const user = await currentUser();
  if (!user) return <script>window.location.href = "/auth/start?next=/seller/orders";</script>;

  const rows = await query<{ id: string }>(
    `select sp.id from seller_profiles sp
       join seller_members sm on sm.seller_id = sp.id
      where sm.user_id = $1 and sm.is_active = true limit 1`,
    [user.id],
  );
  if (!rows.length) return <script>window.location.href = "/seller/register";</script>;

  const sellerId = rows[0].id;
  const { page = "1", status } = await searchParams;
  const pageNum = Math.max(1, parseInt(page, 10));
  const { orders, total, totalPages } = await getSellerOrders(sellerId, pageNum, 20, status);

  const statusOptions = [
    { value: "", label: "All statuses" },
    ...Object.entries(statusLabels).map(([value, label]) => ({ value, label })),
  ];

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <SiteHeader user={user} isSeller={true} categories={[]} />
        <main className="flex-1">
          <nav className="border-b border-[#DCE4D9] bg-white" aria-label="Seller navigation">
            <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
              <ul className="flex flex-wrap gap-1 overflow-x-auto pb-2" role="tablist">
                <li role="presentation">
                  <Link href="/seller/dashboard" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Dashboard</Link>
                </li>
                <li role="presentation">
                  <Link href="/seller/products" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Products</Link>
                </li>
                <li role="presentation">
                  <Link href="/seller/orders" className="whitespace-nowrap rounded-lg bg-[#EAF2E8] px-4 py-2 text-sm font-medium text-emerald-800" role="tab" aria-selected="true">Orders</Link>
                </li>
                <li role="presentation">
                  <Link href="/seller/earnings" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Earnings</Link>
                </li>
                <li role="presentation">
                  <Link href="/seller/payouts" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Payouts</Link>
                </li>
                <li role="presentation">
                  <Link href="/seller/store" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Store</Link>
                </li>
                <li role="presentation">
                  <Link href="/seller/settings" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Settings</Link>
                </li>
              </ul>
            </div>
          </nav>
          <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-[#183B27]">Orders</h1>
                <p className="mt-1 text-[#6A7D70]">Manage and fulfil your orders</p>
              </div>
              <form method="get" className="flex items-center gap-2">
                <label htmlFor="status" className="sr-only">Filter by status</label>
                <select
                  id="status"
                  name="status"
                  onChange={(e) => { e.currentTarget.form?.submit(); }}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                >
                  {statusOptions.map((opt) => (
                    <option key={opt.value} value={opt.value} selected={opt.value === status}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <button type="submit" className="sr-only">Filter</button>
              </form>
            </div>

            {orders.length === 0 ? (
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
                        <th className="px-6 py-3 text-right text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Entitlement</th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {orders.map((order) => (
                        <tr key={order.id} className="hover:bg-[#EEF0E4]">
                          <td className="px-6 py-4">
                            <Link href={`/seller/orders/${order.id}`} className="font-medium text-emerald-700 hover:underline">
                              {order.order_ref}
                            </Link>
                            <p className="text-xs text-[#6A7D70]">#{order.id.slice(0, 8)}</p>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-700">
                            {order.address}, {order.city}
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-700">
                            {new Date(order.order_created).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[order.status] ?? "bg-slate-100 text-slate-800"}`}>
                              {statusLabels[order.status] ?? order.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right text-sm text-slate-700">
                            {/* Would need to fetch item count */}
                            -
                          </td>
                          <td className="px-6 py-4 text-right text-sm font-medium text-[#183B27]">
                            ₦{Number(order.entitlement_amount).toLocaleString()}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Link href={`/seller/orders/${order.id}`} className="text-sm font-medium text-emerald-700 hover:underline">View</Link>
                              {deliveryActions[order.status]?.map((act) => (
                                <form key={act.action} action="/api/seller/orders" method="post" className="inline">
                                  <input type="hidden" name="orderId" value={order.id} />
                                  <input type="hidden" name="action" value={act.action} />
                                  <button type="submit" className={`text-sm font-medium text-white rounded-lg px-3 py-1 ${act.color}`}>
                                    {act.label}
                                  </button>
                                </form>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {totalPages > 1 && (
                  <nav className="mt-6 flex items-center justify-center gap-2" aria-label="Pagination">
                    {pageNum > 1 && (
                      <Link href={`/seller/orders?page=${pageNum - 1}${status ? `&status=${status}` : ""}`} className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-[#EEF0E4]">Previous</Link>
                    )}
                    <span className="px-3 py-2 text-sm text-slate-700">Page {pageNum} of {totalPages}</span>
                    {pageNum < totalPages && (
                      <Link href={`/seller/orders?page=${pageNum + 1}${status ? `&status=${status}` : ""}`} className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-[#EEF0E4]">Next</Link>
                    )}
                  </nav>
                )}
              </>
            )}
          </div>
        </main>
      </body>
    </html>
  );
}