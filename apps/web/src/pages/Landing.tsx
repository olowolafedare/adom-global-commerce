import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { SiteHeader, SiteFooter } from "@/components/site";
import { BackpackArt } from "@/components/BackpackArt";
import { ProductCard } from "@/components/ProductCard";
import { CATEGORIES } from "@/lib/adom";
import { api } from "@/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import {
  ArrowRight,
  Bike,
  MapPin,
  PackageCheck,
  Search,
  ShieldCheck,
  Star,
  Timer,
  Truck,
  Wallet,
} from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router";
import { useEffect, useRef } from "react";

const fadeUp = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.45 },
};

export default function Landing() {
  const { isAuthenticated } = useAuth();
  const products = useQuery(api.products.list, {}) ?? [];
  const stores = useQuery(api.stores.all, {}) ?? [];
  const seed = useMutation(api.products.seedIfEmpty);
  const seedRan = useRef(false);

  useEffect(() => {
    if (!seedRan.current && products.length === 0 && stores.length === 0) {
      seedRan.current = true;
      void seed();
    }
  }, [products.length, stores.length, seed]);

  const expressProducts = products.filter((p) => p.express).slice(0, 4);
  const topStores = stores.slice(0, 6);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />

      {/* ------------------------------ HERO ------------------------------ */}
      <section className="adom-topo relative overflow-hidden bg-primary text-primary-foreground">
        <div className="adom-canvas absolute inset-0 opacity-[0.06]" />
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:py-20 lg:grid-cols-2 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
          >
            <Badge className="mb-5 border-adom-amber/50 bg-adom-amber/20 text-primary-foreground">
              <MapPin className="mr-1 size-3.5" /> Marketplace + local delivery in one pack
            </Badge>
            <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Your world,
              <br />
              packed in <span className="text-adom-amber">green</span>.
            </h1>
            <p className="mt-5 max-w-md text-base/7 text-primary-foreground/85 sm:text-lg/8">
              Buy from businesses and individual sellers. Sell with your own
              storefront. Get food, groceries and parcels delivered by riders on
              your street — all inside Xedruo.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button
                size="lg"
                className="h-13 bg-adom-amber px-7 text-base font-bold text-adom-deep shadow-lg shadow-black/20 hover:bg-adom-amber/90"
                asChild
              >
                <Link to={isAuthenticated ? "/shop" : "/auth?returnTo=%2Fshop"}>
                  Get started
                  <ArrowRight className="ml-2 size-4" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-13 border-primary-foreground/35 bg-primary-foreground/10 px-7 text-base font-semibold text-primary-foreground hover:bg-primary-foreground/20"
                asChild
              >
                <Link to={isAuthenticated ? "/rider" : "/auth?returnTo=%2Frider"}>
                  <Bike className="mr-2 size-5" />
                  Be a rider
                </Link>
              </Button>
            </div>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-primary-foreground/75">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-adom-amber" /> Buyer protection
              </span>
              <span className="flex items-center gap-1.5">
                <Truck className="size-4 text-adom-amber" /> Same-day riders
              </span>
              <span className="flex items-center gap-1.5">
                <Wallet className="size-4 text-adom-amber" /> Pay with Xedruo
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.92, rotate: -3 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.65, delay: 0.12 }}
            className="relative mx-auto w-full max-w-md"
          >
            <BackpackArt className="w-full drop-shadow-2xl" />
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ repeat: Infinity, duration: 4.5, ease: "easeInOut" }}
              className="absolute -left-2 top-16 hidden rounded-2xl border border-border/50 bg-card/95 px-4 py-3 shadow-xl backdrop-blur sm:block"
            >
              <p className="text-xs font-semibold">🥬 Peak Produce</p>
              <p className="text-[11px] text-muted-foreground">Groceries · 0.8 km · 15 min</p>
            </motion.div>
            <motion.div
              animate={{ y: [0, 10, 0] }}
              transition={{ repeat: Infinity, duration: 5, ease: "easeInOut", delay: 0.8 }}
              className="absolute -right-2 bottom-20 hidden rounded-2xl border border-border/50 bg-card/95 px-4 py-3 shadow-xl backdrop-blur sm:block"
            >
              <p className="text-xs font-semibold">🎧 Headphones ANC</p>
              <p className="text-[11px] text-muted-foreground">★ 4.6 · $68 · Express</p>
            </motion.div>
          </motion.div>
        </div>

        {/* trail divider */}
        <svg viewBox="0 0 1440 64" className="block w-full text-background" preserveAspectRatio="none">
          <path d="M0 40 C240 8 480 56 720 32 C960 8 1200 56 1440 24 L1440 64 L0 64 Z" fill="currentColor" />
        </svg>
      </section>

      {/* --------------------------- CATEGORIES --------------------------- */}
      <section className="mx-auto w-full max-w-7xl px-4 py-12">
        <motion.div {...fadeUp}>
          <div className="mb-5 flex items-end justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight">Shop the trail</h2>
              <p className="text-sm text-muted-foreground">Categories for every basecamp</p>
            </div>
            <Link to="/shop" className="flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
              All categories <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6 lg:grid-cols-8">
            {CATEGORIES.slice(0, 8).map((cat) => (
              <Link
                key={cat.id}
                to={`/shop?category=${cat.id}`}
                className="group flex flex-col items-center gap-2 rounded-2xl border border-border/70 bg-card p-3 text-center transition hover:-translate-y-0.5 hover:border-primary/50"
              >
                <span className="flex size-11 items-center justify-center rounded-xl bg-secondary text-xl transition group-hover:bg-accent">
                  {""}
                  <cat.icon className="size-5 text-primary" />
                </span>
                <span className="text-[11px] font-medium leading-tight">{cat.label}</span>
              </Link>
            ))}
          </div>
        </motion.div>
      </section>

      {/* --------------------------- HOW IT WORKS ------------------------- */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-12">
        <motion.div {...fadeUp} className="grid gap-4 sm:grid-cols-3">
          {[
            { icon: Search, title: "Find it", text: "Search products, stores and services from local & global sellers." },
            { icon: PackageCheck, title: "Pack it", text: "Sellers confirm, pack and hand off to a nearby rider." },
            { icon: MapPin, title: "Track it", text: "Follow your order live from placed to delivered." },
          ].map((s) => (
            <Card key={s.title} className="border-border/70 shadow-none">
              <CardContent className="p-5">
                <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <s.icon className="size-5" />
                </span>
                <h3 className="mt-3 font-display font-bold">{s.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
              </CardContent>
            </Card>
          ))}
        </motion.div>
      </section>

      {/* --------------------------- FLASH DEALS -------------------------- */}
      {expressProducts.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-4 pb-12">
          <motion.div {...fadeUp}>
            <div className="mb-5 flex items-end justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Timer className="size-5 text-adom-amber" />
                  <h2 className="font-display text-2xl font-bold tracking-tight">Flash deals</h2>
                </div>
                <p className="text-sm text-muted-foreground">Express delivery picks, dropping fast</p>
              </div>
              <Link to="/shop?express=1" className="flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                See all <ArrowRight className="size-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {expressProducts.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          </motion.div>
        </section>
      )}

      {/* --------------------------- NEARBY STORES ------------------------ */}
      {topStores.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-4 pb-12">
          <motion.div {...fadeUp}>
            <div className="mb-5">
              <h2 className="font-display text-2xl font-bold tracking-tight">Stores along your route</h2>
              <p className="text-sm text-muted-foreground">Local favorites and global sellers</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {topStores.map((store) => (
                <Link key={store._id} to={`/shop?store=${store._id}`} className="group">
                  <Card className="flex h-full items-center gap-4 border-border/70 p-4 shadow-none transition hover:border-primary/50">
                    <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-secondary text-2xl">
                      {store.emoji ?? "🛍️"}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold group-hover:text-primary">{store.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{store.tagline}</p>
                      <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="text-adom-amber">★ {store.rating?.toFixed(1)}</span>
                        {store.distanceKm ? <>· {store.distanceKm} km</> : null}
                        {store.city ? <>· {store.city}</> : null}
                      </p>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          </motion.div>
        </section>
      )}

      {/* --------------------------- RIDER CTA ---------------------------- */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-14">
        <motion.div
          {...fadeUp}
          className="adom-topo relative overflow-hidden rounded-3xl bg-adom-deep px-6 py-10 text-primary-foreground sm:px-10"
        >
          <div className="relative z-10 flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <Badge className="mb-3 bg-adom-amber font-bold text-adom-deep">Earn on your route</Badge>
              <h2 className="font-display text-2xl font-bold sm:text-3xl">
                Carry orders. Carry income.
              </h2>
              <p className="mt-2 text-sm/6 text-primary-foreground/80">
                Turn your bike, bike or keke into a delivery machine. Accept
                requests near you, track earnings in your wallet and withdraw
                anytime.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                size="lg"
                className="bg-adom-amber font-bold text-adom-deep hover:bg-adom-amber/90"
                asChild
              >
                <Link to={isAuthenticated ? "/rider" : "/auth?returnTo=%2Frider"}>
                  <Bike className="mr-2 size-5" /> Be a rider
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"
                asChild
              >
                <Link to={isAuthenticated ? "/sell" : "/auth?returnTo=%2Fsell"}>
                  Open a store
                </Link>
              </Button>
            </div>
          </div>
        </motion.div>
      </section>

      {/* --------------------------- XEDRUO STRIP ------------------------- */}
      <section className="border-y border-border/70 bg-secondary/50 py-10">
        <div className="mx-auto max-w-7xl px-4">
          <p className="text-center text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            One account across the Xedruo ecosystem
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { name: "Xedruo Bank", note: "Wallet & payments" },
              { name: "Xedruo Logistics", note: "Delivery network" },
              { name: "Xedruo AI", note: "Search & support" },
              { name: "Xedruo Account", note: "Single sign-on" },
            ].map((x) => (
              <div key={x.name} className="rounded-2xl border border-border/70 bg-card p-4 text-center">
                <p className="text-sm font-bold">{x.name}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{x.note}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-sm text-muted-foreground">
            <Star className="size-4 text-adom-amber" />
            Trusted by buyers and sellers in 3 countries — and growing.
          </p>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
