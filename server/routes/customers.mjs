import { Hono } from "hono";

import { sql } from "../../packages/database/client/index.mjs";
import {
  envOf,
  errorResponse,
  logApiError,
  requireCustomer,
} from "../http.mjs";

export const customerRoutes = new Hono();

customerRoutes.get("/customers", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);
    return c.json({ customer: {
      id: customer.customer.id,
      name: customer.customer.name,
      email: customer.session.email,
      phone: customer.session.phone_number,
      country: customer.session.country_code,
      role: customer.session.role ?? "customer",
    }, role: customer.session.role ?? "customer" });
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
    const [updated] = await sql`
      update users set role = ${role}, updated_at = now()
      where id = ${customer.session.id}
      returning id, email, name, role
    `;
    if (role === "admin") {
      try {
        const { storage } = await import("../storage/r2.mjs");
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
    await sql`
      insert into privacy_requests (customer_id, request_type, status, reference)
      values (${customer.customer.id}, ${requestType}, 'received', ${reference})
    `;
    try {
      const { storage } = await import("../storage/r2.mjs");
      await storage.signal(envOf(c), "privacy.request", {
        requestType,
        reference,
        requester: customer.customer.name,
      }, { version: 1 });
    } catch (error) {
      logApiError("customers/privacy", error);
    }
    return c.json({ ok: true, reference, requestType });
  } catch (error) {
    return errorResponse(c, error);
  }
});