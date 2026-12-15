import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "../../lib/auth";
import { getSellerProfile, getSellerDocuments } from "../../lib/seller";
import { SiteHeader } from "../../components/SiteHeader";
import { query } from "../../lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Settings",
  description: "Account and payout settings",
};

export default async function SellerSettingsPage() {
  const user = await currentUser();
  if (!user) return <script>window.location.href = "/auth/start?next=/seller/settings";</script>;

  const rows = await query<{ id: string }>(
    `select sp.id from seller_profiles sp
       join seller_members sm on sm.seller_id = sp.id
      where sm.user_id = $1 and sm.is_active = true limit 1`,
    [user.id],
  );
  if (!rows.length) return <script>window.location.href = "/seller/register";</script>;

  const sellerId = rows[0].id;
  const [profile, documents] = await Promise.all([
    getSellerProfile(sellerId),
    getSellerDocuments(sellerId),
  ]);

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
                <li role="presentation"><Link href="/seller/store" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Store</Link></li>
                <li role="presentation"><Link href="/seller/settings" className="whitespace-nowrap rounded-lg bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-800" role="tab" aria-selected="true">Settings</Link></li>
              </ul>
            </div>
          </nav>
          <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
              <p className="mt-1 text-slate-500">Manage your seller account settings</p>
            </div>

            <section className="mb-8 rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-semibold text-slate-900">Payout account</h2>
              <p className="mt-1 text-sm text-slate-500">Where your earnings are sent</p>
              <dl className="mt-4 space-y-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Account holder</dt>
                  <dd className="font-medium text-slate-900">{profile?.payout_beneficiary_name ?? "Not set"}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Account number</dt>
                  <dd className="font-medium text-slate-900">{profile?.payout_account_number ?? "Not set"}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Bank</dt>
                  <dd className="font-medium text-slate-900">{profile?.payout_bank_name ?? "Not set"}</dd>
                </div>
              </dl>
              <Link href="/seller/store" className="mt-4 inline-block text-sm font-medium text-emerald-700 hover:underline">Update payout details →</Link>
            </section>

            <section className="mb-8 rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-semibold text-slate-900">Documents</h2>
              <p className="mt-1 text-sm text-slate-500">Upload verification documents (stored securely in private storage)</p>

              <form action="/api/seller/documents" method="post" encType="multipart/form-data" className="mt-4 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="kind" className="block text-sm font-medium text-slate-700">Document type</label>
                    <select id="kind" name="kind" required className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600">
                      <option value="business_registration">Business registration</option>
                      <option value="id">Government ID</option>
                      <option value="tax">Tax certificate</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="file" className="block text-sm font-medium text-slate-700">File (PDF, JPG, PNG, WebP — max 20MB)</label>
                    <input type="file" id="file" name="file" required accept=".pdf,.jpg,.jpeg,.png,.webp" className="mt-1 block w-full text-sm" />
                  </div>
                </div>
                <button type="submit" className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800">Upload document</button>
              </form>

              {documents.length > 0 && (
                <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <h3 className="font-medium text-slate-900">Uploaded documents</h3>
                  <ul className="mt-2 space-y-2">
                    {documents.map((doc) => (
                      <li key={doc.id} className="flex items-center justify-between text-sm">
                        <span className="capitalize">{doc.kind.replace("_", " ")}</span>
                        <span className="text-slate-500">{(doc.size_bytes / 1024 / 1024).toFixed(1)} MB · {new Date(doc.created_at).toLocaleDateString()}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            <section className="mb-8 rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-semibold text-slate-900">Team members</h2>
              <p className="mt-1 text-sm text-slate-500">Manage who can access your Seller Centre</p>
              <p className="mt-4 text-sm text-slate-700">Team management coming soon. Currently only the account owner has access.</p>
            </section>

            <section className="mb-8 rounded-xl border border-red-200 bg-red-50 p-6">
              <h2 className="text-lg font-semibold text-red-900">Danger zone</h2>
              <p className="mt-2 text-sm text-red-700">Irreversible actions</p>
              <div className="mt-4 flex items-center gap-4">
                <form action="/api/seller/deactivate" method="post" onSubmit={(e) => { if (!confirm("Deactivate your seller account? This will hide your products and stop new orders.")) e.preventDefault(); }}>
                  <button type="submit" className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800">Deactivate account</button>
                </form>
              </div>
            </section>
          </div>
        </main>
      </body>
    </html>
  );
}