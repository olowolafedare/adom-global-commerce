import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getCurrentSession } from "../../server/lib/auth/session-store.mjs";
import { query } from "./db";
import { serverEnv } from "./env";

export interface SessionUser {
  id: string;
  email: string | null;
  name: string | null;
  role: string;
}

/**
 * The signed-in user, or null. Looked up once per request: Next.js renders
 * app/not-found.tsx alongside every page, so without `cache` each page view
 * repeats this work for the hidden 404 page.
 */
export const currentUser = cache(async (): Promise<SessionUser | null> => {
  try {
    const cookieStore = await cookies();
    const header = cookieStore
      .getAll()
      .map((c) => `${c.name}=${c.value}`)
      .join("; ");
    if (!header) return null;
    const context = await getCurrentSession(serverEnv() as any, header);
    return (context?.user as SessionUser) ?? null;
  } catch {
    return null;
  }
});

/** Whether the signed-in user belongs to an active store. False when signed out. */
export const currentUserIsSeller = cache(async (): Promise<boolean> => {
  const user = await currentUser();
  if (!user) return false;
  return query(
    `select 1 as one from seller_members where user_id = $1 and is_active = true limit 1`,
    [user.id],
  )
    .then((rows) => rows.length > 0)
    .catch(() => false);
});

export function isAdmin(user: SessionUser | null): boolean {
  return user?.role === "admin";
}

/**
 * Start Google sign-in, returning to `next` afterwards. `next` is validated
 * server-side by getSafeAuthReturnTo (same-origin allowlist).
 */
export function requireUser(next: string): Promise<SessionUser> {
  return currentUser().then((user) => {
    if (!user) {
      redirect(`/auth/start?next=${encodeURIComponent(next)}`);
    }
    return user as SessionUser;
  });
}

export async function requireAdmin(next: string): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) {
    redirect(`/auth/start?next=${encodeURIComponent(next)}`);
  }
  if (!isAdmin(user)) {
    redirect("/");
  }
  return user as SessionUser;
}
