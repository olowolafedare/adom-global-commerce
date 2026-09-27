import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ShoppingBag, Store, Bike, LogOut, Search, MapPin, Menu, Package } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AdomLogo } from "./AdomLogo";

export function SiteHeader({ cartCount: cartCountProp }: { cartCount?: number }) {
  const { isAuthenticated, user, signOut } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const cartRows = useQuery(api.cart.get, isAuthenticated ? {} : "skip");
  const cartCount = cartCountProp ?? cartRows?.length ?? 0;

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/shop?q=${encodeURIComponent(q)}`);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:gap-4">
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <AdomLogo className="h-9 w-9" />
          <span className="hidden font-display text-xl font-bold tracking-tight sm:block">
            Adom
          </span>
        </Link>

        <form onSubmit={submitSearch} className="relative ml-1 hidden flex-1 md:block">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search products, stores and services…"
            className="h-11 rounded-xl bg-card pl-9"
          />
        </form>

        <div className="ml-auto flex items-center gap-1.5">
          {isAuthenticated ? (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="relative"
                onClick={() => navigate("/cart")}
                aria-label="Cart"
              >
                <ShoppingBag className="size-5" />
                {cartCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                    {cartCount}
                  </span>
                )}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Account">
                    <Menu className="size-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="truncate">
                    {user?.name || user?.email || "Adventurer"}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate("/orders")}>
                    <Package className="mr-2 size-4" /> My orders
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/sell")}>
                    <Store className="mr-2 size-4" /> Sell on Adom
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/rider")}>
                    <Bike className="mr-2 size-4" /> Rider hub
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={async () => {
                      await signOut();
                      navigate("/");
                    }}
                    className="text-destructive focus:text-destructive"
                  >
                    <LogOut className="mr-2 size-4" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button variant="ghost" className="hidden sm:inline-flex" asChild>
                <Link to="/auth?returnTo=%2Fshop">Sign in</Link>
              </Button>
              <Button asChild>
                <Link to="/auth?returnTo=%2Fshop">Get started</Link>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Mobile search row */}
      <form onSubmit={submitSearch} className="relative border-t border-border/60 px-4 py-2 md:hidden">
        <Search className="absolute left-7 top-1/2 size-4 -translate-y-[calc(50%+4px)] text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search products, stores…"
          className="h-10 rounded-xl bg-card pl-9"
        />
      </form>

      <div className="border-t border-border/60 bg-secondary/50">
        <div className="mx-auto flex h-9 max-w-7xl items-center gap-4 overflow-x-auto px-4 text-xs font-medium text-muted-foreground [scrollbar-width:none]">
          <span className="flex items-center gap-1 whitespace-nowrap text-primary">
            <MapPin className="size-3.5" /> Deliver to Lagos · NG
          </span>
          <Link to="/shop?category=food" className="whitespace-nowrap hover:text-foreground">Food & Drinks</Link>
          <Link to="/shop?category=groceries" className="whitespace-nowrap hover:text-foreground">Groceries</Link>
          <Link to="/shop?category=electronics" className="whitespace-nowrap hover:text-foreground">Electronics</Link>
          <Link to="/shop?category=phones" className="whitespace-nowrap hover:text-foreground">Phones</Link>
          <Link to="/shop?category=fashion" className="whitespace-nowrap hover:text-foreground">Fashion</Link>
          <Link to="/shop?category=sports" className="whitespace-nowrap hover:text-foreground">Sports</Link>
          <Link to="/shop" className="whitespace-nowrap hover:text-foreground">All stores</Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border/70 bg-card/60">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <AdomLogo className="h-8 w-8" />
            <span className="font-display text-lg font-bold">Adom</span>
          </div>
          <p className="mt-3 max-w-xs text-sm text-muted-foreground">
            The global marketplace + local delivery network. Buy, sell and move
            things — one trail, one account.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold">Marketplace</p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li><Link to="/shop" className="hover:text-foreground">Browse products</Link></li>
            <li><Link to="/shop?condition=used" className="hover:text-foreground">Used & pre-loved</Link></li>
            <li><Link to="/shop?category=services" className="hover:text-foreground">Services</Link></li>
            <li><Link to="/cart" className="hover:text-foreground">Your cart</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold">Earn with Adom</p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li><Link to="/sell" className="hover:text-foreground">Open a storefront</Link></li>
            <li><Link to="/rider" className="hover:text-foreground">Become a rider</Link></li>
            <li><Link to="/orders" className="hover:text-foreground">Track an order</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold">Xedruo ecosystem</p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>Xedruo Bank · payments</li>
            <li>Xedruo Logistics · delivery</li>
            <li>Xedruo AI · assistance</li>
            <li>Xedruo Account · one login</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60 py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Adom — a Xedruo company. Trail ready, worldwide.
      </div>
    </footer>
  );
}
