import Link from "next/link";
import { formatPrice } from "@/lib/catalog";
import { requireUser } from "@/lib/auth";
import { getOrderDetail } from "@/lib/account";
import { SiteHeader } from "@/components/SiteHeader";
import { listCategories } from "@/lib/catalog";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

interface OrderPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: OrderPageProps) {
  const { id } = await params;
  return { title: `Order ${id}` };
}

async function OrderContent({ order, user }: { order: Awaited<ReturnType<typeof getOrderDetail>>; user: Awaited<ReturnType<typeof requireUser>> }) {
  if (!order) {
    return (
      <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 text-center">
        <h1 className="text-2xl font-bold text-[#183B27]">Order not found</h1>
        <Link href="/account/orders" className="mt-4 inline-block text-emerald-700 underline">
          Back to orders
        </Link>
      </div>
    );
  }

  const canConfirmDelivery = order.seller_orders?.some(
    (so) => so.status === "delivered" && !so.customer_confirmed_at,
  );

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#183B27]">{order.ref}</h1>
          <p className="text-sm text-[#6A7D70]">
            Placed {new Date(order.created_at).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}
          </p>
        </div>
        <span
          className={`inline-block rounded-full px-3 py-1 text-sm font-medium ${
            order.status === "delivered" ? "bg-emerald-100 text-emerald-800" :
            order.status === "cancelled" ? "bg-red-100 text-red-800" :
            "bg-amber-100 text-amber-800"
          }`}
        >
          {order.status.replace("_", " ")}
        </span>
      </div>

      {canConfirmDelivery && (
        <div className="mb-6 rounded-xl border-2 border-emerald-300 bg-[#EAF2E8] p-4">
          <p className="font-medium text-emerald-900">Some items are marked as delivered.</p>
          <p className="mt-1 text-sm text-emerald-800">Please confirm receipt to release seller earnings.</p>
          <form
            action="/api/orders/confirm-delivery"
            method="POST"
            className="mt-3 flex gap-2"
          >
            <input type="hidden" name="orderId" value={order.id} />
            <button
              type="submit"
              className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Confirm delivery
            </button>
          </form>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2 space-y-6">
          {order.seller_orders?.length && order.seller_orders.length > 1 ? (
            <>
              <h2 className="text-lg font-semibold text-[#183B27]">Seller orders</h2>
              <div className="space-y-4">
                {order.seller_orders.map((so) => (
                  <section key={so.id} className="rounded-xl border border-[#DCE4D9] bg-white p-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-3">
                      <p className="font-medium text-[#183B27]">Seller order</p>
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                          so.status === "delivered" ? "bg-emerald-100 text-emerald-800" :
                          so.status === "cancelled" ? "bg-red-100 text-red-800" :
                          so.status === "dispatched" || so.status === "in_transit" ? "bg-blue-100 text-blue-800" :
                          "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {so.status.replace("_", " ")}
                      </span>
                    </div>
                    {so.tracking_reference && (
                      <p className="text-sm text-[#53665A]">
                        Tracking: <span className="font-mono">{so.tracking_reference}</span>
                        {so.courier_name ? ` via {so.courier_name}` : ""}
                      </p>
                    )}
                    {so.status === "delivered" && !so.customer_confirmed_at && (
                      <form
                        action="/api/orders/confirm-delivery"
                        method="POST"
                        className="mt-3"
                      >
                        <input type="hidden" name="orderId" value={order.id} />
                        <input type="hidden" name="sellerOrderId" value={so.id} />
                        <button
                          type="submit"
                          className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                        >
                          Confirm delivery for this seller order
                        </button>
                      </form>
                    )}
                    <div className="mt-3 grid gap-2 sm:grid-cols-2 text-sm">
                      <div>
                        <span className="text-[#6A7D70]">Subtotal: </span>
                        <span className="font-medium">{formatPrice(Number(so.subtotal))}</span>
                      </div>
                      <div>
                        <span className="text-[#6A7D70]">Delivery: </span>
                        <span className="font-medium">{formatPrice(Number(so.delivery_fee))}</span>
                      </div>
                    </div>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2 text-sm">
                      <div className="text-[#6A7D70]">Seller entitlement: <span className="font-medium text-emerald-700">{formatPrice(Number(so.entitlement_amount))}</span></div>
                    </div>
                  </section>
                ))}
              </div>
            </>
          ) : null}

          <h2 className="text-lg font-semibold text-[#183B27]">Items</h2>
          <div className="space-y-3">
            {order.items?.map((item) => (
              <div
                key={item.id}
                className="flex flex-col md:flex-row md:items-center gap-3 rounded-lg border border-[#DCE4D9] bg-white p-3"
              >
                <div className="flex items-center gap-3">
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.product_name} className="size-16 rounded-lg object-cover" />
                  ) : (
                    <div className="size-16 rounded-lg bg-[#EAF2E8] flex items-center justify-center">
                      <span className="text-emerald-700">No image</span>
                    </div>
                  )}
                  <div>
                    <p className="font-medium text-[#183B27]">{item.product_name}</p>
                    <p className="text-sm text-[#6A7D70]">Qty: {item.quantity}</p>
                  </div>
                </div>
                <div className="md:ml-auto text-right">
                  <p className="font-semibold text-[#183B27]">{formatPrice(Number(item.line_total))}</p>
                  <p className="text-sm text-[#6A7D70]">{formatPrice(Number(item.unit_price))} each</p>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-[#DCE4D9] bg-white p-4 text-right">
            <div className="space-y-1 text-sm">
              <div className="flex justify-end gap-4">
                <span className="text-[#6A7D70]">Subtotal:</span>
                <span className="font-medium">{formatPrice(Number(order.subtotal))}</span>
              </div>
              <div className="flex justify-end gap-4">
                <span className="text-[#6A7D70]">Delivery:</span>
                <span className="font-medium">{formatPrice(Number(order.delivery_fee))}</span>
              </div>
              {Number(order.discount_total) > 0 && (
                <div className="flex justify-end gap-4">
                  <span className="text-[#6A7D70]">Discount:</span>
                  <span className="font-medium text-emerald-700">-{formatPrice(Number(order.discount_total))}</span>
                </div>
              )}
              <hr className="my-2 border-[#DCE4D9]" />
              <div className="flex justify-end gap-4 text-lg font-bold">
                <span>Total:</span>
                <span>{formatPrice(Number(order.total))}</span>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-6">
            <div className="rounded-xl border border-[#DCE4D9] bg-white p-4">
              <h3 className="font-semibold text-[#183B27]">Delivery address</h3>
              <address className="mt-2 not-italic text-sm text-[#3E5648]">
                {order.address}
                <br />
                {order.city}
                {order.phone && <> <br /> {order.phone} </>}
              </address>
            </div>

          <div className="rounded-xl border border-[#DCE4D9] bg-white p-4">
            <h3 className="font-semibold text-[#183B27]">Timeline</h3>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#6A7D70]">Order placed</dt>
                <dd className="font-medium">{new Date(order.created_at).toLocaleString()}</dd>
              </div>
              {order.seller_orders?.map((so) => (
                <div key={so.id} className="border-t border-[#EEF0E4] pt-2">
                  <dt className="text-[#6A7D70]">Seller order {so.id.slice(0, 8)}</dt>
                  {so.dispatched_at && (
                    <dd className="font-medium text-emerald-700">Dispatched {new Date(so.dispatched_at).toLocaleString()}</dd>
                  )}
                  {so.delivered_at && (
                    <dd className="font-medium text-emerald-700">Delivered {new Date(so.delivered_at).toLocaleString()}</dd>
                  )}
                  {so.customer_confirmed_at && (
                    <dd className="font-medium text-blue-700">Confirmed by customer {new Date(so.customer_confirmed_at).toLocaleString()}</dd>
                  )}
                </div>
              ))}
            </dl>
          </div>
        </section>
      </div>
    </div>
  );
}

export default async function OrderPage({ params }: OrderPageProps) {
  const { id } = await params;
  const user = await requireUser(`/account/orders/${id}`);
  const [order, isSeller, categories] = await Promise.all([
    getOrderDetail(id, user.id),
    query(`select 1 as one from seller_members where user_id = $1 and is_active = true limit 1`, [user.id]).then(r => r.length > 0).catch(() => false),
    listCategories().catch(() => []),
  ]);

  return (
    <>
      <SiteHeader user={{ id: user.id, name: user.name, email: user.email, role: user.role }} isSeller={isSeller} categories={categories} />
      <main className="flex-1">
        <OrderContent order={order} user={user} />
      </main>
    </>
  );
}