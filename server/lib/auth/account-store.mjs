import { sql } from "../../../packages/database/client/index.mjs";

export async function ensureLocalAccount(env, identity) {
  if (!identity.id) {
    throw new Error("Central Auth identity ID is required");
  }

  const db = sql(env);
  try {
    const email = identity.email?.trim().toLowerCase() || null;
    const phoneNumber = identity.phoneNumber ?? null;

    const user = await db.transaction(async ({ query }) => {
      const userRows = await query(
        `INSERT INTO users (central_auth_subject, auth_subject, email, provider, email_verified)
         VALUES ($1, $1, $2, 'central_auth', $3)
         ON CONFLICT (central_auth_subject) DO UPDATE SET
           auth_subject = COALESCE(EXCLUDED.auth_subject, users.auth_subject),
           email = COALESCE(EXCLUDED.email, users.email),
           provider = 'central_auth',
           email_verified = EXCLUDED.email_verified,
           updated_at = now()
         RETURNING id, email, name, central_auth_subject`,
        [identity.id, email, Boolean(email)],
      );

      const created = userRows[0];
      if (!created) {
        throw new Error("Unable to provision Adom account");
      }

      await query(
        `INSERT INTO customers (auth_subject, email, name, phone)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (auth_subject) DO UPDATE SET
           email = COALESCE(EXCLUDED.email, customers.email),
           name = COALESCE(EXCLUDED.name, customers.name),
           phone = COALESCE(EXCLUDED.phone, customers.phone),
           updated_at = now()`,
        [identity.id, email ?? "", created.name ?? null, phoneNumber ?? ""],
      );

      return created;
    });

    return { id: user.id, email: user.email ?? null, name: user.name ?? null };
  } finally {
    await db.close();
  }
}
