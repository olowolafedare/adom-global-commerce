import Link from "next/link";
import { Heart, Search } from "lucide-react";

import type { SessionUser } from "../lib/auth";
import { AuthModal } from "./AuthModal";
import { CartBadge } from "./CartBadge";
import { HeaderAuth } from "./HeaderAuth";
import { AdomMark } from "./primitives";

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
    <header className="sticky top-0 z-30 border-b border-[#DCE4D9] bg-[#F8FAFC]/95 backdrop-blur-xl">
      <AuthModal />
      <div className="mx-auto flex max-w-[1240px] items-center gap-3 px-4 py-3 sm:gap-6 sm:px-8">
        <Link href="/" className="shrink-0" aria-label="Adom Global Commerce home">
          <AdomMark tone="dark" />
        </Link>

        <form
          action="/search"
          method="get"
          className="flex flex-1 items-center gap-1 rounded-full border border-[#DCE4D9] bg-white p-1 pl-4 transition focus-within:border-[#047857] focus-within:ring-2 focus-within:ring-[#047857]/10"
          role="search"
        >
          <Search className="size-4 shrink-0 text-[#6A7D70]" aria-hidden="true" />
          <input
            name="q"
            type="search"
            placeholder="Search products, brands and stores…"
            className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm outline-none placeholder:text-[#829087]"
            aria-label="Search products"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#047857] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#065F46]"
          >
            <Search className="size-4" aria-hidden="true" />
            <span className="hidden md:inline">Search</span>
          </button>
        </form>

        <nav className="flex items-center gap-2" aria-label="Account and cart">
          <Link
            href="/account/wishlist"
            aria-label="Saved items"
            className="grid size-10 place-items-center rounded-full border border-[#DCE4D9] bg-white text-[#183B27] transition hover:border-[#065F46]/40 hover:bg-[#EAF2E8]"
          >
            <Heart className="size-5" aria-hidden="true" />
          </Link>
          <CartBadge />
          <HeaderAuth
            user={user ? { name: user.name, email: user.email, role: user.role } : null}
            isSeller={isSeller}
          />
        </nav>
      </div>

      {categories.length ? (
        <nav className="mx-auto flex max-w-[1240px] gap-1 overflow-x-auto px-4 pb-2.5 sm:px-8" aria-label="Categories">
          <Link
            href="/search"
            className="whitespace-nowrap rounded-full px-3 py-1 text-sm font-medium text-[#53665A] transition hover:bg-[#EAF2E8] hover:text-[#065F46]"
          >
            All products
          </Link>
          {categories.map((category) => (
            <Link
              key={category.slug}
              href={`/category/${category.slug}`}
              className="whitespace-nowrap rounded-full px-3 py-1 text-sm font-medium text-[#53665A] transition hover:bg-[#EAF2E8] hover:text-[#065F46]"
            >
              {category.name}
            </Link>
          ))}
          <Link
            href="/seller/register"
            className="whitespace-nowrap rounded-full bg-[#EAF2E8] px-3 py-1 text-sm font-semibold text-[#065F46] transition hover:bg-[#047857] hover:text-white"
          >
            Sell on Adom
          </Link>
        </nav>
      ) : null}
    </header>
  );
}
