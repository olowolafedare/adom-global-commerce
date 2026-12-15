import type { Metadata } from "next";
import Link from "next/link";
import { getAdminOverview } from "../lib/admin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Overview",
  description: "Admin panel overview",
};

export default async function AdminOverviewPage() {
  const overview = await getAdminOverview();

  return (
      <div className="flex min-h-screen flex-col">
        <main className="flex-1">
          <nav className="border-b border-[#DCE4D9] bg-white" aria-label="Admin navigation">
            <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
              <ul className="flex flex-wrap gap-1 overflow-x-auto pb-2" role="tablist">
                <li role="presentation"><Link href="/admin" className="whitespace-nowrap rounded-lg bg-[#EAF2E8] px-4 py-2 text-sm font-medium text-emerald-800" role="tab" aria-selected="true">Overview</Link></li>
                <li role="presentation"><Link href="/admin/products" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Products</Link></li>
                <li role="presentation"><Link href="/admin/orders" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Orders</Link></li>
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
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-[#183B27]">Admin Overview</h1>
              <p className="mt-1 text-[#6A7D70]">Platform health and key metrics</p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-6">
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                <p className="text-sm text-[#6A7D70]">Total revenue</p>
                <p className="mt-2 text-3xl font-bold text-emerald-700">₦{overview.stats.revenue.toLocaleString()}</p>
              </div>
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                <p className="text-sm text-[#6A7D70]">Total orders</p>
                <p className="mt-2 text-3xl font-bold text-[#183B27]">{overview.stats.orders.toLocaleString()}</p>
              </div>
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                <p className="text-sm text-[#6A7D70]">Open orders</p>
                <p className="mt-2 text-3xl font-bold text-amber-700">{overview.stats.openOrders.toLocaleString()}</p>
              </div>
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                <p className="text-sm text-[#6A7D70]">Customers</p>
                <p className="mt-2 text-3xl font-bold text-[#183B27]">{overview.stats.customers.toLocaleString()}</p>
              </div>
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                <p className="text-sm text-[#6A7D70]">Products</p>
                <p className="mt-2 text-3xl font-bold text-[#183B27]">{overview.stats.products.toLocaleString()}</p>
              </div>
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                <p className="text-sm text-[#6A7D70]">Live products</p>
                <p className="mt-2 text-3xl font-bold text-emerald-700">{overview.stats.liveProducts.toLocaleString()}</p>
              </div>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <section className="rounded-xl border border-[#DCE4D9] bg-white">
                <div className="border-b border-[#DCE4D9] px-6 py-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-[#183B27]">Recent orders</h2>
                  <Link href="/admin/orders" className="text-sm font-medium text-emerald-700 hover:underline">View all</Link>
                </div>
                <div className="divide-y divide-[#E3E9DC]">
                  {overview.recentOrders.length === 0 ? (
                    <div className="px-6 py-8 text-center text-[#6A7D70]">No orders yet.</div>
                  ) : (
                    overview.recentOrders.map((order) => (
                      <Link key={order.id} href={`/admin/orders`} className="flex items-center justify-between px-6 py-4 hover:bg-[#EEF0E4]">
                        <div>
                          <p className="font-medium text-[#183B27]">{order.reference}</p>
                          <p className="text-sm text-[#6A7D70]">{order.customer?.name ?? "Customer"}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-[#183B27]">₦{order.total.toLocaleString()}</p>
                          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                            order.status === "delivered" ? "bg-emerald-100 text-emerald-800" :
                            order.status === "cancelled" ? "bg-red-100 text-red-800" :
                            "bg-amber-100 text-amber-800"
                          }`}>
                            {order.status}
                          </span>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </section>

              <section className="rounded-xl border border-[#DCE4D9] bg-white">
                <div className="border-b border-[#DCE4D9] px-6 py-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-[#183B27]">Quick actions</h2>
                </div>
                <div className="p-6 space-y-3">
                  <Link href="/admin/products" className="flex items-center gap-4 rounded-lg border border-[#DCE4D9] p-4 hover:bg-[#EEF0E4]">
                    <div className="grid size-10 place-items-center rounded-lg bg-emerald-100 text-emerald-700">📦</div>
                    <div>
                      <p className="font-medium text-[#183B27]">Manage products</p>
                      <p className="text-sm text-[#6A7D70]">Approve, edit, or remove product listings</p>
                    </div>
                  </Link>
                  <Link href="/admin/sellers" className="flex items-center gap-4 rounded-lg border border-[#DCE4D9] p-4 hover:bg-[#EEF0E4]">
                    <div className="grid size-10 place-items-center rounded-lg bg-blue-100 text-blue-700">👥</div>
                    <div>
                      <p className="font-medium text-[#183B27]">Manage sellers</p>
                      <p className="text-sm text-[#6A7D70]">View and moderate seller accounts</p>
                    </div>
                  </Link>
                  <Link href="/admin/commissions" className="flex items-center gap-4 rounded-lg border border-[#DCE4D9] p-4 hover:bg-[#EEF0E4]">
                    <div className="grid size-10 place-items-center rounded-lg bg-amber-100 text-amber-700">%</div>
                    <div>
                      <p className="font-medium text-[#183B27]">Commission rates</p>
                      <p className="text-sm text-[#6A7D70]">Set platform and category commission rates</p>
                    </div>
                  </Link>
                  <Link href="/admin/payouts" className="flex items-center gap-4 rounded-lg border border-[#DCE4D9] p-4 hover:bg-[#EEF0E4]">
                    <div className="grid size-10 place-items-center rounded-lg bg-purple-100 text-purple-700">💰</div>
                    <div>
                      <p className="font-medium text-[#183B27]">Payouts</p>
                      <p className="text-sm text-[#6A7D70]">Review and process seller payout requests</p>
                    </div>
                  </Link>
                </div>
              </section>
            </div>
          </div>
        </main>
      </div>
  );
}