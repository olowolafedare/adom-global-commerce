"use client";

import { useState } from "react";
import Link from "next/link";

import { SignOutButton } from "./AuthButtons";
import { requestAuth } from "./AuthModal";

export interface HeaderUser {
  name: string | null;
  email: string | null;
  role: string;
}

export function HeaderAuth({
  user,
  isSeller,
}: {
  user: HeaderUser | null;
  isSeller: boolean;
}) {
  const [open, setOpen] = useState(false);

  if (!user) {
    return (
      <button
        type="button"
        onClick={requestAuth}
        className="rounded-full bg-[#047857] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#065F46]"
      >
        Sign in
      </button>
    );
  }

  const label = (user.name || user.email || "Adom member").slice(0, 1).toUpperCase();
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 rounded-full border border-[#DCE4D9] bg-white px-3.5 py-2 text-sm font-semibold text-[#183B27] transition hover:border-[#065F46]/40 hover:bg-[#EAF2E8]"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="grid size-6 place-items-center rounded-full bg-emerald-700 text-xs font-bold text-white">
          {label}
        </span>
        <span className="hidden max-w-32 truncate sm:inline">
          {user.name || "Account"}
        </span>
      </button>
      {open ? (
        <div
          role="menu"
          onMouseLeave={() => setOpen(false)}
          className="absolute right-0 z-40 mt-2 w-52 overflow-hidden rounded-xl border border-[#DCE4D9] bg-white py-1 shadow-lg"
        >
          <Link role="menuitem" href="/account" className="block px-4 py-2 text-sm hover:bg-[#EEF0E4]">
            My Account
          </Link>
          <Link role="menuitem" href="/account/orders" className="block px-4 py-2 text-sm hover:bg-[#EEF0E4]">
            My Orders
          </Link>
          <Link role="menuitem" href="/account/addresses" className="block px-4 py-2 text-sm hover:bg-[#EEF0E4]">
            My Addresses
          </Link>
          <Link role="menuitem" href="/account/wishlist" className="block px-4 py-2 text-sm hover:bg-[#EEF0E4]">
            My Wishlist
          </Link>
          {isSeller ? (
            <Link role="menuitem" href="/seller/dashboard" className="block px-4 py-2 text-sm font-medium text-emerald-800 hover:bg-[#EAF2E8]">
              Seller Centre
            </Link>
          ) : (
            <Link role="menuitem" href="/seller/register" className="block px-4 py-2 text-sm hover:bg-[#EEF0E4]">
              Become a Seller
            </Link>
          )}
          {user.role === "admin" ? (
            <Link role="menuitem" href="/admin" className="block px-4 py-2 text-sm font-medium text-emerald-800 hover:bg-[#EAF2E8]">
              Admin
            </Link>
          ) : null}
          <SignOutButton className="block w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50" />
        </div>
      ) : null}
    </div>
  );
}
