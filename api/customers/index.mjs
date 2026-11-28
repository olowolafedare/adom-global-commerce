import { Hono } from "hono";

import { sql } from "../../packages/database/client/index.mjs";
import { envOf, errorResponse, logApiError, requireCustomer } from "../../server/http.mjs";

export const customerRoutes = new Hono();

customerRoutes.get("/customers", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);
    const role = customer.session.role ?? "customer";
    return c.json({
      customer: {
        id: customer.customer.id,
        name: customer.customer.name,
        email: customer.session.email,
        phone: customer.session.phone_number,
        country: customer.session.country_code,
        role,
      },
      role,
    });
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
    let updated;
    try {
      const rows = await db.query(
        `update users set role = $1, updated_at = now() where id = $2
         returning id, email, name, role`,
        [role, customer.session.id],
      );
      updated = rows[0];
    } finally {
      await db.close();
    }
    if (role === "admin") {
      try {
        const { storage } = await import("../../packages/storage/r2.mjs");
        await storage.signal(env, "role.updated", { target: "superadmin", role });
      } catch (error) {
        logApiError("customers/role", error);
      }
    }
    return c.json({ user: updated, role });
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
    } finally {
      await db.close();
    }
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
  } catch (error) {
    return errorResponse(c, error);
  }
});