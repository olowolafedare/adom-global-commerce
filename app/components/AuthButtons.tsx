"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** Starts Central Auth Google sign-in and returns to `next` afterwards. */
export function signIn(next = "/") {
  const target = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  window.location.href = `/auth/start?next=${encodeURIComponent(target)}`;
}

export function SignInButton({
  next = "/",
  className = "",
  label = "Sign in",
}: {
  next?: string;
  className?: string;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => signIn(next)}
      className={
        className ||
        "rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
      }
    >
      {label}
    </button>
  );
}

export function SignOutButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      className={className}
      onClick={async () => {
        setBusy(true);
        try {
          await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
        } catch {

        }
        router.push("/");
        router.refresh();
      }}
    >
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}
