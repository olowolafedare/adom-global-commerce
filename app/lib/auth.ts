/* eslint-disable @typescript-eslint/no-explicit-any */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getCurrentSession } from "../../server/lib/auth/session-store.mjs";
import { serverEnv } from "./env";

export interface SessionUser {
  id: string;
  email: string | null;
  name: string | null;
  role: string;
}

export async function currentUser(): Promise<SessionUser | null> {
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
}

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
