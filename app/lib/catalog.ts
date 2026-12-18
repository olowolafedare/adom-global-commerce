/* eslint-disable @typescript-eslint/no-explicit-any */
import { cache } from "react";

import { mapProduct } from "../../packages/database/client/index.mjs";
import { query } from "./db";
import { formatPrice } from "./format";

export { formatPrice };

export interface Product {
  id: string;
  name: string;
  category: string;
  seller: string;
  location: string | null;
  condition: string | null;
  brand: string | null;
  model: string | null;
  country: string;
  buyerScope: string;
  priceType: string;
  minimumOffer: number | null;
  deliveryFee: number | null;
  deliveryMode: string;
  deliveryTime: string | null;
  warranty: string | null;
  returnPolicy: string | null;
  price: number;
  oldPrice: number | null;
  badge: string | null;
  icon: string;
  image: string | null;
  rating: number;
  reviews: number;
  stock: number;
  express: boolean;
  blurb: string;
  specs: string[];
}

const PRODUCT_SELECT = `
  select p.id, p.category_slug, p.name, p.seller, p.location, p.badge, p.icon,
         p.rating, p.reviews, p.express, p.blurb, p.specs,
         p.condition, p.brand, p.model, p.country, p.buyer_scope, p.price_type,
         p.minimum_offer, p.delivery_fee, p.delivery_mode, p.delivery_time,
         p.warranty, p.return_policy,
         v.price, v.compare_at_price as old_price, v.is_available,
         (select url from product_images where product_id = p.id order by position asc limit 1) as image,
         (select coalesce(sum(i.quantity),0) from inventory i
            join product_variants pv on pv.id = i.variant_id
           where pv.product_id = p.id) as stock_total
    from products p
    left join lateral (
      select price, compare_at_price, is_available
        from product_variants
       where product_id = p.id
       order by is_default desc, created_at asc
       limit 1
    ) v on true`;

function toProduct(row: Record<string, unknown>): Product {
  const mapped = mapProduct(row as any) as Product;
  if (row.stock_total != null) mapped.stock = Number(row.stock_total);
  return mapped;
}

export async function listPublicProducts(limit = 48): Promise<Product[]> {
  const rows = await query<Record<string, unknown>>(
    `${PRODUCT_SELECT} where p.status in ('active', 'approved')
     order by p.express desc, p.created_at desc limit $1`,
    [limit],
  );
  return rows.map(toProduct);
}

// Cached per request: the product page and its metadata both need the product.
export const getPublicProduct = cache(async (id: string): Promise<Product | null> => {
  const rows = await query<Record<string, unknown>>(
    `${PRODUCT_SELECT} where p.id = $1 and p.status in ('active', 'approved') limit 1`,
    [id],
  );
  return rows[0] ? toProduct(rows[0]) : null;
});

type Category = { slug: string; name: string; icon: string | null };

const CATEGORY_TTL_MS = 60_000;
// Holds the finished list, never a pending promise: a Workers request must not
// await I/O that another request started.
let categoryCache: { categories: Category[]; expiresAt: number } | null = null;

/**
 * The category list is in the header of every page and is the same for
 * everyone, so each server instance reuses it for a minute. Failures and empty
 * lists are not kept.
 */
export const listCategories = cache(async (): Promise<Category[]> => {
  if (categoryCache && categoryCache.expiresAt > Date.now()) return categoryCache.categories;
  const categories = await loadCategories();
  if (categories.length) {
    categoryCache = { categories, expiresAt: Date.now() + CATEGORY_TTL_MS };
  }
  return categories;
});

async function loadCategories(): Promise<Category[]> {
  try {
    const rows = await query<{ slug: string; name: string; icon: string | null }>(
      `select slug, name, icon from product_categories
        where is_active = true and slug <> 'all' order by sort_order asc, name asc`,
    );
    if (rows.length) return rows;
  } catch {
    
  }
  const slugs = await query<{ category_slug: string }>(
    `select distinct category_slug from products
      where status in ('active', 'approved') order by category_slug asc`,
  );
  return slugs.map((r) => ({
    slug: r.category_slug,
    name: r.category_slug,
    icon: null,
  }));
}

/** Page number from the URL. Anything that is not a positive number means page 1. */
export function parsePage(value: string | undefined): number {
  const page = Math.floor(Number(value));
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

/** Price filter from the URL, or undefined when it is missing or not a number. */
export function parsePrice(value: string | undefined): number | undefined {
  const price = value ? Number(value) : NaN;
  return Number.isFinite(price) ? price : undefined;
}

interface ProductSearch {
  q?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  sort?: string;
  limit?: number;
  offset?: number;
}

function buildProductSearch(params: ProductSearch) {
  const where: string[] = [`p.status in ('active', 'approved')`];
  const values: unknown[] = [];
  const add = (v: unknown) => {
    values.push(v);
    return `$${values.length}`;
  };

  if (params.q) {
    const needle = `%${params.q}%`;
    where.push(
      `(p.name ilike ${add(needle)} or p.blurb ilike ${add(needle)} or p.seller ilike ${add(needle)} or p.brand ilike ${add(needle)})`,
    );
  }
  if (params.category) where.push(`p.category_slug = ${add(params.category)}`);
  if (params.minPrice != null) where.push(`v.price >= ${add(params.minPrice)}`);
  if (params.maxPrice != null) where.push(`v.price <= ${add(params.maxPrice)}`);
  if (params.inStockOnly) {
    where.push(
      `exists (select 1 from inventory i join product_variants pv on pv.id = i.variant_id
                where pv.product_id = p.id and i.quantity > 0)`,
    );
  }

  const order =
    params.sort === "low"
      ? "v.price asc nulls last"
      : params.sort === "high"
        ? "v.price desc nulls last"
        : params.sort === "rating"
          ? "p.rating desc, p.reviews desc"
          : "p.created_at desc";

  const limit = Math.min(Math.max(params.limit ?? 24, 1), 100);
  const offset = Math.max(params.offset ?? 0, 0);
  const whereSql = where.join(" and ");

  return {
    values,
    rowsSql: `${PRODUCT_SELECT} where ${whereSql} order by ${order} limit ${limit} offset ${offset}`,
    countSql: `select count(*)::int as total from products p
     left join lateral (
       select price from product_variants where product_id = p.id
        order by is_default desc, created_at asc limit 1
     ) v on true
     where ${whereSql}`,
  };
}

/** One page of matching products, for callers that do not show a total. */
export async function findProducts(params: ProductSearch): Promise<Product[]> {
  const { rowsSql, values } = buildProductSearch(params);
  const rows = await query<Record<string, unknown>>(rowsSql, values);
  return rows.map(toProduct);
}

export async function searchProducts(
  params: ProductSearch,
): Promise<{ products: Product[]; total: number }> {
  const { countSql, values } = buildProductSearch(params);
  const [countRows, products] = await Promise.all([
    query<{ total: number }>(countSql, values),
    findProducts(params),
  ]);
  return { products, total: countRows[0]?.total ?? 0 };
}

