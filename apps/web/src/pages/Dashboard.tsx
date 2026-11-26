import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { SiteHeader, SiteFooter } from "@/components/site";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatMoney, timeAgo, stageLabel } from "@/lib/adom";
import { Bike, Package, ShoppingBag, Store, ArrowRight } from "lucide-react";
import { Link } from "react-router";

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const orders = useQuery(api.orders.mine, {});
  const store = useQuery(api.stores.myStore, {});
  const riderProfile = useQuery(api.riders.myProfile, {});
  const cartItems = useQuery(api.cart.get, {});

  const activeOrders = (orders ?? []).filter((o) => o.stage !== "delivered");

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader cartCount={cartItems?.length ?? 0} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <div className="adom-topo relative overflow-hidden rounded-3xl bg-adom-deep p-6 text-primary-foreground sm:p-8">
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
            <div>
              <Badge className="bg-adom-amber font-bold text-adom-deep">Basecamp</Badge>
              <h1 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
                Welcome{user?.name ? `, ${user.name}` : " to Adom"} 👋
              </h1>
              <p className="mt-1 text-sm text-primary-foreground/80">
                Your packs, your store, your deliveries — all from one camp.
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10" onClick={() => void signOut().then(() => window.location.assign("/"))}>
                Sign out
              </Button>
            </div>
            <div className="absolute -right-4 -top-4 hidden sm:block">
              <span className="text-7xl opacity-90">🏕️</span>
            </div>
          </div>
        </div>

        {/* Quick links */}
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            { to: "/shop", icon: ShoppingBag, title: "Shop the market", note: "Products, food & groceries" },
            { to: "/sell", icon: Store, title: store ? "Your storefront" : "Open a store", note: store ? store.name : "Sell to buyers everywhere" },
            { to: "/rider", icon: Bike, title: "Rider hub", note: riderProfile ? "You're a verified rider" : "Earn on your route" },
          ].map((q) => (
            <Link key={q.to} to={q.to}>
              <Card className="h-full border-border/70 shadow-none transition hover:border-primary/50">
                <CardContent className="flex items-center gap-4 p-5">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <q.icon className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{q.title}</p>
                    <p className="truncate text-xs text-muted-foreground">{q.note}</p>
                  </div>
                  <ArrowRight className="size-4 text-muted-foreground" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        {/* Active orders preview */}
        <Card className="mt-6 border-border/70 shadow-none">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display font-bold">
                <Package className="size-4 text-primary" /> Active packs
              </h2>
              <Link to="/orders" className="text-sm font-semibold text-primary hover:underline">
                All orders →
              </Link>
            </div>
            <div className="mt-4 space-y-2.5">
              {orders === undefined && (
                <div className="h-16 animate-pulse rounded-xl bg-muted" />
              )}
              {orders !== undefined && activeOrders.length === 0 && (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No active orders. Time to stock up 🎒
                </p>
              )}
              {activeOrders.slice(0, 4).map((o) => (
                <Link key={o._id} to={`/orders/${o._id}`} className="block">
                  <div className="flex items-center gap-3 rounded-xl border border-border/60 p-3 text-sm transition hover:border-primary/50">
                    <span className="text-lg">{o.items?.[0]?.emoji ?? "📦"}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{o.ref} · {formatMoney(o.total)}</p>
                      <p className="text-xs text-muted-foreground">{timeAgo(o.createdAt)} · {o.city}</p>
                    </div>
                    <Badge variant="secondary">{stageLabel(o.stage)}</Badge>
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>

      <SiteFooter />
    </div>
  );
}
