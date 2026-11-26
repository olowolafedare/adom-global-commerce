import { useMemo, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { SiteHeader, SiteFooter } from "@/components/site";
import { ProductCard } from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { formatMoney, categoryLabel } from "@/lib/adom";
import { idFromSlug } from "@/lib/id";
import {
  Banknote,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  Share2,
  ShoppingBag,
  Truck,
  Zap,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";

export default function ProductPage() {
  const { idOrSlug } = useParams();
  const id = idFromSlug(idOrSlug ?? "");
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const product = useQuery(api.products.byId, id ? ({ id } as never) : "skip");
  const store = useQuery(
    api.stores.byId,
    product ? ({ id: product.storeId } as never) : "skip",
  );
  const related = useQuery(
    api.products.related,
    product ? { category: product.category, excludeId: product._id } : "skip",
  );
  const wishlistRows = useQuery(api.wishlist.list, {});
  const addToCart = useMutation(api.cart.add);
  const toggleWish = useMutation(api.wishlist.toggle);

  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);

  const wished = useMemo(
    () => (wishlistRows ?? []).some((w: { _id: string }) => w._id === product?._id),
    [wishlistRows, product],
  );

  if (!id) {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="flex flex-1 items-center justify-center p-8 text-center">
          <div>
            <p className="text-4xl">🧭</p>
            <p className="mt-3 font-display text-lg font-bold">Product not found</p>
            <Button className="mt-4" asChild>
              <Link to="/shop">Back to shop</Link>
            </Button>
          </div>
        </main>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="flex flex-1 items-center justify-center">
          <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </main>
      </div>
    );
  }

  const discount =
    product.oldPrice && product.oldPrice > product.price
      ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
      : 0;
  const currency = store?.currency;

  const requireAuth = (fn: () => void) => {
    if (!isAuthenticated) {
      navigate(`/auth?returnTo=${encodeURIComponent(location.pathname)}`);
      return;
    }
    fn();
  };

  const handleAdd = async () => {
    setAdding(true);
    try {
      await addToCart({ productId: product._id, qty });
      toast.success("Added to your pack 🎒");
    } catch {
      toast.error("Could not add to cart.");
    } finally {
      setAdding(false);
    }
  };

  const handleBuyNow = async () => {
    try {
      await addToCart({ productId: product._id, qty });
      navigate("/checkout");
    } catch {
      toast.error("Could not start checkout.");
    }
  };

  const handleWish = async () => {
    try {
      const res = await toggleWish({ productId: product._id });
      toast.success(res.saved ? "Saved to wishlist ❤️" : "Removed from wishlist");
    } catch {
      toast.error("Sign in to save items.");
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied to clipboard");
    } catch {
      toast.error("Could not copy link.");
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <nav className="text-xs text-muted-foreground">
          <Link to="/shop" className="hover:text-foreground">Shop</Link>
          {" / "}
          <Link to={`/shop?category=${product.category}`} className="hover:text-foreground">
            {categoryLabel(product.category)}
          </Link>
        </nav>

        <div className="mt-4 grid gap-8 lg:grid-cols-2">
          {/* Gallery */}
          <div>
            <div className="flex aspect-square items-center justify-center rounded-3xl border border-border/70 bg-secondary">
              <span className="text-[9rem] leading-none">{product.emoji ?? "🧭"}</span>
            </div>
            <div className="mt-3 flex gap-2">
              {["1", "2", "3", "4"].map((n) => (
                <div
                  key={n}
                  className="flex size-16 cursor-default items-center justify-center rounded-xl border border-border/70 bg-secondary text-2xl opacity-90"
                >
                  {product.emoji ?? "🧭"}
                </div>
              ))}
            </div>
          </div>

          {/* Info */}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {product.condition === "used" && <Badge variant="secondary">Used</Badge>}
              {product.brand && <Badge variant="outline">{product.brand}</Badge>}
              {product.express && (
                <Badge className="bg-primary">
                  <Zap className="mr-1 size-3" /> Express
                </Badge>
              )}
              {product.kind === "service" && <Badge variant="outline">Service</Badge>}
            </div>

            <h1 className="mt-3 font-display text-2xl font-bold tracking-tight sm:text-3xl">
              {product.name}
            </h1>

            <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
              <span className="text-adom-amber">★★★★★</span>
              <span>{product.rating?.toFixed(1) ?? "—"}</span>
              <span>· {product.reviewCount ?? 0} ratings</span>
            </div>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-display text-3xl font-extrabold text-primary">
                {formatMoney(product.price, currency)}
              </span>
              {discount > 0 && (
                <>
                  <span className="text-lg text-muted-foreground line-through">
                    {formatMoney(product.oldPrice!, currency)}
                  </span>
                  <Badge className="bg-adom-amber font-bold text-adom-deep">-{discount}%</Badge>
                </>
              )}
            </div>

            {/* Seller */}
            {store && (
              <Link
                to={`/shop?store=${store._id}`}
                className="mt-5 flex items-center gap-3 rounded-2xl border border-border/70 bg-card p-4 transition hover:border-primary/50"
              >
                <span className="flex size-11 items-center justify-center rounded-xl bg-secondary text-xl">
                  {store.emoji ?? "🛍️"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{store.name}</p>
                  <p className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="text-adom-amber">★ {store.rating?.toFixed(1)}</span>
                    {store.city && <span>· {store.city}, {store.country}</span>}
                    {store.distanceKm ? <span>· {store.distanceKm} km away</span> : null}
                  </p>
                </div>
                <span className="text-xs font-semibold text-primary">Visit store →</span>
              </Link>
            )}

            {/* Stock + delivery estimate */}
            <div className="mt-4 grid gap-2 text-sm">
              <p className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-primary" />
                {product.stock > 0 ? (
                  <span>
                    In stock — <strong>{product.stock} available</strong>
                  </span>
                ) : (
                  <span className="text-destructive">Out of stock</span>
                )}
              </p>
              <p className="flex items-center gap-2">
                <Truck className="size-4 text-primary" />
                {product.express
                  ? "Express delivery: 15–40 min today"
                  : "Standard delivery: 1–3 days"}
              </p>
              <p className="flex items-center gap-2">
                <Banknote className="size-4 text-primary" />
                Delivery fee from {formatMoney(1.5, currency)} · free returns
              </p>
            </div>

            {/* Qty + actions */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-xl border border-border">
                <Button variant="ghost" size="icon" onClick={() => setQty((v) => Math.max(1, v - 1))}>
                  <Minus className="size-4" />
                </Button>
                <span className="w-8 text-center text-sm font-bold">{qty}</span>
                <Button variant="ghost" size="icon" onClick={() => setQty((v) => v + 1)}>
                  <Plus className="size-4" />
                </Button>
              </div>
              <Button
                size="lg"
                className="min-w-36 flex-1 sm:flex-none sm:px-8"
                disabled={product.stock === 0 || adding}
                onClick={() => requireAuth(handleAdd)}
              >
                <ShoppingBag className="mr-2 size-4" />
                {adding ? "Adding…" : "Add to cart"}
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-primary/50"
                disabled={product.stock === 0}
                onClick={() => requireAuth(handleBuyNow)}
              >
                Buy now
              </Button>
              <Button
                size="icon"
                variant="outline"
                aria-label="Wishlist"
                className={wished ? "border-destructive/50 text-destructive" : ""}
                onClick={() => requireAuth(handleWish)}
              >
                <Heart className={`size-4 ${wished ? "fill-current" : ""}`} />
              </Button>
              <Button size="icon" variant="outline" aria-label="Share" onClick={handleShare}>
                <Share2 className="size-4" />
              </Button>
            </div>

            {/* Description + specs */}
            <div className="mt-7 space-y-5 border-t border-border/70 pt-5">
              <div>
                <h2 className="font-display font-bold">Description</h2>
                <p className="mt-1.5 text-sm/6 text-muted-foreground">{product.description}</p>
              </div>
              {product.specs && product.specs.length > 0 && (
                <div>
                  <h2 className="font-display font-bold">Specifications</h2>
                  <ul className="mt-2 space-y-1.5">
                    {product.specs.map((s) => (
                      <li key={s} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span className="size-1.5 rounded-full bg-adom-moss" />
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div>
                <h2 className="font-display font-bold">Ratings & reviews</h2>
                <div className="mt-2 flex items-center gap-3">
                  <span className="font-display text-3xl font-extrabold text-primary">
                    {product.rating?.toFixed(1) ?? "—"}
                  </span>
                  <div>
                    <div className="text-adom-amber">★★★★★</div>
                    <p className="text-xs text-muted-foreground">
                      Based on {product.reviewCount ?? 0} verified orders
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Related */}
        {related && related.length > 0 && (
          <section className="mt-12">
            <h2 className="font-display text-xl font-bold">More from this trail</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {related.map((p) => (
                <ProductCard key={p._id} product={p} currency={currency} />
              ))}
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
