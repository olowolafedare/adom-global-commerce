import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { SiteHeader } from "@/components/SiteHeader";
import { listCategories } from "@/lib/catalog";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: "Account Settings" };
}

export default async function SettingsPage() {
  const user = await requireUser("/account/settings");
  const [isSeller, categories] = await Promise.all([
    query(`select 1 as one from seller_members where user_id = $1 and is_active = true limit 1`, [user.id]).then(r => r.length > 0).catch(() => false),
    listCategories().catch(() => []),
  ]);

  return (
    <>
      <SiteHeader user={{ id: user.id, name: user.name, email: user.email, role: user.role }} isSeller={isSeller} categories={categories} />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
          <h1 className="text-2xl font-bold text-[#183B27]">Account Settings</h1>

          <section className="mt-8 space-y-6">
            <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
              <h2 className="text-lg font-semibold text-[#183B27]">Profile</h2>
              <p className="mt-2 text-[#53665A]">Manage your profile information.</p>
              <Link
                href="/account/profile"
                className="mt-4 inline-block rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                Edit profile
              </Link>
            </div>

            <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
              <h2 className="text-lg font-semibold text-[#183B27]">Security</h2>
              <p className="mt-2 text-[#53665A]">You sign in with Google via Xedruo Central Auth.</p>
              <p className="mt-1 text-sm text-[#6A7D70]">Password and email changes are managed at <a href="https://auth.xedruo.com" target="_blank" rel="noopener noreferrer" className="text-emerald-700 underline">Xedruo Central Auth</a>.</p>
            </div>

            <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
              <h2 className="text-lg font-semibold text-[#183B27]">Notifications</h2>
              <p className="mt-2 text-[#53665A]">Manage your notification preferences (in-app).</p>
              <Link
                href="/account/notifications"
                className="mt-4 inline-block rounded-lg border border-[#D5DECF] px-4 py-2 text-sm font-semibold text-[#3E5648] hover:bg-[#EEF0E4]"
              >
                Notification settings
              </Link>
            </div>

            <div className="rounded-xl border border-[#DCE4D9] bg-white p-6">
              <h2 className="text-lg font-semibold text-[#183B27]">Privacy</h2>
              <p className="mt-2 text-[#53665A]">Request a copy of your data or request deletion.</p>
              <div className="mt-4 flex gap-3">
                <form action="/api/account/privacy" method="POST">
                  <input type="hidden" name="type" value="export" />
                  <button type="submit" className="rounded-lg border border-[#D5DECF] px-4 py-2 text-sm font-semibold text-[#3E5648] hover:bg-[#EEF0E4]">
                    Request data export
                  </button>
                </form>
                <form action="/api/account/privacy" method="POST">
                  <input type="hidden" name="type" value="delete" />
                  <button type="submit" className="rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100">
                    Request account deletion
                  </button>
                </form>
              </div>
            </div>

            <div className="rounded-xl border border-red-200 bg-red-50 p-6">
              <h2 className="text-lg font-semibold text-red-900">Danger zone</h2>
              <p className="mt-2 text-red-700">Sign out everywhere and revoke all sessions.</p>
              <form action="/api/auth/logout" method="POST" className="mt-4">
                <button type="submit" className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700">
                  Sign out everywhere
                </button>
              </form>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}