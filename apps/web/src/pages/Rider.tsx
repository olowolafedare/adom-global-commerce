import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { SiteHeader, SiteFooter } from "@/components/site";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { formatMoney, timeAgo, stageLabel } from "@/lib/adom";
import { useAuth } from "@/hooks/use-auth";
import {
  
  Bike,
  CircleDollarSign,
  CheckCircle2,
  MapPin,
  Navigation,
  PackageCheck,
  Star,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

const VEHICLES = ["Bicycle", "Motorbike", "Keke napep", "Car", "Van"];

export default function Rider() {
  const { user } = useAuth();
  const profile = useQuery(api.riders.myProfile, {});
  const store = useQuery(api.stores.myStore, {});
  const availableOrders = useQuery(api.orders.available, {});
  const myDeliveries = useQuery(api.orders.forRider, {});
  const updateMe = useMutation(api.profile.updateMe);
  const join = useMutation(api.riders.join);
  const toggleOnline = useMutation(api.riders.toggleOnline);
  const accept = useMutation(api.orders.acceptDelivery);
  const advance = useMutation(api.orders.advance);

  const [vehicle, setVehicle] = useState("Motorbike");
  const [city, setCity] = useState(user?.city ?? "Lagos");
  const [joining, setJoining] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const active = (myDeliveries ?? []).filter(
    (o) => !["delivered"].includes(o.stage),
  );
  const completed = (myDeliveries ?? []).filter((o) => o.stage === "delivered");
  const earnings = profile?.earnings ?? 0;

  const handleJoin = async () => {
    setJoining(true);
    try {
      await updateMe({ city });
      await join({ vehicle, city });
      toast.success("You're on the trail! 🚴");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not join.");
    } finally {
      setJoining(false);
    }
  };

  const handleAccept = async (orderId: string) => {
    setBusyId(orderId);
    try {
      await accept({ orderId: orderId as never });
      toast.success("Delivery accepted — head to the pickup 🎒");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not accept.");
    } finally {
      setBusyId(null);
    }
  };

  const handleAdvance = async (orderId: string, nextStage: string) => {
    setBusyId(orderId);
    try {
      await advance({ orderId: orderId as never, nextStage });
      if (nextStage === "delivered") toast.success("Delivered! Earnings credited 💰");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update.");
    } finally {
      setBusyId(null);
    }
  };

  /* ------------------------------- Loading ------------------------------- */
  if (profile === undefined) {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="flex flex-1 items-center justify-center">
          <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </main>
      </div>
    );
  }

  /* ------------------------------- Onboarding ---------------------------- */
  if (profile === null) {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-12">
          <div className="adom-topo rounded-3xl bg-adom-deep p-8 text-primary-foreground">
            <span className="text-4xl">🚴</span>
            <h1 className="mt-3 font-display text-2xl font-bold">Be a rider</h1>
            <p className="mt-1 text-sm/6 text-primary-foreground/80">
              Deliver food, groceries and parcels on your route. Accept requests
              near you, track earnings, withdraw anytime.
            </p>
          </div>
          <Card className="-mt-6 mx-4 rounded-3xl shadow-lg sm:mx-8">
            <CardContent className="grid gap-4 p-6">
              <div>
                <Label>Vehicle</Label>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {VEHICLES.map((v) => (
                    <button
                      key={v}
                      onClick={() => setVehicle(v)}
                      className={`rounded-lg border px-3.5 py-2 text-sm font-medium transition ${
                        vehicle === v ? "border-primary bg-secondary text-primary" : "border-border text-muted-foreground"
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <Label htmlFor="r-city">Your city</Label>
                <Input id="r-city" className="mt-1.5" value={city} onChange={(e) => setCity(e.target.value)} />
              </div>
              <Button size="lg" disabled={joining} onClick={handleJoin}>
                {joining ? "Joining…" : "Start delivering"}
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                Verification is instant in this demo; real KYC runs through Xedruo Account.
              </p>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  /* ------------------------------- Dashboard ------------------------------ */
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <Bike className="size-6" />
            </span>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight">Rider hub</h1>
              <p className="text-sm text-muted-foreground">
                {profile.vehicle} · {profile.city ?? city} ·{" "}
                {profile.status === "verified" ? "Verified rider" : "Pending verification"}
              </p>
            </div>
          </div>
          <label className="flex items-center gap-2 rounded-xl border border-border/70 bg-card px-3.5 py-2">
            <Switch
              checked={profile.isOnline !== false}
              onCheckedChange={(v) => void toggleOnline({ online: v })}
            />
            <span className="text-sm font-medium">
              {profile.isOnline !== false ? "Online — visible for requests" : "Offline"}
            </span>
          </label>
        </div>

        {/* Stats */}
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: "Wallet earnings", value: formatMoney(earnings), icon: Wallet },
            { label: "Completed deliveries", value: String(profile.completedDeliveries ?? 0), icon: PackageCheck },
            { label: "Rating", value: `★ ${profile.rating?.toFixed(1) ?? "5.0"}`, icon: Star },
            { label: "Active trips", value: String(active.length), icon: Navigation },
          ].map((s) => (
            <Card key={s.label} className="border-border/70 shadow-none">
              <CardContent className="p-4">
                <s.icon className="size-4 text-primary" />
                <p className="mt-2 font-display text-xl font-extrabold">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          {/* Available requests */}
          <Card className="border-border/70 shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <MapPin className="size-4 text-primary" /> Available requests near you
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {(availableOrders ?? []).length === 0 && (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No open requests right now. New orders appear here in real time.
                </p>
              )}
              {(availableOrders ?? []).map((o) => (
                <div key={o._id} className="rounded-2xl border border-border/70 p-4">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-secondary text-secondary-foreground">{o.city ?? "Nearby"}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {stageLabel(o.stage)} · {timeAgo(o.createdAt)}
                    </span>
                    <span className="ml-auto text-sm font-bold text-primary">
                      {formatMoney(o.deliveryFee)}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold">
                    {o.items?.[0]?.emoji ?? "📦"} {(o.items ?? []).map((it) => it.name).join(", ")}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Pickup: {o.storeId ? "merchant store" : "store"} → Drop: {o.address}, {o.city} · {o.distanceKm ?? 4} km
                  </p>
                  <Button
                    className="mt-3 w-full"
                    disabled={busyId === o._id}
                    onClick={() => void handleAccept(o._id)}
                  >
                    Accept delivery · {formatMoney(o.deliveryFee)}
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Active + completed */}
          <div className="space-y-5">
            <Card className="border-border/70 shadow-none">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">My active deliveries</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {active.length === 0 && (
                  <p className="py-4 text-center text-sm text-muted-foreground">Nothing on the bike right now.</p>
                )}
                {active.map((o) => (
                  <div key={o._id} className="rounded-2xl border border-primary/40 bg-secondary/40 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold">{o.ref}</p>
                      <Badge variant="secondary">{stageLabel(o.stage)}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Drop at {o.address}, {o.city} · {o.phone}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {o.stage === "picked_up" && (
                        <Button size="sm" disabled={busyId === o._id} onClick={() => void handleAdvance(o._id, "in_transit")}>
                          Start transit
                        </Button>
                      )}
                      {o.stage === "in_transit" && (
                        <Button size="sm" disabled={busyId === o._id} onClick={() => void handleAdvance(o._id, "arriving")}>
                          I'm arriving
                        </Button>
                      )}
                      {o.stage === "arriving" && (
                        <Button size="sm" disabled={busyId === o._id} onClick={() => void handleAdvance(o._id, "delivered")}>
                          <CheckCircle2 className="mr-1.5 size-4" /> Mark delivered
                        </Button>
                      )}
                      {o.stage === "seller_confirmed" || o.stage === "preparing" ? (
                        <p className="text-xs text-muted-foreground">Waiting for seller handoff…</p>
                      ) : null}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border-border/70 shadow-none">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <CircleDollarSign className="size-4 text-primary" /> Wallet & withdrawals
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="font-display text-3xl font-extrabold text-primary">{formatMoney(earnings)}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Paid out via Xedruo Bank · settlement every Friday
                </p>
                <Button variant="outline" className="mt-3 w-full" onClick={() => toast.info("Withdrawals arrive with Xedruo Bank payouts in v2 🏦")}>
                  Withdraw to Xedruo Bank
                </Button>
                <Separator className="my-4" />
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Completed</p>
                <div className="mt-2 space-y-1.5">
                  {completed.length === 0 && (
                    <p className="text-sm text-muted-foreground">No completed deliveries yet.</p>
                  )}
                  {completed.slice(0, 5).map((o) => (
                    <div key={o._id} className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{o.ref} · {timeAgo(o.createdAt)}</span>
                      <span className="font-semibold">+{formatMoney(o.deliveryFee)}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
