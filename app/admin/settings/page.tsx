import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Settings",
  description: "Admin panel settings",
};

export default function AdminSettingsPage() {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <main className="flex-1">
          <nav className="border-b border-[#DCE4D9] bg-white" aria-label="Admin navigation">
            <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
              <ul className="flex flex-wrap gap-1 overflow-x-auto pb-2" role="tablist">
                <li role="presentation"><a href="/admin" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Overview</a></li>
                <li role="presentation"><a href="/admin/products" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Products</a></li>
                <li role="presentation"><a href="/admin/orders" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Orders</a></li>
                <li role="presentation"><a href="/admin/sellers" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Sellers</a></li>
                <li role="presentation"><a href="/admin/customers" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Customers</a></li>
                <li role="presentation"><a href="/admin/commissions" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Commissions</a></li>
                <li role="presentation"><a href="/admin/payouts" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Payouts</a></li>
                <li role="presentation"><a href="/admin/refunds" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Refunds</a></li>
                <li role="presentation"><a href="/admin/disputes" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Disputes</a></li>
                <li role="presentation"><a href="/admin/categories" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Categories</a></li>
                <li role="presentation"><a href="/admin/settings" className="whitespace-nowrap rounded-lg bg-[#EAF2E8] px-4 py-2 text-sm font-medium text-emerald-800" role="tab" aria-selected="true">Settings</a></li>
              </ul>
            </div>
          </nav>
          <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-[#183B27]">Admin settings</h1>
              <p className="mt-1 text-[#6A7D70]">Platform configuration and administration</p>
            </div>

            <section className="mb-8 rounded-xl border border-[#DCE4D9] bg-white p-6">
              <h2 className="text-lg font-semibold text-[#183B27]">Platform settings</h2>
              <dl className="mt-4 space-y-4 text-sm">
                <div>
                  <dt className="text-[#6A7D70]">Platform name</dt>
                  <dd className="mt-1 font-medium text-[#183B27]">Adom Global Commerce</dd>
                </div>
                <div>
                  <dt className="text-[#6A7D70]">Default commission</dt>
                  <dd className="mt-1 font-medium text-[#183B27]">1000 bps (10%)</dd>
                </div>
                <div>
                  <dt className="text-[#6A7D70]">Free delivery threshold</dt>
                  <dd className="mt-1 font-medium text-[#183B27]">₦150,000</dd>
                </div>
                <div>
                  <dt className="text-[#6A7D70]">Base delivery fee</dt>
                  <dd className="mt-1 font-medium text-[#183B27]">₦3,500</dd>
                </div>
                <div>
                  <dt className="text-[#6A7D70]">Minimum payout</dt>
                  <dd className="mt-1 font-medium text-[#183B27]">₦1,000</dd>
                </div>
                <div>
                  <dt className="text-[#6A7D70]">Payout processing time</dt>
                  <dd className="mt-1 font-medium text-[#183B27]">1-2 business days</dd>
                </div>
              </dl>
            </section>

            <section className="mb-8 rounded-xl border border-[#DCE4D9] bg-white p-6">
              <h2 className="text-lg font-semibold text-[#183B27]">Payment webhook</h2>
              <p className="mt-2 text-sm text-[#6A7D70]">Configure payment provider webhook endpoint</p>
              <div className="mt-4 space-y-4">
                <div>
                  <label htmlFor="webhookSecret" className="block text-sm font-medium text-slate-700">Webhook secret</label>
                  <input type="password" id="webhookSecret" placeholder="Enter webhook secret" className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600" />
                </div>
                <div>
                  <label htmlFor="webhookUrl" className="block text-sm font-medium text-slate-700">Webhook URL</label>
                  <input type="url" id="webhookUrl" placeholder="https://example.com/webhook" className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600" />
                </div>
              </div>
              <p className="mt-4 text-xs text-[#6A7D70]">Set PAYMENT_WEBHOOK_SECRET in environment variables for production.</p>
            </section>

            <section className="mb-8 rounded-xl border border-[#DCE4D9] bg-white p-6">
              <h2 className="text-lg font-semibold text-[#183B27]">R2 Storage</h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div>
                  <dt className="text-[#6A7D70]">Public media bucket</dt>
                  <dd className="mt-1 font-medium text-[#183B27]">adom-public-media</dd>
                </div>
                <div>
                  <dt className="text-[#6A7D70]">Private documents bucket</dt>
                  <dd className="mt-1 font-medium text-[#183B27]">adom-private-documents</dd>
                </div>
              </dl>
            </section>

            <section className="mb-8 rounded-xl border border-red-200 bg-red-50 p-6">
              <h2 className="text-lg font-semibold text-red-900">Danger zone</h2>
              <p className="mt-2 text-sm text-red-700">Irreversible administrative actions</p>
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between p-4 border border-red-200 rounded-lg bg-white">
                  <div>
                    <p className="font-medium text-red-900">Clear all audit logs</p>
                    <p className="text-sm text-red-700">Permanently delete all audit log entries</p>
                  </div>
                  <button className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800" disabled>Disabled</button>
                </div>
                <div className="flex items-center justify-between p-4 border border-red-200 rounded-lg bg-white">
                  <div>
                    <p className="font-medium text-red-900">Reset platform commissions</p>
                    <p className="text-sm text-red-700">Restore default commission rates</p>
                  </div>
                  <button className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800" disabled>Disabled</button>
                </div>
              </div>
            </section>
          </div>
        </main>
      </body>
    </html>
  );
}


