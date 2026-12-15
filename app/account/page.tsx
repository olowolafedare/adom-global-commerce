import Link from "next/link";
import { formatPrice } from "../lib/catalog";
import { currentUser, requireUser } from "../lib/auth";
import { getCustomerProfile, getCustomerOrders } from "../lib/account";
import { SiteHeader } from "../components/SiteHeader";
import { listCategories } from "../lib/catalog";
import { query } from "../lib/db";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: "My Account" };
}

async function AccountContent({ user }: { user: Awaited<ReturnType<typeof requireUser>> }) {
  const [profile, orders, categories] = await Promise.all([
    getCustomerProfile(user.id),
    getCustomerOrders(user.id),
    listCategories().catch(() => []),
  ]);

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-[#183B27]">My Account</h1>
        <Link href="/account/profile" className="text-sm font-semibold text-emerald-700 hover:text-emerald-900">
          Edit profile
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <section className="md:col-span-1 rounded-2xl border border-[#DCE4D9] bg-white p-6">
          <h2 className="text-lg font-semibold text-[#183B27]">Profile</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-[#6A7D70]">Name</dt>
              <dd className="font-medium text-[#183B27]">{profile?.name ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-[#6A7D70]">Email</dt>
              <dd className="font-medium text-[#183B27]">{profile?.email}</dd>
            </div>
            <div>
              <dt className="text-[#6A7D70]">Phone</dt>
              <dd className="font-medium text-[#183B27]">{profile?.phone ?? "—"}</dd>
            </div>
          </dl>
        </section>

        <section className="md:col-span-2 rounded-2xl border border-[#DCE4D9] bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#183B27]">Recent Orders</h2>
            <Link href="/account/orders" className="text-sm font-semibold text-emerald-700 hover:text-emerald-900">
              View all
            </Link>
          </div>
          {orders.length ? (
            <div className="mt-4 space-y-3">
              {orders.slice(0, 5).map((order) => (
                <Link
                  key={order.id}
                  href={`/account/orders/${order.id}`}
                  className="flex items-center justify-between rounded-lg border border-[#DCE4D9] p-3 hover:bg-[#EEF0E4]"
                >
                  <div>
                    <p className="font-medium text-[#183B27]">{order.ref}</p>
                    <p className="text-sm text-[#6A7D70]">
                      {new Date(order.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                    </p>
                  </div>
                  <div className="text-right">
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
            <p className="mt-4 text-center text-[#6A7D70]">No orders yet. <Link href="/search" className="text-emerald-700 underline">Start shopping</Link>.</p>
          )}
        </section>

        <section className="md:col-span-1 rounded-2xl border border-[#DCE4D9] bg-white p-6">
          <h2 className="text-lg font-semibold text-[#183B27]">Quick Actions</h2>
          <nav className="mt-4 space-y-2" aria-label="Account quick actions">
            <Link href="/account/addresses" className="block rounded-lg border border-[#DCE4D9] p-3 hover:bg-[#EEF0E4]">My Addresses</Link>
            <Link href="/account/wishlist" className="block rounded-lg border border-[#DCE4D9] p-3 hover:bg-[#EEF0E4]">My Wishlist</Link>
            <Link href="/account/settings" className="block rounded-lg border border-[#DCE4D9] p-3 hover:bg-[#EEF0E4]">Settings</Link>
          </nav>
        </section>

        <section className="md:col-span-2 rounded-2xl border border-[#DCE4D9] bg-[#EAF2E8] p-6">
          <h2 className="text-lg font-semibold text-emerald-900">Sell on Adom</h2>
          <p className="mt-2 text-emerald-800">
            Turn your Adom account into a seller storefront. Register as an individual or
            business, list products, and get paid after confirmed delivery.
          </p>
          <Link
            href="/seller/register"
            className="mt-4 inline-block rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800"
          >
            Register as a seller
          </Link>
        </section>
      </div>
    </div>
  );
}

export default async function AccountPage() {
  const user = await requireUser("/account");
  const [isSeller, categories] = await Promise.all([
    query(`select 1 as one from seller_members where user_id = $1 and is_active = true limit 1`, [user.id]).then(r => r.length > 0).catch(() => false),
    listCategories().catch(() => []),
  ]);

  return (
    <>
      <SiteHeader user={{ id: user.id, name: user.name, email: user.email, role: user.role }} isSeller={isSeller} categories={categories} />
      <main className="flex-1">
        <AccountContent user={user} />
      </main>
    </>
  );
}