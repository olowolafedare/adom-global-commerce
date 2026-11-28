import { sql } from "../../packages/database/client/index.mjs";

export type CentralIdentity = {
  id: string;
  email?: string | null;
};

export async function ensureLocalAccount(
  env: Parameters<typeof sql>[0],
  identity: CentralIdentity,
) {
  if (!identity.id) {
    throw new Error("Central Auth identity ID is required");
  }

  const db = sql(env);
  try {
    const email = identity.email?.trim().toLowerCase() || null;

    const userRows = await db.query(
      `INSERT INTO users (central_auth_subject, email, provider, email_verified)
       VALUES ($1, $2, 'central_auth', $3)
       ON CONFLICT (central_auth_subject) DO UPDATE SET
         email = COALESCE(EXCLUDED.email, users.email),
         provider = 'central_auth',
         email_verified = EXCLUDED.email_verified,
         updated_at = now()
       RETURNING id, email, name, central_auth_subject`,
      [identity.id, email, Boolean(email)],
    );

    const user = userRows[0];
    if (!user) {
      throw new Error("Unable to provision Adom account");
    }

    await db.query(
      `INSERT INTO customers (auth_subject, email, name)
       VALUES ($1, $2, $3)
       ON CONFLICT (auth_subject) DO UPDATE SET
         email = COALESCE(EXCLUDED.email, customers.email),
         name = COALESCE(EXCLUDED.name, customers.name),
         updated_at = now()`,
      [identity.id, email ?? "", user.name ?? null],
    );

    return { id: user.id, email: user.email ?? null, name: user.name ?? null };
  } finally {
    await db.close();
  }
}
