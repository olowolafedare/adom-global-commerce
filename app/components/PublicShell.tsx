import type { ReactNode } from "react";

import { currentUser } from "@/lib/auth";
import { listCategories } from "@/lib/catalog";
import { query } from "@/lib/db";
import { SiteHeader } from "./SiteHeader";


export async function PublicShell({ children }: { children: ReactNode }) {
  const [user, categories] = await Promise.all([
    currentUser().catch(() => null),
    listCategories().catch(() => []),
  ]);
  const isSeller = user
    ? await query(`select 1 as one from seller_members where user_id = $1 and is_active = true limit 1`, [user.id])
        .then((r) => r.length > 0)
        .catch(() => false)
    : false;

  return (
    <>
      <SiteHeader
        user={user ? { id: user.id, name: user.name, email: user.email, role: user.role } : null}
        isSeller={isSeller}
        categories={categories}
      />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">{children}</main>
    </>
  );
}
