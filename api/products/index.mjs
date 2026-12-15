import { Hono } from "hono";
import { isPublicProduct, PUBLIC_PRODUCT_SQL_FILTER } from "../../packages/shared/public-product-safety.mjs";

import { hasDatabase, mapProduct, sql } from "../../packages/database/client/index.mjs";
import { CATEGORY_LIST, PRODUCT_CATALOGUE } from "../../packages/shared/catalog.mjs";
import { envOf, errorResponse, requireCustomer } from "../../server/http.mjs";

export const productRoutes = new Hono();

// products has no price/image/stock columns in the migrated schema: price and
// availability live on the default variant, images in product_images
const PRODUCT_SELECT = `
  select p.id, p.category_slug, p.name, p.seller, p.location, p.badge, p.icon,
         p.rating, p.reviews, p.express, p.blurb, p.specs,
         p.condition, p.brand, p.model, p.country, p.buyer_scope, p.price_type,
         p.minimum_offer, p.delivery_fee, p.delivery_mode, p.delivery_time,
         p.warranty, p.return_policy,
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
  PRODUCT_CATALOGUE.filter((product) => product.status === "active").map(mapProduct).filter(isPublicProduct);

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
        `${PRODUCT_SELECT} where p.status in ('active', 'approved') and ${PUBLIC_PRODUCT_SQL_FILTER} order by p.created_at asc limit 240`,
      );
      return c.json({ source: "database", products: rows.map(mapProduct).filter(isPublicProduct) });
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
        `${PRODUCT_SELECT} where p.id = $1 and p.status in ('active', 'approved') and ${PUBLIC_PRODUCT_SQL_FILTER} limit 1`,
        [c.req.param("id")],
      );
      if (!rows[0]) return c.json({ error: "Product not found." }, 404);
      const product = mapProduct(rows[0]);
      if (!isPublicProduct(product)) return c.json({ error: "Product not found." }, 404);
      return c.json(product);
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});



productRoutes.post("/seller/products/media", async (c) => {
  try {
    const auth = await requireCustomer(c);
    if (!auth) return c.json({ error: "Sign in before uploading product photos." }, 401);
    const form = await c.req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return c.json({ error: "Choose an image file." }, 400);
    const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]);
    if (!allowedTypes.has(file.type)) return c.json({ error: "Use a JPEG, PNG, WebP, GIF or AVIF image." }, 400);
    if (file.size > 10 * 1024 * 1024) return c.json({ error: "Each product photo must be 10 MB or smaller." }, 413);
    if (!c.env.R2) return c.json({ error: "Seller photo storage is not configured yet." }, 503);
    const extension = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1].replace("jpeg", "jpg");
    const key = "seller-product-media/" + auth.customer.id + "/" + crypto.randomUUID() + "." + extension;
    await c.env.R2.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
    const base = String(c.env.PUBLIC_MEDIA_URL || c.env.ADOM_BACKEND_ORIGIN || "").replace(/\/+$/, "");
    const publicUrl = c.env.PUBLIC_MEDIA_URL ? base + "/" + key : base + "/api/media/" + key;
    return c.json({ ok: true, key, publicUrl }, 201);
  } catch (error) {
    return errorResponse(c, error);
  }
});

productRoutes.post("/seller/products", async (c) => {
  try {
    const auth = await requireCustomer(c);
    if (!auth) return c.json({ error: "Sign in with an Adom account before listing a product." }, 401);
    const body = await c.req.json().catch(() => ({}));
    const name = String(body.name ?? "").trim().slice(0, 120);
    const category = String(body.category ?? "").trim().toLowerCase();
    const description = String(body.description ?? "").trim().slice(0, 5000);
    const location = String(body.location ?? "").trim().slice(0, 160);
    const country = String(body.country ?? "Nigeria").trim().slice(0, 100);
    const price = Number(body.price);
    const quantity = Math.floor(Number(body.quantity));
    const priceType = body.priceType === "negotiable" ? "negotiable" : "fixed";
    const condition = ["new", "used", "refurbished"].includes(body.condition) ? body.condition : "new";
    const buyerScope = ["local", "international", "both"].includes(body.buyerScope) ? body.buyerScope : "local";
    const deliveryMode = ["delivery", "pickup", "both"].includes(body.deliveryMode) ? body.deliveryMode : "delivery";
    const deliveryFee = Math.max(0, Number(body.deliveryFee) || 0);
    const minimumOffer = body.minimumOffer == null ? null : Number(body.minimumOffer);
    const imageUrls = Array.isArray(body.imageUrls) ? body.imageUrls.slice(0, 6).map((value) => String(value).trim()) : [];
    if (!name || !description || !location || !country || !Number.isFinite(price) || price <= 0 || !Number.isInteger(quantity) || quantity < 1) {
      return c.json({ error: "Complete the product name, description, location, price and a valid quantity." }, 400);
    }
    if (!CATEGORY_LIST.some((item) => item.id === category && item.id !== "all")) {
      return c.json({ error: "Choose a valid product category." }, 400);
    }
    if (!imageUrls.length) return c.json({ error: "Upload at least one product photo before publishing." }, 400);
    if (imageUrls.some((url) => !/^https?:\/\//i.test(url))) {
      return c.json({ error: "Product photo links must be valid HTTP or HTTPS URLs." }, 400);
    }
    if (priceType === "negotiable" && minimumOffer != null && (!Number.isFinite(minimumOffer) || minimumOffer <= 0 || minimumOffer > price)) {
      return c.json({ error: "Minimum offer must be positive and no higher than the listed price." }, 400);
    }
    if (!hasDatabase(auth.env)) return c.json({ error: "Seller listings require the Adom database to be configured." }, 503);
    const productId = "seller-" + crypto.randomUUID();
    const seller = String(auth.customer.name || auth.customer.email || "Adom seller").slice(0, 120);
    const db = sql(auth.env);
    try {
      const created = await db.transaction(async ({ query }) => {
        const categoryLabel = CATEGORY_LIST.find((item) => item.id === category)?.label || category;
        await query("insert into categories (slug, name) values ($1, $2) on conflict (slug) do nothing", [category, categoryLabel]);
        await query(
          "insert into products (id, category_slug, name, seller, location, badge, icon, blurb, specs, status, seller_subject, condition, brand, model, country, buyer_scope, price_type, minimum_offer, delivery_fee, delivery_mode, delivery_time, warranty, return_policy) values ($1,$2,$3,$4,$5,'New','bag',$6,$7::jsonb,'pending_review',$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)",
          [productId, category, name, seller, location, description,
            JSON.stringify([body.brand, body.model].filter(Boolean).map(String)),
            auth.customer.auth_subject, condition,
            String(body.brand || "").slice(0,100), String(body.model || "").slice(0,100),
            country, buyerScope, priceType, minimumOffer, deliveryFee, deliveryMode,
            String(body.deliveryTime || "").slice(0,120), String(body.warranty || "").slice(0,300),
            String(body.returnPolicy || "").slice(0,1000)]
        );
        const sku = "ADOM-" + productId.toUpperCase().replace(/[^A-Z0-9]/g, "-");
        const variants = await query("insert into product_variants (product_id, sku, name, price, is_default, is_available) values ($1,$2,'Default',$3,true,true) returning id", [productId, sku, price]);
        if (!variants[0]) throw new Error("Could not create the product price.");
        await query("insert into inventory (variant_id, quantity) values ($1,$2)", [variants[0].id, quantity]);
        for (let index = 0; index < imageUrls.length; index += 1) {
          await query("insert into product_images (product_id, url, alt_text, position) values ($1,$2,$3,$4)", [productId, imageUrls[index], name, index]);
        }
        return { id: productId, name, category, seller, location, price, oldPrice: null,
          badge: "New", icon: "bag", image: imageUrls[0] || null, rating: 0, reviews: 0,
          stock: quantity, express: false, blurb: description,
          specs: [body.brand, body.model].filter(Boolean).map(String),
          condition, country, buyerScope, priceType,
          minimumOffer, deliveryFee, deliveryMode, deliveryTime: body.deliveryTime || null,
          warranty: body.warranty || null, returnPolicy: body.returnPolicy || null };
      });
      return c.json({ ok: true, product: created }, 201);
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

