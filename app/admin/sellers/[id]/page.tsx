import type { Metadata } from "next";
import Link from "next/link";
import { getAdminSellerDetail } from "../../../lib/admin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Seller Details",
  description: "View seller details",
};

export default async function AdminSellerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const seller = await getAdminSellerDetail(id);

  if (!seller) {
    return (
        <div className="flex min-h-screen flex-col">
          <main className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <h1 className="text-2xl font-bold text-[#183B27]">Seller not found</h1>
              <Link href="/admin/sellers" className="mt-4 inline-block text-emerald-700 underline">Back to sellers</Link>
            </div>
          </main>
        </div>
    );
  }

  return (
      <div className="flex min-h-screen flex-col">
        <main className="flex-1">
          <nav className="border-b border-[#DCE4D9] bg-white" aria-label="Admin navigation">
            <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
              <ul className="flex flex-wrap gap-1 overflow-x-auto pb-2" role="tablist">
                <li role="presentation"><Link href="/admin" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Overview</Link></li>
                <li role="presentation"><Link href="/admin/products" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Products</Link></li>
                <li role="presentation"><Link href="/admin/orders" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Orders</Link></li>
                <li role="presentation"><Link href="/admin/sellers" className="whitespace-nowrap rounded-lg bg-[#EAF2E8] px-4 py-2 text-sm font-medium text-emerald-800" role="tab" aria-selected="true">Sellers</Link></li>
                <li role="presentation"><Link href="/admin/customers" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Customers</Link></li>
                <li role="presentation"><Link href="/admin/commissions" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Commissions</Link></li>
                <li role="presentation"><Link href="/admin/payments" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Payments</Link></li><li role="presentation"><Link href="/admin/payouts" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Payouts</Link></li>
                <li role="presentation"><Link href="/admin/refunds" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Refunds</Link></li>
                <li role="presentation"><Link href="/admin/disputes" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Disputes</Link></li>
                <li role="presentation"><Link href="/admin/categories" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Categories</Link></li>
                <li role="presentation"><Link href="/admin/settings" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800" role="tab">Settings</Link></li>
              </ul>
            </div>
          </nav>
          <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <Link href="/admin/sellers" className="text-sm text-emerald-700 hover:underline">&larr; Back to sellers</Link>
                <h1 className="mt-2 text-2xl font-bold text-[#183B27]">{seller.store_name}</h1>
              </div>
            </div>

            <div className="grid gap-6">
              <section className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                <h2 className="text-lg font-semibold text-[#183B27]">Basic information</h2>
                <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <dt className="text-sm text-[#6A7D70]">Seller type</dt>
                    <dd className="mt-1 font-medium text-[#183B27] capitalize">{seller.seller_type}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-[#6A7D70]">Status</dt>
                    <dd className="mt-1 font-medium text-[#183B27] capitalize">{seller.status}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-[#6A7D70]">Legal name</dt>
                    <dd className="mt-1 font-medium text-[#183B27]">{seller.legal_name ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-[#6A7D70]">Store description</dt>
                    <dd className="mt-1 font-medium text-[#183B27]">{seller.store_description ?? "—"}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-sm text-[#6A7D70]">Business registration</dt>
                    <dd className="mt-1 font-medium text-[#183B27]">{seller.business_registration_number ?? "—"}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-sm text-[#6A7D70]">Authorized representative</dt>
                    <dd className="mt-1 font-medium text-[#183B27]">{seller.authorized_representative ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-[#6A7D70]">Contact email</dt>
                    <dd className="mt-1 font-medium text-[#183B27]">{seller.contact_email ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-[#6A7D70]">Contact phone</dt>
                    <dd className="mt-1 font-medium text-[#183B27]">{seller.contact_phone ?? "—"}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-sm text-[#6A7D70]">Address</dt>
                    <dd className="mt-1 font-medium text-[#183B27]">
                      {seller.address_line1 ?? "—"}
                      {seller.city && `, ${seller.city}`}
                      {seller.state_region && `, ${seller.state_region}`}
                      {seller.country && `, ${seller.country}`}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-[#6A7D70]">Payouts restricted</dt>
                    <dd className="mt-1 font-medium text-[#183B27]">{seller.payouts_restricted ? "Yes" : "No"}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-[#6A7D70]">Terms accepted</dt>
                    <dd className="mt-1 font-medium text-[#183B27]">{seller.terms_accepted_at ? new Date(seller.terms_accepted_at).toLocaleDateString() : "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-[#6A7D70]">Joined</dt>
                    <dd className="mt-1 font-medium text-[#183B27]">{new Date(seller.created_at).toLocaleDateString()}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-[#6A7D70]">Last updated</dt>
                    <dd className="mt-1 font-medium text-[#183B27]">{new Date(seller.updated_at).toLocaleDateString()}</dd>
                  </div>
                </dl>
              </section>

              <section className="rounded-xl border border-[#DCE4D9] bg-white p-6">
                <h2 className="text-lg font-semibold text-[#183B27]">Payout details</h2>
                <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <dt className="text-sm text-[#6A7D70]">Beneficiary name</dt>
                    <dd className="mt-1 font-medium text-[#183B27]">{seller.payout_beneficiary_name ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-[#6A7D70]">Account number</dt>
                    <dd className="mt-1 font-medium text-[#183B27]">{seller.payout_account_number ?? "—"}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-sm text-[#6A7D70]">Bank name</dt>
                    <dd className="mt-1 font-medium text-[#183B27]">{seller.payout_bank_name ?? "—"}</dd>
                  </div>
                </dl>
              </section>
            </div>
          </div>
        </main>
      </div>
  );
}