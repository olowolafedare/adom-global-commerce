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
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <main className="flex-1">
          <nav className="border-b border-slate-200 bg-white" aria-label="Admin navigation">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <ul className="flex flex-wrap gap-1 overflow-x-auto pb-2" role="tablist">
                <li role="presentation"><Link href="/admin" className="whitespace-nowrap rounded-lg bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-800" role="tab" aria-selected="true">Overview</Link></li>
                <li role="presentation"><Link href="/admin/products" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Products</Link></li>
                <li role="presentation"><Link href="/admin/orders" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Orders</Link></li>
                <li role="presentation"><Link href="/admin/sellers" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Sellers</Link></li>
                <li role="presentation"><Link href="/admin/customers" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Customers</Link></li>
                <li role="presentation"><Link href="/admin/commissions" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Commissions</Link></li>
                <li role="presentation"><Link href="/admin/payouts" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Payouts</Link></li>
                <li role="presentation"><Link href="/admin/refunds" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Refunds</Link></li>
                <li role="presentation"><Link href="/admin/disputes" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Disputes</Link></li>
                <li role="presentation"><Link href="/admin/categories" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Categories</Link></li>
                <li role="presentation"><Link href="/admin/settings" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Settings</Link></li>
              </ul>
            </div>
          </nav>
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-slate-900">Admin Overview</h1>
              <p className="mt-1 text-slate-500">Platform health and key metrics</p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-6">
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <p className="text-sm text-slate-500">Total revenue</p>
                <p className="mt-2 text-3xl font-bold text-emerald-700">₦{overview.stats.revenue.toLocaleString()}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <p className="text-sm text-slate-500">Total orders</p>
                <p className="mt-2 text-3xl font-bold text-slate-900">{overview.stats.orders.toLocaleString()}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <p className="text-sm text-slate-500">Open orders</p>
                <p className="mt-2 text-3xl font-bold text-amber-700">{overview.stats.openOrders.toLocaleString()}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <p className="text-sm text-slate-500">Customers</p>
                <p className="mt-2 text-3xl font-bold text-slate-900">{overview.stats.customers.toLocaleString()}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <p className="text-sm text-slate-500">Products</p>
                <p className="mt-2 text-3xl font-bold text-slate-900">{overview.stats.products.toLocaleString()}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <p className="text-sm text-slate-500">Live products</p>
                <p className="mt-2 text-3xl font-bold text-emerald-700">{overview.stats.liveProducts.toLocaleString()}</p>
              </div>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <section className="rounded-xl border border-slate-200 bg-white">
                <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-slate-900">Recent orders</h2>
                  <Link href="/admin/orders" className="text-sm font-medium text-emerald-700 hover:underline">View all</Link>
                </div>
                <div className="divide-y divide-slate-200">
                  {overview.recentOrders.length === 0 ? (
                    <div className="px-6 py-8 text-center text-slate-500">No orders yet.</div>
                  ) : (
                    overview.recentOrders.map((order) => (
                      <Link key={order.id} href={`/admin/orders`} className="flex items-center justify-between px-6 py-4 hover:bg-slate-50">
                        <div>
                          <p className="font-medium text-slate-900">{order.reference}</p>
                          <p className="text-sm text-slate-500">{order.customer?.name ?? "Customer"}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-slate-900">₦{order.total.toLocaleString()}</p>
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

              <section className="rounded-xl border border-slate-200 bg-white">
                <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-slate-900">Quick actions</h2>
                </div>
                <div className="p-6 space-y-3">
                  <Link href="/admin/products" className="flex items-center gap-4 rounded-lg border border-slate-200 p-4 hover:bg-slate-50">
                    <div className="grid size-10 place-items-center rounded-lg bg-emerald-100 text-emerald-700">📦</div>
                    <div>
                      <p className="font-medium text-slate-900">Manage products</p>
                      <p className="text-sm text-slate-500">Approve, edit, or remove product listings</p>
                    </div>
                  </Link>
                  <Link href="/admin/sellers" className="flex items-center gap-4 rounded-lg border border-slate-200 p-4 hover:bg-slate-50">
                    <div className="grid size-10 place-items-center rounded-lg bg-blue-100 text-blue-700">👥</div>
                    <div>
                      <p className="font-medium text-slate-900">Manage sellers</p>
                      <p className="text-sm text-slate-500">View and moderate seller accounts</p>
                    </div>
                  </Link>
                  <Link href="/admin/commissions" className="flex items-center gap-4 rounded-lg border border-slate-200 p-4 hover:bg-slate-50">
                    <div className="grid size-10 place-items-center rounded-lg bg-amber-100 text-amber-700">%</div>
                    <div>
                      <p className="font-medium text-slate-900">Commission rates</p>
                      <p className="text-sm text-slate-500">Set platform and category commission rates</p>
                    </div>
                  </Link>
                  <Link href="/admin/payouts" className="flex items-center gap-4 rounded-lg border border-slate-200 p-4 hover:bg-slate-50">
                    <div className="grid size-10 place-items-center rounded-lg bg-purple-100 text-purple-700">💰</div>
                    <div>
                      <p className="font-medium text-slate-900">Payouts</p>
                      <p className="text-sm text-slate-500">Review and process seller payout requests</p>
                    </div>
                  </Link>
                </div>
              </section>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}