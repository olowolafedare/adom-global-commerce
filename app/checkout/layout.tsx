import type { ReactNode } from "react";

import { currentUser, currentUserIsSeller } from "@/lib/auth";
import { listCategories } from "@/lib/catalog";
import { SiteHeader } from "@/components/SiteHeader";

export const dynamic = "force-dynamic";

// Checkout page is a client component and cannot render the async server
// SiteHeader itself, so the header is provided here.
export default async function CheckoutLayout({ children }: { children: ReactNode }) {
  const [user, isSeller, categories] = await Promise.all([
    currentUser(),
    currentUserIsSeller(),
    listCategories().catch(() => []),
  ]);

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
