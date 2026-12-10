import Link from "next/link";
import { Search } from "lucide-react";

import type { SessionUser } from "../lib/auth";
import { CartBadge } from "./CartBadge";
import { HeaderAuth } from "./HeaderAuth";

export async function SiteHeader({
  user,
  isSeller,
  categories,
}: {
  user: SessionUser | null;
  isSeller: boolean;
  categories: { slug: string; name: string }[];
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:gap-6 sm:px-6">
        <Link href="/" className="flex items-center gap-2" aria-label="Adom Global Commerce home">
          <span className="grid size-9 place-items-center rounded-xl bg-emerald-700 text-lg font-black text-white">
            A
          </span>
          <span className="hidden leading-tight sm:block">
            <span className="block text-base font-extrabold tracking-tight text-slate-900">
              Adom
            </span>
            <span className="block text-[11px] font-medium uppercase tracking-wide text-slate-500">
              Global Commerce
            </span>
          </span>
        </Link>

        <form
          action="/search"
          method="get"
          className="flex flex-1 items-center overflow-hidden rounded-xl border border-slate-300 focus-within:border-emerald-600"
          role="search"
        >
          <input
            name="q"
            type="search"
            placeholder="Search products, brands and stores…"
            className="w-full px-3 py-2.5 text-sm outline-none"
            aria-label="Search products"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 bg-emerald-700 px-3 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            <Search className="size-4" aria-hidden="true" />
            <span className="hidden md:inline">Search</span>
          </button>
        </form>

        <nav className="flex items-center gap-2" aria-label="Account and cart">
          <CartBadge />
          <HeaderAuth
            user={user ? { name: user.name, email: user.email, role: user.role } : null}
            isSeller={isSeller}
          />
        </nav>
      </div>

      {categories.length ? (
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-2 sm:px-6" aria-label="Categories">
          <Link
            href="/search"
            className="whitespace-nowrap rounded-full px-3 py-1 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800"
          >
            All products
          </Link>
          {categories.map((category) => (
            <Link
              key={category.slug}
              href={`/category/${category.slug}`}
              className="whitespace-nowrap rounded-full px-3 py-1 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800"
            >
              {category.name}
            </Link>
          ))}
          <Link
            href="/sell"
            className="whitespace-nowrap rounded-full px-3 py-1 text-sm font-medium text-emerald-800 hover:bg-emerald-50"
          >
            Sell on Adom
          </Link>
        </nav>
      ) : null}
    </header>
  );
}
