import { motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router";
import { ArrowUpRight, Heart, Plus, Truck } from "lucide-react";

import { useAdom } from "@/context/adom";
import { categoryLabel, discountPercent, formatNaira, type Product } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { StarRating, softEase } from "./primitives";
import { ProductArt } from "./ProductArt";

export function ProductCard({ product, index = 0, saved = false, onToggleSaved }: { product: Product; index?: number; saved?: boolean; onToggleSaved?: () => void }) {
  const { addToCart } = useAdom();
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const discount = discountPercent(product);

  return (
    <motion.article
      layout
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.55, ease: softEase, delay: Math.min(index * 0.06, 0.3) }}
      role="link"
      tabIndex={0}
      onClick={() => navigate(`/product/${encodeURIComponent(product.id)}`)}
      onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); navigate(`/product/${encodeURIComponent(product.id)}`); } }}
      className="group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border border-[#E2E8DF] bg-white text-[#183B27] shadow-sm transition-[box-shadow,border-color] duration-200 hover:border-[#065F46]/30 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]"
    >
      <div className="relative aspect-[1/1] overflow-hidden bg-[#EEF2EA]">
        <ProductArt
          product={product}
          className="size-full"
          iconClassName="size-16 transition-transform duration-500 group-hover:scale-[1.06]"
        />

        {onToggleSaved && <button type="button" onClick={(event) => { event.stopPropagation(); onToggleSaved?.(); }} aria-label={saved ? `Remove ${product.name} from saved items` : `Save ${product.name}`} aria-pressed={saved} className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full bg-white/95 text-[#065F46] shadow-sm"><Heart className={saved ? "size-4 fill-current" : "size-4"} /></button>}
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em]",
              product.badge === "Verified"
                ? "bg-[#047857] text-white"
                : "bg-[#F1E4C9] text-[#4B3920]",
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
          <span className="absolute right-3 top-14 flex items-center gap-1 rounded-full bg-white/85 px-2 py-1 text-[11px] font-semibold text-[#047857] backdrop-blur">
            <Truck className="size-2.5" />
            Express
          </span>
        )}

        <button
          type="button"
          onClick={(event) => { event.stopPropagation(); addToCart(product); }}
          className="absolute bottom-3 right-3 grid size-10 translate-y-0 place-items-center rounded-full bg-[#047857] text-[#F8FAFC] transition duration-300 hover:bg-[#065F46] active:scale-95 sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100"
          aria-label={`Add ${product.name} to cart`}
        >
          <Plus className="size-4" />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[11.5px] font-semibold uppercase tracking-[0.16em] text-[#718277]">
            {categoryLabel(product.category)}
          </span>
          <StarRating rating={product.rating} reviews={product.reviews} />
        </div>

        <h3 className="mt-2 text-[16.5px] font-semibold leading-snug tracking-[-0.01em] text-[#183B27]">
          {product.name}
        </h3>

        <p className="mt-1 truncate text-[13px] text-[#718277]">
          {product.seller} · {product.location}
        </p>

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            <p className="text-[18px] font-semibold tracking-[-0.02em] text-[#07552F]">
              {formatNaira(product.price)}
            </p>
            {product.oldPrice && (
              <p className="text-[13px] text-[#91A096] line-through">
                {formatNaira(product.oldPrice)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={(event) => { event.stopPropagation(); addToCart(product); }}
            className="group/btn flex h-9 items-center gap-1.5 rounded-full border border-[#DCE4D9] px-3 text-[13px] font-semibold text-[#065F46] transition hover:border-[#065F46] hover:bg-[#EAF2E8] hover:text-[#047857]"
          >
            Add
            <ArrowUpRight className="size-3 transition-transform group-hover/btn:-translate-y-0.5 group-hover/btn:translate-x-0.5" />
          </button>
        </div>
      </div>
    </motion.article>
  );
}
