import type { ReactNode } from "react";
import Link from "next/link";
import { currentUser } from "../lib/auth";
import { query } from "../lib/db";
import { SiteHeader } from "../components/SiteHeader";

async function userIsAdmin(userId: string): Promise<boolean> {
  try {
    const rows = await query<{ one: number }>(
      `select 1 as one from adom_roles where user_id = $1 and role = 'admin' limit 1`,
      [userId],
    );
    return rows.length > 0;
  } catch {
    return false;
  }
}

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await currentUser();
  const isAdmin = user ? await userIsAdmin(user.id) : false;

  if (!user || !isAdmin) {
    return (
      <html lang="en">
        <body className="flex min-h-screen flex-col">
          <SiteHeader user={user} isSeller={false} categories={[]} />
          <main className="flex-1 flex items-center justify-center">
            <div className="mx-auto max-w-md px-4 py-16 text-center">
              <h1 className="text-2xl font-bold text-slate-900">Admin Panel</h1>
              <p className="mt-4 text-slate-500">You need admin privileges to access this area.</p>
            </div>
          </main>
        </body>
      </html>
    );
  }

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <SiteHeader user={user} isSeller={false} categories={[]} />
        <main className="flex-1">
          <nav className="border-b border-slate-200 bg-white" aria-label="Admin navigation">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <ul className="flex flex-wrap gap-1 overflow-x-auto pb-2" role="tablist">
                <li role="presentation">
                  <Link href="/admin" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Overview</Link>
                </li>
                <li role="presentation">
                  <Link href="/admin/products" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Products</Link>
                </li>
                <li role="presentation">
                  <Link href="/admin/orders" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Orders</Link>
                </li>
                <li role="presentation">
                  <Link href="/admin/sellers" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Sellers</Link>
                </li>
                <li role="presentation">
                  <Link href="/admin/customers" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Customers</Link>
                </li>
                <li role="presentation">
                  <Link href="/admin/commissions" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Commissions</Link>
                </li>
                <li role="presentation">
                  <Link href="/admin/payouts" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Payouts</Link>
                </li>
                <li role="presentation">
                  <Link href="/admin/refunds" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Refunds</Link>
                </li>
                <li role="presentation">
                  <Link href="/admin/disputes" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Disputes</Link>
                </li>
                <li role="presentation">
                  <Link href="/admin/categories" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Categories</Link>
                </li>
                <li role="presentation">
                  <Link href="/admin/settings" className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800" role="tab">Settings</Link>
                </li>
              </ul>
            </div>
          </nav>
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</div>
        </main>
      </body>
    </html>
  );
}