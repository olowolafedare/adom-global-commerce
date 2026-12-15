/* eslint-disable @typescript-eslint/no-explicit-any */
import { mapProduct } from "../../packages/database/client/index.mjs";
import { isPublicProduct, PUBLIC_PRODUCT_SQL_FILTER } from "../../packages/shared/public-product-safety.mjs";
import { query } from "./db";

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
    `${PRODUCT_SELECT} where p.status in ('active', 'approved') and ${PUBLIC_PRODUCT_SQL_FILTER}
     order by p.express desc, p.created_at desc limit $1`,
    [limit],
  );
  return rows.map(toProduct).filter(isPublicProduct);
}

export async function getPublicProduct(id: string): Promise<Product | null> {
  const rows = await query<Record<string, unknown>>(
    `${PRODUCT_SELECT} where p.id = $1 and p.status in ('active', 'approved') and ${PUBLIC_PRODUCT_SQL_FILTER} limit 1`,
    [id],
  );
  const product = rows[0] ? toProduct(rows[0]) : null;
  return isPublicProduct(product) ? product : null;
}

export async function listCategories(): Promise<
  { slug: string; name: string; icon: string | null }[]
> {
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

export async function searchProducts(params: {
  q?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  sort?: string;
  limit?: number;
  offset?: number;
}): Promise<{ products: Product[]; total: number }> {
  const where: string[] = [`p.status in ('active', 'approved')`, PUBLIC_PRODUCT_SQL_FILTER];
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

  const countRows = await query<{ total: number }>(
    `select count(*)::int as total from products p
     left join lateral (
       select price from product_variants where product_id = p.id
        order by is_default desc, created_at asc limit 1
     ) v on true
     where ${whereSql}`,
    values,
  );
  const rows = await query<Record<string, unknown>>(
    `${PRODUCT_SELECT} where ${whereSql} order by ${order} limit ${limit} offset ${offset}`,
    values,
  );
  return { products: rows.map(toProduct), total: countRows[0]?.total ?? 0 };
}

export function formatPrice(value: number): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}
