import { Hono } from "hono";

import { sql } from "../../packages/database/client/index.mjs";
import { CATEGORY_LIST } from "../../packages/shared/catalog.mjs";
import { errorResponse, requireAdmin } from "../../server/http.mjs";
import {
  canTransitionProduct,
  isProductStatus,
  moderationTargetStatus,
} from "../../server/lib/marketplace/moderation.mjs";

export const adminRoutes = new Hono();

adminRoutes.post("/admin/products/media", async (c) => {
  try {
    const auth = await requireAdmin(c);
    if (auth.response) return auth.response;

    const form = await c.req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return c.json({ error: "Choose an image file." }, 400);
    }

    const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]);
    if (!allowedTypes.has(file.type)) {
      return c.json({ error: "Only JPEG, PNG, WebP, GIF or AVIF images are allowed." }, 400);
    }
    if (file.size > 10 * 1024 * 1024) {
      return c.json({ error: "The product image must be 10 MB or smaller." }, 413);
    }

    if (!c.env.R2) {
      return c.json({ error: "The product media R2 bucket is not configured." }, 503);
    }

    const extension = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1].replace("jpeg", "jpg");
    const key = `product-media/${crypto.randomUUID()}.${extension}`;
    await c.env.R2.put(key, await file.arrayBuffer(), {
      httpMetadata: { contentType: file.type },
    });

    const mediaBase = String(c.env.PUBLIC_MEDIA_URL || c.env.ADOM_APP_ORIGIN || c.env.ADOM_BACKEND_ORIGIN || "").replace(/\/+$/, "");
    const publicUrl = c.env.PUBLIC_MEDIA_URL
      ? `${mediaBase}/${key}`
      : `${mediaBase}/api/media/${key}`;

    return c.json({ ok: true, key, publicUrl }, 201);
  } catch (error) {
    return errorResponse(c, error);
  }
});

const ORDER_STATUSES = ["placed", "confirmed", "packed", "shipped", "delivered", "cancelled"];
const PRODUCT_STATUSES = ["active", "approved", "draft", "pending_review", "rejected", "suspended", "archived"];
const PRODUCT_ICONS = new Set(["bag", "smartphone", "sneakers", "cooker", "grocery", "headphones"]);

const ORDER_SELECT = `
  select o.id, o.ref, o.status, o.total, o.currency, o.created_at,
         o.address, o.city, o.phone,
         c.name as customer_name, c.email as customer_email,
         (select coalesce(sum(oi.quantity), 0) from order_items oi where oi.order_id = o.id) as item_count
    from orders o
    join customers c on c.id = o.customer_id`;

function mapOrder(row) {
  return {
    id: row.id,
    reference: row.ref,
    status: row.status,
    total: Number(row.total),
    currency: row.currency,
    createdAt: row.created_at,
    address: row.address,
    city: row.city,
    phone: row.phone ?? null,
    itemCount: Number(row.item_count ?? 0),
    customer: {
      name: row.customer_name ?? null,
      email: row.customer_email ?? null,
    },
  };
}

const PRODUCT_SELECT = `
  select p.id, p.name, p.category_slug, p.seller, p.status, p.express,
         p.rating, p.reviews, p.created_at, p.location, p.badge, p.icon, p.blurb, p.specs,
         v.price, v.compare_at_price as old_price, v.is_available,
         (select url from product_images where product_id = p.id order by position asc limit 1) as image,
         (select i.quantity from inventory i where i.variant_id = v.id) as stock
    from products p
    left join lateral (
      select id, price, compare_at_price, is_available
        from product_variants
       where product_id = p.id
       order by is_default desc, created_at asc
       limit 1
    ) v on true`;

function mapProduct(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category_slug,
    seller: row.seller,
    status: row.status,
    express: Boolean(row.express),
    rating: Number(row.rating ?? 0),
    reviews: Number(row.reviews ?? 0),
    price: Number(row.price ?? 0),
    oldPrice: row.old_price === null || row.old_price === undefined ? null : Number(row.old_price),
    available: Boolean(row.is_available),
    image: row.image ?? null,
    stock: Number(row.stock ?? 0),
    location: row.location ?? null,
    badge: row.badge ?? null,
    icon: row.icon ?? "bag",
    blurb: row.blurb ?? "",
    specs: Array.isArray(row.specs) ? row.specs : [],
  };
}

function text(value, max = 160) {
  return String(value ?? "").trim().slice(0, max);
}

/**
 * Normalises and validates the product fields shared by create and update.
 * Returns field errors so the form can highlight the exact input.
 */
function readProductBody(body = {}) {
  const price = Number(body.price);
  const hasOldPrice = body.oldPrice !== "" && body.oldPrice !== null && body.oldPrice !== undefined;
  const oldPrice = hasOldPrice ? Number(body.oldPrice) : null;
  const rawSpecs = Array.isArray(body.specs)
    ? body.specs
    : String(body.specs ?? "").split(/[\n,]+/);
  const specs = rawSpecs
    .map((entry) => text(entry, 80))
    .filter(Boolean)
    .slice(0, 12);

  const fields = {
    name: text(body.name, 120),
    category: text(body.category ?? body.categorySlug, 60),
    seller: text(body.seller, 120) || "Adom Supply",
    location: text(body.location, 120) || "Lagos",
    badge: text(body.badge, 40) || "New",
    icon: PRODUCT_ICONS.has(body.icon) ? body.icon : "bag",
    blurb: text(body.blurb, 320),
    specs,
    price,
    oldPrice,
    stock: Math.max(0, Math.floor(Number(body.stock ?? 0) || 0)),
    status: PRODUCT_STATUSES.includes(body.status) ? body.status : "draft",
    express: body.express === true || body.express === "true",
    image: text(body.image, 600) || null,
  };

  const fieldErrors = {};
  if (fields.name.length < 2) fieldErrors.name = "Give this product a name.";
  if (!fields.category) fieldErrors.category = "Choose a category.";
  if (!Number.isFinite(fields.price) || fields.price < 0) {
    fieldErrors.price = "Enter a valid price in naira.";
  }
  if (fields.oldPrice !== null && (!Number.isFinite(fields.oldPrice) || fields.oldPrice < 0)) {
    fieldErrors.oldPrice = "Enter a valid compare-at price.";
  }

  return { fields, fieldErrors };
}

function productIdFor(name) {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "product";
  return `${slug}-${crypto.randomUUID().slice(0, 8)}`;
}

async function writeProductMedia({ query }, productId, fields) {
  await query(`delete from product_images where product_id = $1`, [productId]);
  if (fields.image) {
    await query(
      `insert into product_images (product_id, url, alt_text, position)
       values ($1, $2, $3, 0)`,
      [productId, fields.image, fields.name],
    );
  }
}

adminRoutes.get("/admin/overview", async (c) => {
  try {
    const auth = await requireAdmin(c);
    if (auth.response) return auth.response;
    const { customer } = auth;
    const db = sql(customer.env);
    try {
      const statsRows = await db.query(
        `select (select coalesce(sum(total), 0) from orders where status <> 'cancelled') as revenue,
                (select count(*) from orders) as order_count,
                (select count(*) from orders where status in ('placed', 'confirmed', 'packed')) as open_orders,
                (select count(*) from customers) as customer_count,
                (select count(*) from products) as product_count,
                (select count(*) from products where status = 'active') as live_product_count`,
      );
      const stats = statsRows[0] ?? {};
      const recent = await db.query(`${ORDER_SELECT} order by o.created_at desc limit 6`);
      return c.json({
        stats: {
          revenue: Number(stats.revenue ?? 0),
          orders: Number(stats.order_count ?? 0),
          openOrders: Number(stats.open_orders ?? 0),
          customers: Number(stats.customer_count ?? 0),
          products: Number(stats.product_count ?? 0),
          liveProducts: Number(stats.live_product_count ?? 0),
        },
        recentOrders: recent.map(mapOrder),
      });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRoutes.get("/admin/orders", async (c) => {
  try {
    const auth = await requireAdmin(c);
    if (auth.response) return auth.response;
    const { customer } = auth;

    const status = ORDER_STATUSES.includes(c.req.query("status"))
      ? c.req.query("status")
      : "all";
    const query = String(c.req.query("q") ?? "").trim();
    const pattern = query ? `%${query}%` : "";

    const db = sql(customer.env);
    try {
      const rows = await db.query(
        `${ORDER_SELECT}
          where ($1 = 'all' or o.status = $1)
            and ($2 = '' or o.ref ilike $3 or c.name ilike $3 or c.email ilike $3)
          order by o.created_at desc
          limit 120`,
        [status, query, pattern],
      );
      return c.json({ orders: rows.map(mapOrder) });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRoutes.patch("/admin/orders/:id/status", async (c) => {
  try {
    const auth = await requireAdmin(c);
    if (auth.response) return auth.response;
    const { customer } = auth;

    const body = await c.req.json().catch(() => ({}));
    const status = String(body.status ?? "").trim().toLowerCase();
    if (!ORDER_STATUSES.includes(status)) {
      return c.json({ error: "Choose a valid order status." }, 400);
    }

    const orderId = c.req.param("id");
    const db = sql(customer.env);
    try {
      const updated = await db.transaction(async ({ query }) => {
        const rows = await query(
          `select id, ref, status from orders where id = $1 limit 1 for update`,
          [orderId],
        );
        const existing = rows[0];
        if (!existing) return null;

        await query(
          `update orders set status = $1, updated_at = now() where id = $2`,
          [status, orderId],
        );
        await query(
          `insert into order_status_history (order_id, from_status, to_status)
           values ($1, $2, $3)`,
          [orderId, existing.status, status],
        );
        await query(
          `insert into audit_logs (actor_subject, action, entity_type, entity_id, metadata)
           values ($1, $2, $3, $4, $5)`,
          [
            customer.customer.auth_subject,
            "order.status.updated",
            "order",
            orderId,
            JSON.stringify({ from: existing.status, to: status }),
          ],
        );

        return { ...existing, status };
      });

      if (!updated) return c.json({ error: "Order not found." }, 404);
      return c.json({
        ok: true,
        order: { id: updated.id, reference: updated.ref, status: updated.status },
      });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRoutes.get("/admin/products", async (c) => {
  try {
    const auth = await requireAdmin(c);
    if (auth.response) return auth.response;
    const { customer } = auth;

    const status = PRODUCT_STATUSES.includes(c.req.query("status"))
      ? c.req.query("status")
      : "all";
    const query = String(c.req.query("q") ?? "").trim();
    const pattern = query ? `%${query}%` : "";

    const db = sql(customer.env);
    try {
      const rows = await db.query(
        `${PRODUCT_SELECT}
          where ($1 = '' or p.name ilike $2 or p.seller ilike $2 or p.category_slug ilike $2)
            and ($3 = 'all' or p.status = $3)
          order by p.created_at desc
          limit 120`,
        [query, pattern, status],
      );
      return c.json({ products: rows.map(mapProduct) });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRoutes.patch("/admin/products/:id/status", async (c) => {
  try {
    const auth = await requireAdmin(c);
    if (auth.response) return auth.response;
    const { customer } = auth;

    const body = await c.req.json().catch(() => ({}));
    const status = String(body.status ?? "").trim().toLowerCase();
    if (!PRODUCT_STATUSES.includes(status)) {
      return c.json({ error: "Choose a valid product status." }, 400);
    }

    const productId = c.req.param("id");
    const db = sql(customer.env);
    try {
      const rows = await db.query(
        `update products set status = $1, updated_at = now()
          where id = $2
          returning id, name, status`,
        [status, productId],
      );
      const updated = rows[0];
      if (!updated) return c.json({ error: "Product not found." }, 404);

      await db.query(
        `insert into audit_logs (actor_subject, action, entity_type, entity_id, metadata)
         values ($1, $2, $3, $4, $5)`,
        [
          customer.customer.auth_subject,
          "product.status.updated",
          "product",
          productId,
          JSON.stringify({ status }),
        ],
      );

      return c.json({
        ok: true,
        product: { id: updated.id, name: updated.name, status: updated.status },
      });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

/**
 * Moderation workflow (directive Part 9): approve / reject / suspend a product.
 * Seller submissions enter `pending_review` and only become publicly visible
 * after an administrator approves them here. Every decision is recorded in
 * product_moderation_history and audit_logs with the administrator identity.
 */
adminRoutes.post("/admin/products/:id/moderate", async (c) => {
  try {
    const auth = await requireAdmin(c);
    if (auth.response) return auth.response;
    const { customer } = auth;

    const body = await c.req.json().catch(() => ({}));
    const action = String(body.action ?? "").trim().toLowerCase();
    const target = moderationTargetStatus(action);
    if (!target || !isProductStatus(target)) {
      return c.json({ error: "Choose a moderation action: approve, reject, suspend, restore or archive." }, 400);
    }
    const reason = String(body.reason ?? "").trim().slice(0, 1000) || null;
    if (action === "reject" && !reason) {
      return c.json({ error: "A rejection reason is required so the seller can correct the listing." }, 400);
    }

    const productId = c.req.param("id");
    const db = sql(customer.env);
    try {
      const updated = await db.transaction(async ({ query }) => {
        const rows = await query(`select id, name, status from products where id = $1 limit 1 for update`, [productId]);
        const existing = rows[0];
        if (!existing) return null;
        if (!canTransitionProduct(existing.status, target)) {
          return { invalidTransition: true, from: existing.status, to: target };
        }
        await query(`update products set status = $1, updated_at = now() where id = $2`, [target, productId]);
        // History table arrives with migration 0006; tolerate its absence so
        // moderation still works before the migration is applied.
        try {
          await query(
            `insert into product_moderation_history (product_id, actor_subject, action, from_status, to_status, reason) values ($1, $2, $3, $4, $5, $6)`,
            [productId, customer.customer.auth_subject, action, existing.status, target, reason],
          );
        } catch {
          // product_moderation_history not migrated yet; audit trail below still applies.
        }
        await query(
          `insert into audit_logs (actor_subject, action, entity_type, entity_id, metadata) values ($1, $2, $3, $4, $5)`,
          [
            customer.customer.auth_subject,
            `product.moderation.${action}`,
            "product",
            productId,
            JSON.stringify({ from: existing.status, to: target, reason }),
          ],
        );
        return { ...existing, status: target };
      });

      if (!updated) return c.json({ error: "Product not found." }, 404);
      if (updated.invalidTransition) {
        return c.json(
          { error: `Cannot move a product from ${updated.from} to ${updated.to}.` },
          409,
        );
      }
      return c.json({
        ok: true,
        product: { id: updated.id, name: updated.name, status: updated.status },
      });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRoutes.get("/admin/categories", async (c) => {
  try {
    const auth = await requireAdmin(c);
    if (auth.response) return auth.response;
    const { customer } = auth;

    const db = sql(customer.env);
    try {
      let rows = [];
      try {
        rows = await db.query(
          `select slug, name, icon from product_categories where is_active = true order by sort_order asc`,
        );
      } catch {
        rows = [];
      }
      if (!rows.length) {
        try {
          rows = await db.query(
            `select slug, name, null as icon from categories where is_active = true order by name asc`,
          );
        } catch {
          rows = [];
        }
      }

      const merged = new Map();
      for (const row of rows) {
        merged.set(row.slug, { id: row.slug, label: row.name, icon: row.icon ?? "bag" });
      }
      for (const category of CATEGORY_LIST) {
        if (!merged.has(category.id)) {
          merged.set(category.id, { id: category.id, label: category.label, icon: "bag" });
        }
      }

      return c.json({ categories: [...merged.values()] });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRoutes.post("/admin/products", async (c) => {
  try {
    const auth = await requireAdmin(c);
    if (auth.response) return auth.response;
    const { customer } = auth;

    const body = await c.req.json().catch(() => ({}));
    const { fields, fieldErrors } = readProductBody(body);
    if (Object.keys(fieldErrors).length) {
      return c.json(
        { error: "Please fix the highlighted fields and try again.", fieldErrors },
        400,
      );
    }

    const productId = productIdFor(fields.name);
    const sku = `ADOM-${productId.toUpperCase().replace(/[^A-Z0-9]/g, "-")}`;

    const db = sql(customer.env);
    try {
      const created = await db.transaction(async ({ query }) => {
        // A category added from the form must exist before the product FK is checked
        await query(
          `insert into categories (slug, name) values ($1, $2) on conflict (slug) do nothing`,
          [fields.category, fields.category.replace(/-/g, " ")],
        );
        await query(
          `insert into products
             (id, category_slug, name, seller, location, badge, icon, rating, reviews, express, blurb, specs, status)
           values ($1, $2, $3, $4, $5, $6, $7, 0, 0, $8, $9, $10::jsonb, $11)`,
          [
            productId,
            fields.category,
            fields.name,
            fields.seller,
            fields.location,
            fields.badge,
            fields.icon,
            fields.express,
            fields.blurb,
            JSON.stringify(fields.specs),
            fields.status,
          ],
        );
        const variants = await query(
          `insert into product_variants
             (product_id, sku, name, price, compare_at_price, is_default, is_available)
           values ($1, $2, 'Default', $3, $4, true, true)
           returning id`,
          [productId, sku, fields.price, fields.oldPrice],
        );
        const variant = variants[0];
        if (!variant) throw new Error("Could not create the product variant.");

        await query(
          `insert into inventory (variant_id, quantity) values ($1, $2)
           on conflict (variant_id) do update set quantity = excluded.quantity, updated_at = now()`,
          [variant.id, fields.stock],
        );
        await writeProductMedia({ query }, productId, fields);
        await query(
          `insert into audit_logs (actor_subject, action, entity_type, entity_id, metadata)
           values ($1, $2, $3, $4, $5)`,
          [
            customer.customer.auth_subject,
            "product.created",
            "product",
            productId,
            JSON.stringify({ name: fields.name, status: fields.status }),
          ],
        );

        return { id: productId, name: fields.name, status: fields.status };
      });

      return c.json({ ok: true, product: created }, 201);
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRoutes.patch("/admin/products/:id", async (c) => {
  try {
    const auth = await requireAdmin(c);
    if (auth.response) return auth.response;
    const { customer } = auth;

    const body = await c.req.json().catch(() => ({}));
    const { fields, fieldErrors } = readProductBody(body);
    if (Object.keys(fieldErrors).length) {
      return c.json(
        { error: "Please fix the highlighted fields and try again.", fieldErrors },
        400,
      );
    }

    const productId = c.req.param("id");
    const db = sql(customer.env);
    try {
      const updated = await db.transaction(async ({ query }) => {
        const existingRows = await query(
          `select id from products where id = $1 limit 1`,
          [productId],
        );
        if (!existingRows[0]) return null;

        await query(
          `insert into categories (slug, name) values ($1, $2) on conflict (slug) do nothing`,
          [fields.category, fields.category.replace(/-/g, " ")],
        );
        await query(
          `update products
              set category_slug = $1, name = $2, seller = $3, location = $4,
                  badge = $5, icon = $6, express = $7, blurb = $8, specs = $9::jsonb,
                  status = $10, updated_at = now()
            where id = $11`,
          [
            fields.category,
            fields.name,
            fields.seller,
            fields.location,
            fields.badge,
            fields.icon,
            fields.express,
            fields.blurb,
            JSON.stringify(fields.specs),
            fields.status,
            productId,
          ],
        );

        const variants = await query(
          `select id from product_variants
            where product_id = $1
            order by is_default desc, created_at asc
            limit 1`,
          [productId],
        );
        const variant = variants[0];
        if (variant) {
          await query(
            `update product_variants
                set price = $1, compare_at_price = $2, is_available = true, updated_at = now()
              where id = $3`,
            [fields.price, fields.oldPrice, variant.id],
          );
          await query(
            `insert into inventory (variant_id, quantity) values ($1, $2)
             on conflict (variant_id) do update set quantity = excluded.quantity, updated_at = now()`,
            [variant.id, fields.stock],
          );
        }

        await writeProductMedia({ query }, productId, fields);
        await query(
          `insert into audit_logs (actor_subject, action, entity_type, entity_id, metadata)
           values ($1, $2, $3, $4, $5)`,
          [
            customer.customer.auth_subject,
            "product.updated",
            "product",
            productId,
            JSON.stringify({ status: fields.status, price: fields.price }),
          ],
        );

        return { id: productId, name: fields.name, status: fields.status };
      });

      if (!updated) return c.json({ error: "Product not found." }, 404);
      return c.json({ ok: true, product: updated });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRoutes.delete("/admin/products/:id", async (c) => {
  try {
    const auth = await requireAdmin(c);
    if (auth.response) return auth.response;
    const { customer } = auth;

    const productId = c.req.param("id");
    const db = sql(customer.env);
    try {
      const rows = await db.query(
        `delete from products where id = $1 returning id, name`,
        [productId],
      );
      const removed = rows[0];
      if (!removed) return c.json({ error: "Product not found." }, 404);

      await db.query(
        `insert into audit_logs (actor_subject, action, entity_type, entity_id, metadata)
         values ($1, $2, $3, $4, $5)`,
        [
          customer.customer.auth_subject,
          "product.deleted",
          "product",
          productId,
          JSON.stringify({ name: removed.name }),
        ],
      );

      return c.json({ ok: true });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRoutes.get("/admin/commissions", async (c) => {
  try {
    const auth = await requireAdmin(c);
    if (auth.response) return auth.response;
    const { customer } = auth;

    const db = sql(customer.env);
    try {
      const rows = await db.query(
        `select id, scope, category_slug, rate_bps, is_enabled, updated_by, created_at, updated_at
           from platform_commissions order by scope, category_slug`,
      );
      return c.json({ commissions: rows });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRoutes.post("/admin/commissions", async (c) => {
  try {
    const auth = await requireAdmin(c);
    if (auth.response) return auth.response;
    const { customer } = auth;

    const body = await c.req.json().catch(() => ({}));
    const scope = body.scope === "category" ? "category" : "default";
    const categorySlug = scope === "category" ? String(body.categorySlug ?? "").trim().toLowerCase() : null;
    const rateBps = Math.max(0, Math.floor(Number(body.rateBps) || 0));
    const isEnabled = body.isEnabled !== false;

    if (scope === "category" && !categorySlug) {
      return c.json({ error: "Category slug is required for category commission." }, 400);
    }
    if (rateBps > 50000) return c.json({ error: "Rate cannot exceed 50000 bps (500%)." }, 400);

    const db = sql(customer.env);
    try {
      const rows = await db.query(
        `insert into platform_commissions (scope, category_slug, rate_bps, is_enabled, updated_by)
         values ($1, $2, $3, $4, $5)
         on conflict (scope, category_slug) do update set rate_bps = $3, is_enabled = $4, updated_by = $5, updated_at = now()
         returning id`,
        [scope, categorySlug, rateBps, isEnabled, customer.customer.auth_subject],
      );
      await db.query(
        `insert into audit_logs (actor_subject, action, entity_type, entity_id, metadata) values ($1, $2, $3, $4, $5)`,
        [customer.customer.auth_subject, "commission.upsert", "commission", rows[0].id, JSON.stringify({ scope, categorySlug, rateBps, isEnabled })],
      );
      return c.json({ ok: true, id: rows[0].id }, 201);
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRoutes.patch("/admin/commissions/:id", async (c) => {
  try {
    const auth = await requireAdmin(c);
    if (auth.response) return auth.response;
    const { customer } = auth;

    const body = await c.req.json().catch(() => ({}));
    const id = c.req.param("id");
    const db = sql(customer.env);
    try {
      const updates = [];
      const values = [];
      let idx = 1;
      if (body.rateBps !== undefined) {
        const rateBps = Math.max(0, Math.floor(Number(body.rateBps) || 0));
        if (rateBps > 50000) return c.json({ error: "Rate cannot exceed 50000 bps (500%)." }, 400);
        updates.push(`rate_bps = $${idx++}`);
        values.push(rateBps);
      }
      if (body.isEnabled !== undefined) {
        updates.push(`is_enabled = $${idx++}`);
        values.push(Boolean(body.isEnabled));
      }
      if (!updates.length) return c.json({ error: "No valid fields to update." }, 400);
      updates.push(`updated_by = $${idx++}`);
      updates.push(`updated_at = now()`);
      values.push(customer.customer.auth_subject);
      values.push(id);
      await db.query(`update platform_commissions set ${updates.join(", ")} where id = $${idx}`, values);
      await db.query(
        `insert into audit_logs (actor_subject, action, entity_type, entity_id, metadata) values ($1, $2, $3, $4, $5)`,
        [customer.customer.auth_subject, "commission.updated", "commission", id, JSON.stringify(body)],
      );
      return c.json({ ok: true });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

adminRoutes.delete("/admin/commissions/:id", async (c) => {
  try {
    const auth = await requireAdmin(c);
    if (auth.response) return auth.response;
    const { customer } = auth;

    const id = c.req.param("id");
    const db = sql(customer.env);
    try {
      const rows = await db.query(
        `delete from platform_commissions where id = $1 returning scope, category_slug`,
        [id],
      );
      if (!rows[0]) return c.json({ error: "Commission not found." }, 404);
      if (rows[0].scope === "default" && !rows[0].category_slug) {
        return c.json({ error: "Default commission cannot be deleted." }, 400);
      }
      await db.query(
        `insert into audit_logs (actor_subject, action, entity_type, entity_id, metadata) values ($1, $2, $3, $4, $5)`,
        [customer.customer.auth_subject, "commission.deleted", "commission", id, JSON.stringify(rows[0])],
      );
      return c.json({ ok: true });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

export default adminRoutes;
