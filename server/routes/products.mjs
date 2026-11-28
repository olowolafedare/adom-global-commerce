import { Hono } from "hono";

import { mapProduct, sql } from "../../packages/database/client/index.mjs";
import { PRODUCT_CATALOGUE } from "../../packages/shared/catalog.mjs";
import { errorResponse, requireCustomer } from "../http.mjs";

export const productRoutes = new Hono();

const bundledProducts = () =>
  PRODUCT_CATALOGUE.filter((product) => product.status === "active").map(mapProduct);

function mediaBase(env) {
  return (env.PUBLIC_MEDIA_URL || env.ADOM_BACKEND_ORIGIN || "").replace(/\/+$/, "");
}

productRoutes.get("/products", async (c) => {
  try {
    if (!sql) return c.json({ source: "bundled", products: bundledProducts() });
    const rows = await sql`
      select * from products
      where status = 'active'
      order by created_at asc
      limit 240
    `;
    return c.json({ source: "database", products: rows.map(mapProduct) });
  } catch (error) {
    return errorResponse(c, error);
  }
});

productRoutes.get("/products/:id", async (c) => {
  try {
    if (!sql) {
      const product = bundledProducts().find((entry) => entry.id === c.req.param("id"));
      return product ? c.json(mapProduct(product)) : c.json({ error: "Product not found." }, 404);
    }
    const [row] = await sql`select * from products where id = ${c.req.param("id")} and status = 'active' limit 1`;
    if (!row) return c.json({ error: "Product not found." }, 404);
    return c.json(mapProduct(row));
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
    await sql`
      insert into product_reviews (product_id, customer_id, author_name, rating, comment)
      values (${body.productId}, ${customer.customer.id}, ${body.authorName}, ${body.rating}, ${body.comment})
    `;
    return c.json({ ok: true }, 201);
  } catch (error) {
    return errorResponse(c, error);
  }
});

productRoutes.get("/categories", async (c) => {
  try {
    if (!sql) {
      return c.json({ source: "bundled", categories: PRODUCT_CATALOGUE.categories });
    }
    const rows = await sql`
      select slug, name, icon, sort_order from product_categories
      where is_active = true
      order by sort_order asc
    `;
    return c.json({
      source: "database",
      categories: rows.map((row) => ({ id: row.slug, label: row.name, icon: row.icon })),
    });
  } catch (error) {
    return errorResponse(c, error);
  }
});

productRoutes.get("/media/sign", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);
    const { storage } = await import("../storage/r2.mjs");
    const name = c.req.query("name") || "upload.bin";
    const type = c.req.query("type") || "application/octet-stream";
    const result = await storage.signPut(c.env, name, type);
    const base = mediaBase(c.env);
    return c.json({ ...result, publicUrl: `${base}/${result.path}` });
  } catch (error) {
    return errorResponse(c, error);
  }
});