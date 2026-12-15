import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "../../lib/auth";
import { getSellerProfile } from "../../lib/seller";
import { SiteHeader } from "../../components/SiteHeader";
import { query } from "../../lib/db";
import { siteOrigin } from "../../lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Store Settings",
  description: "Manage your store profile",
};

export default async function SellerStorePage() {
  const user = await currentUser();
  if (!user) return <script>window.location.href = "/auth/start?next=/seller/store";</script>;

  const rows = await query<{ id: string }>(
    `select sp.id from seller_profiles sp
       join seller_members sm on sm.seller_id = sp.id
      where sm.user_id = $1 and sm.is_active = true limit 1`,
    [user.id],
  );
  if (!rows.length) return <script>window.location.href = "/seller/register";</script>;

  const sellerId = rows[0].id;
  const store = await getSellerProfile(sellerId);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <SiteHeader user={user} isSeller={true} categories={[]} />
        <main className="flex-1">
          <nav className="border-b border-slate-200 bg-white" aria-label="Seller navigation">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <ul className="flex flex-wrap gap-1 overflow-x-auto pb-2" role="tablist">
                <li role="presentation"><Link href="/seller/dashboard" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Dashboard</Link></li>
                <li role="presentation"><Link href="/seller/products" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Products</Link></li>
                <li role="presentation"><Link href="/seller/orders" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Orders</Link></li>
                <li role="presentation"><Link href="/seller/earnings" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Earnings</Link></li>
                <li role="presentation"><Link href="/seller/payouts" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Payouts</Link></li>
                <li role="presentation"><Link href="/seller/store" className="whitespace-nowrap rounded-lg bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-800" role="tab" aria-selected="true">Store</Link></li>
                <li role="presentation"><Link href="/seller/settings" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Settings</Link></li>
              </ul>
            </div>
          </nav>
          <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-slate-900">Store profile</h1>
              <p className="mt-1 text-slate-500">How your store appears to customers</p>
            </div>

            <form action="/api/seller/store" method="post" className="space-y-6">
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="text-lg font-semibold text-slate-900">Basic information</h2>
                <div className="mt-4 space-y-4">
                  <div>
                    <label htmlFor="store_name" className="block text-sm font-medium text-slate-700">Store name <span className="text-red-500">*</span></label>
                    <input type="text" id="store_name" name="store_name" required value={store?.store_name ?? ""} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600" maxLength={120} />
                  </div>
                  <div>
                    <label htmlFor="store_description" className="block text-sm font-medium text-slate-700">Store description</label>
                    <textarea id="store_description" name="store_description" rows={4} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600" maxLength={1000}>{store?.store_description ?? ""}</textarea>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="text-lg font-semibold text-slate-900">Contact information</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact_email" className="block text-sm font-medium text-slate-700">Contact email</label>
                    <input type="email" id="contact_email" name="contact_email" value={store?.contact_email ?? ""} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600" maxLength={200} />
                  </div>
                  <div>
                    <label htmlFor="contact_phone" className="block text-sm font-medium text-slate-700">Contact phone</label>
                    <input type="tel" id="contact_phone" name="contact_phone" value={store?.contact_phone ?? ""} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600" maxLength={40} />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="text-lg font-semibold text-slate-900">Store address</h2>
                <div className="mt-4 space-y-4">
                  <div>
                    <label htmlFor="address_line1" className="block text-sm font-medium text-slate-700">Address line 1</label>
                    <input type="text" id="address_line1" name="address_line1" value={store?.address_line1 ?? ""} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600" maxLength={300} />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label htmlFor="city" className="block text-sm font-medium text-slate-700">City</label>
                      <input type="text" id="city" name="city" value={store?.city ?? ""} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600" maxLength={120} />
                    </div>
                    <div>
                      <label htmlFor="state_region" className="block text-sm font-medium text-slate-700">State/Region</label>
                      <input type="text" id="state_region" name="state_region" value={store?.state_region ?? ""} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600" maxLength={120} />
                    </div>
                    <div>
                      <label htmlFor="country" className="block text-sm font-medium text-slate-700">Country</label>
                      <input type="text" id="country" name="country" value={store?.country ?? "Nigeria"} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600" maxLength={100} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="text-lg font-semibold text-slate-900">Store status</h2>
                <p className="mt-1 text-sm text-slate-500">Current status: <strong className="text-slate-900 capitalize">{store?.status ?? "unknown"}</strong></p>
                {store?.status === "suspended" && (
                  <p className="mt-2 text-sm text-red-600">Your store is suspended. Contact support for assistance.</p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="text-lg font-semibold text-slate-900">Legal information (read-only)</h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Seller type</dt>
                    <dd className="font-medium text-slate-900 capitalize">{store?.seller_type ?? "individual"}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Legal name</dt>
                    <dd className="font-medium text-slate-900">{store?.legal_name ?? "—"}</dd>
                  </div>
                  {store?.business_registration_number && (
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Registration number</dt>
                      <dd className="font-medium text-slate-900">{store.business_registration_number}</dd>
                    </div>
                  )}
                  {store?.authorized_representative && (
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Authorized representative</dt>
                      <dd className="font-medium text-slate-900">{store.authorized_representative}</dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Terms accepted</dt>
                    <dd className="font-medium text-slate-900">{store?.terms_accepted_at ? new Date(store.terms_accepted_at).toLocaleDateString() : "—"}</dd>
                  </div>
                </dl>
              </div>

              <div className="flex gap-3">
                <button type="submit" className="flex-1 rounded-xl bg-emerald-700 py-3 text-base font-bold text-white hover:bg-emerald-800">Save changes</button>
              </div>
            </form>

            <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-6">
              <h2 className="text-lg font-semibold text-slate-900">Store URL</h2>
              <p className="mt-2 text-sm text-slate-700">
                Your public store page: <code className="text-emerald-700">{siteOrigin().replace(/^https?:\/\//, "")}/store/{store?.store_name?.toLowerCase().replace(/\s+/g, "-") ?? "your-store"}</code>
              </p>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}