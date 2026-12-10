"use client";

import { useState } from "react";
import {
  CookingPot,
  Footprints,
  Headphones,
  Shirt,
  ShoppingBag,
  ShoppingBasket,
  Smartphone,
  Sofa,
  Sparkles,
  Utensils,
  Wrench,
  Car,
  Grid3x3,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  smartphone: Smartphone,
  sneakers: Footprints,
  cooker: CookingPot,
  grocery: ShoppingBasket,
  groceries: ShoppingBasket,
  headphones: Headphones,
  bag: ShoppingBag,
  shirt: Shirt,
  sofa: Sofa,
  utensils: Utensils,
  sparkles: Sparkles,
  car: Car,
  wrench: Wrench,
  grid: Grid3x3,
};

export interface ProductArtProduct {
  name: string;
  icon: string;
  image: string | null;
  category: string;
}

/**
 * Product artwork with graceful fallback: a real photo when present and
 * loadable, otherwise Adom's Artwork icon (never a broken-image glyph).
 */
export function ProductArt({
  product,
  className = "",
}: {
  product: ProductArtProduct;
  className?: string;
}) {
  const Icon = ICONS[product.icon] ?? ShoppingBag;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src =
    product.image && !/^https?:\/\//i.test(product.image) && !product.image.startsWith("/")
      ? `/api/media/${product.image.replace(/^\/+/, "")}`
      : product.image;

  if (src && src !== failedSrc) {
    return (
      <div className={`relative overflow-hidden bg-emerald-50 ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={product.name}
          loading="lazy"
          onError={() => setFailedSrc(src)}
          className="size-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative grid place-items-center overflow-hidden bg-emerald-50 text-emerald-700 ${className}`}
      aria-label={product.name}
    >
      <Icon className="size-10" strokeWidth={1.35} aria-hidden="true" />
      <span className="sr-only">{product.name}</span>
    </div>
  );
}
