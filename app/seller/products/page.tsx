import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "../../lib/auth";
import { getSellerProducts, listCategories } from "../../lib/seller";
import { SiteHeader } from "../../components/SiteHeader";
import { query } from "../../lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Products",
  description: "Manage your products",
};

export default async function SellerProductsPage(searchParams: Promise<{ page?: string; status?: string }>) {
  const user = await currentUser();
  if (!user) return <script>window.location.href = "/auth/start?next=/seller/products";</script>;

  const rows = await query<{ id: string }>(
    `select sp.id from seller_profiles sp
       join seller_members sm on sm.seller_id = sp.id
      where sm.user_id = $1 and sm.is_active = true limit 1`,
    [user.id],
  );
  if (!rows.length) return <script>window.location.href = "/seller/register";</script>;

  const sellerId = rows[0].id;
  const { page = "1", status } = await searchParams;
  const pageNum = Math.max(1, parseInt(page, 10));
  const { products, total, totalPages } = await getSellerProducts(sellerId, pageNum, 20, status);
  const categories = await listCategories();

  const statusOptions = [
    { value: "", label: "All statuses" },
    { value: "pending_review", label: "Pending review" },
    { value: "approved", label: "Approved" },
    { value: "active", label: "Active" },
    { value: "rejected", label: "Rejected" },
    { value: "suspended", label: "Suspended" },
    { value: "out_of_stock", label: "Out of stock" },
    { value: "archived", label: "Archived" },
    { value: "draft", label: "Draft" },
  ];

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <SiteHeader user={user} isSeller={true} categories={[]} />
        <main className="flex-1">
          <nav className="border-b border-[#DCE4D9] bg-white" aria-label="Seller navigation">
            <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
              <ul className="flex flex-wrap gap-1 overflow-x-auto pb-2" role="tablist">
                <li role="presentation">
                  <Link href="/seller/dashboard" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Dashboard</Link>
                </li>
                <li role="presentation">
                  <Link href="/seller/products" className="whitespace-nowrap rounded-lg bg-[#EAF2E8] px-4 py-2 text-sm font-medium text-emerald-800" role="tab" aria-selected="true">Products</Link>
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
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-[#183B27]">Products</h1>
                <p className="mt-1 text-[#6A7D70]">Manage your product listings</p>
              </div>
              <Link href="/seller/products/new" className="rounded-xl bg-emerald-700 px-6 py-3 text-base font-bold text-white hover:bg-emerald-800">Add product</Link>
            </div>

            <div className="mb-6 flex flex-wrap gap-3">
              <form method="get" className="flex items-center gap-2">
                <label htmlFor="status" className="sr-only">Filter by status</label>
                <select
                  id="status"
                  name="status"
                  onChange={(e) => { e.currentTarget.form?.submit(); }}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                >
                  {statusOptions.map((opt) => (
                    <option key={opt.value} value={opt.value} selected={opt.value === status}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <button type="submit" className="sr-only">Filter</button>
              </form>
            </div>

            {products.length === 0 ? (
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-12 text-center">
                <p className="text-[#6A7D70]">No products found.</p>
                <Link href="/seller/products/new" className="mt-4 inline-block text-emerald-700 underline">Add your first product</Link>
              </div>
            ) : (
              <>
                <div className="rounded-xl border border-[#DCE4D9] bg-white overflow-hidden">
                  <table className="w-full" role="table">
                    <thead className="bg-[#EEF0E4]">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Product</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Category</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Price</th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Stock</th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Reviews</th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {products.map((product) => (
                        <tr key={product.id} className="hover:bg-[#EEF0E4]">
                          <td className="px-6 py-4">
                            <Link href={`/product/${product.id}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3">
                              <div className="flex-shrink-0 size-12 overflow-hidden rounded-lg bg-[#EEF0E4]">
                                {product.image ? (
                                  <img src={product.image} alt={product.name} className="size-full object-cover" />
                                ) : (
                                  <div className="size-full flex items-center justify-center text-slate-400">📦</div>
                                )}
                              </div>
                              <div>
                                <p className="font-medium text-[#183B27]">{product.name}</p>
                                <p className="text-xs text-[#6A7D70]">{product.id}</p>
                              </div>
                            </Link>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-700">
                            {categories.find((c) => c.slug === product.category_slug)?.name ?? product.category_slug}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              product.status === "active" || product.status === "approved" ? "bg-emerald-100 text-emerald-800" :
                              product.status === "pending_review" ? "bg-amber-100 text-amber-800" :
                              product.status === "rejected" ? "bg-red-100 text-red-800" :
                              product.status === "suspended" ? "bg-red-100 text-red-800" :
                              product.status === "out_of_stock" ? "bg-slate-100 text-slate-800" :
                              product.status === "archived" ? "bg-slate-100 text-slate-800" :
                              "bg-slate-100 text-slate-800"
                            }`}>
                              {product.status.replace("_", " ")}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right text-sm font-medium text-[#183B27]">₦{Number(product.price).toLocaleString()}</td>
                          <td className="px-6 py-4 text-right text-sm text-slate-700">{product.stock}</td>
                          <td className="px-6 py-4 text-right text-sm text-slate-700">{product.review_count}</td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Link href={`/seller/products/${product.id}/edit`} className="text-sm font-medium text-emerald-700 hover:underline">Edit</Link>
                              <form action="/api/seller/products" method="post" className="inline">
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
                      <Link href={`/seller/products?page=${pageNum - 1}${status ? `&status=${status}` : ""}`} className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-[#EEF0E4]">Previous</Link>
                    )}
                    <span className="px-3 py-2 text-sm text-slate-700">Page {pageNum} of {totalPages}</span>
                    {pageNum < totalPages && (
                      <Link href={`/seller/products?page=${pageNum + 1}${status ? `&status=${status}` : ""}`} className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-[#EEF0E4]">Next</Link>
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