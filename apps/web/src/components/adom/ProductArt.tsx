import { useEffect, useState } from "react";
import {
  CookingPot,
  Footprints,
  Headphones,
  ShoppingBag,
  ShoppingBasket,
  Smartphone,
  type LucideIcon,
} from "lucide-react";

import type { Product } from "@/lib/catalog";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  smartphone: Smartphone,
  sneakers: Footprints,
  cooker: CookingPot,
  grocery: ShoppingBasket,
  headphones: Headphones,
  bag: ShoppingBag,
};

const TONES: Record<string, string> = {
  electronics: "bg-emerald-50 text-emerald-700",
  fashion: "bg-amber-50 text-amber-700",
  home: "bg-sky-50 text-sky-700",
  groceries: "bg-lime-50 text-lime-700",
  beauty: "bg-rose-50 text-rose-700",
  services: "bg-violet-50 text-violet-700",
  vehicles: "bg-slate-100 text-slate-700",
};

/**
 * Icon artwork for a product Deliberately not a photograph: the storefront
 * uses crisp SVGs until real product photography is uploaded through the API
 */
export function ProductArt({
  product,
  className,
  iconClassName,
}: {
  product: Product;
  className?: string;
  iconClassName?: string;
}) {
  const Icon = ICONS[product.icon] ?? ShoppingBag;
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => setImageFailed(false), [product.image]);

  if (product.image && !imageFailed) {
    return (
      <div className={cn("relative overflow-hidden bg-emerald-50", className)}>
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          onError={() => setImageFailed(true)}
          className="size-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative grid place-items-center overflow-hidden",
        TONES[product.category] ?? "bg-emerald-50 text-emerald-700",
        className,
      )}
    >
      <span className="adom-icon-grid absolute inset-0" aria-hidden="true" />
      <div className="relative flex flex-col items-center gap-2">
        <Icon
          className={cn("size-10", iconClassName)}
          strokeWidth={1.35}
          aria-hidden="true"
        />
        <span className="rounded-full bg-black/5 px-2.5 py-1 text-[10px] font-semibold text-current/70">
          Seller photo pending
        </span>
      </div>
    </div>
  );
}
