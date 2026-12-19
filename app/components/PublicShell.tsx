import type { ReactNode } from "react";

import { currentUser, currentUserIsSeller } from "@/lib/auth";
import { listCategories } from "@/lib/catalog";
import { SiteHeader } from "./SiteHeader";


export async function PublicShell({ children }: { children: ReactNode }) {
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
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">{children}</main>
    </>
  );
}
