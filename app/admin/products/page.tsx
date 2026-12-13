import type { Metadata } from "next";
import Link from "next/link";
import { getAdminProducts } from "\.\./\.\./lib/admin";

export const metadata: Metadata = {
  title: "Products",
  description: "Manage products",
};

const statusColors: Record<string, string> = {
  active: "bg-emerald-100 text-emerald-800",
  approved: "bg-blue-100 text-blue-800",
  draft: "bg-slate-100 text-slate-800",
  pending_review: "bg-amber-100 text-amber-800",
  rejected: "bg-red-100 text-red-800",
  suspended: "bg-red-100 text-red-800",
  archived: "bg-slate-100 text-slate-800",
};

export default async function AdminProductsPage(searchParams: Promise<{ status?: string; q?: string; page?: string }>) {
  const { status, q, page } = await searchParams;
  const { products, total, totalPages } = await getAdminProducts({ status, q, page });

  const statusOptions = [
    { value: "all", label: "All statuses" },
    { value: "active", label: "Active" },
    { value: "approved", label: "Approved" },
    { value: "draft", label: "Draft" },
    { value: "pending_review", label: "Pending review" },
    { value: "rejected", label: "Rejected" },
    { value: "suspended", label: "Suspended" },
    { value: "archived", label: "Archived" },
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
                <li role="presentation"><Link href="/admin/products" className="whitespace-nowrap rounded-lg bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-800" role="tab" aria-selected="true">Products</Link></li>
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
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Products</h1>
                <p className="mt-1 text-slate-500">Manage all product listings</p>
              </div>
            </div>

            <div className="mb-6 flex flex-wrap gap-3">
              <form method="get" className="flex items-center gap-2">
                <input
                  type="search"
                  name="q"
                  value={q ?? ""}
                  placeholder="Search products, sellers, categories..."
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 w-64"
                />
                <select
                  name="status"
                  value={status ?? "all"}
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

            {products.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
                <p className="text-slate-500">No products found.</p>
              </div>
            ) : (
              <>
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <table className="w-full" role="table">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Product</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Seller</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Category</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Price</th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Stock</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {products.map((product) => (
                        <tr key={product.id} className="hover:bg-slate-50">
                          <td className="px-6 py-4">
                            <Link href={`/product/${product.id}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3">
                              <div className="flex-shrink-0 size-12 overflow-hidden rounded-lg bg-slate-50">
                                {product.image ? (
                                  <img src={product.image} alt={product.name} className="size-full object-cover" />
                                ) : (
                                  <div className="size-full flex items-center justify-center text-slate-400">📦</div>
                                )}
                              </div>
                              <div>
                                <p className="font-medium text-slate-900">{product.name}</p>
                                <p className="text-xs text-slate-500">{product.id}</p>
                              </div>
                            </Link>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-700">{product.seller}</td>
                          <td className="px-6 py-4 text-sm text-slate-700">{product.category}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[product.status] ?? "bg-slate-100 text-slate-800"}`}>
                              {product.status.replace("_", " ")}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right text-sm font-medium text-slate-900">₦{product.price.toLocaleString()}</td>
                          <td className="px-6 py-4 text-right text-sm text-slate-700">{product.stock}</td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Link href={`/admin/products/${product.id}/edit`} className="text-sm font-medium text-emerald-700 hover:underline">Edit</Link>
                              <form action="/api/admin/products" method="post" className="inline">
                                <input type="hidden" name="productId" value={product.id} />
                                <input type="hidden" name="action" value="delete" />
                                <button type="submit" onClick={(e) => { if (!confirm("Delete this product?")) e.preventDefault(); }} className="text-sm font-medium text-red-600 hover:underline">Delete</button>
                              </form>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {totalPages > 1 && (
                  <nav className="mt-6 flex items-center justify-center gap-2" aria-label="Pagination">
                    {pageNum > 1 && (
                      <Link href={`/admin/products?page=${pageNum - 1}${status ? `&status=${status}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50">Previous</Link>
                    )}
                    <span className="px-3 py-2 text-sm text-slate-700">Page {pageNum} of {totalPages}</span>
                    {pageNum < totalPages && (
                      <Link href={`/admin/products?page=${pageNum + 1}${status ? `&status=${status}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50">Next</Link>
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


