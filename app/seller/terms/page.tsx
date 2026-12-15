import type { Metadata } from "next";
import { PublicShell } from "@/components/PublicShell";

export const metadata: Metadata = {
  title: "Seller Terms",
  description: "The terms that apply when you open a seller account and list products on Adom.",
};

export default function SellerTermsPage() {
  return (
    <PublicShell>
      <h1 className="text-3xl font-bold text-[#183B27]">Seller Terms</h1>
      <p className="mt-2 text-sm text-[#6A7D70]">Last updated: December 2026</p>

      <div className="prose-sm mt-6 space-y-6 text-[#3E5648]">
        <section>
          <h2 className="text-lg font-semibold text-[#183B27]">Your store</h2>
          <p className="mt-2 leading-relaxed">
            Opening a seller account creates a storefront under your Adom account. You are
            responsible for the accuracy of your store details, product listings, prices, stock
            levels, and delivery arrangements.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-[#183B27]">Listings and moderation</h2>
          <p className="mt-2 leading-relaxed">
            New listings are reviewed by Adom administrators before they become visible to
            buyers. Adom may reject, suspend, or remove listings that are inaccurate, unlawful,
            counterfeit, or harmful to buyers.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-[#183B27]">Commission and payouts</h2>
          <p className="mt-2 leading-relaxed">
            Adom charges commission on confirmed sales at the rate applicable to the product
            category. Payouts are released after the buyer confirms delivery, payment has
            settled successfully, and there is no blocking dispute, refund, or reversal on the
            order. Payout bank details must be verified before the first payout.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-[#183B27]">Fulfiment</h2>
          <p className="mt-2 leading-relaxed">
            Sellers pack and dispatch their own orders within the delivery times they publish.
            Repeated late dispatch, inaccurate tracking, or unresolved buyer disputes may lead to
            payout holds or account suspension.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-[#183B27]">Returns and disputes</h2>
          <p className="mt-2 leading-relaxed">
            Sellers cooperate with Adom’s refund and dispute process. Amounts refunded to buyers
            for a seller’s order are deducted from that seller’s balance.
          </p>
        </section>
      </div>
    </PublicShell>
  );
}
