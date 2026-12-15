import type { Metadata } from "next";
import Link from "next/link";
import { getAdminRefunds } from "../../lib/admin";
import { RefundsFilter } from "./RefundsFilter";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Refunds",
  description: "Manage refunds",
};

const statusColors: Record<string, string> = {
  requested: "bg-amber-100 text-amber-800",
  approved: "bg-blue-100 text-blue-800",
  processed: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-800",
};

export default async function AdminRefundsPage(searchParams: Promise<{ status?: string; page?: string }>) {
  const { status, page } = await searchParams;
  const { refunds, total, totalPages } = await getAdminRefunds({ status, page });

  const pageNum = Math.max(1, parseInt(page ?? "1", 10));

  return (
      <div className="flex min-h-screen flex-col">
        <main className="flex-1">
          <nav className="border-b border-[#DCE4D9] bg-white" aria-label="Admin navigation">
            <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
              <ul className="flex flex-wrap gap-1 overflow-x-auto pb-2" role="tablist">
                <li role="presentation"><Link href="/admin" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Overview</Link></li>
                <li role="presentation"><Link href="/admin/products" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Products</Link></li>
                <li role="presentation"><Link href="/admin/orders" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Orders</Link></li>
                <li role="presentation"><Link href="/admin/sellers" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Sellers</Link></li>
                <li role="presentation"><Link href="/admin/customers" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Customers</Link></li>
                <li role="presentation"><Link href="/admin/commissions" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Commissions</Link></li>
                <li role="presentation"><Link href="/admin/payments" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Payments</Link></li><li role="presentation"><Link href="/admin/payouts" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Payouts</Link></li>
                <li role="presentation"><Link href="/admin/refunds" className="whitespace-nowrap rounded-lg bg-[#EAF2E8] px-4 py-2 text-sm font-medium text-emerald-800" role="tab" aria-selected="true">Refunds</Link></li>
                <li role="presentation"><Link href="/admin/disputes" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Disputes</Link></li>
                <li role="presentation"><Link href="/admin/categories" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Categories</Link></li>
                <li role="presentation"><Link href="/admin/settings" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Settings</Link></li>
              </ul>
            </div>
          </nav>
          <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-[#183B27]">Refunds</h1>
                <p className="mt-1 text-[#6A7D70]">Manage customer refund requests</p>
              </div>
            </div>

            <div className="mb-6 flex flex-wrap gap-3">
              <RefundsFilter status={status ?? ""} />
            </div>

            {refunds.length === 0 ? (
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-12 text-center">
                <p className="text-[#6A7D70]">No refunds found.</p>
              </div>
            ) : (
              <>
                <div className="rounded-xl border border-[#DCE4D9] bg-white overflow-hidden">
                  <table className="w-full" role="table">
                    <thead className="bg-[#EEF0E4]">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Date</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Refund Ref</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Payment ID</th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Amount</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3E9DC]">
                      {refunds.map((refund) => (
                        <tr key={refund.id} className="hover:bg-[#EEF0E4]">
                          <td className="px-6 py-4">
                            <p className="font-medium text-[#183B27]">{new Date(refund.created_at).toLocaleDateString()}</p>
                            <p className="text-xs text-[#6A7D70]">#{refund.id.slice(0, 8)}</p>
                          </td>
                          <td className="px-6 py-4 text-sm text-[#3E5648] font-mono">{refund.refund_ref}</td>
                          <td className="px-6 py-4 text-sm text-[#3E5648] font-mono">{refund.payment_id.slice(0, 12)}...</td>
                          <td className="px-6 py-4 text-right font-semibold text-[#183B27]">₦{Number(refund.amount).toLocaleString()}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[refund.status] ?? "bg-[#EEF0E4] text-[#2C4636]"}`}>
                              {refund.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            {refund.status === "requested" && (
                              <>
                                <form action="/api/admin/refunds" method="post" className="inline mr-2">
                                  <input type="hidden" name="refundId" value={refund.id} />
                                  <input type="hidden" name="action" value="approve" />
                                  <button type="submit" className="text-sm font-medium text-emerald-700 hover:underline">Approve</button>
                                </form>
                                <form action="/api/admin/refunds" method="post" className="inline">
                                  <input type="hidden" name="refundId" value={refund.id} />
                                  <input type="hidden" name="action" value="reject" />
                                  <button type="submit" className="text-sm font-medium text-red-600 hover:underline">Reject</button>
                                </form>
                              </>
                            )}
                            {refund.status === "approved" && (
                              <form action="/api/admin/refunds" method="post" className="inline">
                                <input type="hidden" name="refundId" value={refund.id} />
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
                      <Link href={`/admin/refunds?page=${pageNum - 1}${status ? `&status=${status}` : ""}`} className="rounded-lg border border-[#D5DECF] px-3 py-2 text-sm hover:bg-[#EEF0E4]">Previous</Link>
                    )}
                    <span className="px-3 py-2 text-sm text-[#3E5648]">Page {pageNum} of {totalPages}</span>
                    {pageNum < totalPages && (
                      <Link href={`/admin/refunds?page=${pageNum + 1}${status ? `&status=${status}` : ""}`} className="rounded-lg border border-[#D5DECF] px-3 py-2 text-sm hover:bg-[#EEF0E4]">Next</Link>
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


