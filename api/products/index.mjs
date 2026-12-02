import { Hono } from "hono";

import { hasDatabase, mapProduct, sql } from "../../packages/database/client/index.mjs";
import { CATEGORY_LIST, PRODUCT_CATALOGUE } from "../../packages/shared/catalog.mjs";
import { envOf, errorResponse, requireCustomer } from "../../server/http.mjs";

export const productRoutes = new Hono();

// products has no price/image/stock columns in the migrated schema: price and
// availability live on the default variant, images in product_images
const PRODUCT_SELECT = `
  select p.id, p.category_slug, p.name, p.seller, p.location, p.badge, p.icon,
         p.rating, p.reviews, p.express, p.blurb, p.specs,
         v.price, v.compare_at_price as old_price, v.is_available,
         (select url from product_images where product_id = p.id order by position asc limit 1) as image
    from products p
    left join lateral (
      select price, compare_at_price, is_available
        from product_variants
       where product_id = p.id
       order by is_default desc, created_at asc
       limit 1
    ) v on true`;

const bundledProducts = () =>
  PRODUCT_CATALOGUE.filter((product) => product.status === "active").map(mapProduct);

function mediaBase(env) {
  return (env.PUBLIC_MEDIA_URL || env.ADOM_BACKEND_ORIGIN || "").replace(/\/+$/, "");
}

productRoutes.get("/products", async (c) => {
  try {
    const env = envOf(c);
    if (!hasDatabase(env)) return c.json({ source: "bundled", products: bundledProducts() });
    const db = sql(env);
    try {
      const rows = await db.query(
        `${PRODUCT_SELECT} where p.status = 'active' order by p.created_at asc limit 240`,
      );
      return c.json({ source: "database", products: rows.map(mapProduct) });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

productRoutes.get("/products/:id", async (c) => {
  try {
    const env = envOf(c);
    if (!hasDatabase(env)) {
      const product = bundledProducts().find((entry) => entry.id === c.req.param("id"));
      return product ? c.json(mapProduct(product)) : c.json({ error: "Product not found." }, 404);
    }
    const db = sql(env);
    try {
      const rows = await db.query(
        `${PRODUCT_SELECT} where p.id = $1 and p.status = 'active' limit 1`,
        [c.req.param("id")],
      );
      if (!rows[0]) return c.json({ error: "Product not found." }, 404);
      return c.json(mapProduct(rows[0]));
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

productRoutes.post("/products/:id/reviews", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);
    const body = await c.req.json();
    if (body.productId !== c.req.param("id")) {
      return c.json({ error: "Product mismatch." }, 400);
    }
    const db = sql(customer.env);
    try {
      await db.query(
        `insert into product_reviews (product_id, customer_id, author_name, rating, comment)
         values ($1, $2, $3, $4, $5)`,
        [body.productId, customer.customer.id, body.authorName, body.rating, body.comment],
      );
    } finally {
      await db.close();
    }
    return c.json({ ok: true }, 201);
  } catch (error) {
    return errorResponse(c, error);
  }
});

productRoutes.get("/categories", async (c) => {
  try {
    const env = envOf(c);
    if (!hasDatabase(env)) {
      return c.json({ source: "bundled", categories: CATEGORY_LIST });
    }
    const db = sql(env);
    try {
      const rows = await db.query(
        `select slug, name, icon, sort_order from product_categories where is_active = true order by sort_order asc`,
      );
      return c.json({
        source: "database",
        categories: rows.map((row) => ({ id: row.slug, label: row.name, icon: row.icon })),
      });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

productRoutes.get("/media/sign", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);
    const { storage } = await import("../../packages/storage/r2.mjs");
    const name = c.req.query("name") || "upload.bin";
    const type = c.req.query("type") || "application/octet-stream";
    const result = await storage.signPut(c.env, name, type);
    const base = mediaBase(c.env);
    return c.json({ ...result, publicUrl: `${base}/${result.path}` });
  } catch (error) {
    return errorResponse(c, error);
  }
});