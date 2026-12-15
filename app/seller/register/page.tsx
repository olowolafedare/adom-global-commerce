import type { Metadata } from "next";
import { currentUser } from "../../lib/auth";
import { SiteHeader } from "../../components/SiteHeader";
import { SellerRegisterForm } from "./SellerRegisterForm";
import { query } from "../../lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Register as a Seller",
  description: "Join Adom Global Commerce as a seller. Open a store, list products, and reach customers across Nigeria.",
};

export default async function SellerRegisterPage() {
  const user = await currentUser();

  if (user) {
    const rows = await query<{ id: string }>(
      `select sp.id from seller_profiles sp
         join seller_members sm on sm.seller_id = sp.id
        where sm.user_id = $1 and sm.is_active = true limit 1`,
      [user.id],
    );
    if (rows.length > 0) {
      return <script>window.location.href = "/seller/dashboard";</script>;
    }
  }

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <SiteHeader user={user} isSeller={false} categories={[]} />
        <main className="flex-1 flex items-center justify-center py-12">
          <div className="mx-auto max-w-2xl px-4">
            <div className="rounded-xl border border-slate-200 bg-white p-8">
              <div className="text-center mb-8">
                <h1 className="text-3xl font-bold text-slate-900">Start selling on Adom</h1>
                <p className="mt-2 text-slate-500">
                  Open your store in minutes. No setup fees, no monthly charges — just a
                  commission on sales.
                </p>
              </div>

              <SellerRegisterForm />

              <form id="sellerRegisterForm" className="space-y-6" action="/api/seller/register" method="post">
                <input type="hidden" name="sellerType" id="sellerType" value="individual" />

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <h2 className="text-lg font-semibold text-slate-900">Account type</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Choose the type that matches how you operate.
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <label className="relative flex cursor-pointer items-center justify-center rounded-lg border-2 border-slate-200 p-4 text-center transition-colors has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-50">
                      <input type="radio" name="sellerTypeRadio" value="individual" checked className="sr-only" />
                      <span className="font-medium text-slate-900">Individual</span>
                      <p className="mt-1 text-sm text-slate-500">Selling as yourself</p>
                    </label>
                    <label className="relative flex cursor-pointer items-center justify-center rounded-lg border-2 border-slate-200 p-4 text-center transition-colors has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-50">
                      <input type="radio" name="sellerTypeRadio" value="business" className="sr-only" />
                      <span className="font-medium text-slate-900">Business</span>
                      <p className="mt-1 text-sm text-slate-500">Registered company</p>
                    </label>
                  </div>
                </div>

                <div id="individualFields">
                  <h2 className="text-lg font-semibold text-slate-900">Personal details</h2>
                  <p className="mt-1 text-sm text-slate-500">Your legal name will be used for verification and payouts.</p>
                  <div className="mt-4 space-y-4">
                    <div>
                      <label htmlFor="legalName" className="block text-sm font-medium text-slate-700">
                        Full legal name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="legalName"
                        name="legalName"
                        required
                        className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                        maxLength={160}
                      />
                    </div>
                  </div>
                </div>

                <div id="businessFields" className="hidden space-y-4">
                  <h2 className="text-lg font-semibold text-slate-900">Business details</h2>
                  <p className="mt-1 text-sm text-slate-500">Registered company information for verification and payouts.</p>
                  <div>
                    <label htmlFor="businessLegalName" className="block text-sm font-medium text-slate-700">
                      Registered business name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="businessLegalName"
                      name="legalName"
                      required
                      className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                      maxLength={160}
                    />
                  </div>
                  <div>
                    <label htmlFor="businessRegistrationNumber" className="block text-sm font-medium text-slate-700">
                      Business registration number (CAC/RC) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="businessRegistrationNumber"
                      name="businessRegistrationNumber"
                      required
                      className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                      maxLength={80}
                    />
                  </div>
                  <div>
                    <label htmlFor="authorizedRepresentative" className="block text-sm font-medium text-slate-700">
                      Authorized representative <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="authorizedRepresentative"
                      name="authorizedRepresentative"
                      required
                      className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                      maxLength={160}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <h2 className="text-lg font-semibold text-slate-900">Store details</h2>
                  <p className="mt-1 text-sm text-slate-500">How customers will see your store.</p>
                  <div>
                    <label htmlFor="storeName" className="block text-sm font-medium text-slate-700">
                      Store name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="storeName"
                      name="storeName"
                      required
                      className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                      maxLength={120}
                    />
                  </div>
                  <div>
                    <label htmlFor="storeDescription" className="block text-sm font-medium text-slate-700">
                      Store description
                    </label>
                    <textarea
                      id="storeDescription"
                      name="storeDescription"
                      rows={3}
                      className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                      maxLength={1000}
                    ></textarea>
                  </div>
                </div>

                <div className="space-y-4">
                  <h2 className="text-lg font-semibold text-slate-900">Contact & location</h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contactEmail" className="block text-sm font-medium text-slate-700">
                        Contact email
                      </label>
                      <input
                        type="email"
                        id="contactEmail"
                        name="contactEmail"
                        className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                        maxLength={200}
                      />
                    </div>
                    <div>
                      <label htmlFor="contactPhone" className="block text-sm font-medium text-slate-700">
                        Contact phone
                      </label>
                      <input
                        type="tel"
                        id="contactPhone"
                        name="contactPhone"
                        className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                        maxLength={40}
                      />
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label htmlFor="addressLine1" className="block text-sm font-medium text-slate-700">
                        Address
                      </label>
                      <input
                        type="text"
                        id="addressLine1"
                        name="addressLine1"
                        className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                        maxLength={300}
                      />
                    </div>
                    <div>
                      <label htmlFor="city" className="block text-sm font-medium text-slate-700">
                        City
                      </label>
                      <input
                        type="text"
                        id="city"
                        name="city"
                        className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                        maxLength={120}
                      />
                    </div>
                    <div>
                      <label htmlFor="stateRegion" className="block text-sm font-medium text-slate-700">
                        State/Region
                      </label>
                      <input
                        type="text"
                        id="stateRegion"
                        name="stateRegion"
                        className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                        maxLength={120}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h2 className="text-lg font-semibold text-slate-900">Payout details</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Where we send your earnings. You can update this later in Settings.
                  </p>
                  <div>
                    <label htmlFor="payoutBeneficiaryName" className="block text-sm font-medium text-slate-700">
                      Account holder name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="payoutBeneficiaryName"
                      name="payoutBeneficiaryName"
                      required
                      className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                      maxLength={160}
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="payoutAccountNumber" className="block text-sm font-medium text-slate-700">
                        Account number <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="payoutAccountNumber"
                        name="payoutAccountNumber"
                        required
                        className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                        maxLength={40}
                      />
                    </div>
                    <div>
                      <label htmlFor="payoutBankName" className="block text-sm font-medium text-slate-700">
                        Bank name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="payoutBankName"
                        name="payoutBankName"
                        required
                        className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                        maxLength={120}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="termsAccepted"
                      required
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div className="text-sm text-slate-700">
                      I agree to the
                      <a href="/seller/terms" className="text-emerald-700 underline">Seller Agreement</a>
                      and
                      <a href="/privacy" className="text-emerald-700 underline">Privacy Policy</a>.
                      <span className="text-red-500">*</span>
                    </div>
                  </label>
                </div>

                <div className="pt-4">
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-emerald-700 py-3 text-base font-bold text-white hover:bg-emerald-800"
                  >
                    Register as a Seller
                  </button>
                </div>

                <p className="text-center text-sm text-slate-500">
                  Already have a seller account?{" "}
                  <a href="/seller/dashboard" className="text-emerald-700 underline">
                    Go to Seller Centre
                  </a>
                </p>
              </form>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}