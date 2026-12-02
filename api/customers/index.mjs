import { Hono } from "hono";

import { sql } from "../../packages/database/client/index.mjs";
import { envOf, errorResponse, logApiError, requireCustomer } from "../../server/http.mjs";

export const customerRoutes = new Hono();

const COUNTRY_CODE_PATTERN = /^[A-Z]{2}$/;

async function loadDefaultAddress(db, customerId) {
  const rows = await db.query(
    `select id, recipient, phone, address, city, region, country_code
       from customer_addresses
      where customer_id = $1
      order by is_default desc, updated_at desc
      limit 1`,
    [customerId],
  );
  return rows[0] ?? null;
}

customerRoutes.get("/customers", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);
    
    const role = customer.session.role ?? "customer";
    const db = sql(customer.env);
    
    try {
      const address = await loadDefaultAddress(db, customer.customer.id);
      const countryCode = address?.country_code ?? customer.session.country_code ?? null;
      
      return c.json({
        customer: {
          id: customer.customer.id,
          name: customer.customer.name,
          email: customer.session.email,
          phone: address?.phone || customer.customer.phone || customer.session.phone_number || null,
          recipient: address?.recipient ?? null,
          address: address?.address ?? null,
          city: address?.city ?? null,
          region: address?.region ?? null,
          countryCode,
          role,
        },
        role,
      });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

customerRoutes.patch("/customers/profile", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);
    
    const body = await c.req.json().catch(() => ({}));

    // Extract and validate input fields
    const recipient = String(body.recipient ?? body.name ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const address = String(body.address ?? "").trim();
    const city = String(body.city ?? "").trim();
    const region = String(body.region ?? "").trim() || null;
    const countryCode = String(body.countryCode ?? "").trim().toUpperCase();

    // Validation
    const missing = [];
    if (!recipient) missing.push("recipient");
    if (!phone) missing.push("phone");
    if (!address) missing.push("address");
    if (!city) missing.push("city");
    if (!COUNTRY_CODE_PATTERN.test(countryCode)) missing.push("country");
    if (missing.length) {
      return c.json({ error: `Please provide: ${missing.join(", ")}.` }, 400);
    }
    if (recipient.length > 120 || phone.length > 30 || address.length > 255 || city.length > 120 || (region?.length ?? 0) > 120) {
      return c.json({ error: "One of the fields is too long." }, 400);
    }

    const db = sql(customer.env);
    
    try {
      // Update database in transaction
      await db.transaction(async ({ query }) => {
        // Update customers table with name and phone
        await query(
          `update customers set name = $1, phone = $2, updated_at = now() where id = $3`,
          [recipient, phone, customer.customer.id],
        );
        
        // Check if address exists
        const existing = await loadDefaultAddress({ query }, customer.customer.id);
        
        if (existing) {
          // Update existing address
          await query(
            `update customer_addresses
                set recipient = $1, phone = $2, address = $3, city = $4,
                    region = $5, country_code = $6, updated_at = now()
              where id = $7`,
            [recipient, phone, address, city, region, countryCode, existing.id],
          );
        } else {
          // Insert new address
          await query(
            `insert into customer_addresses
               (customer_id, label, recipient, phone, address, city, region, country_code, is_default)
             values ($1, 'Delivery address', $2, $3, $4, $5, $6, $7, true)`,
            [customer.customer.id, recipient, phone, address, city, region, countryCode],
          );
        }
      });
      
      return c.json({ ok: true });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

customerRoutes.patch("/customers/role", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);
    
    const env = envOf(c);
    const body = await c.req.json();
    const role = body.role === "admin" ? "admin" : "customer";
    const db = sql(customer.env);
    
    try {
      const rows = await db.query(
        `update users set role = $1, updated_at = now() where id = $2
         returning id, email, name, role`,
        [role, customer.session.id],
      );
      const updated = rows[0];
      
      if (role === "admin") {
        try {
          const { storage } = await import("../../packages/storage/r2.mjs");
          await storage.signal(env, "role.updated", { target: "superadmin", role });
        } catch (error) {
          logApiError("customers/role", error);
        }
      }
      
      return c.json({ user: updated, role });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

customerRoutes.post("/customers/privacy/request", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);
    
    const body = await c.req.json().catch(() => ({}));
    const requestType = body.requestType === "delete" ? "delete" : "export";
    const reference = `PRIV-${Date.now().toString(36).toUpperCase()}`;
    const db = sql(customer.env);
    
    try {
      await db.query(
        `insert into privacy_requests (customer_id, request_type, status, reference)
         values ($1, $2, 'received', $3)`,
        [customer.customer.id, requestType, reference],
      );
      
      try {
        const { storage } = await import("../../packages/storage/r2.mjs");
        await storage.signal(envOf(c), "privacy.request", {
          requestType,
          reference,
          requester: customer.customer.name,
        });
      } catch (error) {
        logApiError("customers/privacy", error);
      }
      
      return c.json({ ok: true, reference, requestType });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});