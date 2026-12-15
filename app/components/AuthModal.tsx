"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Heart, ShieldCheck, Truck } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { signIn } from "./AuthButtons";
import { AdomMark, GoogleMark } from "./primitives";

export const OPEN_AUTH_EVENT = "adom:open-auth";

export function requestAuth() {
  window.dispatchEvent(new CustomEvent(OPEN_AUTH_EVENT));
}

function currentNext(pathname: string | null) {
  const search = typeof window !== "undefined" ? window.location.search : "";
  const next = `${pathname ?? "/"}${search}`;
  return next.startsWith("/") && !next.startsWith("//") && next.length <= 500 ? next : "/";
}

export function AuthModal() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_AUTH_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_AUTH_EVENT, onOpen);
  }, []);

  const next = currentNext(pathname);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-sm rounded-3xl border-[#DCE4D9] p-6 shadow-xl sm:max-w-sm">
        <DialogHeader className="items-center text-center sm:text-center">
          <AdomMark tone="dark" />
          <DialogTitle className="mt-2 font-display text-xl font-bold text-[#183B27]">
            Sign in to Adom
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-[#53665A]">
            Continue with Google through Xedruo Central Auth. New Google users get an Adom
            account automatically on first sign-in — no separate Adom password needed.
          </DialogDescription>
        </DialogHeader>

        <button
          type="button"
          onClick={() => signIn(next)}
          className="mt-2 inline-flex w-full items-center justify-center gap-3 rounded-full border border-[#DCE4D9] bg-white px-5 py-3 text-sm font-semibold text-[#183B27] shadow-sm transition hover:border-[#065F46]/40 hover:bg-[#EAF2E8]"
        >
          <GoogleMark className="size-5" />
          Continue with Google
        </button>

        <ul className="mt-4 space-y-2 text-sm text-[#53665A]">
          <li className="flex items-center gap-2.5">
            <ShieldCheck className="size-4 shrink-0 text-[#047857]" aria-hidden="true" />
            Secure sign-in handled by Xedruo Central Auth
          </li>
          <li className="flex items-center gap-2.5">
            <Heart className="size-4 shrink-0 text-[#047857]" aria-hidden="true" />
            Save items to your wishlist across devices
          </li>
          <li className="flex items-center gap-2.5">
            <Truck className="size-4 shrink-0 text-[#047857]" aria-hidden="true" />
            Track orders from independent sellers in one place
          </li>
        </ul>

        <p className="mt-4 text-center text-xs leading-relaxed text-[#91A096]">
          You will briefly leave Adom to complete Google sign-in securely, then return to
          exactly where you were.
        </p>
      </DialogContent>
    </Dialog>
  );
}
