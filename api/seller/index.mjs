import { Hono } from "hono";

import { sql } from "../../packages/database/client/index.mjs";
import { errorResponse, requireCustomer } from "../../server/http.mjs";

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

export default sellerRoutes;
