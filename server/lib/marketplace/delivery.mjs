export const DELIVERY_STATUSES = Object.freeze([
  "awaiting_processing",
  "processing",
  "ready_for_dispatch",
  "dispatched",
  "in_transit",
  "delivered",
  "delivery_failed",
  "cancelled",
  "returned",
]);

const TRANSITIONS = Object.freeze({
  awaiting_processing: ["processing", "cancelled"],
  processing: ["ready_for_dispatch", "cancelled"],
  ready_for_dispatch: ["dispatched", "cancelled"],
  dispatched: ["in_transit", "delivered", "delivery_failed", "returned"],
  in_transit: ["delivered", "delivery_failed", "returned"],
  delivered: ["returned"],
  delivery_failed: ["dispatched", "returned", "cancelled"],
  cancelled: [],
  returned: [],
});

export function isDeliveryStatus(value) {
  return DELIVERY_STATUSES.includes(value);
}

export function canTransitionDelivery(fromStatus, toStatus) {
  if (!isDeliveryStatus(fromStatus) || !isDeliveryStatus(toStatus)) return false;
  if (fromStatus === toStatus) return true;
  return (TRANSITIONS[fromStatus] ?? []).includes(toStatus);
}
