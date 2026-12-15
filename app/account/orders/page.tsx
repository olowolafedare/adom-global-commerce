import Link from "next/link";
import { formatPrice } from "@/lib/catalog";
import { requireUser } from "@/lib/auth";
import { getCustomerOrders } from "@/lib/account";
import { SiteHeader } from "@/components/SiteHeader";
import { listCategories } from "@/lib/catalog";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: "My Orders" };
}

export default async function OrdersPage() {
  const user = await requireUser("/account/orders");
  const [orders, isSeller, categories] = await Promise.all([
    getCustomerOrders(user.id),
    query(`select 1 as one from seller_members where user_id = $1 and is_active = true limit 1`, [user.id]).then(r => r.length > 0).catch(() => false),
    listCategories().catch(() => []),
  ]);

  return (
    <>
      <SiteHeader user={{ id: user.id, name: user.name, email: user.email, role: user.role }} isSeller={isSeller} categories={categories} />
      <main className="flex-1">
        <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
          <h1 className="text-2xl font-bold text-[#183B27]">My Orders</h1>
          {orders.length ? (
            <div className="mt-6 space-y-4">
              {orders.map((order) => (
                <Link
                  key={order.id}
                  href={`/account/orders/${order.id}`}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-[#DCE4D9] bg-white p-4 hover:bg-[#EEF0E4]"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <p className="font-medium text-[#183B27]">{order.ref}</p>
                      <p className="text-sm text-[#6A7D70]">
                        {new Date(order.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                        {order.item_count > 1 ? ` · {order.item_count} items` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <p className="font-semibold text-[#183B27]">{formatPrice(Number(order.total))}</p>
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                        order.status === "delivered" ? "bg-emerald-100 text-emerald-800" :
                        order.status === "cancelled" ? "bg-red-100 text-red-800" :
                        "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {order.status.replace("_", " ")}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="mt-12 text-center">
              <p className="text-[#6A7D70]">You haven't placed any orders yet.</p>
              <Link
                href="/search"
                className="mt-4 inline-block rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800"
              >
                Start shopping
              </Link>
            </div>
          )}
        </div>
      </main>
    </>
  );
}