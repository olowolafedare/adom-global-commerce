import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "../../lib/auth";
import { getSellerEarnings } from "../../lib/seller";
import { SiteHeader } from "../../components/SiteHeader";
import { query } from "../../lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Earnings",
  description: "View your earnings",
};

export default async function SellerEarningsPage() {
  const user = await currentUser();
  if (!user) return <script>window.location.href = "/auth/start?next=/seller/earnings";</script>;

  const rows = await query<{ id: string }>(
    `select sp.id from seller_profiles sp
       join seller_members sm on sm.seller_id = sp.id
      where sm.user_id = $1 and sm.is_active = true limit 1`,
    [user.id],
  );
  if (!rows.length) return <script>window.location.href = "/seller/register";</script>;

  const sellerId = rows[0].id;
  const earnings = await getSellerEarnings(sellerId);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <SiteHeader user={user} isSeller={true} categories={[]} />
        <main className="flex-1">
          <nav className="border-b border-[#DCE4D9] bg-white" aria-label="Seller navigation">
            <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
              <ul className="flex flex-wrap gap-1 overflow-x-auto pb-2" role="tablist">
                <li role="presentation"><Link href="/seller/dashboard" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Dashboard</Link></li>
                <li role="presentation"><Link href="/seller/products" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Products</Link></li>
                <li role="presentation"><Link href="/seller/orders" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Orders</Link></li>
                <li role="presentation"><Link href="/seller/earnings" className="whitespace-nowrap rounded-lg bg-[#EAF2E8] px-4 py-2 text-sm font-medium text-emerald-800" role="tab" aria-selected="true">Earnings</Link></li>
                <li role="presentation"><Link href="/seller/payouts" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Payouts</Link></li>
                <li role="presentation"><Link href="/seller/store" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Store</Link></li>
                <li role="presentation"><Link href="/seller/settings" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Settings</Link></li>
              </ul>
            </div>
          </nav>
          <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-[#183B27]">Earnings</h1>
              <p className="mt-1 text-[#6A7D70]">Track your store revenue and payouts</p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                <p className="text-sm text-[#6A7D70]">Total gross sales</p>
                <p className="mt-2 text-3xl font-bold text-[#183B27]">₦{Number(earnings.totalGross).toLocaleString()}</p>
              </div>
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                <p className="text-sm text-[#6A7D70]">Platform commission</p>
                <p className="mt-2 text-3xl font-bold text-[#183B27]">₦{Number(earnings.totalCommission).toLocaleString()}</p>
              </div>
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                <p className="text-sm text-[#6A7D70]">Delivered earnings</p>
                <p className="mt-2 text-3xl font-bold text-emerald-700">₦{Number(earnings.deliveredEarnings).toLocaleString()}</p>
              </div>
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                <p className="text-sm text-[#6A7D70]">Available for payout</p>
                <p className="mt-2 text-3xl font-bold text-emerald-700">₦{Number(earnings.available).toLocaleString()}</p>
                {Number(earnings.available) > 0 && (
                  <Link href="/seller/payouts" className="mt-4 block text-sm font-medium text-emerald-700 hover:underline">Request payout →</Link>
                )}
              </div>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <section className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                <h2 className="text-lg font-semibold text-[#183B27]">Pending earnings</h2>
                <p className="mt-1 text-sm text-[#6A7D70]">Earnings awaiting customer delivery confirmation</p>
                <p className="mt-4 text-3xl font-bold text-amber-700">₦{Number(earnings.pending).toLocaleString()}</p>
                <p className="mt-2 text-sm text-[#6A7D70]">Released when customers confirm delivery</p>
              </section>

              <section className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                <h2 className="text-lg font-semibold text-[#183B27]">Recent payouts</h2>
                {earnings.recentPayouts.length === 0 ? (
                  <p className="mt-4 text-[#6A7D70]">No payouts yet.</p>
                ) : (
                  <div className="mt-4 divide-y divide-[#E3E9DC]">
                    {earnings.recentPayouts.map((payout) => (
                      <div key={payout.id} className="py-3 flex items-center justify-between">
                        <div>
                          <p className="font-medium text-[#183B27]">₦{Number(payout.amount).toLocaleString()}</p>
                          <p className="text-sm text-[#6A7D70]">{new Date(payout.requested_at).toLocaleDateString()}</p>
                        </div>
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          payout.status === "requested" ? "bg-amber-100 text-amber-800" :
                          payout.status === "approved" ? "bg-blue-100 text-blue-800" :
                          payout.status === "processed" ? "bg-emerald-100 text-emerald-800" :
                          payout.status === "failed" ? "bg-red-100 text-red-800" :
                          "bg-[#EEF0E4] text-[#2C4636]"
                        }`}>
                          {payout.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                <Link href="/seller/payouts" className="mt-4 block text-sm font-medium text-emerald-700 hover:underline">View all payouts →</Link>
              </section>
            </div>

            <div className="mt-8 rounded-xl border border-[#DCE4D9] bg-[#EEF0E4] p-6">
              <h2 className="text-lg font-semibold text-[#183B27]">How earnings work</h2>
              <ul className="mt-4 space-y-2 text-sm text-[#3E5648]">
                <li>• <strong>Gross sales</strong> — Total order value (items + delivery) for your products</li>
                <li>• <strong>Platform commission</strong> — Adom's fee (default 10%, varies by category)</li>
                <li>• <strong>Your entitlement</strong> = Gross sales − Commission</li>
                <li>• <strong>Pending</strong> — Entitlement held until customer confirms delivery</li>
                <li>• <strong>Available</strong> — Ready to request payout after delivery confirmation</li>
                <li>• <strong>Payouts</strong> — Request anytime; processed within 1-2 business days</li>
              </ul>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}