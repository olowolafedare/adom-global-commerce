import type { ReactNode } from "react";

import { currentUser } from "@/lib/auth";
import { listCategories } from "@/lib/catalog";
import { query } from "@/lib/db";
import { SiteHeader } from "@/components/SiteHeader";

export const dynamic = "force-dynamic";

// Checkout page is a client component and cannot render the async server
// SiteHeader itself, so the header is provided here.
export default async function CheckoutLayout({ children }: { children: ReactNode }) {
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
      {children}
    </>
  );
}
