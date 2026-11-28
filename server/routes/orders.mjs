import { Hono } from "hono";

import { sql } from "../../packages/database/client/index.mjs";
import { errorResponse, requireCustomer } from "../http.mjs";

export const orderRoutes = new Hono();

orderRoutes.get("/cart", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);
    const rows = await sql`
      select p.id, p.name, p.seller, p.location, p.price_kobo, p.image_path, p.category_slug, v.id as variant_id, v.size, v.color, v.price_kobo as variant_price_kobo, ci.quantity
      from cart_items ci
      join carts ca on ca.id = ci.cart_id
      join products p on p.id = ci.product_id
      left join product_variants v on v.id = ci.variant_id
      where ca.customer_id = ${customer.customer.id}
      order by ci.created_at asc
    `;
    return c.json({
      items: rows.map((row) => ({
        productId: row.id,
        variantId: row.variant_id,
        name: row.name,
        seller: row.seller,
        location: row.location,
        priceKobo: row.variant_price_kobo ?? row.price_kobo,
        imagePath: row.image_path,
        categorySlug: row.category_slug,
        size: row.size,
        color: row.color,
        quantity: row.quantity,
      })),
    });
  } catch (error) {
    return errorResponse(c, error);
  }
});

orderRoutes.put("/cart", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);
    const body = await c.req.json();
    if (!Array.isArray(body.items)) return c.json({ error: "Invalid cart." }, 400);
    await sql`delete from cart_items where cart_id in (select id from carts where customer_id = ${customer.customer.id})`;
    for (const item of body.items) {
      await sql`
        insert into cart_items (cart_id, product_id, variant_id, quantity)
        select id, ${item.productId}, ${item.variantId ?? null}, ${item.quantity}
        from carts where customer_id = ${customer.customer.id}
      `;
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
    const rows = await sql`
      select id, recipient_name, phone_number, line1, line2, city, state, country_code, is_default
      from customer_addresses where customer_id = ${customer.customer.id}
      order by is_default desc, updated_at desc
    `;
    return c.json({ addresses: rows });
  } catch (error) {
    return errorResponse(c, error);
  }
});

orderRoutes.post("/addresses", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);
    const body = await c.req.json();
    if (!body.recipientName?.trim() || !body.line1?.trim() || !body.city?.trim()) {
      return c.json({ error: "Recipient, street and city are required." }, 400);
    }
    if (body.isDefault) {
      await sql`update customer_addresses set is_default = false where customer_id = ${customer.customer.id}`;
    }
    const [address] = await sql`
      insert into customer_addresses (customer_id, recipient_name, phone_number, line1, line2, city, state, country_code, is_default)
      values (${customer.customer.id}, ${body.recipientName}, ${body.phoneNumber ?? null}, ${body.line1}, ${body.line2 ?? null}, ${body.city}, ${body.state ?? null}, ${body.countryCode ?? "NG"}, ${Boolean(body.isDefault)})
      returning id, recipient_name, phone_number, line1, line2, city, state, country_code, is_default
    `;
    return c.json({ address }, 201);
  } catch (error) {
    return errorResponse(c, error);
  }
});

orderRoutes.delete("/addresses/:id", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);
    await sql`delete from customer_addresses where id = ${c.req.param("id")} and customer_id = ${customer.customer.id}`;
    return c.json({ ok: true });
  } catch (error) {
    return errorResponse(c, error);
  }
});

orderRoutes.get("/orders", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);
    const rows = await sql`
      select id, reference, status, total, placed_at, address_line1, address_city, address_state
      from orders where customer_id = ${customer.customer.id}
      order by placed_at desc
    `;
    return c.json({
      orders: rows.map((row) => ({
        id: row.id,
        reference: row.reference,
        stage: row.status,
        total: Number(row.total) / 100,
        placedAt: row.placed_at,
        delivery: { line1: row.address_line1, city: row.address_city, state: row.address_state },
      })),
    });
  } catch (error) {
    return errorResponse(c, error);
  }
});

orderRoutes.post("/orders", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);
    const body = await c.req.json();
    if (!body.items?.length) return c.json({ error: "Your pack is empty." }, 400);
    if (!body.address?.line1?.trim() || !body.address?.city?.trim()) {
      return c.json({ error: "A delivery address is required." }, 400);
    }
    const items = body.items;
    const subtotalKobo = items.reduce(
      (sum, item) => sum + Number(item.priceKobo ?? 0) * item.quantity,
      0,
    );
    const deliveryFeeKobo = subtotalKobo >= 15000000 ? 0 : 350000;
    const reference = `ADM-${Date.now().toString(36).toUpperCase()}`;
    const [order] = await sql`
      insert into orders (reference, customer_id, status, subtotal, delivery_fee, total, address_line1, address_city, address_state, placed_at)
      values (${reference}, ${customer.customer.id}, 'placed', ${subtotalKobo / 100}, ${deliveryFeeKobo / 100}, ${(subtotalKobo + deliveryFeeKobo) / 100}, ${body.address.line1}, ${body.address.city}, ${body.address.state ?? null}, now())
      returning id, reference, status, total, placed_at
    `;
    for (const item of items) {
      await sql`
        insert into order_items (order_id, product_id, variant_id, name, sku, unit_price, quantity, line_total)
        values (${order.id}, ${item.productId}, ${item.variantId ?? null}, ${item.name}, ${item.variantId ?? item.productId}, ${(Number(item.priceKobo ?? 0) / 100)}, ${item.quantity}, ${(Number(item.priceKobo ?? 0) * item.quantity) / 100})
      `;
    }
    return c.json({
      order: {
        id: order.id,
        ref: order.reference,
        stage: order.status,
        total: Number(order.total),
        placedAt: order.placed_at,
        items: items.map((item) => ({
          id: item.variantId ?? item.productId,
          name: item.name,
          qty: item.quantity,
          lineTotal: Number(item.priceKobo ?? 0) * item.quantity / 100,
        })),
      },
    }, 201);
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
    return c.json({
      order: {
        id: reference,
        ref: reference,
        stage: "placed",
        total: body.items.reduce((sum, item) => sum + Number(item.priceKobo ?? 0) * item.quantity, 0) / 100,
        items: body.items.map((item) => ({
          id: item.variantId ?? item.productId,
          name: item.name,
          qty: item.quantity,
          lineTotal: Number(item.priceKobo ?? 0) * item.quantity / 100,
        })),
      },
    }, 201);
  } catch (error) {
    return errorResponse(c, error);
  }
});