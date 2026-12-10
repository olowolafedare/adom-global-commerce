/**
 * Persistent in-app notifications (directive Part 21). Email/SMS/WhatsApp are
 * intentionally NOT claimed here — this module only writes in-app rows.
 */

export async function notify(query, { userId = null, sellerId = null, type, title, body = null, metadata = {} }) {
  if (!type || !title) return null;
  const rows = await query(
    `insert into notifications (user_id, seller_id, type, title, body, metadata)
     values ($1, $2, $3, $4, $5, $6::jsonb)
     returning id`,
    [userId, sellerId, type, String(title).slice(0, 200), body ? String(body).slice(0, 1000) : null, JSON.stringify(metadata ?? {})],
  );
  return rows[0]?.id ?? null;
}

/** Best-effort notification: failures must never break the primary operation. */
export async function notifySafe(query, payload) {
  try {
    return await notify(query, payload);
  } catch {
    return null;
  }
}

/** Resolve Adom users.id for a customers.id (via Central Auth subject). */
export async function userIdForCustomer(query, customerId) {
  const rows = await query(
    `select u.id from customers c
       join users u on u.auth_subject = c.auth_subject
      where c.id = $1 limit 1`,
    [customerId],
  );
  return rows[0]?.id ?? null;
}
