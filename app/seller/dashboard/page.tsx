import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "../../lib/auth";
import { getSellerDashboardStats } from "../../lib/seller";
import { SiteHeader } from "../../components/SiteHeader";
import { query } from "../../lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Seller Centre dashboard overview",
};

export default async function SellerDashboardPage() {
  const user = await currentUser();
  if (!user) return <script>window.location.href = "/auth/start?next=/seller/dashboard";</script>;

  const rows = await query<{ id: string }>(
    `select sp.id from seller_profiles sp
       join seller_members sm on sm.seller_id = sp.id
      where sm.user_id = $1 and sm.is_active = true limit 1`,
    [user.id],
  );
  if (!rows.length) return <script>window.location.href = "/seller/register";</script>;

  const sellerId = rows[0].id;
  const stats = await getSellerDashboardStats(sellerId);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <SiteHeader user={user} isSeller={true} categories={[]} />
        <main className="flex-1">
          <nav className="border-b border-[#DCE4D9] bg-white" aria-label="Seller navigation">
            <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
              <ul className="flex flex-wrap gap-1 overflow-x-auto pb-2" role="tablist">
                <li role="presentation">
                  <Link href="/seller/dashboard" className="whitespace-nowrap rounded-lg bg-[#EAF2E8] px-4 py-2 text-sm font-medium text-emerald-800" role="tab" aria-selected="true">Dashboard</Link>
                </li>
                <li role="presentation">
                  <Link href="/seller/products" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Products</Link>
                </li>
                <li role="presentation">
                  <Link href="/seller/orders" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Orders</Link>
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
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-[#183B27]">Dashboard</h1>
              <p className="mt-1 text-[#6A7D70]">Overview of your store performance</p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                <p className="text-sm text-[#6A7D70]">Total products</p>
                <p className="mt-2 text-3xl font-bold text-[#183B27]">{stats.products}</p>
                <Link href="/seller/products" className="mt-4 block text-sm font-medium text-emerald-700 hover:underline">View all products</Link>
              </div>
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                <p className="text-sm text-[#6A7D70]">Total orders</p>
                <p className="mt-2 text-3xl font-bold text-[#183B27]">{stats.orders}</p>
                <Link href="/seller/orders" className="mt-4 block text-sm font-medium text-emerald-700 hover:underline">View all orders</Link>
              </div>
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                <p className="text-sm text-[#6A7D70]">Total earnings (gross)</p>
                <p className="mt-2 text-3xl font-bold text-[#183B27]">₦{Number(stats.totalGross).toLocaleString()}</p>
                <Link href="/seller/earnings" className="mt-4 block text-sm font-medium text-emerald-700 hover:underline">View earnings</Link>
              </div>
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                <p className="text-sm text-[#6A7D70]">Available for payout</p>
                <p className="mt-2 text-3xl font-bold text-emerald-700">₦{Number(stats.deliveredEarnings).toLocaleString()}</p>
                <Link href="/seller/payouts" className="mt-4 block text-sm font-medium text-emerald-700 hover:underline">Request payout</Link>
              </div>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <section className="rounded-xl border border-[#DCE4D9] bg-white">
                <div className="border-b border-[#DCE4D9] px-6 py-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-[#183B27]">Recent products</h2>
                  <Link href="/seller/products" className="text-sm font-medium text-emerald-700 hover:underline">View all</Link>
                </div>
                <div className="divide-y divide-slate-200">
                  {stats.recentProducts.length === 0 ? (
                    <div className="px-6 py-8 text-center text-[#6A7D70]">
                      <p>No products yet.</p>
                      <Link href="/seller/products" className="mt-2 inline-block text-emerald-700 underline">Add your first product</Link>
                    </div>
                  ) : (
                    stats.recentProducts.map((product) => (
                      <Link key={product.id} href={`/seller/products`} className="flex items-center gap-4 px-6 py-4 hover:bg-[#EEF0E4]">
                        <div className="flex-shrink-0 size-12 overflow-hidden rounded-lg bg-[#EEF0E4]">
                          {product.image ? (
                            <img src={product.image} alt={product.name} className="size-full object-cover" />
                          ) : (
                            <div className="size-full flex items-center justify-center text-slate-400">📦</div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-[#183B27] truncate">{product.name}</p>
                          <p className="text-sm text-[#6A7D70] capitalize">{product.status.replace("_", " ")}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-[#183B27]">₦{Number(product.price).toLocaleString()}</p>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </section>

              <section className="rounded-xl border border-[#DCE4D9] bg-white">
                <div className="border-b border-[#DCE4D9] px-6 py-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-[#183B27]">Recent orders</h2>
                  <Link href="/seller/orders" className="text-sm font-medium text-emerald-700 hover:underline">View all</Link>
                </div>
                <div className="divide-y divide-slate-200">
                  {stats.recentOrders.length === 0 ? (
                    <div className="px-6 py-8 text-center text-[#6A7D70]">No orders yet.</div>
                  ) : (
                    stats.recentOrders.map((order) => (
                      <Link key={order.id} href={`/seller/orders/${order.id}`} className="flex items-center justify-between px-6 py-4 hover:bg-[#EEF0E4]">
                        <div>
                          <p className="font-medium text-[#183B27]">Order {order.order_ref}</p>
                          <p className="text-sm text-[#6A7D70] capitalize">{order.status.replace("_", " ")}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-[#183B27]">₦{Number(order.entitlement_amount).toLocaleString()}</p>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </section>
            </div>

            <div className="mt-8 rounded-xl border border-[#DCE4D9] bg-white p-6">
              <h2 className="text-lg font-semibold text-[#183B27]">Quick actions</h2>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link href="/seller/products" className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800">Add product</Link>
                <Link href="/seller/orders" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EEF0E4]">Manage orders</Link>
                <Link href="/seller/store" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EEF0E4]">Edit store</Link>
                <Link href="/seller/settings" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EEF0E4]">Settings</Link>
              </div>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}