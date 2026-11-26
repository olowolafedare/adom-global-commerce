import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { SiteHeader, SiteFooter } from "@/components/site";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { ORDER_STAGES, formatMoney, timeAgo } from "@/lib/adom";
import { useAuth } from "@/hooks/use-auth";
import { Bike, Check, CheckCircle2, MapPin, Phone, Receipt } from "lucide-react";
import { Link, useParams } from "react-router";

export default function OrderTrackingPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const order = useQuery(api.orders.get, id ? { id: id as never } : "skip");
  const events = useQuery(api.orders.events, id ? { orderId: id as never } : "skip");
  const store = useQuery(api.stores.byId, order ? { id: order.storeId } : "skip");
  const rider = useQuery(
    api.users.byId,
    order?.riderId ? ({ id: order.riderId } as never) : "skip",
  );
  const advance = useMutation(api.orders.advance);

  if (!id || order === null) {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="flex flex-1 items-center justify-center p-8 text-center">
          <div>
            <p className="text-4xl">🧭</p>
            <p className="mt-3 font-display text-lg font-bold">Order not found</p>
            <Button className="mt-4" asChild>
              <Link to="/orders">My orders</Link>
            </Button>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="flex flex-1 items-center justify-center">
          <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </main>
      </div>
    );
  }

  const currentIndex = ORDER_STAGES.findIndex((s) => s.id === order.stage);
  const isBuyer = user && order.userId === (user as { _id?: string })._id;
  const isSeller = user && order.ownerId === (user as { _id?: string })._id;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Order {order.ref}
            </p>
            <h1 className="mt-1 flex items-center gap-3 font-display text-2xl font-bold tracking-tight">
              Track your pack <OrderStatusBadge stage={order.stage} />
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Placed {timeAgo(order.createdAt)} · ETA{" "}
              {order.stage === "delivered"
                ? "delivered"
                : `~${order.etaMinutes ?? 25} min with rider`}
            </p>
          </div>
        </div>

        {/* Progress trail */}
        <Card className="mt-6 border-border/70 shadow-none">
          <CardContent className="p-5 sm:p-6">
            <div className="relative">
              {/* vertical line */}
              <div className="absolute bottom-3 left-3 top-3 w-0.5 bg-border" />
              <div
                className="absolute left-3 top-3 w-0.5 bg-primary transition-all duration-500"
                style={{
                  height:
                    currentIndex <= 0
                      ? 0
                      : `calc(${(currentIndex / (ORDER_STAGES.length - 1)) * 100}% - 8px)`,
                }}
              />
              <ol className="space-y-5">
                {ORDER_STAGES.map((s, i) => {
                  const done = i < currentIndex;
                  const current = i === currentIndex;
                  return (
                    <li key={s.id} className="relative flex items-start gap-4">
                      <span
                        className={`z-10 flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${
                          done
                            ? "border-primary bg-primary text-primary-foreground"
                            : current
                              ? "border-primary bg-background"
                              : "border-border bg-background"
                        }`}
                      >
                        {done ? (
                          <Check className="size-3.5" />
                        ) : current ? (
                          <span className="size-2.5 animate-pulse rounded-full bg-primary" />
                        ) : null}
                      </span>
                      <div className={current ? "" : done ? "" : "opacity-55"}>
                        <p className="text-sm font-semibold">{s.label}</p>
                        <p className="text-xs text-muted-foreground">
                          {done || current
                            ? (events ?? []).find((e) => e.stage === s.id)?.note ?? s.hint
                            : s.hint}
                        </p>
                        {done || current ? (
                          <p className="mt-0.5 text-[11px] text-muted-foreground/70">
                            {(events ?? []).find((e) => e.stage === s.id)
                              ? timeAgo(
                                  (events ?? []).find((e) => e.stage === s.id)!.at,
                                )
                              : ""}
                          </p>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Rider strip */}
            {order.riderId && order.stage !== "delivered" && (
              <div className="mt-6 flex items-center gap-3 rounded-2xl border border-border/70 bg-secondary/60 p-4">
                <span className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Bike className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">
                    {rider ? (rider as { name?: string }).name ?? "Your rider" : "Rider assigned"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    On the way to {order.address}, {order.city}
                  </p>
                </div>
                <Button variant="outline" size="sm">
                  <Phone className="mr-1.5 size-3.5" /> Contact
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Items + summary */}
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <Card className="border-border/70 shadow-none">
            <CardContent className="p-5">
              <h2 className="flex items-center gap-2 font-display font-bold">
                <Receipt className="size-4 text-primary" /> Items
              </h2>
              <div className="mt-3 space-y-2.5">
                {(order.items ?? []).map((it, i) => (
                  <div key={i} className="flex items-center gap-3 text-sm">
                    <span className="text-lg">{it.emoji ?? "🧭"}</span>
                    <span className="flex-1">{it.name}</span>
                    <span className="text-muted-foreground">×{it.qty}</span>
                    <span className="font-semibold">{formatMoney(it.price * it.qty)}</span>
                  </div>
                ))}
              </div>
              <Separator className="my-4" />
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatMoney(order.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Delivery</span>
                  <span>{formatMoney(order.deliveryFee)}</span>
                </div>
                {(order.discount ?? 0) > 0 && (
                  <div className="flex justify-between text-primary">
                    <span>Discount {order.promoCode ? `(${order.promoCode})` : ""}</span>
                    <span>-{formatMoney(order.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1 font-bold">
                  <span>Total paid</span>
                  <span className="text-primary">{formatMoney(order.total)}</span>
                </div>
                <p className="pt-1 text-xs text-muted-foreground">
                  Paid with {order.paymentMethod.replace("-", " ")}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-none">
            <CardContent className="p-5">
              <h2 className="flex items-center gap-2 font-display font-bold">
                <MapPin className="size-4 text-primary" /> Delivery
              </h2>
              <p className="mt-3 text-sm">
                {order.address}
                <br />
                {order.city}
                {order.phone ? (
                  <>
                    <br />
                    <span className="text-muted-foreground">{order.phone}</span>
                  </>
                ) : null}
              </p>
              {store && (
                <p className="mt-4 text-xs text-muted-foreground">
                  From <strong className="text-foreground">{store.name}</strong> ·{" "}
                  {store.city}, {store.country}
                </p>
              )}

              {/* Role actions */}
              <div className="mt-5 space-y-2 border-t border-border/70 pt-4">
                {isSeller && order.stage === "placed" && (
                  <Button className="w-full" onClick={() => void advance({ orderId: order._id, nextStage: "seller_confirmed" })}>
                    Confirm order
                  </Button>
                )}
                {isSeller && order.stage === "seller_confirmed" && (
                  <Button className="w-full" onClick={() => void advance({ orderId: order._id, nextStage: "preparing" })}>
                    Start preparing
                  </Button>
                )}
                {isSeller && order.stage === "preparing" && (
                  <p className="text-center text-xs text-muted-foreground">
                    Waiting for a rider to accept the pickup…
                  </p>
                )}
                {isBuyer && order.stage === "arriving" && (
                  <Button className="w-full" onClick={() => void advance({ orderId: order._id, nextStage: "delivered" })}>
                    <CheckCircle2 className="mr-2 size-4" /> Confirm received
                  </Button>
                )}
                {order.stage === "delivered" && (
                  <p className="text-center text-sm font-semibold text-primary">
                    🎉 Delivered — enjoy your pack!
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
