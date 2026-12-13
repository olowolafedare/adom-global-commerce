import type { Metadata } from "next";
import { getAdminCategories } from "\.\./\.\./lib/admin";

export const metadata: Metadata = {
  title: "Categories",
  description: "Manage product categories",
};

export default async function AdminCategoriesPage() {
  const categories = await getAdminCategories();

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <main className="flex-1">
          <nav className="border-b border-slate-200 bg-white" aria-label="Admin navigation">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <ul className="flex flex-wrap gap-1 overflow-x-auto pb-2" role="tablist">
                <li role="presentation"><a href="/admin" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Overview</a></li>
                <li role="presentation"><a href="/admin/products" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Products</a></li>
                <li role="presentation"><a href="/admin/orders" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Orders</a></li>
                <li role="presentation"><a href="/admin/sellers" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Sellers</a></li>
                <li role="presentation"><a href="/admin/customers" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Customers</a></li>
                <li role="presentation"><a href="/admin/commissions" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Commissions</a></li>
                <li role="presentation"><a href="/admin/payouts" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Payouts</a></li>
                <li role="presentation"><a href="/admin/refunds" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Refunds</a></li>
                <li role="presentation"><a href="/admin/disputes" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Disputes</a></li>
                <li role="presentation"><a href="/admin/categories" className="whitespace-nowrap rounded-lg bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-800" role="tab" aria-selected="true">Categories</a></li>
                <li role="presentation"><a href="/admin/settings" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Settings</a></li>
              </ul>
            </div>
          </nav>
          <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Categories</h1>
                <p className="mt-1 text-slate-500">Manage product categories and their display order</p>
              </div>
            </div>

            <form action="/api/admin/categories" method="post" className="mb-8 rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-semibold text-slate-900">Add category</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-4">
                <div>
                  <label htmlFor="slug" className="block text-sm font-medium text-slate-700">Slug</label>
                  <input type="text" id="slug" name="slug" required placeholder="e.g., electronics" className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600" />
                </div>
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-slate-700">Name</label>
                  <input type="text" id="name" name="name" required placeholder="e.g., Electronics" className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600" />
                </div>
                <div>
                  <label htmlFor="icon" className="block text-sm font-medium text-slate-700">Icon</label>
                  <input type="text" id="icon" name="icon" placeholder="e.g., smartphone" className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600" />
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" name="isActive" checked className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
                    <span className="text-sm font-medium text-slate-700">Active</span>
                  </label>
                </div>
              </div>
              <div className="mt-4">
                <button type="submit" className="rounded-xl bg-emerald-700 px-6 py-3 text-base font-bold text-white hover:bg-emerald-800">Add category</button>
              </div>
            </form>

            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <table className="w-full" role="table">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Icon</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Slug</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Name</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Sort order</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {categories.map((category) => (
                    <tr key={category.slug} className="hover:bg-slate-50">
                      <td className="px-6 py-4">
                        <span className="text-2xl">{category.icon ?? "📦"}</span>
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-slate-900">{category.slug}</td>
                      <td className="px-6 py-4 text-sm text-slate-700">{category.name}</td>
                      <td className="px-6 py-4 text-right text-sm text-slate-700">{category.sort_order}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${category.is_active ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-800"}`}>
                          {category.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <form action="/api/admin/categories" method="post" className="inline mr-2">
                          <input type="hidden" name="slug" value={category.slug} />
                          <input type="hidden" name="action" value={category.is_active ? "deactivate" : "activate"} />
                          <button type="submit" className="text-sm font-medium text-emerald-700 hover:underline">
                            {category.is_active ? "Deactivate" : "Activate"}
                          </button>
                        </form>
                        <form action="/api/admin/categories" method="post" className="inline" onSubmit={(e) => { if (!confirm("Delete this category?")) e.preventDefault(); }}>
                          <input type="hidden" name="slug" value={category.slug} />
                          <input type="hidden" name="action" value="delete" />
                          <button type="submit" className="text-sm font-medium text-red-600 hover:underline">Delete</button>
                        </form>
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


