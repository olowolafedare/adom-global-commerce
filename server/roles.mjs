/**
 * Role resolution for the Adom admin console.
 *
 * Stored roles live in adom_roles keyed by the Central Auth identity
 * (users.auth_subject). The env allowlists are an explicit bootstrap path so
 * the first administrator does not need direct database access:
 * - ADOM_ADMIN_EMAILS: comma-separated account emails
 * - XEDRUO_SUPER_ADMIN_SUBJECT_IDS: comma-separated Central Auth subjects
 */
function allowlist(value) {
  return String(value ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

export function resolveRole(env, email, storedRole, subject) {
  if (storedRole === "admin") return "admin";

  const normalizedEmail = String(email ?? "")
    .trim()
    .toLowerCase();
  if (
    normalizedEmail &&
    allowlist(env?.ADOM_ADMIN_EMAILS).includes(normalizedEmail)
  ) {
    return "admin";
  }

  const normalizedSubject = String(subject ?? "")
    .trim()
    .toLowerCase();
  if (
    normalizedSubject &&
    allowlist(env?.XEDRUO_SUPER_ADMIN_SUBJECT_IDS).includes(normalizedSubject)
  ) {
    return "admin";
  }

  return "customer";
}
