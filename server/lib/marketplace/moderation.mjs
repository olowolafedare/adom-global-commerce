export const PRODUCT_STATUSES = Object.freeze([
  "draft",
  "pending_review",
  "approved",
  "rejected",
  "suspended",
  "active",
  "archived",
]);


export const PUBLIC_PRODUCT_STATUSES = Object.freeze(["active", "approved"]);

const TRANSITIONS = Object.freeze({
  draft: ["pending_review", "archived"],
  pending_review: ["approved", "rejected", "draft"],
  // approved/active -> pending_review is the seller-edit resubmission path:
  // significant edits to a live product re-enter moderation (directive 9.4).
  approved: ["pending_review", "suspended", "archived"],
  active: ["pending_review", "suspended", "archived"],
  rejected: ["pending_review", "draft", "archived"],
  suspended: ["approved", "active", "archived"],
  archived: ["draft"],
});

export function isProductStatus(value) {
  return PRODUCT_STATUSES.includes(value);
}

export function isPublicProductStatus(value) {
  return PUBLIC_PRODUCT_STATUSES.includes(value);
}

/** Validated transition check — the browser can never set arbitrary statuses. */
export function canTransitionProduct(fromStatus, toStatus) {
  if (!isProductStatus(fromStatus) || !isProductStatus(toStatus)) return false;
  if (fromStatus === toStatus) return true;
  return (TRANSITIONS[fromStatus] ?? []).includes(toStatus);
}

/** Moderation actions an administrator may perform, and the status they set. */
export const MODERATION_ACTIONS = Object.freeze({
  approve: "approved",
  reject: "rejected",
  suspend: "suspended",
  restore: "approved",
  archive: "archived",
});

export function moderationTargetStatus(action) {
  return MODERATION_ACTIONS[action] ?? null;
}
