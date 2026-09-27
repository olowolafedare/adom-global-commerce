import { useMemo, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { SiteHeader, SiteFooter } from "@/components/site";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { formatMoney } from "@/lib/adom";
import { useAuth } from "@/hooks/use-auth";
import { BadgeCheck, Banknote, CreditCard, Landmark, MapPin, Wallet } from "lucide-react";
import { useNavigate, Link } from "react-router";
import { toast } from "sonner";

const PROMO_CODE = "TRAIL10";

export default function Checkout() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const rows = useQuery(api.cart.get, {});
  const products = useQuery(
    api.products.byIds,
    rows && rows.length > 0 ? { ids: rows.map((r) => r.productId) } : "skip",
  );
  const stores = useQuery(api.stores.all, {});
  const placeOrder = useMutation(api.orders.place);
  const updateMe = useMutation(api.profile.updateMe);

  const productMap = new Map(
    (products ?? []).flatMap((p) => (p ? [[p._id, p] as const] : [])),
  );
  const lines = (rows ?? [])
    .map((r) => ({ row: r, product: productMap.get(r.productId) }))
    .filter((l) => l.product);

  const subtotal = lines.reduce((s, l) => s + l.product!.price * l.row.qty, 0);

  // Delivery distance from the first store (v1: single-store checkout focus)
  const storeIds = new Set(lines.map((l) => l.product!.storeId));
  const store = (stores ?? []).find((s) => storeIds.has(s._id));
  const distanceKm = store?.distanceKm ?? 4;
  const deliveryFee = distanceKm <= 2 ? 1.5 : distanceKm <= 6 ? 2.5 : 4.5;

  const [address, setAddress] = useState(user?.address ?? "");
  const [city, setCity] = useState(user?.city ?? "Lagos");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [payment, setPayment] = useState("xedruo-wallet");
  const [promo, setPromo] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);
  const [placing, setPlacing] = useState(false);

  const discount = useMemo(
    () => (promoApplied ? Math.round(subtotal * 0.1 * 100) / 100 : 0),
    [promoApplied, subtotal],
  );
  const total = Math.max(0, subtotal + deliveryFee - discount);

  const applyPromo = () => {
    if (promo.trim().toUpperCase() === PROMO_CODE) {
      setPromoApplied(true);
      toast.success("TRAIL10 applied — 10% off 🎉");
    } else {
      toast.error("That code isn't valid on this trail.");
    }
  };

  const handlePlace = async () => {
    if (!address.trim() || !phone.trim()) {
      toast.error("Add your delivery address and phone.");
      return;
    }
    setPlacing(true);
    try {
      await updateMe({ address, city, phone });
      const ids = await placeOrder({
        address,
        city,
        phone,
        paymentMethod: payment,
        promoCode: promoApplied ? PROMO_CODE : undefined,
      });
      toast.success("Order placed! Your pack is on its way 🚀");
      navigate(ids && ids.length > 0 ? `/orders/${ids[0]}` : "/orders");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not place order.");
    } finally {
      setPlacing(false);
    }
  };

  if (rows !== undefined && lines.length === 0) {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center p-8 text-center">
          <p className="text-4xl">🧭</p>
          <p className="mt-3 font-display text-lg font-bold">Nothing to check out</p>
          <p className="mt-1 text-sm text-muted-foreground">Your pack is empty.</p>
          <Button className="mt-5" asChild>
            <Link to="/shop">Browse the marketplace</Link>
          </Button>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Checkout</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Confirm where the pack lands and how you'll pay.
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-5">
            {/* Delivery address */}
            <Card className="border-border/70 shadow-none">
              <CardContent className="p-5">
                <h2 className="flex items-center gap-2 font-display font-bold">
                  <MapPin className="size-4 text-primary" /> Delivery address
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Label htmlFor="address">Street address</Label>
                    <Input
                      id="address"
                      className="mt-1.5"
                      placeholder="12 Adeola Odeku Street, Apt 4"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="city">City</Label>
                    <Input
                      id="city"
                      className="mt-1.5"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      className="mt-1.5"
                      placeholder="+234 801 234 5678"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                </div>
                {store && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    Dispatching from <strong>{store.name}</strong> · {distanceKm} km away ·
                    estimated {Math.max(12, Math.round(8 + (distanceKm / 22) * 60))} min with a
                    rider
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Payment */}
            <Card className="border-border/70 shadow-none">
              <CardContent className="p-5">
                <h2 className="flex items-center gap-2 font-display font-bold">
                  <CreditCard className="size-4 text-primary" /> Payment method
                </h2>
                <RadioGroup
                  className="mt-4 gap-3"
                  value={payment}
                  onValueChange={setPayment}
                >
                  {[
                    { id: "xedruo-wallet", label: "Xedruo Wallet", note: "Instant · balance protected", icon: Wallet },
                    { id: "card", label: "Debit / Credit card", note: "Visa, Mastercard, Verve — tokenized, never stored", icon: CreditCard },
                    { id: "bank", label: "Bank transfer", note: "Pay from any bank via Xedruo Bank", icon: Landmark },
                    { id: "cash", label: "Cash on delivery", note: "Pay the rider on arrival", icon: Banknote },
                  ].map((m) => (
                    <Label
                      key={m.id}
                      htmlFor={m.id}
                      className="flex cursor-pointer items-center gap-3 rounded-xl border border-border/80 p-3.5 transition has-[button[data-state=checked]]:border-primary has-[button[data-state=checked]]:bg-secondary/60"
                    >
                      <RadioGroupItem value={m.id} id={m.id} />
                      <m.icon className="size-5 text-primary" />
                      <span className="flex-1">
                        <span className="block text-sm font-semibold">{m.label}</span>
                        <span className="block text-xs text-muted-foreground">{m.note}</span>
                      </span>
                    </Label>
                  ))}
                </RadioGroup>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <BadgeCheck className="size-3.5 text-primary" />
                  Raw card details are never stored — Xedruo Bank tokenizes every method.
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Summary */}
          <Card className="h-fit border-border/70 shadow-none lg:sticky lg:top-32">
            <CardContent className="p-5">
              <h2 className="font-display font-bold">Order summary</h2>
              <div className="mt-3 space-y-2">
                {lines.map(({ row, product }) => (
                  <div key={row._id} className="flex items-center gap-2 text-sm">
                    <span className="text-lg">{product!.emoji ?? "🧭"}</span>
                    <span className="line-clamp-1 flex-1 text-muted-foreground">
                      {product!.name} × {row.qty}
                    </span>
                    <span className="font-semibold">
                      {formatMoney(product!.price * row.qty)}
                    </span>
                  </div>
                ))}
              </div>
              <Separator className="my-4" />
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatMoney(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Delivery fee</span>
                  <span>{formatMoney(deliveryFee)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-primary">
                    <span>Promo (TRAIL10)</span>
                    <span>-{formatMoney(discount)}</span>
                  </div>
                )}
              </div>
              <Separator className="my-4" />
              <div className="flex justify-between text-base font-extrabold">
                <span>Total</span>
                <span className="text-primary">{formatMoney(total)}</span>
              </div>

              <div className="mt-4 flex gap-2">
                <Input
                  placeholder="Promo code (try TRAIL10)"
                  value={promo}
                  onChange={(e) => setPromo(e.target.value)}
                  disabled={promoApplied}
                />
                <Button variant="outline" onClick={applyPromo} disabled={promoApplied}>
                  Apply
                </Button>
              </div>

              <Button
                size="lg"
                className="mt-4 w-full"
                disabled={placing || rows === undefined}
                onClick={handlePlace}
              >
                {placing ? "Placing order…" : `Place order · ${formatMoney(total)}`}
              </Button>
              <p className="mt-3 text-center text-xs text-muted-foreground">
                By placing this order you agree to Adom's buyer protection terms.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
