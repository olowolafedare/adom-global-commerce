import type { ReactNode } from "react";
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

// Admin pages render their own navigation/content container, so this layout
// only provides the gate and the single SiteHeader — no nested <html>/<body>
// and no duplicate navigation.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await currentUser();
  const isAdmin = user ? await userIsAdmin(user.id) : false;

  if (!user || !isAdmin) {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader user={user} isSeller={false} categories={[]} />
        <main className="flex flex-1 items-center justify-center">
          <div className="mx-auto max-w-md px-4 py-16 text-center">
            <h1 className="text-2xl font-bold text-[#183B27]">Admin Panel</h1>
            <p className="mt-4 text-[#6A7D70]">You need admin privileges to access this area.</p>
            {!user ? (
              <a
                href="/auth/start?next=/admin"
                className="mt-6 inline-block rounded-full bg-[#047857] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#065F46]"
              >
                Sign in as admin
              </a>
            ) : null}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user} isSeller={false} categories={[]} />
      {children}
    </div>
  );
}
