import type { Metadata } from "next";
import Link from "next/link";
import { getAdminOrderDetail } from "../../../lib/admin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order Details",
  description: "View order details",
};

const statusColors: Record<string, string> = {
  placed: "bg-[#EEF0E4] text-[#2C4636]",
  confirmed: "bg-blue-100 text-blue-800",
  packed: "bg-amber-100 text-amber-800",
  shipped: "bg-indigo-100 text-indigo-800",
  delivered: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-red-100 text-red-800",
};

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await getAdminOrderDetail(id);

  if (!order) {
    return (
        <div className="flex min-h-screen flex-col">
          <main className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <h1 className="text-2xl font-bold text-[#183B27]">Order not found</h1>
              <Link href="/admin/orders" className="mt-4 inline-block text-emerald-700 underline">Back to orders</Link>
            </div>
          </main>
        </div>
    );
  }

  return (
      <div className="flex min-h-screen flex-col">
        <main className="flex-1">
          <nav className="border-b border-[#DCE4D9] bg-white" aria-label="Admin navigation">
            <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
              <ul className="flex flex-wrap gap-1 overflow-x-auto pb-2" role="tablist">
                <li role="presentation"><Link href="/admin" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Overview</Link></li>
                <li role="presentation"><Link href="/admin/products" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Products</Link></li>
                <li role="presentation"><Link href="/admin/orders" className="whitespace-nowrap rounded-lg bg-[#EAF2E8] px-4 py-2 text-sm font-medium text-emerald-800" role="tab" aria-selected="true">Orders</Link></li>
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
          <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <Link href="/admin/orders" className="text-sm text-emerald-700 hover:underline">&larr; Back to orders</Link>
                <h1 className="mt-2 text-2xl font-bold text-[#183B27]">Order {order.ref}</h1>
              </div>
              <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${statusColors[order.status] ?? "bg-[#EEF0E4] text-[#2C4636]"}`}>
                {order.status}
              </span>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <section className="lg:col-span-2 space-y-6">
                <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                  <h2 className="text-lg font-semibold text-[#183B27]">Items</h2>
                  <div className="mt-4 divide-y divide-[#E3E9DC]">
                    {order.items?.map((item) => (
                      <div key={item.id} className="flex items-center justify-between py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex-shrink-0 size-12 overflow-hidden rounded-lg bg-[#EEF0E4]">📦</div>
                          <div>
                            <p className="font-medium text-[#183B27]">{item.product_name}</p>
                            <p className="text-sm text-[#6A7D70]">Qty: {item.quantity} × ₦{Number(item.unit_price).toLocaleString()}</p>
                          </div>
                        </div>
                        <p className="font-semibold text-[#183B27]">₦{Number(item.line_total).toLocaleString()}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 border-t border-[#DCE4D9] pt-4 space-y-2 text-right">
                    <div className="flex justify-between text-sm">
                      <span className="text-[#6A7D70]">Subtotal</span>
                      <span className="font-medium text-[#183B27]">₦{Number(order.subtotal).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-[#6A7D70]">Delivery fee</span>
                      <span className="font-medium text-[#183B27]">₦{Number(order.delivery_fee).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-[#6A7D70]">Discount</span>
                      <span className="font-medium text-[#183B27]">₦{Number(order.discount_total).toLocaleString()}</span>
                    </div>
                    <hr className="border-[#DCE4D9]" />
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total</span>
                      <span>₦{Number(order.total).toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                  <h2 className="text-lg font-semibold text-[#183B27]">Seller orders</h2>
                  <div className="mt-4 divide-y divide-[#E3E9DC]">
                    {order.seller_orders?.map((so) => (
                      <div key={so.id} className="py-4">
                        <div className="flex items-center justify-between">
                          <Link href={`/admin/sellers/${so.seller_id}`} className="font-medium text-emerald-700 hover:underline">
                            Seller: {so.seller_id.slice(0, 8)}
                          </Link>
                          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[so.status] ?? "bg-[#EEF0E4] text-[#2C4636]"}`}>
                            {so.status.replace("_", " ")}
                          </span>
                        </div>
                        <div className="mt-2 grid gap-2 sm:grid-cols-4 text-sm">
                          <div><span className="text-[#6A7D70]">Subtotal:</span> ₦{Number(so.subtotal).toLocaleString()}</div>
                          <div><span className="text-[#6A7D70]">Delivery:</span> ₦{Number(so.delivery_fee).toLocaleString()}</div>
                          <div><span className="text-[#6A7D70]">Commission:</span> ₦{Number(so.commission_amount).toLocaleString()}</div>
                          <div><span className="text-emerald-700 font-medium">Entitlement:</span> ₦{Number(so.entitlement_amount).toLocaleString()}</div>
                        </div>
                        {(so.courier_name || so.tracking_reference) && (
                          <div className="mt-2 text-sm text-[#3E5648]">
                            {so.courier_name && <span>Courier: {so.courier_name}</span>}
                            {so.tracking_reference && <span className="ml-4">Tracking: {so.tracking_reference}</span>}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <aside className="space-y-6">
                <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                  <h2 className="text-lg font-semibold text-[#183B27]">Order info</h2>
                  <dl className="mt-4 space-y-3 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-[#6A7D70]">Order reference</dt>
                      <dd className="font-medium text-[#183B27]">{order.ref}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#6A7D70]">Order date</dt>
                      <dd className="font-medium text-[#183B27]">{new Date(order.created_at).toLocaleString()}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#6A7D70]">Currency</dt>
                      <dd className="font-medium text-[#183B27]">{order.currency}</dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                  <h2 className="text-lg font-semibold text-[#183B27]">Customer</h2>
                  <dl className="mt-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-[#6A7D70]">Name</dt>
                      <dd className="font-medium text-[#183B27]">{order.customer_name ?? "—"}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#6A7D70]">Email</dt>
                      <dd className="font-medium text-[#183B27]">{order.customer_email}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#6A7D70]">Phone</dt>
                      <dd className="font-medium text-[#183B27]">{order.customer_phone ?? "—"}</dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                  <h2 className="text-lg font-semibold text-[#183B27]">Delivery address</h2>
                  <address className="mt-2 not-italic text-sm text-[#3E5648] space-y-1">
                    <p>{order.address}</p>
                    <p>{order.city}</p>
                    {order.phone && <p>{order.phone}</p>}
                  </address>
                </div>

                <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                  <h2 className="text-lg font-semibold text-[#183B27]">Actions</h2>
                  <form action="/api/admin/orders" method="post" className="mt-4 space-y-2">
                    <input type="hidden" name="orderId" value={order.id} />
                    <input type="hidden" name="action" value="update_status" />
                    <div className="flex items-center gap-2">
                      <select name="status" className="flex-1 rounded-lg border border-[#D5DECF] px-3 py-2 text-sm outline-none focus:border-[#047857] focus:ring-1 focus:ring-[#047857]">
                        <option value="placed">Placed</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="packed">Packed</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      <button type="submit" className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800">Update</button>
                    </div>
                  </form>
                </div>
              </aside>
            </div>
          </div>
        </main>
      </div>
  );
}