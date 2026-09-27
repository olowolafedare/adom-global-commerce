import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { SiteHeader, SiteFooter } from "@/components/site";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { formatMoney, timeAgo } from "@/lib/adom";
import { Package, MapPin } from "lucide-react";
import { Link } from "react-router";

export default function Orders() {
  const orders = useQuery(api.orders.mine, {});

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Package className="size-5" />
          </span>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">My orders</h1>
            <p className="text-sm text-muted-foreground">Every pack you've ordered, newest first</p>
          </div>
        </div>

        {orders === undefined ? (
          <div className="mt-8 space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-muted" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <Card className="mt-8 border-dashed shadow-none">
            <CardContent className="flex flex-col items-center p-10 text-center">
              <Package className="size-10 text-muted-foreground" />
              <p className="mt-4 font-display text-lg font-bold">No orders yet</p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                When you order, you'll see it here with live tracking from placed to delivered.
              </p>
              <Button className="mt-5" asChild>
                <Link to="/shop">Start shopping</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="mt-6 space-y-3">
            {orders.map((o) => (
              <Link key={o._id} to={`/orders/${o._id}`} className="block">
                <Card className="border-border/70 py-0 shadow-none transition hover:border-primary/50">
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="flex -space-x-2">
                      {(o.items ?? []).slice(0, 3).map((it, i) => (
                        <span
                          key={i}
                          className="flex size-11 items-center justify-center rounded-full border-2 border-background bg-secondary text-lg"
                        >
                          {it.emoji ?? "🧭"}
                        </span>
                      ))}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">
                        {(o.items ?? []).map((it) => it.name).join(", ") || "Order"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {o.ref} · {timeAgo(o.createdAt)} · {o.items?.length ?? 0} item(s)
                      </p>
                    </div>
                    <div className="hidden text-right sm:block">
                      <p className="text-sm font-bold text-primary">{formatMoney(o.total)}</p>
                      <p className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
                        <MapPin className="size-3" /> {o.city}
                      </p>
                    </div>
                    <OrderStatusBadge stage={o.stage} />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
