import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { SiteHeader, SiteFooter } from "@/components/site";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { formatMoney } from "@/lib/adom";
import { Minus, Plus, ShoppingBag, Trash2, ArrowRight } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";

export default function Cart() {
  const navigate = useNavigate();
  const rows = useQuery(api.cart.get, {});
  const products = useQuery(
    api.products.byIds,
    rows && rows.length > 0 ? { ids: rows.map((r) => r.productId) } : "skip",
  );
  const setQty = useMutation(api.cart.setQty);
  const removeItem = useMutation(api.cart.remove);

  const productMap = new Map(
    (products ?? []).flatMap((p) => (p ? [[p._id, p] as const] : [])),
  );
  const lines = (rows ?? [])
    .map((r) => ({ row: r, product: productMap.get(r.productId) }))
    .filter((l) => l.product);

  const subtotal = lines.reduce(
    (sum, l) => sum + (l.product!.price * l.row.qty),
    0,
  );
  const count = lines.reduce((sum, l) => sum + l.row.qty, 0);
  const currency = lines[0]?.product ? undefined : undefined;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader cartCount={count} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          Your pack 🎒
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {count > 0 ? `${count} item${count === 1 ? "" : "s"} ready for the trail` : "Nothing packed yet"}
        </p>

        {rows === undefined ? (
          <div className="mt-8 space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-muted" />
            ))}
          </div>
        ) : lines.length === 0 ? (
          <Card className="mt-8 border-dashed shadow-none">
            <CardContent className="flex flex-col items-center p-10 text-center">
              <ShoppingBag className="size-10 text-muted-foreground" />
              <p className="mt-4 font-display text-lg font-bold">Your pack is empty</p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Browse the marketplace and add products, food or groceries to get moving.
              </p>
              <Button className="mt-5" asChild>
                <Link to="/shop">Start shopping</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
            {/* Lines */}
            <div className="space-y-3">
              {lines.map(({ row, product }) => (
                <Card key={row._id} className="flex items-center gap-4 border-border/70 py-0 shadow-none">
                  <Link
                    to={`/product/${product!._id}`}
                    className="flex size-24 shrink-0 items-center justify-center rounded-l-2xl bg-secondary text-3xl"
                  >
                    {product!.emoji ?? "🧭"}
                  </Link>
                  <div className="min-w-0 flex-1 py-3 pr-3">
                    <Link
                      to={`/product/${product!._id}`}
                      className="line-clamp-1 text-sm font-semibold hover:text-primary"
                    >
                      {product!.name}
                    </Link>
                    <p className="mt-0.5 text-sm font-bold text-primary">
                      {formatMoney(product!.price, currency)}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex items-center rounded-lg border border-border">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7"
                          onClick={() => void setQty({ id: row._id, qty: row.qty - 1 })}
                        >
                          <Minus className="size-3.5" />
                        </Button>
                        <span className="w-6 text-center text-xs font-bold">{row.qty}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7"
                          onClick={() => void setQty({ id: row._id, qty: row.qty + 1 })}
                        >
                          <Plus className="size-3.5" />
                        </Button>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:text-destructive"
                        aria-label="Remove"
                        onClick={() => void removeItem({ id: row._id })}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                  <p className="hidden pr-4 text-sm font-bold sm:block">
                    {formatMoney(product!.price * row.qty, currency)}
                  </p>
                </Card>
              ))}
            </div>

            {/* Summary */}
            <Card className="h-fit border-border/70 shadow-none lg:sticky lg:top-32">
              <CardContent className="p-5">
                <h2 className="font-display font-bold">Order summary</h2>
                <div className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-semibold">{formatMoney(subtotal, currency)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Delivery</span>
                    <span className="text-muted-foreground">Calculated at checkout</span>
                  </div>
                </div>
                <Separator className="my-4" />
                <div className="flex justify-between text-base font-bold">
                  <span>Total</span>
                  <span className="text-primary">{formatMoney(subtotal, currency)}+</span>
                </div>
                <Button
                  size="lg"
                  className="mt-5 w-full"
                  onClick={() => navigate("/checkout")}
                >
                  Checkout <ArrowRight className="ml-2 size-4" />
                </Button>
                <Button variant="ghost" className="mt-2 w-full" asChild>
                  <Link to="/shop">Continue shopping</Link>
                </Button>
                <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
                  🔒 Secure checkout · Xedruo Bank protected
                </p>
              </CardContent>
            </Card>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
