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

async function profileFor(db, customer) {
  const rows = await db.query(
    `select id, name, phone from customers where id = $1 limit 1`,
    [customer.customer.id],
  );
  const current = rows[0] ?? customer.customer;
  const address = await loadDefaultAddress(db, customer.customer.id);
  const role = customer.session.role ?? "customer";
  return {
    id: current.id,
    name: current.name,
    email: customer.session.email,
    phone: address?.phone || current.phone || customer.session.phone_number || null,
    recipient: address?.recipient ?? null,
    address: address?.address ?? null,
    city: address?.city ?? null,
    region: address?.region ?? null,
    countryCode: address?.country_code ?? customer.session.country_code ?? null,
    role,
  };
}

customerRoutes.get("/customers", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);

    const db = sql(customer.env);
    try {
      const profile = await profileFor(db, customer);
      return c.json({ customer: profile, role: profile.role });
    } finally {
      await db.close();
    }
  } catch (error) {
    return errorResponse(c, error);
  }
});

const TEXT_FIELDS = {
  recipient: { label: "Recipient name", max: 120 },
  phone: { label: "Phone number", max: 30 },
  address: { label: "Delivery address", max: 255 },
  city: { label: "City", max: 120 },
  region: { label: "State / region", max: 120, optional: true },
};

// PATCH accepts any subset of fields so the account page can save one field at
// a time; omitted fields keep their stored values
customerRoutes.patch("/customers/profile", async (c) => {
  try {
    const customer = await requireCustomer(c);
    if (!customer) return c.json({ error: "Not authenticated." }, 401);

    const body = await c.req.json().catch(() => ({}));
    const has = (key) => Object.prototype.hasOwnProperty.call(body, key);

    const provided = {};
    if (has("recipient")) provided.recipient = body.recipient;
    else if (has("name")) provided.recipient = body.name;
    if (has("phone")) provided.phone = body.phone;
    if (has("address")) provided.address = body.address;
    if (has("city")) provided.city = body.city;
    if (has("region")) provided.region = body.region;
    if (has("countryCode")) provided.countryCode = body.countryCode;

    if (!Object.keys(provided).length) {
      return c.json(
        { error: "Nothing to update. Send the field you want to change.", fieldErrors: {} },
        400,
      );
    }

    const fieldErrors = {};
    const values = {};
    const text = (value) => String(value ?? "").trim();

    for (const [key, rules] of Object.entries(TEXT_FIELDS)) {
      if (provided[key] === undefined) continue;
      const value = text(provided[key]);
      if (!value && !rules.optional) {
        fieldErrors[key] = `${rules.label} is required.`;
      } else if (value.length > rules.max) {
        fieldErrors[key] = `${rules.label} is too long.`;
      } else {
        values[key] = value || null;
      }
    }

    if (provided.countryCode !== undefined) {
      const value = text(provided.countryCode).toUpperCase();
      if (!COUNTRY_CODE_PATTERN.test(value)) {
        fieldErrors.countryCode = "Choose a valid country.";
      } else {
        values.countryCode = value;
      }
    }

    if (Object.keys(fieldErrors).length) {
      return c.json(
        { error: "Please fix the highlighted field and try again.", fieldErrors },
        400,
      );
    }

    const db = sql(customer.env);
    try {
      await db.transaction(async ({ query }) => {
        const currentRows = await query(
          `select id, name, phone from customers where id = $1 limit 1`,
          [customer.customer.id],
        );
        const current = currentRows[0] ?? customer.customer;

        if (values.recipient !== undefined || values.phone !== undefined) {
          await query(
            `update customers set name = $1, phone = $2, updated_at = now() where id = $3`,
            [
              values.recipient ?? current.name ?? null,
              values.phone ?? current.phone ?? null,
              customer.customer.id,
            ],
          );
        }

        const existing = await loadDefaultAddress({ query }, customer.customer.id);
        const touchesAddress = ["address", "city", "region", "countryCode"].some(
          (key) => values[key] !== undefined,
        );

        if (existing || touchesAddress) {
          const next = {
            recipient:
              values.recipient ?? existing?.recipient ?? current.name ?? "",
            phone: values.phone ?? existing?.phone ?? current.phone ?? "",
            address: values.address ?? existing?.address ?? "",
            city: values.city ?? existing?.city ?? "",
            region: values.region !== undefined ? values.region : (existing?.region ?? null),
            countryCode: values.countryCode ?? existing?.country_code ?? "NG",
          };

          if (existing) {
            await query(
              `update customer_addresses
                  set recipient = $1, phone = $2, address = $3, city = $4,
                      region = $5, country_code = $6, updated_at = now()
                where id = $7`,
              [
                next.recipient,
                next.phone,
                next.address,
                next.city,
                next.region,
                next.countryCode,
                existing.id,
              ],
            );
          } else {
            await query(
              `insert into customer_addresses
                 (customer_id, label, recipient, phone, address, city, region, country_code, is_default)
               values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
              [
                customer.customer.id,
                "Delivery address",
                next.recipient,
                next.phone,
                next.address,
                next.city,
                next.region,
                next.countryCode,
                true,
              ],
            );
          }
        }
      });

      const profile = await profileFor(db, customer);
      return c.json({ ok: true, customer: profile });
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
