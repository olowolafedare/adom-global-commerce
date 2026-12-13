import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getCustomerProfile, upsertCustomerAddress } from "@/lib/account";
import { SiteHeader } from "@/components/SiteHeader";
import { listCategories } from "@/lib/catalog";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function metadata() {
  return { title: "Edit Profile" };
}

export default async function ProfilePage() {
  const user = await requireUser("/account/profile");
  const [profile, isSeller, categories] = await Promise.all([
    getCustomerProfile(user.id),
    query(`select 1 as one from seller_members where user_id = $1 and is_active = true limit 1`, [user.id]).then(r => r.length > 0).catch(() => false),
    listCategories().catch(() => []),
  ]);

  return (
    <>
      <SiteHeader user={{ id: user.id, name: user.name, email: user.email, role: user.role }} isSeller={isSeller} categories={categories} />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold text-slate-900">Edit Profile</h1>
            <Link href="/account" className="text-sm font-semibold text-emerald-700 hover:text-emerald-900">
              Back to account
            </Link>
          </div>

          <form action="/api/account/profile" method="POST" className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-semibold text-slate-900">Personal Information</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-slate-700">Full name</label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    defaultValue={profile?.name ?? ""}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-slate-700">Phone number</label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    defaultValue={profile?.phone ?? ""}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="mt-4">
                <label htmlFor="email" className="block text-sm font-medium text-slate-700">Email (managed by Central Auth)</label>
                <input
                  id="email"
                  type="email"
                  defaultValue={profile?.email ?? ""}
                  disabled
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
                />
                <p className="mt-1 text-xs text-slate-500">Email changes are managed at <a href="https://auth.xedruo.com" target="_blank" rel="noopener noreferrer" className="text-emerald-700 underline">Xedruo Central Auth</a>.</p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-semibold text-slate-900">Default Delivery Address</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="recipient" className="block text-sm font-medium text-slate-700">Recipient name</label>
                  <input
                    id="recipient"
                    name="recipient"
                    type="text"
                    defaultValue={profile?.recipient ?? ""}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="addressPhone" className="block text-sm font-medium text-slate-700">Phone</label>
                  <input
                    id="addressPhone"
                    name="addressPhone"
                    type="tel"
                    defaultValue={profile?.phone ?? ""}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="address" className="block text-sm font-medium text-slate-700">Street address</label>
                  <input
                    id="address"
                    name="address"
                    type="text"
                    defaultValue={profile?.address ?? ""}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="city" className="block text-sm font-medium text-slate-700">City</label>
                  <input
                    id="city"
                    name="city"
                    type="text"
                    defaultValue={profile?.city ?? ""}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="region" className="block text-sm font-medium text-slate-700">State/Region</label>
                  <input
                    id="region"
                    name="region"
                    type="text"
                    defaultValue={profile?.region ?? ""}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="countryCode" className="block text-sm font-medium text-slate-700">Country</label>
                  <select id="countryCode" name="countryCode" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                    <option value="NG" defaultSelected>Nigeria</option>
                    <option value="GH">Ghana</option>
                    <option value="KE">Kenya</option>
                    <option value="ZA">South Africa</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button type="submit" className="flex-1 rounded-xl bg-emerald-700 px-5 py-3 text-base font-bold text-white hover:bg-emerald-800">
                Save changes
              </button>
              <Link href="/account" className="flex-1 inline-flex items-center justify-center rounded-xl border border-slate-300 px-5 py-3 text-base font-semibold text-slate-700 hover:bg-slate-50">
                Cancel
              </Link>
            </div>
          </form>
        </div>
      </main>
    </>
  );
}