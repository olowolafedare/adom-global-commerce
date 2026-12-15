import type { Metadata } from "next";
import Link from "next/link";
import { getAdminProducts } from "../../lib/admin";
import { ProductsFilter } from "./ProductsFilter";
import { DeleteProductButton } from "./DeleteProductButton";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Products",
  description: "Manage products",
};

const statusColors: Record<string, string> = {
  active: "bg-emerald-100 text-emerald-800",
  approved: "bg-blue-100 text-blue-800",
  draft: "bg-[#EEF0E4] text-[#2C4636]",
  pending_review: "bg-amber-100 text-amber-800",
  rejected: "bg-red-100 text-red-800",
  suspended: "bg-red-100 text-red-800",
  archived: "bg-[#EEF0E4] text-[#2C4636]",
};

export default async function AdminProductsPage(searchParams: Promise<{ status?: string; q?: string; page?: string }>) {
  const { status, q, page } = await searchParams;
  const { products, total, totalPages } = await getAdminProducts({ status, q, page });

  const pageNum = Math.max(1, parseInt(page ?? "1", 10));

  return (
      <div className="flex min-h-screen flex-col">
        <main className="flex-1">
          <nav className="border-b border-[#DCE4D9] bg-white" aria-label="Admin navigation">
            <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
              <ul className="flex flex-wrap gap-1 overflow-x-auto pb-2" role="tablist">
                <li role="presentation"><Link href="/admin" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Overview</Link></li>
                <li role="presentation"><Link href="/admin/products" className="whitespace-nowrap rounded-lg bg-[#EAF2E8] px-4 py-2 text-sm font-medium text-emerald-800" role="tab" aria-selected="true">Products</Link></li>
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
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-[#183B27]">Products</h1>
                <p className="mt-1 text-[#6A7D70]">Manage all product listings</p>
              </div>
            </div>

            <div className="mb-6 flex flex-wrap gap-3">
              <ProductsFilter status={status ?? "all"} q={q ?? ""} />
            </div>

            {products.length === 0 ? (
              <div className="rounded-xl border border-[#DCE4D9] bg-white p-12 text-center">
                <p className="text-[#6A7D70]">No products found.</p>
              </div>
            ) : (
              <>
                <div className="rounded-xl border border-[#DCE4D9] bg-white overflow-hidden">
                  <table className="w-full" role="table">
                    <thead className="bg-[#EEF0E4]">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Product</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Seller</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Category</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Price</th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Stock</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-[#6A7D70] uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3E9DC]">
                      {products.map((product) => (
                        <tr key={product.id} className="hover:bg-[#EEF0E4]">
                          <td className="px-6 py-4">
                            <Link href={`/product/${product.id}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3">
                              <div className="flex-shrink-0 size-12 overflow-hidden rounded-lg bg-[#EEF0E4]">
                                {product.image ? (
                                  <img src={product.image} alt={product.name} className="size-full object-cover" />
                                ) : (
                                  <div className="size-full flex items-center justify-center text-[#91A096]">📦</div>
                                )}
                              </div>
                              <div>
                                <p className="font-medium text-[#183B27]">{product.name}</p>
                                <p className="text-xs text-[#6A7D70]">{product.id}</p>
                              </div>
                            </Link>
                          </td>
                          <td className="px-6 py-4 text-sm text-[#3E5648]">{product.seller}</td>
                          <td className="px-6 py-4 text-sm text-[#3E5648]">{product.category}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[product.status] ?? "bg-[#EEF0E4] text-[#2C4636]"}`}>
                              {product.status.replace("_", " ")}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right text-sm font-medium text-[#183B27]">₦{product.price.toLocaleString()}</td>
                          <td className="px-6 py-4 text-right text-sm text-[#3E5648]">{product.stock}</td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Link href={`/admin/products/${product.id}/edit`} className="text-sm font-medium text-emerald-700 hover:underline">Edit</Link>
                              <DeleteProductButton productId={product.id} />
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
                      <Link href={`/admin/products?page=${pageNum - 1}${status ? `&status=${status}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className="rounded-lg border border-[#D5DECF] px-3 py-2 text-sm hover:bg-[#EEF0E4]">Previous</Link>
                    )}
                    <span className="px-3 py-2 text-sm text-[#3E5648]">Page {pageNum} of {totalPages}</span>
                    {pageNum < totalPages && (
                      <Link href={`/admin/products?page=${pageNum + 1}${status ? `&status=${status}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className="rounded-lg border border-[#D5DECF] px-3 py-2 text-sm hover:bg-[#EEF0E4]">Next</Link>
                    )}
                  </nav>
                )}
              </>
            )}
          </div>
        </main>
      </div>
  );
}


