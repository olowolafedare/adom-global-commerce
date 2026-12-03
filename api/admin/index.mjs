import { Hono } from "hono";

import { sql } from "../../packages/database/client/index.mjs";
import { errorResponse, requireAdmin } from "../../server/http.mjs";

export const adminRoutes = new Hono();

const ORDER_STATUSES = ["placed", "confirmed", "packed", "shipped", "delivered", "cancelled"];
const PRODUCT_STATUSES = ["active", "draft"];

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
         p.rating, p.reviews, p.created_at,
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
  };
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
