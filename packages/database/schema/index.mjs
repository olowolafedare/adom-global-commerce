import {
  pgTable,
  text,
  timestamp,
  uuid,
  integer,
  numeric,
  boolean,
  jsonb,
  char,
  bigint,
  index,
  primaryKey,
  unique,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  centralAuthSubject: text("central_auth_subject").unique(),
  authSubject: text("auth_subject").notNull().unique(),
  email: text("email").unique(),
  name: text("name"),
  avatarUrl: text("avatar_url"),
  provider: text("provider").notNull().default("email"),
  emailVerified: boolean("email_verified").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
});

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    userAgent: text("user_agent"),
    ipAddress: text("ip_address"),
    authMode: text("auth_mode").notNull().default("central_auth"),
    accessTokenEncrypted: text("access_token_encrypted"),
    refreshTokenEncrypted: text("refresh_token_encrypted"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("sessions_user_idx").on(table.userId),
    index("sessions_expiry_idx").on(table.expiresAt),
    index("sessions_active_idx").on(table.tokenHash, table.expiresAt, table.revokedAt),
  ],
);

export const adomAdminPermissions = pgTable(
  "adom_admin_permissions",
  {
    identityId: text("identity_id").notNull(),
    permission: text("permission").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.identityId, table.permission] }),
    index("adom_admin_permissions_active_idx").on(table.identityId, table.isActive),
  ],
);

export const adomRoles = pgTable(
  "adom_roles",
  {
    identityId: text("identity_id").notNull(),
    role: text("role").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.identityId, table.role] }),
    index("adom_roles_active_idx").on(table.identityId, table.isActive),
  ],
);

export const categories = pgTable("categories", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  position: integer("position").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const products = pgTable(
  "products",
  {
    id: text("id").primaryKey(),
    categorySlug: text("category_slug")
      .notNull()
      .references(() => categories.slug),
    name: text("name").notNull(),
    seller: text("seller").notNull(),
    location: text("location"),
    sellerId: uuid("seller_id").references(() => sellerProfiles.id, { onDelete: "set null" }),
    sellerSubject: text("seller_subject"),
    condition: text("condition"),
    brand: text("brand"),
    model: text("model"),
    country: text("country").notNull().default("Nigeria"),
    buyerScope: text("buyer_scope").notNull().default("local"),
    priceType: text("price_type").notNull().default("fixed"),
    minimumOffer: numeric("minimum_offer", { precision: 12, scale: 2 }),
    deliveryFee: numeric("delivery_fee", { precision: 12, scale: 2 }),
    deliveryMode: text("delivery_mode").notNull().default("delivery"),
    deliveryTime: text("delivery_time"),
    warranty: text("warranty"),
    returnPolicy: text("return_policy"),
    badge: text("badge"),
    icon: text("icon"),
    rating: numeric("rating", { precision: 3, scale: 2 }).notNull().default("0"),
    reviews: integer("reviews").notNull().default(0),
    express: boolean("express").notNull().default(false),
    blurb: text("blurb"),
    specs: jsonb("specs").notNull().default([]),
    status: text("status").notNull().default("draft"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("products_category_status_idx").on(table.categorySlug, table.status, table.createdAt),
  ],
);

export const productImages = pgTable("product_images", {
  id: uuid("id").defaultRandom().primaryKey(),
  productId: text("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  altText: text("alt_text"),
  position: integer("position").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const productVariants = pgTable(
  "product_variants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sku: text("sku").notNull().unique(),
    name: text("name").notNull().default("Default"),
    price: numeric("price", { precision: 12, scale: 2 }).notNull(),
    compareAtPrice: numeric("compare_at_price", { precision: 12, scale: 2 }),
    isDefault: boolean("is_default").notNull().default(false),
    isAvailable: boolean("is_available").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("product_variants_product_idx").on(table.productId, table.isAvailable)],
);

export const inventory = pgTable("inventory", {
  variantId: uuid("variant_id")
    .primaryKey()
    .references(() => productVariants.id, { onDelete: "cascade" }),
  quantity: integer("quantity").notNull().default(0),
  reserved: integer("reserved").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const inventoryMovements = pgTable(
  "inventory_movements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => productVariants.id),
    quantityChange: integer("quantity_change").notNull(),
    reason: text("reason").notNull(),
    reference: text("reference"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("inventory_movements_variant_idx").on(table.variantId, table.createdAt)],
);

export const customers = pgTable(
  "customers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    authSubject: text("auth_subject").notNull().unique(),
    email: text("email").notNull(),
    name: text("name"),
    phone: text("phone"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("customers_email_idx").on(table.email)],
);

export const customerAddresses = pgTable("customer_addresses", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerId: uuid("customer_id")
    .notNull()
    .references(() => customers.id, { onDelete: "cascade" }),
  label: text("label").notNull().default("Delivery address"),
  recipient: text("recipient"),
  phone: text("phone"),
  address: text("address").notNull(),
  city: text("city").notNull(),
  region: text("region"),
  countryCode: char("country_code", { length: 2 }).notNull().default("NG"),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const carts = pgTable("carts", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerId: uuid("customer_id")
    .notNull()
    .unique()
    .references(() => customers.id, { onDelete: "cascade" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const cartItems = pgTable(
  "cart_items",
  {
    cartId: uuid("cart_id")
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => productVariants.id),
    quantity: integer("quantity").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.cartId, table.variantId] })],
);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ref: text("ref").notNull().unique(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id),
    address: text("address").notNull(),
    city: text("city").notNull(),
    phone: text("phone"),
    subtotal: numeric("subtotal", { precision: 12, scale: 2 }).notNull(),
    deliveryFee: numeric("delivery_fee", { precision: 12, scale: 2 }).notNull().default("0"),
    discountTotal: numeric("discount_total", { precision: 12, scale: 2 }).notNull().default("0"),
    total: numeric("total", { precision: 12, scale: 2 }).notNull(),
    currency: char("currency", { length: 3 }).notNull().default("NGN"),
    status: text("status").notNull().default("placed"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("orders_customer_idx").on(table.customerId, table.createdAt),
    index("orders_status_idx").on(table.status, table.createdAt),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: text("product_id").references(() => products.id, { onDelete: "set null" }),
    variantId: uuid("variant_id").references(() => productVariants.id, { onDelete: "set null" }),
    sku: text("sku").notNull(),
    productName: text("product_name").notNull(),
    imageUrl: text("image_url"),
    quantity: integer("quantity").notNull(),
    unitPrice: numeric("unit_price", { precision: 12, scale: 2 }).notNull(),
    lineTotal: numeric("line_total", { precision: 12, scale: 2 }).notNull(),
  },
  (table) => [index("order_items_order_idx").on(table.orderId)],
);

export const orderStatusHistory = pgTable(
  "order_status_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    fromStatus: text("from_status"),
    toStatus: text("to_status").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("order_status_history_order_idx").on(table.orderId, table.createdAt)],
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id),
    provider: text("provider").notNull(),
    transactionRef: text("transaction_ref").notNull().unique(),
    status: text("status").notNull(),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    currency: char("currency", { length: 3 }).notNull(),
    providerReference: text("provider_reference"),
    metadata: jsonb("metadata").notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("payments_order_idx").on(table.orderId, table.createdAt)],
);

export const paymentEvents = pgTable("payment_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  provider: text("provider").notNull(),
  eventId: text("event_id").notNull(),
  transactionRef: text("transaction_ref").notNull(),
  eventType: text("event_type").notNull(),
  receivedAt: timestamp("received_at", { withTimezone: true }).defaultNow().notNull(),
});

export const refunds = pgTable("refunds", {
  id: uuid("id").defaultRandom().primaryKey(),
  paymentId: uuid("payment_id")
    .notNull()
    .references(() => payments.id),
  refundRef: text("refund_ref").notNull().unique(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  status: text("status").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const storeSettings = pgTable("store_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const registrationIntents = pgTable(
  "registration_intents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    centralRegistrationId: text("central_registration_id"),
    name: text("name").notNull(),
    phoneNumber: text("phone_number").notNull(),
    countryCode: char("country_code", { length: 2 }).notNull().default("NG"),
    passwordHash: text("password_hash").notNull(),
    subjectId: text("subject_id"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("registration_intents_expires_idx").on(table.expiresAt)],
);

export const mediaAssets = pgTable("media_assets", {
  id: uuid("id").defaultRandom().primaryKey(),
  ownerType: text("owner_type").notNull(),
  ownerId: text("owner_id").notNull(),
  bucket: text("bucket").notNull(),
  objectKey: text("object_key").notNull(),
  publicUrl: text("public_url"),
  contentType: text("content_type").notNull(),
  sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
  visibility: text("visibility").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorSubject: text("actor_subject"),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    metadata: jsonb("metadata").notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("audit_entity_idx").on(table.entityType, table.entityId, table.createdAt)],
);

// ---------------------------------------------------------------------------
// Multi-vendor marketplace foundation (additive; migration 0006).
// These tables extend — never replace — the commerce tables above.
// ---------------------------------------------------------------------------

export const sellerProfiles = pgTable(
  "seller_profiles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    // The Adom user who owns this seller account (one owner per seller).
    ownerUserId: uuid("owner_user_id")
      .notNull()
      .references(() => users.id),
    sellerType: text("seller_type").notNull(), // "individual" | "business"
    legalName: text("legal_name").notNull(),
    storeName: text("store_name").notNull(),
    storeDescription: text("store_description"),
    contactEmail: text("contact_email"),
    contactPhone: text("contact_phone"),
    businessRegistrationNumber: text("business_registration_number"),
    authorizedRepresentative: text("authorized_representative"),
    addressLine1: text("address_line1"),
    city: text("city"),
    stateRegion: text("state_region"),
    country: text("country").notNull().default("Nigeria"),
    // automatic activation per business decision; administrators may suspend.
    status: text("status").notNull().default("active"), // active | suspended
    payoutsRestricted: boolean("payouts_restricted").notNull().default(false),
    payoutBeneficiaryName: text("payout_beneficiary_name"),
    payoutAccountNumber: text("payout_account_number"),
    payoutBankName: text("payout_bank_name"),
    termsAcceptedAt: timestamp("terms_accepted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("seller_profiles_owner_idx").on(table.ownerUserId),
    index("seller_profiles_status_idx").on(table.status),
  ],
);

export const sellerMembers = pgTable(
  "seller_members",
  {
    sellerId: uuid("seller_id")
      .notNull()
      .references(() => sellerProfiles.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("owner"), // owner | manager | ...
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.sellerId, table.userId] }),
    index("seller_members_user_idx").on(table.userId),
  ],
);

export const sellerOrders = pgTable(
  "seller_orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    sellerId: uuid("seller_id")
      .notNull()
      .references(() => sellerProfiles.id),
    sellerSubject: text("seller_subject"),
    status: text("status").notNull().default("awaiting_processing"),
    subtotal: numeric("subtotal", { precision: 12, scale: 2 }).notNull(),
    deliveryFee: numeric("delivery_fee", { precision: 12, scale: 2 }).notNull().default("0"),
    commissionRateBps: integer("commission_rate_bps").notNull().default(0),
    commissionSource: text("commission_source").notNull().default("default"),
    commissionAmount: numeric("commission_amount", { precision: 12, scale: 2 }).notNull().default("0"),
    entitlementAmount: numeric("entitlement_amount", { precision: 12, scale: 2 }).notNull().default("0"),
    courierName: text("courier_name"),
    trackingReference: text("tracking_reference"),
    dispatchedAt: timestamp("dispatched_at", { withTimezone: true }),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    customerConfirmedAt: timestamp("customer_confirmed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("seller_orders_order_seller_idx").on(table.orderId, table.sellerId),
    index("seller_orders_seller_status_idx").on(table.sellerId, table.status),
  ],
);

export const productModerationHistory = pgTable(
  "product_moderation_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    actorSubject: text("actor_subject"),
    action: text("action").notNull(), // submitted | approved | rejected | suspended | restored
    fromStatus: text("from_status"),
    toStatus: text("to_status").notNull(),
    reason: text("reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("product_moderation_history_product_idx").on(table.productId, table.createdAt)],
);

export const productReviews = pgTable(
  "product_reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }),
    authorName: text("author_name"),
    rating: integer("rating").notNull(),
    comment: text("comment"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("product_reviews_product_idx").on(table.productId, table.createdAt)],
);

export const platformCommissions = pgTable(
  "platform_commissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    scope: text("scope").notNull(), // "default" | "category"
    categorySlug: text("category_slug"),
    rateBps: integer("rate_bps").notNull(),
    isEnabled: boolean("is_enabled").notNull().default(true),
    updatedBy: text("updated_by"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("platform_commissions_scope_category_idx").on(table.scope, table.categorySlug),
  ],
);

export const sellerLedgerEntries = pgTable(
  "seller_ledger_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sellerId: uuid("seller_id").references(() => sellerProfiles.id),
    orderId: uuid("order_id").references(() => orders.id),
    sellerOrderId: uuid("seller_order_id").references(() => sellerOrders.id),
    paymentId: uuid("payment_id").references(() => payments.id),
    type: text("type").notNull(),
    direction: text("direction").notNull(), // credit | debit
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    currency: char("currency", { length: 3 }).notNull().default("NGN"),
    status: text("status").notNull().default("posted"), // pending | posted | held
    idempotencyKey: text("idempotency_key").notNull().unique(),
    actor: text("actor").notNull().default("system"),
    metadata: jsonb("metadata").notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("seller_ledger_seller_created_idx").on(table.sellerId, table.createdAt),
    index("seller_ledger_order_idx").on(table.orderId),
  ],
);

export const sellerPayouts = pgTable(
  "seller_payouts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sellerId: uuid("seller_id")
      .notNull()
      .references(() => sellerProfiles.id),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    currency: char("currency", { length: 3 }).notNull().default("NGN"),
    status: text("status").notNull().default("requested"), // requested | approved | processed | failed | rejected
    providerReference: text("provider_reference"),
    requestedBy: text("requested_by"),
    processedBy: text("processed_by"),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("seller_payouts_seller_status_idx").on(table.sellerId, table.status)],
);

export const wishlists = pgTable("wishlists", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerId: uuid("customer_id")
    .notNull()
    .unique()
    .references(() => customers.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const wishlistItems = pgTable(
  "wishlist_items",
  {
    wishlistId: uuid("wishlist_id")
      .notNull()
      .references(() => wishlists.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.wishlistId, table.productId] })],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    sellerId: uuid("seller_id").references(() => sellerProfiles.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    title: text("title").notNull(),
    body: text("body"),
    metadata: jsonb("metadata").notNull().default({}),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("notifications_user_created_idx").on(table.userId, table.createdAt)],
);

export const disputes = pgTable(
  "disputes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id),
    sellerOrderId: uuid("seller_order_id").references(() => sellerOrders.id),
    openedBy: text("opened_by"),
    reason: text("reason"),
    status: text("status").notNull().default("open"), // open | resolved | rejected
    resolution: text("resolution"),
    resolvedBy: text("resolved_by"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("disputes_order_idx").on(table.orderId, table.status)],
);

export const sellerDocuments = pgTable(
  "seller_documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sellerId: uuid("seller_id")
      .notNull()
      .references(() => sellerProfiles.id, { onDelete: "cascade" }),
    uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
    kind: text("kind").notNull(), // business_registration | id | tax | other
    storageKey: text("storage_key").notNull().unique(),
    contentType: text("content_type"),
    sizeBytes: integer("size_bytes"),
    status: text("status").notNull().default("submitted"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("seller_documents_seller_idx").on(table.sellerId, table.createdAt)],
);

export const payoutEvents = pgTable(
  "payout_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    payoutId: uuid("payout_id")
      .notNull()
      .references(() => sellerPayouts.id),
    type: text("type").notNull(), // requested | approved | processed | failed | rejected
    providerReference: text("provider_reference"),
    actor: text("actor"),
    metadata: jsonb("metadata").notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("payout_events_payout_idx").on(table.payoutId, table.createdAt)],
);

export const notificationPreferences = pgTable("notification_preferences", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  preferences: jsonb("preferences").notNull().default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
