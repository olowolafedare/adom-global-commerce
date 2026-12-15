import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "../../../lib/auth";
import { getSellerOrderDetail } from "../../../lib/seller";
import { SiteHeader } from "../../../components/SiteHeader";
import { query } from "../../../lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order Details",
  description: "View order details",
};

const statusLabels: Record<string, string> = {
  awaiting_processing: "Awaiting processing",
  processing: "Processing",
  ready_for_dispatch: "Ready for dispatch",
  dispatched: "Dispatched",
  in_transit: "In transit",
  delivered: "Delivered",
  delivery_failed: "Delivery failed",
  cancelled: "Cancelled",
  returned: "Returned",
};

const statusColors: Record<string, string> = {
  awaiting_processing: "bg-slate-100 text-slate-800",
  processing: "bg-blue-100 text-blue-800",
  ready_for_dispatch: "bg-amber-100 text-amber-800",
  dispatched: "bg-indigo-100 text-indigo-800",
  in_transit: "bg-purple-100 text-purple-800",
  delivered: "bg-emerald-100 text-emerald-800",
  delivery_failed: "bg-red-100 text-red-800",
  cancelled: "bg-slate-100 text-slate-800",
  returned: "bg-orange-100 text-orange-800",
};

const deliveryActions: Record<string, { label: string; action: string; color: string }[]> = {
  awaiting_processing: [{ label: "Start processing", action: "process", color: "bg-blue-700 hover:bg-blue-800" }],
  processing: [{ label: "Mark ready", action: "ready", color: "bg-amber-700 hover:bg-amber-800" }],
  ready_for_dispatch: [{ label: "Dispatch", action: "dispatch", color: "bg-indigo-700 hover:bg-indigo-800" }],
  dispatched: [{ label: "Mark in transit", action: "in_transit", color: "bg-purple-700 hover:bg-purple-800" }],
  in_transit: [
    { label: "Mark delivered", action: "delivered", color: "bg-emerald-700 hover:bg-emerald-800" },
    { label: "Delivery failed", action: "delivery_failed", color: "bg-red-700 hover:bg-red-800" },
  ],
  delivered: [],
  delivery_failed: [{ label: "Retry delivery", action: "in_transit", color: "bg-purple-700 hover:bg-purple-800" }],
  cancelled: [],
  returned: [],
};

export default async function SellerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await currentUser();
  if (!user) return <script>window.location.href = "/auth/start?next=/seller/orders";</script>;

  const sellerRows = await query<{ id: string }>(
    `select sp.id from seller_profiles sp
       join seller_members sm on sm.seller_id = sp.id
      where sm.user_id = $1 and sm.is_active = true limit 1`,
    [user.id],
  );
  if (!sellerRows.length) return <script>window.location.href = "/seller/register";</script>;

  const sellerId = sellerRows[0].id;
  const { id } = await params;
  const order = await getSellerOrderDetail(sellerId, id);

  if (!order) {
    return (
      <html lang="en">
        <body className="flex min-h-screen flex-col">
          <SiteHeader user={user} isSeller={true} categories={[]} />
          <main className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <h1 className="text-2xl font-bold text-[#183B27]">Order not found</h1>
              <Link href="/seller/orders" className="mt-4 inline-block text-emerald-700 underline">Back to orders</Link>
            </div>
          </main>
        </body>
      </html>
    );
  }

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <SiteHeader user={user} isSeller={true} categories={[]} />
        <main className="flex-1">
          <nav className="border-b border-[#DCE4D9] bg-white" aria-label="Seller navigation">
            <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
              <ul className="flex flex-wrap gap-1 overflow-x-auto pb-2" role="tablist">
                <li role="presentation"><Link href="/seller/dashboard" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Dashboard</Link></li>
                <li role="presentation"><Link href="/seller/products" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Products</Link></li>
                <li role="presentation"><Link href="/seller/orders" className="whitespace-nowrap rounded-lg bg-[#EAF2E8] px-4 py-2 text-sm font-medium text-emerald-800" role="tab" aria-selected="true">Orders</Link></li>
                <li role="presentation"><Link href="/seller/earnings" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Earnings</Link></li>
                <li role="presentation"><Link href="/seller/payouts" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Payouts</Link></li>
                <li role="presentation"><Link href="/seller/store" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Store</Link></li>
                <li role="presentation"><Link href="/seller/settings" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Settings</Link></li>
              </ul>
            </div>
          </nav>
          <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <Link href="/seller/orders" className="text-sm text-emerald-700 hover:underline">&larr; Back to orders</Link>
                <h1 className="mt-2 text-2xl font-bold text-[#183B27]">Order {order.order_ref}</h1>
              </div>
              <div className="flex items-center gap-4">
                <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${statusColors[order.status] ?? "bg-slate-100 text-slate-800"}`}>
                  {statusLabels[order.status] ?? order.status}
                </span>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <section className="lg:col-span-2 space-y-6">
                <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                  <h2 className="text-lg font-semibold text-[#183B27]">Items</h2>
                  <div className="mt-4 divide-y divide-slate-200">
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
                      <span className="text-[#6A7D70]">Platform commission</span>
                      <span className="font-medium text-[#183B27]">₦{Number(order.commission_amount).toLocaleString()}</span>
                    </div>
                    <hr className="border-[#DCE4D9]" />
                    <div className="flex justify-between text-lg font-bold">
                      <span>Your entitlement</span>
                      <span className="text-emerald-700">₦{Number(order.entitlement_amount).toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                  <h2 className="text-lg font-semibold text-[#183B27]">Delivery management</h2>
                  <p className="mt-1 text-sm text-[#6A7D70]">Update the delivery status as you fulfil this order.</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {deliveryActions[order.status]?.map((act) => (
                      <form key={act.action} action="/api/seller/orders" method="post" className="inline">
                        <input type="hidden" name="orderId" value={order.id} />
                        <input type="hidden" name="action" value={act.action} />
                        {act.action === "dispatch" && (
                          <>
                            <input type="text" name="courierName" placeholder="Courier name" className="rounded-lg border border-slate-300 px-3 py-2 text-sm mr-2 outline-none" />
                            <input type="text" name="trackingReference" placeholder="Tracking reference" className="rounded-lg border border-slate-300 px-3 py-2 text-sm mr-2 outline-none" />
                          </>
                        )}
                        <button type="submit" className={`text-sm font-medium text-white rounded-lg px-4 py-2 ${act.color}`}>
                          {act.label}
                        </button>
                      </form>
                    ))}
                    {deliveryActions[order.status]?.length === 0 && (
                      <span className="text-sm text-[#6A7D70]">No actions available for this status</span>
                    )}
                  </div>

                  {(order.courier_name || order.tracking_reference) && (
                    <div className="mt-6 rounded-lg bg-[#EEF0E4] p-4 space-y-2">
                      <h3 className="font-medium text-[#183B27]">Tracking info</h3>
                      {order.courier_name && <p className="text-sm text-slate-700"><strong>Courier:</strong> {order.courier_name}</p>}
                      {order.tracking_reference && <p className="text-sm text-slate-700"><strong>Tracking:</strong> {order.tracking_reference}</p>}
                      {order.dispatched_at && <p className="text-sm text-slate-700"><strong>Dispatched:</strong> {new Date(order.dispatched_at).toLocaleString()}</p>}
                    </div>
                  )}

                  {order.delivered_at && (
                    <div className="mt-6 rounded-lg bg-[#EAF2E8] p-4 space-y-2">
                      <h3 className="font-medium text-emerald-900">Delivered</h3>
                      <p className="text-sm text-emerald-800"><strong>Delivered at:</strong> {new Date(order.delivered_at).toLocaleString()}</p>
                      {order.customer_confirmed_at && <p className="text-sm text-emerald-800"><strong>Customer confirmed:</strong> {new Date(order.customer_confirmed_at).toLocaleString()}</p>}
                    </div>
                  )}
                </div>
              </section>

              <aside className="space-y-6">
                <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                  <h2 className="text-lg font-semibold text-[#183B27]">Order info</h2>
                  <dl className="mt-4 space-y-3 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-[#6A7D70]">Order reference</dt>
                      <dd className="font-medium text-[#183B27]">{order.order_ref}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#6A7D70]">Order date</dt>
                      <dd className="font-medium text-[#183B27]">{new Date(order.order_created).toLocaleString()}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#6A7D70]">Currency</dt>
                      <dd className="font-medium text-[#183B27]">{order.currency}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#6A7D70]">Parent order total</dt>
                      <dd className="font-medium text-[#183B27]">₦{Number(order.parent_total).toLocaleString()}</dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                  <h2 className="text-lg font-semibold text-[#183B27]">Customer delivery</h2>
                  <address className="mt-2 not-italic text-sm text-slate-700 space-y-1">
                    <p>{order.address}</p>
                    <p>{order.city}</p>
                    {order.phone && <p>{order.phone}</p>}
                  </address>
                </div>

                <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                  <h2 className="text-lg font-semibold text-[#183B27]">Earnings breakdown</h2>
                  <dl className="mt-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-[#6A7D70]">Order subtotal</dt>
                      <dd className="font-medium text-[#183B27]">₦{Number(order.subtotal).toLocaleString()}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#6A7D70]">Delivery fee</dt>
                      <dd className="font-medium text-[#183B27]">₦{Number(order.delivery_fee).toLocaleString()}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#6A7D70]">Platform commission</dt>
                      <dd className="font-medium text-[#183B27]">₦{Number(order.commission_amount).toLocaleString()}</dd>
                    </div>
                    <hr className="border-[#DCE4D9]" />
                    <div className="flex justify-between font-bold text-emerald-700">
                      <dt>Your entitlement</dt>
                      <dd>₦{Number(order.entitlement_amount).toLocaleString()}</dd>
                    </div>
                    <p className="mt-2 text-xs text-[#6A7D70]">
                      Entitlement is released after customer confirms delivery.
                    </p>
                  </dl>
                </div>
              </aside>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}