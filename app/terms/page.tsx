import type { Metadata } from "next";
import { PublicShell } from "@/components/PublicShell";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "The terms governing purchases, selling, and account use on Adom Global Commerce.",
};

export default function TermsPage() {
  return (
    <PublicShell>
      <h1 className="text-3xl font-bold text-[#183B27]">Terms of Use</h1>
      <p className="mt-2 text-sm text-[#6A7D70]">Last updated: December 2026</p>

      <div className="prose-sm mt-6 space-y-6 text-[#3E5648]">
        <section>
          <h2 className="text-lg font-semibold text-[#183B27]">Accounts</h2>
          <p className="mt-2 leading-relaxed">
            Adom accounts are created through Xedruo Central Auth with Google sign-in. You are
            responsible for activity under your account and for keeping your sign-in credentials
            secure with Google.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-[#183B27]">Marketplace orders</h2>
          <p className="mt-2 leading-relaxed">
            Adom is the marketplace; independent sellers list products and fulfil orders.
            A purchase creates an order with the relevant seller. Prices are shown in Nigerian
            naira unless stated otherwise, and delivery fees are calculated at checkout.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-[#183B27]">Payments, refunds, and disputes</h2>
          <p className="mt-2 leading-relaxed">
            Adom collects payment centrally on behalf of sellers. Refunds and disputes are handled
            under the marketplace refund process for the specific order. Seller payouts are
            released after confirmed delivery and successful payment settlement.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-[#183B27]">Prohibited conduct</h2>
          <p className="mt-2 leading-relaxed">
            You may not list counterfeit, illegal, or misleading products; manipulate reviews,
            prices, or orders; or use the platform in ways that harm buyers, sellers, or Adom.
            Accounts that breach these terms may be suspended.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-[#183B27]">Changes</h2>
          <p className="mt-2 leading-relaxed">
            We may update these terms from time to time. Continued use of Adom after a change
            takes effect constitutes acceptance of the updated terms.
          </p>
        </section>
      </div>
    </PublicShell>
  );
}
