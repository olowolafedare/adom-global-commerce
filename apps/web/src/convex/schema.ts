import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { Infer, v } from "convex/values";

// default user roles. can add / remove based on the project as needed
export const ROLES = {
  ADMIN: "admin",
  USER: "user",
  MEMBER: "member",
} as const;

export const roleValidator = v.union(
  v.literal(ROLES.ADMIN),
  v.literal(ROLES.USER),
  v.literal(ROLES.MEMBER),
);
export type Role = Infer<typeof roleValidator>;

const schema = defineSchema(
  {
    // default auth tables using convex auth.
    ...authTables, // do not remove or modify

    // the users table is the default users table that is brought in by the authTables
    users: defineTable({
      name: v.optional(v.string()), // name of the user. do not remove
      image: v.optional(v.string()), // image of the user. do not remove
      email: v.optional(v.string()), // email of the user. do not remove
      emailVerificationTime: v.optional(v.number()), // email verification time. do not remove
      isAnonymous: v.optional(v.boolean()), // is the user anonymous. do not remove

      role: v.optional(roleValidator), // role of the user. do not remove

      // Adom fields
      adomRole: v.optional(
        v.union(v.literal("customer"), v.literal("seller"), v.literal("rider")),
      ),
      city: v.optional(v.string()),
      country: v.optional(v.string()),
      currency: v.optional(v.string()),
      address: v.optional(v.string()),
      phone: v.optional(v.string()),
    })
      .index("email", ["email"]) // index for the email. do not remove or modify
      .index("adomRole", ["adomRole"]),

    // ---------------- Adom marketplace tables ----------------

    stores: defineTable({
      ownerId: v.id("users"),
      name: v.string(),
      slug: v.string(),
      tagline: v.optional(v.string()),
      emoji: v.optional(v.string()),
      city: v.optional(v.string()),
      country: v.optional(v.string()),
      currency: v.optional(v.string()),
      distanceKm: v.optional(v.number()),
      rating: v.optional(v.number()),
      verified: v.optional(v.boolean()),
      createdAt: v.number(),
    })
      .index("slug", ["slug"])
      .index("ownerId", ["ownerId"]),

    products: defineTable({
      storeId: v.id("stores"),
      ownerId: v.id("users"),
      name: v.string(),
      description: v.string(),
      category: v.string(),
      brand: v.optional(v.string()),
      condition: v.union(v.literal("new"), v.literal("used")),
      kind: v.optional(v.union(v.literal("product"), v.literal("service"))),
      price: v.number(), // USD
      oldPrice: v.optional(v.number()),
      stock: v.number(),
      emoji: v.optional(v.string()),
      specs: v.optional(v.array(v.string())),
      express: v.optional(v.boolean()),
      active: v.optional(v.boolean()),
      rating: v.optional(v.number()),
      reviewCount: v.optional(v.number()),
      createdAt: v.number(),
    })
      .index("storeId", ["storeId"])
      .index("category", ["category"])
      .index("active", ["active"]),

    cartItems: defineTable({
      userId: v.id("users"),
      productId: v.id("products"),
      qty: v.number(),
      addedAt: v.number(),
    })
      .index("userId", ["userId"])
      .index("userId_productId", ["userId", "productId"]),

    orders: defineTable({
      ref: v.string(),
      userId: v.id("users"),
      storeId: v.id("stores"),
      ownerId: v.id("users"),
      items: v.array(
        v.object({
          productId: v.id("products"),
          name: v.string(),
          emoji: v.optional(v.string()),
          qty: v.number(),
          price: v.number(),
        }),
      ),
      subtotal: v.number(),
      deliveryFee: v.number(),
      discount: v.number(),
      total: v.number(),
      currency: v.optional(v.string()),
      promoCode: v.optional(v.string()),
      address: v.string(),
      city: v.optional(v.string()),
      phone: v.optional(v.string()),
      paymentMethod: v.string(),
      stage: v.string(), // OrderStage
      riderId: v.optional(v.id("users")),
      distanceKm: v.optional(v.number()),
      etaMinutes: v.optional(v.number()),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("userId", ["userId"])
      .index("ownerId", ["ownerId"])
      .index("stage", ["stage"])
      .index("riderId", ["riderId"])
      .index("ref", ["ref"]),

    orderEvents: defineTable({
      orderId: v.id("orders"),
      stage: v.string(),
      note: v.optional(v.string()),
      actor: v.optional(v.string()),
      at: v.number(),
    }).index("orderId", ["orderId"]),

    riderProfiles: defineTable({
      userId: v.id("users"),
      vehicle: v.string(),
      city: v.optional(v.string()),
      status: v.union(v.literal("pending"), v.literal("verified"), v.literal("rejected")),
      isOnline: v.optional(v.boolean()),
      earnings: v.optional(v.number()),
      completedDeliveries: v.optional(v.number()),
      rating: v.optional(v.number()),
      createdAt: v.number(),
    })
      .index("userId", ["userId"])
      .index("status", ["status"]),

    wishlist: defineTable({
      userId: v.id("users"),
      productId: v.id("products"),
      createdAt: v.number(),
    })
      .index("userId", ["userId"])
      .index("userId_productId", ["userId", "productId"]),
  },
  {
    schemaValidation: false,
  },
);

export default schema;
