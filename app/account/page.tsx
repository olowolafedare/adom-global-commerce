import Link from "next/link";
import { formatPrice } from "../lib/catalog";
import { currentUser, requireUser } from "../lib/auth";
import { getCustomerProfile, getCustomerOrders } from "../lib/account";
import { SiteHeader } from "../components/SiteHeader";
import { listCategories } from "../lib/catalog";
import { query } from "../lib/db";

export const dynamic = "force-dynamic";

export async function metadata() {
  return { title: "My Account" };
}

async function AccountContent({ user }: { user: Awaited<ReturnType<typeof requireUser>> }) {
  const [profile, orders, categories] = await Promise.all([
    getCustomerProfile(user.id),
    getCustomerOrders(user.id),
    listCategories().catch(() => []),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-900">My Account</h1>
        <Link href="/account/profile" className="text-sm font-semibold text-emerald-700 hover:text-emerald-900">
          Edit profile
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <section className="md:col-span-1 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">Profile</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-slate-500">Name</dt>
              <dd className="font-medium text-slate-900">{profile?.name ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Email</dt>
              <dd className="font-medium text-slate-900">{profile?.email}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Phone</dt>
              <dd className="font-medium text-slate-900">{profile?.phone ?? "—"}</dd>
            </div>
          </dl>
        </section>

        <section className="md:col-span-2 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Recent Orders</h2>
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
                  className="flex items-center justify-between rounded-lg border border-slate-200 p-3 hover:bg-slate-50"
                >
                  <div>
                    <p className="font-medium text-slate-900">{order.ref}</p>
                    <p className="text-sm text-slate-500">
                      {new Date(order.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-slate-900">{formatPrice(Number(order.total))}</p>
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
            <p className="mt-4 text-center text-slate-500">No orders yet. <Link href="/search" className="text-emerald-700 underline">Start shopping</Link>.</p>
          )}
        </section>

        <section className="md:col-span-1 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">Quick Actions</h2>
          <nav className="mt-4 space-y-2" aria-label="Account quick actions">
            <Link href="/account/addresses" className="block rounded-lg border border-slate-200 p-3 hover:bg-slate-50">My Addresses</Link>
            <Link href="/account/wishlist" className="block rounded-lg border border-slate-200 p-3 hover:bg-slate-50">My Wishlist</Link>
            <Link href="/account/settings" className="block rounded-lg border border-slate-200 p-3 hover:bg-slate-50">Settings</Link>
          </nav>
        </section>

        <section className="md:col-span-2 rounded-2xl border border-slate-200 bg-emerald-50 p-6">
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
      <SiteHeader user={{ name: user.name, email: user.email, role: user.role }} isSeller={isSeller} categories={categories} />
      <main className="flex-1">
        <AccountContent user={user} />
      </main>
    </>
  );
}

// Need to import query for the isSeller check
import { query } from "../lib/db";