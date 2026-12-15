import type { Metadata } from "next";
import { PublicShell } from "@/components/PublicShell";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Adom Global Commerce collects, uses, and protects personal information.",
};

export default function PrivacyPage() {
  return (
    <PublicShell>
      <h1 className="text-3xl font-bold text-[#183B27]">Privacy Policy</h1>
      <p className="mt-2 text-sm text-[#6A7D70]">Last updated: December 2026</p>

      <div className="prose-sm mt-6 space-y-6 text-[#3E5648]">
        <section>
          <h2 className="text-lg font-semibold text-[#183B27]">What we collect</h2>
          <p className="mt-2 leading-relaxed">
            When you sign in through Xedruo Central Auth we receive your name, email address, and
            account identifiers. When you buy or sell we also store your orders, delivery
            addresses, wishlist items, and seller store details needed to run the marketplace.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-[#183B27]">How we use it</h2>
          <p className="mt-2 leading-relaxed">
            Your information is used to operate your account, process orders and payouts, arrange
            delivery with the relevant seller, prevent fraud and abuse, and meet legal obligations.
            We do not sell your personal information.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-[#183B27]">Sharing</h2>
          <p className="mt-2 leading-relaxed">
            Order details are shared with the seller fulfilling your order. Payment processing is
            handled by our payment providers, who receive only the data required to process a
            transaction. We share data with service providers that host this marketplace under
            written service terms.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-[#183B27]">Your choices</h2>
          <p className="mt-2 leading-relaxed">
            You can request a copy of your data or deletion of your account from
            Account Settings. Some records must be retained where the law requires it, such as
            transaction and tax records.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-[#183B27]">Security</h2>
          <p className="mt-2 leading-relaxed">
            Authentication is handled by Xedruo Central Auth; Adom never stores your Google
            password. Sessions are encrypted, access is restricted by role, and sensitive seller
            documents are stored in access-controlled storage.
          </p>
        </section>
      </div>
    </PublicShell>
  );
}
