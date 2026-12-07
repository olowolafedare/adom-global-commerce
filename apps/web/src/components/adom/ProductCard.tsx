import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Plus, Truck } from "lucide-react";

import { useAdom } from "@/context/adom";
import { categoryLabel, discountPercent, formatNaira, type Product } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { StarRating, softEase } from "./primitives";
import { ProductArt } from "./ProductArt";

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const { addToCart } = useAdom();
  const reduce = useReducedMotion();
  const discount = discountPercent(product);

  return (
    <motion.article
      layout
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.55, ease: softEase, delay: Math.min(index * 0.06, 0.3) }}
      className="group relative flex flex-col overflow-hidden rounded-[20px] border border-white/10 bg-[#151917] text-white transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-emerald-400/30 hover:shadow-[0_20px_45px_-30px_rgba(0,0,0,0.8)]"
    >
      <div className="relative aspect-[1/1] overflow-hidden bg-[#202a24]">
        <ProductArt
          product={product}
          className="size-full"
          iconClassName="size-16 transition-transform duration-500 group-hover:scale-[1.06]"
        />

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em]",
              product.badge === "Verified"
                ? "bg-[#047857] text-[#F8FAFC]"
                : "bg-[#FDE047] text-white",
            )}
          >
            {product.badge}
          </span>
          {discount && (
            <span className="rounded-full bg-white/90 px-2 py-1 text-[11px] font-bold text-[#8f1b1e]">
              −{discount}%
            </span>
          )}
        </div>

        {product.express && (
          <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-white/85 px-2 py-1 text-[11px] font-semibold text-[#047857] backdrop-blur">
            <Truck className="size-2.5" />
            Express
          </span>
        )}

        <button
          type="button"
          onClick={() => addToCart(product)}
          className="absolute bottom-3 right-3 grid size-10 translate-y-0 place-items-center rounded-full bg-[#047857] text-[#F8FAFC] transition duration-300 hover:bg-[#065F46] active:scale-95 sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100"
          aria-label={`Add ${product.name} to cart`}
        >
          <Plus className="size-4" />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[11.5px] font-semibold uppercase tracking-[0.16em] text-white/45">
            {categoryLabel(product.category)}
          </span>
          <StarRating rating={product.rating} reviews={product.reviews} />
        </div>

        <h3 className="mt-2 text-[16.5px] font-semibold leading-snug tracking-[-0.01em] text-[#0F172A]">
          {product.name}
        </h3>

        <p className="mt-1 truncate text-[13px] text-slate-500">
          {product.seller} · {product.location}
        </p>

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            <p className="text-[18px] font-semibold tracking-[-0.02em] text-[#0F172A]">
              {formatNaira(product.price)}
            </p>
            {product.oldPrice && (
              <p className="text-[13px] text-slate-500 line-through">
                {formatNaira(product.oldPrice)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => addToCart(product)}
            className="group/btn flex h-9 items-center gap-1.5 rounded-full border border-white/15 px-3 text-[13px] font-semibold text-emerald-300 transition hover:border-emerald-400 hover:bg-emerald-500 hover:text-[#06110b]"
          >
            Add
            <ArrowUpRight className="size-3 transition-transform group-hover/btn:-translate-y-0.5 group-hover/btn:translate-x-0.5" />
          </button>
        </div>
      </div>
    </motion.article>
  );
}
