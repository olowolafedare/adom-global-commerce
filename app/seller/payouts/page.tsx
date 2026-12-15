import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "../../lib/auth";
import { getSellerPayouts, getSellerEarnings } from "../../lib/seller";
import { SiteHeader } from "../../components/SiteHeader";
import { query } from "../../lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Payouts",
  description: "Manage your payouts",
};

const statusColors: Record<string, string> = {
  requested: "bg-amber-100 text-amber-800",
  approved: "bg-blue-100 text-blue-800",
  processed: "bg-emerald-100 text-emerald-800",
  failed: "bg-red-100 text-red-800",
};

const eventTypeLabels: Record<string, string> = {
  requested: "Requested",
  approved: "Approved",
  processed: "Processed",
  failed: "Failed",
  reversed: "Reversed",
};

export default async function SellerPayoutsPage() {
  const user = await currentUser();
  if (!user) return <script>window.location.href = "/auth/start?next=/seller/payouts";</script>;

  const rows = await query<{ id: string }>(
    `select sp.id from seller_profiles sp
       join seller_members sm on sm.seller_id = sp.id
      where sm.user_id = $1 and sm.is_active = true limit 1`,
    [user.id],
  );
  if (!rows.length) return <script>window.location.href = "/seller/register";</script>;

  const sellerId = rows[0].id;
  const [payouts, earnings] = await Promise.all([
    getSellerPayouts(sellerId),
    getSellerEarnings(sellerId),
  ]);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <SiteHeader user={user} isSeller={true} categories={[]} />
        <main className="flex-1">
          <nav className="border-b border-[#DCE4D9] bg-white" aria-label="Seller navigation">
            <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
              <ul className="flex flex-wrap gap-1 overflow-x-auto pb-2" role="tablist">
                <li role="presentation"><Link href="/seller/dashboard" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Dashboard</Link></li>
                <li role="presentation"><Link href="/seller/products" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Products</Link></li>
                <li role="presentation"><Link href="/seller/orders" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Orders</Link></li>
                <li role="presentation"><Link href="/seller/earnings" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Earnings</Link></li>
                <li role="presentation"><Link href="/seller/payouts" className="whitespace-nowrap rounded-lg bg-[#EAF2E8] px-4 py-2 text-sm font-medium text-emerald-800" role="tab" aria-selected="true">Payouts</Link></li>
                <li role="presentation"><Link href="/seller/store" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Store</Link></li>
                <li role="presentation"><Link href="/seller/settings" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Settings</Link></li>
              </ul>
            </div>
          </nav>
          <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-8 flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-[#183B27]">Payouts</h1>
                <p className="mt-1 text-[#6A7D70]">Request and track payouts to your bank account</p>
              </div>
              {Number(earnings.available) > 0 && (
                <form action="/api/seller/payouts/request" method="post">
                  <button type="submit" className="rounded-xl bg-emerald-700 px-6 py-3 text-base font-bold text-white hover:bg-emerald-800">
                    Request payout (₦{Number(earnings.available).toLocaleString()})
                  </button>
                </form>
              )}
            </div>

            <div className="mb-8 grid gap-6 sm:grid-cols-3">
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                <p className="text-sm text-[#6A7D70]">Available balance</p>
                <p className="mt-2 text-3xl font-bold text-emerald-700">₦{Number(earnings.available).toLocaleString()}</p>
                <p className="mt-2 text-sm text-[#6A7D70]">Ready for payout</p>
              </div>
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                <p className="text-sm text-[#6A7D70]">Pending</p>
                <p className="mt-2 text-3xl font-bold text-amber-700">₦{Number(earnings.pending).toLocaleString()}</p>
                <p className="mt-2 text-sm text-[#6A7D70]">Awaiting delivery confirmation</p>
              </div>
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                <p className="text-sm text-[#6A7D70]">Total paid out</p>
                <p className="mt-2 text-3xl font-bold text-[#183B27]">
                  ₦{payouts.filter(p => p.status === "processed").reduce((sum, p) => sum + Number(p.amount), 0).toLocaleString()}
                </p>
              </div>
            </div>

            {payouts.length === 0 ? (
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-12 text-center">
                <p className="text-[#6A7D70]">No payouts yet.</p>
                {Number(earnings.available) > 0 && (
                  <form action="/api/seller/payouts/request" method="post" className="mt-4">
                    <button type="submit" className="rounded-xl bg-emerald-700 px-6 py-3 text-base font-bold text-white hover:bg-emerald-800">
                      Request your first payout
                    </button>
                  </form>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-[#DCE4D9] bg-white overflow-hidden">
                <table className="w-full" role="table">
                  <thead className="bg-[#EEF0E4]">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Amount</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Processed</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {payouts.map((payout) => (
                      <tr key={payout.id} className="hover:bg-[#EEF0E4]">
                        <td className="px-6 py-4">
                          <p className="font-medium text-[#183B27]">{new Date(payout.requested_at).toLocaleDateString()}</p>
                          <p className="text-xs text-[#6A7D70]">#{payout.id.slice(0, 8)}</p>
                        </td>
                        <td className="px-6 py-4 font-semibold text-[#183B27]">₦{Number(payout.amount).toLocaleString()}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[payout.status] ?? "bg-slate-100 text-slate-800"}`}>
                            {payout.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-700">
                          {payout.processed_at ? new Date(payout.processed_at).toLocaleDateString() : "—"}
                        </td>
                        <td className="px-6 py-4">
                          <details className="text-sm">
                            <summary className="text-emerald-700 hover:underline cursor-pointer">View timeline</summary>
                            <div className="mt-2 space-y-1">
                              {payout.events?.map((event) => (
                                <div key={event.id} className="flex items-center gap-2 text-sm text-slate-700">
                                  <span className="text-xs text-[#6A7D70]">{new Date(event.created_at).toLocaleString()}</span>
                                  <span className="font-medium capitalize">{eventTypeLabels[event.type] ?? event.type}</span>
                                  {event.metadata && <span className="text-slate-400">{event.metadata}</span>}
                                </div>
                              ))}
                            </div>
                          </details>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-8 rounded-xl border border-[#DCE4D9] bg-[#EEF0E4] p-6">
              <h2 className="text-lg font-semibold text-[#183B27]">Payout information</h2>
              <ul className="mt-4 space-y-2 text-sm text-slate-700">
                <li>• Payouts are sent to your registered bank account</li>
                <li>• Processing takes 1-2 business days after request</li>
                <li>• Only earnings from confirmed deliveries are available for payout</li>
                <li>• Minimum payout: ₦1,000</li>
                <li>• Update your bank details in <Link href="/seller/settings" className="text-emerald-700 underline">Settings</Link></li>
              </ul>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}