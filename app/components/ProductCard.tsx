"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Truck } from "lucide-react";

import { formatPrice } from "../lib/format";
import type { Product } from "../lib/catalog";
import { AddToCartButton } from "./AddToCartButton";
import { HoverPrefetchLink } from "./HoverPrefetchLink";
import { ProductArt } from "./ProductArt";
import { StarRating, softEase } from "./primitives";
import { WishlistButton } from "./WishlistButton";

function categoryLabel(slug: string): string {
  const words = slug.replace(/[-_]+/g, " ").trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : slug;
}

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const reduce = useReducedMotion();
  const discount =
    product.oldPrice && product.oldPrice > product.price
      ? Math.round((1 - product.price / product.oldPrice) * 100)
      : 0;

  return (
    <motion.article
      // No opacity here: it would hide server-rendered products until the JavaScript loads
      initial={reduce ? false : { y: 24 }}
      whileInView={{ y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.55, ease: softEase, delay: Math.min(index * 0.06, 0.3) }}
      className="group relative flex flex-col overflow-hidden rounded-xl border border-[#E2E8DF] bg-white text-[#183B27] shadow-sm transition-[box-shadow,border-color] duration-200 hover:border-[#065F46]/30 hover:shadow-md"
    >
      <div className="relative aspect-square overflow-hidden bg-[#EEF2EA]">
        <HoverPrefetchLink href={`/product/${product.id}`} aria-label={product.name} className="block size-full">
          <ProductArt
            product={product}
            className="size-full transition-transform duration-500 group-hover:scale-[1.06]"
          />
        </HoverPrefetchLink>
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          {product.badge ? (
            <span
              className={
                "rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] " +
                (product.badge === "Verified"
                  ? "bg-[#047857] text-white"
                  : "bg-[#F1E4C9] text-[#4B3920]")
              }
            >
              {product.badge}
            </span>
          ) : null}
          {discount ? (
            <span className="rounded-full bg-white/90 px-2 py-1 text-[11px] font-bold text-[#8f1b1e]">
              −{discount}%
            </span>
          ) : null}
        </div>
        <WishlistButton productId={product.id} />
        {product.express ? (
          <span className="absolute right-3 top-14 flex items-center gap-1 rounded-full bg-white/85 px-2 py-1 text-[11px] font-semibold text-[#047857] backdrop-blur">
            <Truck className="size-2.5" aria-hidden="true" />
            Express
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[11.5px] font-semibold uppercase tracking-[0.16em] text-[#718277]">
            {categoryLabel(product.category)}
          </span>
          <StarRating rating={product.rating} reviews={product.reviews} />
        </div>

        <HoverPrefetchLink
          href={`/product/${product.id}`}
          className="mt-2 line-clamp-2 text-[16.5px] font-semibold leading-snug tracking-[-0.01em] text-[#183B27] hover:text-[#065F46]"
        >
          {product.name}
        </HoverPrefetchLink>

        <p className="mt-1 truncate text-[13px] text-[#718277]">
          {product.seller} · {product.location}
        </p>
        {product.stock <= 0 ? (
          <p className="mt-1 text-[12px] font-semibold text-red-600">Out of stock</p>
        ) : null}

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            <p className="text-[18px] font-semibold tracking-[-0.02em] text-[#07552F]">
              {formatPrice(product.price)}
            </p>
            {product.oldPrice ? (
              <p className="text-[13px] text-[#91A096] line-through">
                {formatPrice(product.oldPrice)}
              </p>
            ) : null}
          </div>
          <AddToCartButton productId={product.id} label="Add" disabled={product.stock <= 0} />
        </div>
      </div>
    </motion.article>
  );
}
