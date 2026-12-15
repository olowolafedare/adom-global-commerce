import type { ReactNode } from "react";
import Link from "next/link";
import { currentUser } from "../lib/auth";
import { query } from "../lib/db";
import { SiteHeader } from "../components/SiteHeader";

async function userIsSeller(userId: string): Promise<{ isSeller: boolean; sellerId: string | null }> {
  try {
    const rows = await query<{ id: string }>(
      `select sp.id from seller_profiles sp
         join seller_members sm on sm.seller_id = sp.id
        where sm.user_id = $1 and sm.is_active = true limit 1`,
      [userId],
    );
    return { isSeller: rows.length > 0, sellerId: rows[0]?.id ?? null };
  } catch {
    return { isSeller: false, sellerId: null };
  }
}

export default async function SellerLayout({ children }: { children: ReactNode }) {
  const user = await currentUser();
  const { isSeller, sellerId } = user ? await userIsSeller(user.id) : { isSeller: false, sellerId: null };

  if (!user || !isSeller) {
    return (
      <html lang="en">
        <body className="flex min-h-screen flex-col">
          <SiteHeader user={user} isSeller={false} categories={[]} />
          <main className="flex-1 flex items-center justify-center">
            <div className="mx-auto max-w-md px-4 py-16 text-center">
              <h1 className="text-2xl font-bold text-[#183B27]">Seller Centre</h1>
              <p className="mt-4 text-[#6A7D70]">
                You need to be a registered seller to access this area.
              </p>
              <Link
                href="/seller/register"
                className="mt-6 inline-block rounded-xl bg-emerald-700 px-6 py-3 text-base font-bold text-white hover:bg-emerald-800"
              >
                Register as a Seller
              </Link>
            </div>
          </main>
        </body>
      </html>
    );
  }

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <SiteHeader user={user} isSeller={true} categories={[]} />
        <main className="flex-1">
          <nav className="border-b border-[#DCE4D9] bg-white" aria-label="Seller navigation">
            <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
              <ul className="flex flex-wrap gap-1 overflow-x-auto pb-2" role="tablist">
                <li role="presentation">
                  <Link
                    href="/seller/dashboard"
                    className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800"
                    role="tab"
                  >
                    Dashboard
                  </Link>
                </li>
                <li role="presentation">
                  <Link
                    href="/seller/products"
                    className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800"
                    role="tab"
                  >
                    Products
                  </Link>
                </li>
                <li role="presentation">
                  <Link
                    href="/seller/orders"
                    className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800"
                    role="tab"
                  >
                    Orders
                  </Link>
                </li>
                <li role="presentation">
                  <Link
                    href="/seller/earnings"
                    className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800"
                    role="tab"
                  >
                    Earnings
                  </Link>
                </li>
                <li role="presentation">
                  <Link
                    href="/seller/payouts"
                    className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800"
                    role="tab"
                  >
                    Payouts
                  </Link>
                </li>
                <li role="presentation">
                  <Link
                    href="/seller/store"
                    className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800"
                    role="tab"
                  >
                    Store
                  </Link>
                </li>
                <li role="presentation">
                  <Link
                    href="/seller/settings"
                    className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-[#3E5648] hover:bg-[#EAF2E8] hover:text-emerald-800"
                    role="tab"
                  >
                    Settings
                  </Link>
                </li>
              </ul>
            </div>
          </nav>
          <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8">{children}</div>
        </main>
      </body>
    </html>
  );
}