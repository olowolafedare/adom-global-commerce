import { isPublicProduct, PUBLIC_PRODUCT_SQL_FILTER } from "../../packages/shared/public-product-safety.mjs";
import { query } from "./db";

export interface CartProduct {
  id: string;
  name: string;
  price: number;
  seller: string | null;
  image: string | null;
  stock: number;
}

export async function getCartProducts(productIds: string[]): Promise<CartProduct[]> {
  if (!productIds.length) return [];
  const placeholders = productIds.map((_, i) => `$${i + 1}`).join(",");
  const rows = await query<{
    id: string;
    name: string;
    blurb: string | null;
    price: number;
    seller: string | null;
    image: string | null;
    stock: number;
  }>(
    `select p.id, p.name, p.blurb, v.price, p.seller,
            (select url from product_images where product_id = p.id order by position asc limit 1) as image,
            (select coalesce(sum(i.quantity),0) from inventory i
               join product_variants pv on pv.id = i.variant_id
              where pv.product_id = p.id) as stock
       from products p
       left join lateral (
         select price from product_variants where product_id = p.id
          order by is_default desc, created_at asc limit 1
       ) v on true
       where p.id in (${placeholders}) and p.status in ('active', 'approved') and ${PUBLIC_PRODUCT_SQL_FILTER}`,
    productIds,
  );
  return rows.filter(isPublicProduct).map((r) => ({
    id: r.id,
    name: r.name,
    price: Number(r.price),
    seller: r.seller,
    image: r.image,
    stock: Number(r.stock ?? 0),
  }));
}