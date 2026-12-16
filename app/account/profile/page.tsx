import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getCustomerProfile } from "@/lib/account";
import { SiteHeader } from "@/components/SiteHeader";
import { listCategories } from "@/lib/catalog";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

const COUNTRIES = [
  { code: "NG", name: "Nigeria" },
  { code: "GH", name: "Ghana" },
  { code: "KE", name: "Kenya" },
  { code: "ZA", name: "South Africa" },
];

export async function generateMetadata() {
  return { title: "Edit Profile" };
}

export default async function ProfilePage() {
  const user = await requireUser("/account/profile");
  const [profile, isSeller, categories] = await Promise.all([
    getCustomerProfile(user.id),
    query(`select 1 as one from seller_members where user_id = $1 and is_active = true limit 1`, [user.id]).then(r => r.length > 0).catch(() => false),
    listCategories().catch(() => []),
  ]);
  const countryCode = profile?.country_code ?? "NG";
  // Keep a stored country that is not in the list, or saving would overwrite it
  const countries = COUNTRIES.some((country) => country.code === countryCode)
    ? COUNTRIES
    : [...COUNTRIES, { code: countryCode, name: countryCode }];

  return (
    <>
      <SiteHeader user={{ id: user.id, name: user.name, email: user.email, role: user.role }} isSeller={isSeller} categories={categories} />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold text-[#183B27]">Edit Profile</h1>
            <Link href="/account" className="text-sm font-semibold text-emerald-700 hover:text-emerald-900">
              Back to account
            </Link>
          </div>

          {!profile && (
            <p role="status" className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              We couldn&apos;t find a customer record for your account, so there are no saved details to show or edit.
            </p>
          )}

          <form action="/api/account/profile" method="POST" className="space-y-6">
            <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
              <h2 className="text-lg font-semibold text-[#183B27]">Personal Information</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-[#3E5648]">Full name</label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    defaultValue={profile?.name ?? ""}
                    className="mt-1 w-full rounded-lg border border-[#D5DECF] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-[#3E5648]">Phone number</label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    defaultValue={profile?.phone ?? ""}
                    className="mt-1 w-full rounded-lg border border-[#D5DECF] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="mt-4">
                <label htmlFor="email" className="block text-sm font-medium text-[#3E5648]">Email (managed by Central Auth)</label>
                <input
                  id="email"
                  type="email"
                  defaultValue={profile?.email ?? ""}
                  disabled
                  className="mt-1 w-full rounded-lg border border-[#DCE4D9] bg-[#EEF0E4] px-3 py-2 text-sm text-[#6A7D70]"
                />
                <p className="mt-1 text-xs text-[#6A7D70]">Email changes are managed at <a href="https://auth.xedruo.com" target="_blank" rel="noopener noreferrer" className="text-emerald-700 underline">Xedruo Central Auth</a>.</p>
              </div>
            </div>

            <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
              <h2 className="text-lg font-semibold text-[#183B27]">Default Delivery Address</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="recipient" className="block text-sm font-medium text-[#3E5648]">Recipient name</label>
                  <input
                    id="recipient"
                    name="recipient"
                    type="text"
                    defaultValue={profile?.recipient ?? ""}
                    className="mt-1 w-full rounded-lg border border-[#D5DECF] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="addressPhone" className="block text-sm font-medium text-[#3E5648]">Phone</label>
                  <input
                    id="addressPhone"
                    name="addressPhone"
                    type="tel"
                    defaultValue={profile?.address_phone ?? ""}
                    className="mt-1 w-full rounded-lg border border-[#D5DECF] px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="address" className="block text-sm font-medium text-[#3E5648]">Street address</label>
                  <input
                    id="address"
                    name="address"
                    type="text"
                    defaultValue={profile?.address ?? ""}
                    className="mt-1 w-full rounded-lg border border-[#D5DECF] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="city" className="block text-sm font-medium text-[#3E5648]">City</label>
                  <input
                    id="city"
                    name="city"
                    type="text"
                    defaultValue={profile?.city ?? ""}
                    className="mt-1 w-full rounded-lg border border-[#D5DECF] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="region" className="block text-sm font-medium text-[#3E5648]">State/Region</label>
                  <input
                    id="region"
                    name="region"
                    type="text"
                    defaultValue={profile?.region ?? ""}
                    className="mt-1 w-full rounded-lg border border-[#D5DECF] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="countryCode" className="block text-sm font-medium text-[#3E5648]">Country</label>
                  <select id="countryCode" name="countryCode" defaultValue={countryCode} className="mt-1 w-full rounded-lg border border-[#D5DECF] px-3 py-2 text-sm">
                    {countries.map((country) => (
                      <option key={country.code} value={country.code}>{country.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button type="submit" disabled={!profile} className="flex-1 rounded-xl bg-emerald-700 px-5 py-3 text-base font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50">
                Save changes
              </button>
              <Link href="/account" className="flex-1 inline-flex items-center justify-center rounded-xl border border-[#D5DECF] px-5 py-3 text-base font-semibold text-[#3E5648] hover:bg-[#EEF0E4]">
                Cancel
              </Link>
            </div>
          </form>
        </div>
      </main>
    </>
  );
}