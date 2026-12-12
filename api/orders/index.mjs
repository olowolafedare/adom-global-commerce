import { Hono } from "hono";

import { catalogue, sql } from "../../packages/database/client/index.mjs";
import { errorResponse, requireCustomer } from "../../server/http.mjs";
import { splitLinesBySeller } from "../../server/lib/marketplace/order-split.mjs";
import { resolveCommissionRate } from "../../server/lib/marketplace/commissions.mjs";
import {
  buildOrderConfirmedEntries,
  LEDGER_ENTRY_TYPES,
  LEDGER_DIRECTIONS,
} from "../../server/lib/marketplace/ledger.mjs";

export const orderRoutes = new Hono();

const MAX_LINE_QUANTITY = 20;

async function defaultVariantFor(db, productId) {
  const rows = await db.query(
    `select id from product_variants
     where product_id = $1 and is_available = true
     order by is_default desc, created_at asc
     limit 1`,
    [productId],
  );
  return rows[0] ?? null;
}

orderRoutes.get("/cart", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);
    const db = sql(customer.env);
    try {
      const rows = await db.query(
        `select p.id, p.name, p.seller, p.location, p.badge, p.icon, p.category_slug,
                v.id as variant_id, v.name as variant_name, v.price, v.compare_at_price,
                ci.quantity
         from cart_items ci
         join carts ca on ca.id = ci.cart_id
         join product_variants v on v.id = ci.variant_id
         join products p on p.id = v.product_id
         where ca.customer_id = $1
         order by ci.updated_at asc`,
        [customer.customer.id],
      );
      return c.json({
        items: rows.map((row) => ({
          id: row.id,
          productId: row.id,
          variantId: row.variant_id,
          qty: row.quantity,
          quantity: row.quantity,
          name: row.name,
          seller: row.seller,
          location: row.location,
          badge: row.badge,
          icon: row.icon,
          categorySlug: row.category_slug,
          variantName: row.variant_name,
          price: Number(row.price),
          priceKobo: Math.round(Number(row.price) * 100),
          compareAtPrice:
            row.compare_at_price === null ? null : Number(row.compare_at_price),
          imagePath: null,
          size: null,
          color: null,
        })),
      });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

orderRoutes.put("/cart", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);
    const body = await c.req.json().catch(() => ({}));
    if (!Array.isArray(body.items)) return c.json({ error: "Invalid cart." }, 400);
    const db = sql(customer.env);
    try {
      // One transaction: a failed line must not leave the cart emptied
      await db.transaction(async ({ query }) => {
        await query(
          `insert into carts (customer_id) values ($1) on conflict (customer_id) do nothing`,
          [customer.customer.id],
        );
        const carts = await query(
          `select id from carts where customer_id = $1 limit 1`,
          [customer.customer.id],
        );
        const cartId = carts[0]?.id;
        if (!cartId) throw new Error("Could not save your cart.");
        await query(`delete from cart_items where cart_id = $1`, [cartId]);
        for (const item of body.items) {
          const productId = item.productId ?? item.id;
          const quantity = Number(item.quantity ?? item.qty);
          if (!productId || !Number.isInteger(quantity) || quantity <= 0) continue;
          const variant = await defaultVariantFor({ query }, productId);
          if (!variant) continue;
          await query(
            `insert into cart_items (cart_id, variant_id, quantity)
             values ($1, $2, $3)
             on conflict (cart_id, variant_id) do update
               set quantity = excluded.quantity, updated_at = now()`,
            [cartId, variant.id, Math.min(MAX_LINE_QUANTITY, quantity)],
          );
        }
      });
    } finally {
      await db.close();
    }
    return c.json({ ok: true });
  } catch (error) {
    return errorResponse(c, error);
  }
});

orderRoutes.get("/addresses", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);
    const db = sql(customer.env);
    try {
      const rows = await db.query(
        `select id, label, recipient, phone, address, city, region, country_code, is_default
         from customer_addresses where customer_id = $1
         order by is_default desc, updated_at desc`,
        [customer.customer.id],
      );
      return c.json({ addresses: rows });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

orderRoutes.post("/addresses", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);
    const body = await c.req.json().catch(() => ({}));

    const address = String(body.address ?? body.line1 ?? "").trim();
    const city = String(body.city ?? "").trim();
    if (!address || !city) {
      return c.json({ error: "Street address and city are required." }, 400);
    }

    const label = String(body.label ?? "Delivery address").trim() || "Delivery address";
    const recipient =
      String(body.recipient ?? body.recipientName ?? "").trim() || null;
    const phone = String(body.phone ?? body.phoneNumber ?? "").trim() || null;
    const region =
      String(body.region ?? body.state ?? body.line2 ?? "").trim() || null;
    const countryCode = String(body.countryCode ?? "NG").trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(countryCode)) {
      return c.json({ error: "Choose a valid country." }, 400);
    }

    const db = sql(customer.env);
    try {
      if (body.isDefault) {
        await db.query(
          `update customer_addresses set is_default = false where customer_id = $1`,
          [customer.customer.id],
        );
      }
      const rows = await db.query(
        `insert into customer_addresses (customer_id, label, recipient, phone, address, city, region, country_code, is_default)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         returning id, label, recipient, phone, address, city, region, country_code, is_default`,
        [
          customer.customer.id,
          label,
          recipient,
          phone,
          address,
          city,
          region,
          countryCode,
          Boolean(body.isDefault),
        ],
      );
      return c.json({ address: rows[0] }, 201);
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

orderRoutes.delete("/addresses/:id", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);
    const db = sql(customer.env);
    try {
      await db.query(`delete from customer_addresses where id = $1 and customer_id = $2`, [
        c.req.param("id"),
        customer.customer.id,
      ]);
    } finally {
      await db.close();
    }
    return c.json({ ok: true });
  } catch (error) {
    return errorResponse(c, error);
  }
});

orderRoutes.get("/orders", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);
    const db = sql(customer.env);
    try {
      const rows = await db.query(
        `select id, ref, status, total, created_at, address, city
         from orders where customer_id = $1 order by created_at desc`,
        [customer.customer.id],
      );
      return c.json({
        orders: rows.map((row) => ({
          id: row.id,
          reference: row.ref,
          stage: row.status,
          total: Number(row.total),
          placedAt: row.created_at,
          delivery: { line1: row.address, city: row.city, state: null },
        })),
      });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

orderRoutes.post("/orders", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);
    const body = await c.req.json().catch(() => ({}));
    const requested = Array.isArray(body.items) ? body.items : [];
    if (!requested.length) return c.json({ error: "Your pack is empty." }, 400);

    const addressBody = body.address;
    const address =
      typeof addressBody === "string"
        ? addressBody.trim()
        : String(addressBody?.line1 ?? "").trim();
    const city = String(body.city ?? addressBody?.city ?? "").trim();
    const phone = String(body.phone ?? addressBody?.phone ?? "").trim() || null;
    if (!address || !city) {
      return c.json({ error: "A delivery address is required." }, 400);
    }

    const db = sql(customer.env);
    try {
      const lines = [];
      for (const item of requested) {
        const productId = item.productId ?? item.id;
        const quantity = Number(item.quantity ?? item.qty);
        if (!productId || !Number.isInteger(quantity) || quantity <= 0) continue;
        if (quantity > MAX_LINE_QUANTITY) {
          return c.json(
            { error: `You can order at most ${MAX_LINE_QUANTITY} of one item.` },
            400,
          );
        }
        const variants = await db.query(
          `select v.id as variant_id, v.sku, v.price, v.name as variant_name,
                  p.name as product_name, p.seller, p.seller_subject,
                  p.delivery_fee, p.delivery_mode
           from product_variants v
           join products p on p.id = v.product_id
           where v.product_id = $1 and v.is_available = true and p.status in ('active', 'approved')
           order by v.is_default desc, v.created_at asc
           limit 1`,
          [productId],
        );
        const variant = variants[0];
        if (!variant) {
          return c.json({ error: "One of the items is no longer available." }, 400);
        }
        const unitPrice = Number(variant.price);
        if (!Number.isFinite(unitPrice) || unitPrice < 0) {
          return c.json({ error: "One of the items has an invalid price." }, 400);
        }
        lines.push({
          productId,
          variantId: variant.variant_id,
          sku: variant.sku,
          productName: variant.product_name,
          quantity,
          unitPrice,
          lineTotal: unitPrice * quantity,
          sellerKey: variant.seller_subject || variant.seller || productId,
          sellerDeliveryFee: variant.delivery_fee == null ? null : Number(variant.delivery_fee),
          deliveryMode: variant.delivery_mode || "delivery",
        });
      }
      if (!lines.length) return c.json({ error: "Your pack is empty." }, 400);

      const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
      const fallbackDeliveryFee = subtotal >= catalogue.freeDeliveryFrom ? 0 : catalogue.deliveryFee;
      const deliveryBySeller = new Map();
      for (const line of lines) {
        const fee = line.deliveryMode === "pickup" ? 0 : line.sellerDeliveryFee ?? fallbackDeliveryFee;
        deliveryBySeller.set(line.sellerKey, Math.max(deliveryBySeller.get(line.sellerKey) ?? 0, fee));
      }
      const deliveryFee = [...deliveryBySeller.values()].reduce((sum, fee) => sum + fee, 0);
      const total = subtotal + deliveryFee;
      const reference = `ADM-${Date.now().toString(36).toUpperCase()}`;

      let order;
      try {
        order = await db.transaction(async ({ query }) => {
          const orderRows = await query(
            `insert into orders (ref, customer_id, address, city, phone, subtotal, delivery_fee, total, currency, status)
             values ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'placed')
             returning id, ref, status, subtotal, delivery_fee, total, currency, created_at`,
            [
              reference,
              customer.customer.id,
              address,
              city,
              phone,
              subtotal,
              deliveryFee,
              total,
              catalogue.currency ?? "NGN",
            ],
          );
          const created = orderRows[0];
          for (const line of lines) {
            await query(
              `insert into order_items (order_id, product_id, variant_id, sku, product_name, image_url, quantity, unit_price, line_total)
               values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
              [
                created.id,
                line.productId,
                line.variantId,
                line.sku,
                line.productName,
                null,
                line.quantity,
                line.unitPrice,
                line.lineTotal,
              ],
            );
            // Atomic inventory decrement: never oversell. Rolling back the whole
            // transaction (including the order) when stock is insufficient.
            const decremented = await query(
              `update inventory set quantity = quantity - $2, updated_at = now()
                where variant_id = $1 and quantity >= $2
                returning variant_id`,
              [line.variantId, line.quantity],
            );
            if (!decremented[0]) {
              throw new Error("INSUFFICIENT_STOCK");
            }
            await query(
              `insert into inventory_movements (variant_id, quantity_change, reason, reference)
               values ($1, $2, 'order', $3)`,
              [line.variantId, -line.quantity, created.ref],
            );
          }
          return created;
        });
      } catch (error) {
        if (error?.message === "INSUFFICIENT_STOCK") {
          return c.json({ error: "One of the items no longer has enough stock." }, 400);
        }
        throw error;
      }

      return c.json(
        {
          order: {
            id: order.id,
            ref: order.ref,
            items: lines.map((line) => ({
              id: line.productId,
              name: line.productName,
              image: null,
              qty: line.quantity,
              price: line.unitPrice,
              lineTotal: line.lineTotal,
            })),
            subtotal: Number(order.subtotal),
            deliveryFee: Number(order.delivery_fee),
            total: Number(order.total),
            currency: order.currency,
            status: order.status,
            createdAt: order.created_at,
          },
        },
        201,
      );
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

orderRoutes.post("/guest-checkout", async (c) => {
  try {
    const body = await c.req.json();
    if (!body.items?.length) return c.json({ error: "Your pack is empty." }, 400);
    if (!body.address?.line1?.trim() || !body.address?.city?.trim()) {
      return c.json({ error: "A delivery address is required." }, 400);
    }
    const reference = `ADM-${Date.now().toString(36).toUpperCase()}`;
    return c.json(
      {
        order: {
          id: reference,
          ref: reference,
          stage: "placed",
          total:
            body.items.reduce((sum, item) => sum + Number(item.priceKobo ?? 0) * item.quantity, 0) / 100,
          items: body.items.map((item) => ({
            id: item.variantId ?? item.productId,
            name: item.name,
            qty: item.quantity,
            lineTotal: (Number(item.priceKobo ?? 0) * item.quantity) / 100,
          })),
        },
      },
      201,
    );
  } catch (error) {
    return errorResponse(c, error);
  }
});
