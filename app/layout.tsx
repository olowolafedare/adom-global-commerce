import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";

import { currentUser } from "./lib/auth";
import { listCategories } from "./lib/catalog";
import { query } from "./lib/db";
import { SiteHeader } from "./components/SiteHeader";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.ADOM_FRONTEND_ORIGIN || "https://adom-global-commerce.xedruo.com",
  ),
  title: {
    default: "Adom Global Commerce — Marketplace",
    template: "%s | Adom Global Commerce",
  },
  description:
    "Shop products from independent Nigerian sellers on Adom Global Commerce. Central secure checkout, seller-managed delivery.",
  robots: { index: true, follow: true },
};

async function userIsSeller(userId: string): Promise<boolean> {
  try {
    const rows = await query<{ one: number }>(
      `select 1 as one from seller_members
        where user_id = $1 and is_active = true limit 1`,
      [userId],
    );
    return rows.length > 0;
  } catch {
    return false;
  }
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await currentUser();
  const [isSeller, categories] = await Promise.all([
    user ? userIsSeller(user.id) : Promise.resolve(false),
    listCategories().catch(() => []),
  ]);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <SiteHeader user={user} isSeller={isSeller} categories={categories} />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-slate-200 bg-slate-50">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
            <div>
              <p className="text-lg font-extrabold text-slate-900">Adom Global Commerce</p>
              <p className="mt-2 text-sm text-slate-500">
                A multi-vendor marketplace. Independent sellers, one secure central
                checkout, delivery managed by each seller.
              </p>
            </div>
            <nav aria-label="Shop">
              <p className="font-semibold text-slate-900">Shop</p>
              <ul className="mt-2 space-y-1 text-sm text-slate-600">
                <li><Link href="/search" className="hover:text-emerald-800">All products</Link></li>
                <li><Link href="/cart" className="hover:text-emerald-800">Your cart</Link></li>
                <li><Link href="/account/orders" className="hover:text-emerald-800">Track orders</Link></li>
              </ul>
            </nav>
            <nav aria-label="Sell">
              <p className="font-semibold text-slate-900">Sell on Adom</p>
              <ul className="mt-2 space-y-1 text-sm text-slate-600">
                <li><Link href="/sell" className="hover:text-emerald-800">Start selling</Link></li>
                <li><Link href="/seller/register" className="hover:text-emerald-800">Register as a seller</Link></li>
                <li><Link href="/seller/dashboard" className="hover:text-emerald-800">Seller Centre</Link></li>
              </ul>
            </nav>
            <nav aria-label="Account">
              <p className="font-semibold text-slate-900">Account</p>
              <ul className="mt-2 space-y-1 text-sm text-slate-600">
                <li><Link href="/account" className="hover:text-emerald-800">My Account</Link></li>
                <li><Link href="/account/addresses" className="hover:text-emerald-800">Addresses</Link></li>
                <li><Link href="/account/wishlist" className="hover:text-emerald-800">Wishlist</Link></li>
              </ul>
            </nav>
          </div>
          <p className="border-t border-slate-200 py-4 text-center text-xs text-slate-400">
            © {new Date().getFullYear()} Adom Global Commerce. All rights reserved.
          </p>
        </footer>
      </body>
    </html>
  );
}
