import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Zap } from "lucide-react";
import { Link } from "react-router";
import { formatMoney } from "@/lib/adom";

export interface ProductLike {
  _id: string;
  name: string;
  price: number;
  oldPrice?: number | null;
  emoji?: string | null;
  rating?: number | null;
  reviewCount?: number | null;
  express?: boolean | null;
  condition: string;
}

export function ProductCard({
  product,
  currency,
}: {
  product: ProductLike;
  currency?: string;
}) {
  const discount =
    product.oldPrice && product.oldPrice > product.price
      ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
      : 0;

  return (
    <Link to={`/product/${product._id}`} className="group block">
      <Card className="h-full gap-0 overflow-hidden border-border/70 py-0 shadow-none transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-primary/50 group-hover:shadow-[0_10px_30px_-12px_rgba(47,107,79,0.35)]">
        <div className="relative flex aspect-square items-center justify-center bg-secondary">
          <span className="text-5xl transition-transform duration-200 group-hover:scale-110">
            {product.emoji ?? "🧭"}
          </span>
          {discount > 0 && (
            <Badge className="absolute left-2 top-2 bg-adom-amber font-bold text-adom-deep">
              -{discount}%
            </Badge>
          )}
          {product.condition === "used" && (
            <Badge variant="outline" className="absolute left-2 top-2 bg-background/90 text-[10px]">
              Used
            </Badge>
          )}
          {product.express && (
            <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
              <Zap className="size-3" /> Express
            </span>
          )}
        </div>
        <CardContent className="p-3">
          <p className="line-clamp-2 min-h-10 text-sm font-medium leading-5 group-hover:text-primary">
            {product.name}
          </p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-base font-bold text-primary">
              {formatMoney(product.price, currency)}
            </span>
            {discount > 0 && (
              <span className="text-xs text-muted-foreground line-through">
                {formatMoney(product.oldPrice!, currency)}
              </span>
            )}
          </div>
          <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <span className="text-adom-amber">★</span>
            {product.rating?.toFixed(1) ?? "—"}
            {product.reviewCount ? ` (${product.reviewCount})` : ""}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
