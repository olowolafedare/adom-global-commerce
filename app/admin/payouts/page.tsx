import type { Metadata } from "next";
import Link from "next/link";
import { getAdminPayouts } from "\.\./\.\./lib/admin";

export const metadata: Metadata = {
  title: "Payouts",
  description: "Manage seller payouts",
};

const statusColors: Record<string, string> = {
  requested: "bg-amber-100 text-amber-800",
  approved: "bg-blue-100 text-blue-800",
  processed: "bg-emerald-100 text-emerald-800",
  failed: "bg-red-100 text-red-800",
};

export default async function AdminPayoutsPage(searchParams: Promise<{ status?: string; page?: string }>) {
  const { status, page } = await searchParams;
  const { payouts, total, totalPages } = await getAdminPayouts({ status, page });

  const statusOptions = [
    { value: "", label: "All statuses" },
    { value: "requested", label: "Requested" },
    { value: "approved", label: "Approved" },
    { value: "processed", label: "Processed" },
    { value: "failed", label: "Failed" },
  ];

  const pageNum = Math.max(1, parseInt(page ?? "1", 10));

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <main className="flex-1">
          <nav className="border-b border-slate-200 bg-white" aria-label="Admin navigation">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <ul className="flex flex-wrap gap-1 overflow-x-auto pb-2" role="tablist">
                <li role="presentation"><Link href="/admin" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Overview</Link></li>
                <li role="presentation"><Link href="/admin/products" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Products</Link></li>
                <li role="presentation"><Link href="/admin/orders" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Orders</Link></li>
                <li role="presentation"><Link href="/admin/sellers" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Sellers</Link></li>
                <li role="presentation"><Link href="/admin/customers" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Customers</Link></li>
                <li role="presentation"><Link href="/admin/commissions" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Commissions</Link></li>
                <li role="presentation"><Link href="/admin/payouts" className="whitespace-nowrap rounded-lg bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-800" role="tab" aria-selected="true">Payouts</Link></li>
                <li role="presentation"><Link href="/admin/refunds" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Refunds</Link></li>
                <li role="presentation"><Link href="/admin/disputes" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Disputes</Link></li>
                <li role="presentation"><Link href="/admin/categories" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Categories</Link></li>
                <li role="presentation"><Link href="/admin/settings" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Settings</Link></li>
              </ul>
            </div>
          </nav>
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Payouts</h1>
                <p className="mt-1 text-slate-500">Review and process seller payout requests</p>
              </div>
            </div>

            <div className="mb-6 flex flex-wrap gap-3">
              <form method="get" className="flex items-center gap-2">
                <select
                  name="status"
                  value={status ?? ""}
                  onChange={(e) => { e.currentTarget.form?.submit(); }}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                >
                  {statusOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <button type="submit" className="sr-only">Filter</button>
              </form>
            </div>

            {payouts.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
                <p className="text-slate-500">No payouts found.</p>
              </div>
            ) : (
              <>
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <table className="w-full" role="table">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Date</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Seller</th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Amount</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Processed</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {payouts.map((payout) => (
                        <tr key={payout.id} className="hover:bg-slate-50">
                          <td className="px-6 py-4">
                            <p className="font-medium text-slate-900">{new Date(payout.requested_at).toLocaleDateString()}</p>
                            <p className="text-xs text-slate-500">#{payout.id.slice(0, 8)}</p>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-700">
                            <Link href={`/admin/sellers/${payout.seller_id}`} className="text-emerald-700 hover:underline">
                              {payout.seller_store_name}
                            </Link>
                          </td>
                          <td className="px-6 py-4 text-right font-semibold text-slate-900">₦{Number(payout.amount).toLocaleString()}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[payout.status] ?? "bg-slate-100 text-slate-800"}`}>
                              {payout.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-700">
                            {payout.processed_at ? new Date(payout.processed_at).toLocaleDateString() : "—"}
                          </td>
                          <td className="px-6 py-4 text-right">
                            {payout.status === "requested" && (
                              <form action="/api/admin/payouts" method="post" className="inline">
                                <input type="hidden" name="payoutId" value={payout.id} />
                                <input type="hidden" name="action" value="approve" />
                                <button type="submit" className="text-sm font-medium text-emerald-700 hover:underline">Approve</button>
                              </form>
                            )}
                            {payout.status === "approved" && (
                              <form action="/api/admin/payouts" method="post" className="inline">
                                <input type="hidden" name="payoutId" value={payout.id} />
                                <input type="hidden" name="action" value="process" />
                                <button type="submit" className="text-sm font-medium text-emerald-700 hover:underline">Mark processed</button>
                              </form>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {totalPages > 1 && (
                  <nav className="mt-6 flex items-center justify-center gap-2" aria-label="Pagination">
                    {pageNum > 1 && (
                      <Link href={`/admin/payouts?page=${pageNum - 1}${status ? `&status=${status}` : ""}`} className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50">Previous</Link>
                    )}
                    <span className="px-3 py-2 text-sm text-slate-700">Page {pageNum} of {totalPages}</span>
                    {pageNum < totalPages && (
                      <Link href={`/admin/payouts?page=${pageNum + 1}${status ? `&status=${status}` : ""}`} className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50">Next</Link>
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


