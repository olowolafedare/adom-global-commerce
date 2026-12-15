import { useState } from "react";
import Link from "next/link";
import { getAdminCommissions } from "../../lib/admin";

export const dynamic = "force-dynamic";

export default async function AdminCommissionsPage() {
  const commissions = await getAdminCommissions();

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
                <li role="presentation"><Link href="/admin/commissions" className="whitespace-nowrap rounded-lg bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-800" role="tab" aria-selected="true">Commissions</Link></li>
                <li role="presentation"><Link href="/admin/payouts" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Payouts</Link></li>
                <li role="presentation"><Link href="/admin/refunds" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Refunds</Link></li>
                <li role="presentation"><Link href="/admin/disputes" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Disputes</Link></li>
                <li role="presentation"><Link href="/admin/categories" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Categories</Link></li>
                <li role="presentation"><Link href="/admin/settings" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Settings</Link></li>
              </ul>
            </div>
          </nav>
          <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Commission rates</h1>
                <p className="mt-1 text-slate-500">Platform and category commission configuration</p>
              </div>
            </div>

            <div className="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-6">
              <h2 className="text-lg font-semibold text-slate-900">How commissions work</h2>
              <ul className="mt-2 space-y-1 text-sm text-slate-700">
                <li>• <strong>Default commission</strong> — Applied to all categories without a specific override (default: 1000 bps = 10%)</li>
                <li>• <strong>Category overrides</strong> — Specific rates for individual categories that take precedence</li>
                <li>• <strong>Rate (bps)</strong> — Basis points: 100 bps = 1%, 1000 bps = 10%, 50000 bps = 500%</li>
                <li>• <strong>Enabled</strong> — Disabled commissions are ignored; default applies instead</li>
              </ul>
            </div>

            <CommissionForm />

            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <table className="w-full" role="table">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Scope</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Category</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Rate</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Updated by</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {commissions.map((comm) => (
                    <tr key={comm.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 text-sm font-medium capitalize text-slate-900">{comm.scope}</td>
                      <td className="px-6 py-4 text-sm text-slate-700">{comm.category_slug ?? "—"}</td>
                      <td className="px-6 py-4 text-right text-sm font-medium text-slate-900">
                        {comm.rate_bps} bps ({(comm.rate_bps / 100).toFixed(1)}%)
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${comm.is_enabled ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-800"}`}>
                          {comm.is_enabled ? "Enabled" : "Disabled"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-700">{comm.updated_by ?? "—"}</td>
                      <td className="px-6 py-4 text-right">
                        <CommissionDelete comm={comm} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}

function CommissionForm() {
  return (
    <form action="/api/admin/commissions" method="post" className="mb-8 rounded-xl border border-slate-200 bg-white p-6">
      <h2 className="text-lg font-semibold text-slate-900">Add / Update commission</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-4">
        <div>
          <label htmlFor="scope" className="block text-sm font-medium text-slate-700">Scope</label>
          <select id="scope" name="scope" className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600">
            <option value="default">Default (all categories)</option>
            <option value="category">Category override</option>
          </select>
        </div>
        <div>
          <label htmlFor="categorySlug" className="block text-sm font-medium text-slate-700">Category slug</label>
          <input type="text" id="categorySlug" name="categorySlug" placeholder="e.g., electronics" className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600" />
        </div>
        <div>
          <label htmlFor="rateBps" className="block text-sm font-medium text-slate-700">Rate (bps)</label>
          <input type="number" id="rateBps" name="rateBps" min="0" max="50000" value="1000" required className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600" />
        </div>
        <div className="flex items-end">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" name="isEnabled" defaultChecked className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
            <span className="text-sm font-medium text-slate-700">Enabled</span>
          </label>
        </div>
      </div>
      <div className="mt-4">
        <button type="submit" className="rounded-xl bg-emerald-700 px-6 py-3 text-base font-bold text-white hover:bg-emerald-800">Save commission</button>
      </div>
    </form>
  );
}

function CommissionDelete({ comm }: { comm: { id: string; scope: string } }) {
  const [showConfirm, setShowConfirm] = useState(false);

  if (comm.scope === "default") return null;

  return (
    <div>
      {showConfirm ? (
        <form action="/api/admin/commissions" method="post" className="inline flex items-center gap-2">
          <input type="hidden" name="commissionId" value={comm.id} />
          <input type="hidden" name="action" value="delete" />
          <button type="button" onClick={() => setShowConfirm(false)} className="text-sm font-medium text-slate-500 hover:underline">Cancel</button>
          <button type="submit" className="text-sm font-medium text-red-600 hover:underline">Confirm delete</button>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setShowConfirm(true)}
          className="text-sm font-medium text-red-600 hover:underline"
        >
          Delete
        </button>
      )}
    </div>
  );
}