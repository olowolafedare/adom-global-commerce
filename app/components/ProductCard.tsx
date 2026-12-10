import Link from "next/link";

import { formatPrice, type Product } from "../lib/catalog";
import { AddToCartButton } from "./AddToCartButton";
import { ProductArt } from "./ProductArt";

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      <Link href={`/product/${product.id}`} className="block">
        <ProductArt product={product} className="aspect-[4/3] w-full" />
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-emerald-700">{product.seller}</span>
          {product.badge ? (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
              {product.badge}
            </span>
          ) : null}
        </div>
        <Link
          href={`/product/${product.id}`}
          className="line-clamp-2 font-semibold text-slate-900 group-hover:text-emerald-800"
        >
          {product.name}
        </Link>
        <p className="line-clamp-2 text-sm text-slate-500">{product.blurb}</p>
        <div className="mt-auto flex items-end gap-2 pt-1">
          <span className="text-lg font-bold text-slate-900">
            {formatPrice(product.price)}
          </span>
          {product.oldPrice ? (
            <span className="text-sm text-slate-400 line-through">
              {formatPrice(product.oldPrice)}
            </span>
          ) : null}
        </div>
        <div className="flex items-center justify-between pt-1">
          <span
            className={`text-xs font-medium ${
              product.stock > 0 ? "text-emerald-700" : "text-red-600"
            }`}
          >
            {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
          </span>
          <AddToCartButton productId={product.id} disabled={product.stock <= 0} />
        </div>
      </div>
    </article>
  );
}
