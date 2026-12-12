import { Hono } from "hono";

import { sql } from "../../packages/database/client/index.mjs";
import { errorResponse, requireCustomer } from "../../server/http.mjs";
import {
  canTransitionProduct,
  isProductStatus,
  moderationTargetStatus,
  PRODUCT_STATUSES,
} from "../../server/lib/marketplace/moderation.mjs";
import {
  canTransitionDelivery,
  isDeliveryStatus,
} from "../../server/lib/marketplace/delivery.mjs";
import { notifySafe, userIdForCustomer } from "../../server/lib/marketplace/notifications.mjs";
import { splitLinesBySeller } from "../../server/lib/marketplace/order-split.mjs";
import {
  buildOrderConfirmedEntries,
  buildEntitlementConfirmedEntry,
  LEDGER_ENTRY_TYPES,
  LEDGER_DIRECTIONS,
} from "../../server/lib/marketplace/ledger.mjs";

export const sellerRoutes = new Hono();

function text(value, max = 200) {
  return String(value ?? "").trim().slice(0, max);
}

/**
 * Validate seller registration input server-side. Ownership/identity always
 * come from the authenticated session — never from client-submitted fields.
 */
export function validateSellerRegistration(body = {}) {
  const sellerType = body.sellerType === "business" ? "business" : "individual";
  const fields = {
    sellerType,
    legalName: text(body.legalName, 160),
    storeName: text(body.storeName, 120),
    storeDescription: text(body.storeDescription, 1000) || null,
    contactEmail: text(body.contactEmail, 200) || null,
    contactPhone: text(body.contactPhone, 40) || null,
    businessRegistrationNumber: text(body.businessRegistrationNumber, 80) || null,
    authorizedRepresentative: text(body.authorizedRepresentative, 160) || null,
    addressLine1: text(body.addressLine1, 300) || null,
    city: text(body.city, 120) || null,
    stateRegion: text(body.stateRegion, 120) || null,
    country: text(body.country, 100) || "Nigeria",
    categories: Array.isArray(body.categories)
      ? body.categories.map((c) => text(c, 60)).filter(Boolean).slice(0, 20)
      : [],
    payoutBeneficiaryName: text(body.payoutBeneficiaryName, 160) || null,
    payoutAccountNumber: text(body.payoutAccountNumber, 40) || null,
    payoutBankName: text(body.payoutBankName, 120) || null,
  };

  const fieldErrors = {};
  if (fields.legalName.length < 2) fieldErrors.legalName = "Enter your full legal name (or registered business name).";
  if (fields.storeName.length < 2) fieldErrors.storeName = "Choose a store name.";
  if (!fields.contactEmail && !fields.contactPhone) {
    fieldErrors.contact = "Provide a contact email or phone number.";
  }
  if (fields.sellerType === "business" && !fields.authorizedRepresentative) {
    fieldErrors.authorizedRepresentative = "Business sellers need an authorized representative.";
  }
  if (!body.termsAccepted) fieldErrors.termsAccepted = "You must accept the seller agreement.";

  return { fields, fieldErrors };
}

function sellerMissingTable(error) {
  return /seller_profiles|seller_members/.test(error?.message ?? "") && /does not exist/.test(error?.message ?? "");
}

/**
 * Resolve the authenticated user's seller profile and membership (owner/manager)
 * for authorization on all seller endpoints.
 */
async function requireSellerAuth(c, db, userId) {
  const rows = await db.query(
    `select sp.id as seller_id, sp.store_name, sp.status, sp.payouts_restricted, sm.role
       from seller_profiles sp
       join seller_members sm on sm.seller_id = sp.id
      where sm.user_id = $1 and sm.is_active = true
      order by sp.created_at asc limit 1`,
    [userId],
  );
  const seller = rows[0];
  if (!seller) return null;
  if (seller.status === "suspended") {
    return c.json({ error: "Your seller account is suspended. Contact support." }, 403);
  }
  return seller;
}

sellerRoutes.post("/seller/register", async (c) => {
  try {
    const auth = await requireCustomer(c);
    if (!auth) return c.json({ error: "Sign in before registering as a seller." }, 401);

    const body = await c.req.json().catch(() => ({}));
    const { fields, fieldErrors } = validateSellerRegistration(body);
    if (Object.keys(fieldErrors).length) {
      return c.json({ error: "Please fix the highlighted fields and try again.", fieldErrors }, 400);
    }

    const ownerUserId = auth.session.id;
    const db = sql(auth.env);
    try {
      const seller = await db.transaction(async ({ query }) => {
        const existing = await query(
          `select id from seller_profiles where owner_user_id = $1 limit 1`,
          [ownerUserId],
        );
        if (existing[0]) {
          const err = new Error("SELLER_EXISTS");
          err.existingId = existing[0].id;
          throw err;
        }
        const rows = await query(
          `insert into seller_profiles
             (owner_user_id, seller_type, legal_name, store_name, store_description,
              contact_email, contact_phone, business_registration_number, authorized_representative,
              address_line1, city, state_region, country, status,
              payout_beneficiary_name, payout_account_number, payout_bank_name, terms_accepted_at)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'active',$14,$15,$16, now())
           returning id, store_name, status`,
          [
            ownerUserId,
            fields.sellerType,
            fields.legalName,
            fields.storeName,
            fields.storeDescription,
            fields.contactEmail ?? auth.customer.email ?? null,
            fields.contactPhone,
            fields.businessRegistrationNumber,
            fields.authorizedRepresentative,
            fields.addressLine1,
            fields.city,
            fields.stateRegion,
            fields.country,
            fields.payoutBeneficiaryName,
            fields.payoutAccountNumber,
            fields.payoutBankName,
          ],
        );
        const created = rows[0];
        if (!created) throw new Error("Could not create seller profile.");
        await query(
          `insert into seller_members (seller_id, user_id, role) values ($1, $2, 'owner')`,
          [created.id, ownerUserId],
        );
        await query(
          `insert into audit_logs (actor_subject, action, entity_type, entity_id, metadata) values ($1, $2, $3, $4, $5)`,
          [
            auth.customer.auth_subject,
            "seller.registered",
            "seller",
            created.id,
            JSON.stringify({ sellerType: fields.sellerType, storeName: fields.storeName }),
          ],
        );
        return created;
      });

      return c.json({ ok: true, seller }, 201);
    } catch (error) {
      if (error?.message === "SELLER_EXISTS") {
        return c.json({ error: "You already have a seller account.", sellerId: error.existingId }, 409);
      }
      if (sellerMissingTable(error)) {
        return c.json({ error: "Seller registration is being enabled. Please try again shortly." }, 503);
      }
      throw error;
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

sellerRoutes.get("/seller/me", async (c) => {
  try {
    const auth = await requireCustomer(c);
    if (!auth) return c.json({ error: "Not authenticated." }, 401);
    const db = sql(auth.env);
    try {
      const rows = await db
        .query(
          `select sp.id, sp.seller_type, sp.store_name, sp.status, sp.payouts_restricted, sm.role
             from seller_profiles sp
             join seller_members sm on sm.seller_id = sp.id
            where sm.user_id = $1 and sm.is_active = true
            order by sp.created_at asc limit 1`,
          [auth.session.id],
        )
        .catch((error) => {
          if (sellerMissingTable(error)) return [];
          throw error;
        });
      return c.json({ seller: rows[0] ?? null });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

sellerRoutes.get("/seller/products", async (c) => {
  try {
    const auth = await requireCustomer(c);
    if (!auth) return c.json({ error: "Not authenticated." }, 401);
    const db = sql(auth.env);
    try {
      const seller = await requireSellerAuth(c, db, auth.session.id);
      if (!seller) return c.json({ error: "Seller profile not found." }, 404);
      if (c.res.headers.get("content-type")) return c.res;
      const rows = await db.query(
        `select p.id, p.category_slug, p.name, p.status, p.price, p.old_price, p.image,
                p.stock, p.rating, p.reviews, p.created_at,
                (select count(*) from product_reviews where product_id = p.id) as review_count
           from products p
          where p.seller_id = $1
          order by p.created_at desc`,
        [seller.seller_id],
      );
      return c.json({ products: rows });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

sellerRoutes.post("/seller/products", async (c) => {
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
    if (!imageUrls.length) return c.json({ error: "Upload at least one product photo before publishing." }, 400);
    if (imageUrls.some((url) => !/^https?:\/\//i.test(url))) {
      return c.json({ error: "Product photo links must be valid HTTP or HTTPS URLs." }, 400);
    }
    if (priceType === "negotiable" && minimumOffer != null && (!Number.isFinite(minimumOffer) || minimumOffer <= 0 || minimumOffer > price)) {
      return c.json({ error: "Minimum offer must be positive and no higher than the listed price." }, 400);
    }
    const db = sql(auth.env);
    try {
      const seller = await requireSellerAuth(c, db, auth.session.id);
      if (!seller) return c.json({ error: "Seller profile not found." }, 404);
      if (!c.env.R2) return c.json({ error: "Seller photo storage is not configured yet." }, 503);
      const created = await db.transaction(async ({ query }) => {
        const productId = "seller-" + crypto.randomUUID();
        const categoryLabel = body.categoryLabel || category;
        await query("insert into categories (slug, name) values ($1, $2) on conflict (slug) do nothing", [category, categoryLabel]);
        await query(
          `insert into products (id, category_slug, name, seller, location, badge, icon, blurb, specs, status, seller_subject, seller_id, condition, brand, model, country, buyer_scope, price_type, minimum_offer, delivery_fee, delivery_mode, delivery_time, warranty, return_policy)
           values ($1,$2,$3,$4,$5,'New','bag',$6,$7::jsonb,'pending_review',$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22)`,
          [productId, category, name, seller.store_name, location, description,
            JSON.stringify([body.brand, body.model].filter(Boolean).map(String)),
            auth.customer.auth_subject, seller.seller_id, condition,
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
        return { id: productId, name, category, seller: seller.store_name, location, price, oldPrice: null,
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

sellerRoutes.patch("/seller/products/:id", async (c) => {
  try {
    const auth = await requireCustomer(c);
    if (!auth) return c.json({ error: "Not authenticated." }, 401);
    const body = await c.req.json().catch(() => ({}));
    const productId = c.req.param("id");
    const db = sql(auth.env);
    try {
      const seller = await requireSellerAuth(c, db, auth.session.id);
      if (!seller) return c.json({ error: "Seller profile not found." }, 404);
      const rows = await db.query(
        `select id, status from products where id = $1 and seller_id = $2 limit 1`,
        [productId, seller.seller_id],
      );
      if (!rows[0]) return c.json({ error: "Product not found or you do not own it." }, 404);
      const current = rows[0];
      const updates = [];
      const values = [];
      let idx = 1;
      const allowed = ["name", "category_slug", "description", "location", "price", "quantity", "condition", "brand", "model", "country", "buyer_scope", "price_type", "minimum_offer", "delivery_fee", "delivery_mode", "delivery_time", "warranty", "return_policy"];
      for (const key of allowed) {
        if (Object.prototype.hasOwnProperty.call(body, key)) {
          updates.push(`${key} = $${idx++}`);
          values.push(body[key]);
        }
      }
      // Significant changes to approved/active products re-enter moderation (Part 9.4)
      let newStatus = current.status;
      if (["approved", "active"].includes(current.status) && updates.length > 0) {
        newStatus = "pending_review";
        updates.push(`status = $${idx++}`);
        values.push(newStatus);
        await query(
          `insert into product_moderation_history (product_id, actor_subject, action, from_status, to_status, reason)
           values ($1, $2, 'resubmit', $3, $4, $5)`,
          [productId, auth.customer.auth_subject, current.status, newStatus, "Seller edited an approved product."],
        );
      }
      if (!updates.length) return c.json({ error: "No valid fields to update." }, 400);
      values.push(productId);
      values.push(seller.seller_id);
      await query(
        `update products set ${updates.join(", ")} where id = $${idx++} and seller_id = $${idx}`,
        values,
      );
      return c.json({ ok: true, status: newStatus });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

sellerRoutes.delete("/seller/products/:id", async (c) => {
  try {
    const auth = await requireCustomer(c);
    if (!auth) return c.json({ error: "Not authenticated." }, 401);
    const productId = c.req.param("id");
    const db = sql(auth.env);
    try {
      const seller = await requireSellerAuth(c, db, auth.session.id);
      if (!seller) return c.json({ error: "Seller profile not found." }, 404);
      const rows = await db.query(
        `select id from products where id = $1 and seller_id = $2 limit 1`,
        [productId, seller.seller_id],
      );
      if (!rows[0]) return c.json({ error: "Product not found or you do not own it." }, 404);
      await db.transaction(async ({ query }) => {
        await query(`delete from product_images where product_id = $1`, [productId]);
        await query(`delete from inventory where variant_id in (select id from product_variants where product_id = $1)`, [productId]);
        await query(`delete from product_variants where product_id = $1`, [productId]);
        await query(`delete from products where id = $1`, [productId]);
      });
      return c.json({ ok: true });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

sellerRoutes.get("/seller/orders", async (c) => {
  try {
    const auth = await requireCustomer(c);
    if (!auth) return c.json({ error: "Not authenticated." }, 401);
    const db = sql(auth.env);
    try {
      const seller = await requireSellerAuth(c, db, auth.session.id);
      if (!seller) return c.json({ error: "Seller profile not found." }, 404);
      const status = c.req.query("status");
      const where = ["so.seller_id = $1"];
      const values = [seller.seller_id];
      if (status && isDeliveryStatus(status)) {
        where.push(`so.status = $${values.length + 1}`);
        values.push(status);
      }
      const rows = await db.query(
        `select so.id, so.status, so.subtotal, so.delivery_fee, so.commission_amount, so.entitlement_amount,
                so.courier_name, so.tracking_reference, so.dispatched_at, so.delivered_at, so.customer_confirmed_at,
                o.ref as order_ref, o.created_at as order_created,
                (select jsonb_agg(jsonb_build_object('id', oi.id, 'product_name', oi.product_name, 'quantity', oi.quantity, 'unit_price', oi.unit_price, 'line_total', oi.line_total))
                   from order_items oi where oi.order_id = o.id) as items
           from seller_orders so
           join orders o on o.id = so.order_id
           where ${where.join(" and ")}
           order by o.created_at desc`,
        values,
      );
      return c.json({ orders: rows });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

sellerRoutes.get("/seller/orders/:id", async (c) => {
  try {
    const auth = await requireCustomer(c);
    if (!auth) return c.json({ error: "Not authenticated." }, 401);
    const orderId = c.req.param("id");
    const db = sql(auth.env);
    try {
      const seller = await requireSellerAuth(c, db, auth.session.id);
      if (!seller) return c.json({ error: "Seller profile not found." }, 404);
      const rows = await db.query(
        `select so.*, o.ref as order_ref, o.address, o.city, o.phone, o.subtotal as parent_subtotal, o.delivery_fee as parent_delivery_fee, o.total as parent_total, o.currency,
                (select jsonb_agg(jsonb_build_object('id', oi.id, 'product_name', oi.product_name, 'quantity', oi.quantity, 'unit_price', oi.unit_price, 'line_total', oi.line_total))
                   from order_items oi where oi.order_id = o.id) as items
           from seller_orders so
           join orders o on o.id = so.order_id
           where so.id = $1 and so.seller_id = $2 limit 1`,
        [orderId, seller.seller_id],
      );
      if (!rows[0]) return c.json({ error: "Order not found." }, 404);
      return c.json({ order: rows[0] });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

sellerRoutes.patch("/seller/orders/:id/delivery", async (c) => {
  try {
    const auth = await requireCustomer(c);
    if (!auth) return c.json({ error: "Not authenticated." }, 401);
    const orderId = c.req.param("id");
    const body = await c.req.json().catch(() => ({}));
    const action = body.action;
    const courierName = body.courierName ? String(body.courierName).slice(0, 120) : null;
    const trackingReference = body.trackingReference ? String(body.trackingReference).slice(0, 120) : null;
    const db = sql(auth.env);
    try {
      const seller = await requireSellerAuth(c, db, auth.session.id);
      if (!seller) return c.json({ error: "Seller profile not found." }, 404);
      const rows = await db.query(
        `select so.id, so.status from seller_orders so where so.id = $1 and so.seller_id = $2 limit 1`,
        [orderId, seller.seller_id],
      );
      if (!rows[0]) return c.json({ error: "Order not found." }, 404);
      const current = rows[0];
      let newStatus;
      const updates = [];
      const values = [];
      let idx = 1;
      switch (action) {
        case "process": newStatus = "processing"; break;
        case "ready": newStatus = "ready_for_dispatch"; break;
        case "dispatch":
          if (!canTransitionDelivery(current.status, "dispatched")) {
            return c.json({ error: `Cannot dispatch from ${current.status}.` }, 409);
          }
          newStatus = "dispatched";
          if (courierName) { updates.push(`courier_name = $${idx++}`); values.push(courierName); }
          if (trackingReference) { updates.push(`tracking_reference = $${idx++}`); values.push(trackingReference); }
          updates.push(`dispatched_at = now()`);
          break;
        case "in_transit":
          if (!canTransitionDelivery(current.status, "in_transit")) {
            return c.json({ error: `Cannot mark in_transit from ${current.status}.` }, 409);
          }
          newStatus = "in_transit";
          break;
        case "delivered":
          if (!canTransitionDelivery(current.status, "delivered")) {
            return c.json({ error: `Cannot mark delivered from ${current.status}.` }, 409);
          }
          newStatus = "delivered";
          updates.push(`delivered_at = now()`);
          break;
        case "cancel":
          if (!canTransitionDelivery(current.status, "cancelled")) {
            return c.json({ error: `Cannot cancel from ${current.status}.` }, 409);
          }
          newStatus = "cancelled";
          break;
        default:
          return c.json({ error: "Invalid delivery action." }, 400);
      }
      updates.push(`status = $${idx++}`);
      updates.push(`updated_at = now()`);
      values.push(newStatus);
      values.push(orderId);
      values.push(seller.seller_id);
      await db.query(
        `update seller_orders set ${updates.join(", ")} where id = $${idx++} and seller_id = $${idx}`,
        values,
      );
      if (newStatus === "delivered") {
        await notifySafe(db.query.bind(db), {
          type: "order.delivered",
          title: "Order marked as delivered",
          body: `Seller marked order ${rows[0].id} as delivered.`,
          userId: await userIdForCustomer(db.query.bind(db), (await db.query(`select customer_id from orders where id = (select order_id from seller_orders where id = $1)`, [orderId]))[0]?.customer_id),
          sellerId: seller.seller_id,
          metadata: { sellerOrderId: orderId },
        });
      }
      return c.json({ ok: true, status: newStatus });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

sellerRoutes.get("/seller/earnings", async (c) => {
  try {
    const auth = await requireCustomer(c);
    if (!auth) return c.json({ error: "Not authenticated." }, 401);
    const db = sql(auth.env);
    try {
      const seller = await requireSellerAuth(c, db, auth.session.id);
      if (!seller) return c.json({ error: "Seller profile not found." }, 404);
      const [totals, pending, available, recent] = await Promise.all([
        db.query(`select coalesce(sum(entitlement_amount),0)::numeric(12,2) as total_gross,
                         coalesce(sum(commission_amount),0)::numeric(12,2) as total_commission,
                         coalesce(sum(case when so.customer_confirmed_at is not null then entitlement_amount else 0 end),0)::numeric(12,2) as delivered_earnings
                  from seller_orders so where so.seller_id = $1`, [seller.seller_id]),
        db.query(`select coalesce(sum(entitlement_amount),0)::numeric(12,2) as amount
                  from seller_orders so
                  where so.seller_id = $1 and so.customer_confirmed_at is null and so.status not in ('cancelled','returned')`, [seller.seller_id]),
        db.query(`select coalesce(sum(entitlement_amount),0)::numeric(12,2) as amount
                  from seller_orders so
                  where so.seller_id = $1 and so.customer_confirmed_at is not null and so.status not in ('cancelled','returned')`, [seller.seller_id]),
        db.query(`select id, amount, currency, status, requested_at, processed_at
                  from seller_payouts where seller_id = $1 order by created_at desc limit 10`, [seller.seller_id]),
      ]);
      return c.json({
        earnings: {
          totalGross: totals[0]?.total_gross ?? "0.00",
          totalCommission: totals[0]?.total_commission ?? "0.00",
          deliveredEarnings: totals[0]?.delivered_earnings ?? "0.00",
          pending: pending[0]?.amount ?? "0.00",
          available: available[0]?.amount ?? "0.00",
          recentPayouts: recent,
        },
      });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

sellerRoutes.post("/seller/payouts/request", async (c) => {
  try {
    const auth = await requireCustomer(c);
    if (!auth) return c.json({ error: "Not authenticated." }, 401);
    const db = sql(auth.env);
    try {
      const seller = await requireSellerAuth(c, db, auth.session.id);
      if (!seller) return c.json({ error: "Seller profile not found." }, 404);
      if (seller.payouts_restricted) return c.json({ error: "Payouts are restricted on this account." }, 403);
      const available = await db.query(
        `select coalesce(sum(entitlement_amount),0)::numeric(12,2) as amount
         from seller_orders so
         where so.seller_id = $1 and so.customer_confirmed_at is not null and so.status not in ('cancelled','returned')
           and not exists (select 1 from seller_payouts sp where sp.seller_id = so.seller_id and sp.status in ('requested','approved','processed') and sp.amount = so.entitlement_amount)`,
        [seller.seller_id],
      );
      const amount = available[0]?.amount ?? "0.00";
      if (Number(amount) <= 0) return c.json({ error: "No available earnings to request." }, 400);
      const rows = await db.query(
        `insert into seller_payouts (seller_id, amount, currency, status, requested_by)
         values ($1, $2, 'NGN', 'requested', $3) returning id`,
        [seller.seller_id, amount, auth.customer.auth_subject],
      );
      await notifySafe(db.query.bind(db), {
        type: "payout.requested",
        title: "Payout requested",
        body: `Payout of ₦${amount} requested for seller ${seller.store_name}.`,
        userId: null,
        sellerId: seller.seller_id,
        metadata: { payoutId: rows[0].id, amount },
      });
      return c.json({ ok: true, payoutId: rows[0].id, amount }, 201);
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

sellerRoutes.get("/seller/payouts", async (c) => {
  try {
    const auth = await requireCustomer(c);
    if (!auth) return c.json({ error: "Not authenticated." }, 401);
    const db = sql(auth.env);
    try {
      const seller = await requireSellerAuth(c, db, auth.session.id);
      if (!seller) return c.json({ error: "Seller profile not found." }, 404);
      const rows = await db.query(
        `select sp.*, jsonb_agg(pe.*) filter (where pe.id is not null) as events
           from seller_payouts sp
           left join payout_events pe on pe.payout_id = sp.id
          where sp.seller_id = $1
          group by sp.id
          order by sp.created_at desc`,
        [seller.seller_id],
      );
      return c.json({ payouts: rows });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

sellerRoutes.get("/seller/store", async (c) => {
  try {
    const auth = await requireCustomer(c);
    if (!auth) return c.json({ error: "Not authenticated." }, 401);
    const db = sql(auth.env);
    try {
      const seller = await requireSellerAuth(c, db, auth.session.id);
      if (!seller) return c.json({ error: "Seller profile not found." }, 404);
      const rows = await db.query(
        `select id, store_name, store_description, contact_email, contact_phone, address_line1, city, state_region, country, status
           from seller_profiles where id = $1`, [seller.seller_id],
      );
      return c.json({ store: rows[0] });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

sellerRoutes.patch("/seller/store", async (c) => {
  try {
    const auth = await requireCustomer(c);
    if (!auth) return c.json({ error: "Not authenticated." }, 401);
    const body = await c.req.json().catch(() => ({}));
    const db = sql(auth.env);
    try {
      const seller = await requireSellerAuth(c, db, auth.session.id);
      if (!seller) return c.json({ error: "Seller profile not found." }, 404);
      const allowed = ["store_name", "store_description", "contact_email", "contact_phone", "address_line1", "city", "state_region", "country"];
      const updates = [];
      const values = [];
      let idx = 1;
      for (const key of allowed) {
        if (Object.prototype.hasOwnProperty.call(body, key)) {
          updates.push(`${key} = $${idx++}`);
          values.push(String(body[key]).slice(0, 500));
        }
      }
      if (!updates.length) return c.json({ error: "No valid fields to update." }, 400);
      values.push(seller.seller_id);
      await db.query(
        `update seller_profiles set ${updates.join(", ")}, updated_at = now() where id = $${idx}`,
        values,
      );
      return c.json({ ok: true });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

sellerRoutes.post("/seller/documents", async (c) => {
  try {
    const auth = await requireCustomer(c);
    if (!auth) return c.json({ error: "Not authenticated." }, 401);
    const form = await c.req.formData();
    const file = form.get("file");
    const kind = String(form.get("kind") ?? "").trim().toLowerCase();
    if (!(file instanceof File)) return c.json({ error: "Choose a document file." }, 400);
    if (!["business_registration", "id", "tax", "other"].includes(kind)) return c.json({ error: "Invalid document kind." }, 400);
    if (file.size > 20 * 1024 * 1024) return c.json({ error: "Document must be 20 MB or smaller." }, 413);
    const allowedTypes = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);
    if (!allowedTypes.has(file.type)) return c.json({ error: "Only PDF, JPEG, PNG or WebP files are allowed." }, 400);
    if (!c.env.PRIVATE_DOCUMENTS) return c.json({ error: "Private document storage is not configured." }, 503);
    const db = sql(auth.env);
    try {
      const seller = await requireSellerAuth(c, db, auth.session.id);
      if (!seller) return c.json({ error: "Seller profile not found." }, 404);
      const extension = file.type.split("/")[1];
      const key = `seller-documents/${seller.seller_id}/${crypto.randomUUID()}.${extension}`;
      await c.env.PRIVATE_DOCUMENTS.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
      await db.query(
        `insert into seller_documents (seller_id, uploaded_by, kind, storage_key, content_type, size_bytes)
         values ($1, $2, $3, $4, $5, $6)`,
        [seller.seller_id, auth.session.id, kind, key, file.type, file.size],
      );
      return c.json({ ok: true, key });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

sellerRoutes.get("/seller/documents", async (c) => {
  try {
    const auth = await requireCustomer(c);
    if (!auth) return c.json({ error: "Not authenticated." }, 401);
    const db = sql(auth.env);
    try {
      const seller = await requireSellerAuth(c, db, auth.session.id);
      if (!seller) return c.json({ error: "Seller profile not found." }, 404);
      const rows = await db.query(
        `select id, kind, content_type, size_bytes, status, created_at
           from seller_documents where seller_id = $1 order by created_at desc`,
        [seller.seller_id],
      );
      return c.json({ documents: rows });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

export default sellerRoutes;
