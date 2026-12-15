"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Grid2X2, Heart, Store, Tag, UserRound } from "lucide-react";

export function MobileTabBar() {
  const pathname = usePathname() ?? "/";
  if (pathname.startsWith("/seller") || pathname.startsWith("/admin")) return null;
  const items = [
    { label: "Home", href: "/", icon: Store, active: pathname === "/" },
    { label: "Categories", href: "/#categories", icon: Grid2X2, active: false },
    { label: "Sell", href: "/seller/register", icon: Tag, active: pathname.startsWith("/seller") },
    { label: "Saved", href: "/account/wishlist", icon: Heart, active: pathname.startsWith("/account/wishlist") },
    { label: "Profile", href: "/account", icon: UserRound, active: pathname.startsWith("/account") && !pathname.startsWith("/account/wishlist") },
  ];
  return (
    <>
      <div className="h-[66px] sm:hidden" aria-hidden="true" />
      <nav
      aria-label="Main navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#DDE5DA] bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-5px_20px_rgba(12,47,27,0.12)] backdrop-blur-xl sm:hidden"
    >
      <div className="mx-auto flex h-[66px] max-w-lg items-center justify-around px-1 text-[#53665A]">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              aria-label={item.label}
              aria-current={item.active ? "page" : undefined}
              className={
                "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 py-2 text-[10px] font-semibold transition active:scale-95 " +
                (item.active ? "text-[#047857]" : "text-[#708075] hover:text-[#047857]")
              }
            >
              <Icon className="size-[21px]" strokeWidth={item.active ? 2.5 : 1.9} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
      </nav>
    </>
  );
}
