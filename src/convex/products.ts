import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { SEED_PRODUCTS, SEED_STORES } from "../lib/adom";

/* ------------------------------- Public queries ------------------------------ */

export const list = query({
  args: {
    search: v.optional(v.string()),
    category: v.optional(v.string()),
    condition: v.optional(v.string()),
    minPrice: v.optional(v.number()),
    maxPrice: v.optional(v.number()),
    expressOnly: v.optional(v.boolean()),
    minRating: v.optional(v.number()),
    storeId: v.optional(v.id("stores")),
  },
  handler: async (ctx, args) => {
    let products = await ctx.db
      .query("products")
      .withIndex("active", (q) => q.eq("active", true))
      .collect();

    if (args.category) products = products.filter((p) => p.category === args.category);
    if (args.condition) products = products.filter((p) => p.condition === args.condition);
    if (args.minPrice !== undefined) products = products.filter((p) => p.price >= args.minPrice!);
    if (args.maxPrice !== undefined) products = products.filter((p) => p.price <= args.maxPrice!);
    if (args.expressOnly) products = products.filter((p) => p.express);
    if (args.minRating !== undefined) products = products.filter((p) => (p.rating ?? 0) >= args.minRating!);
    if (args.storeId) products = products.filter((p) => p.storeId === args.storeId);

    if (args.search) {
      const q = args.search.toLowerCase();
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.includes(q) ||
          (p.brand ?? "").toLowerCase().includes(q),
      );
    }

    return products.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  },
});

export const byId = query({
  args: { id: v.id("products") },
  handler: async (ctx, { id }) => ctx.db.get(id),
});

export const byIds = query({
  args: { ids: v.array(v.id("products")) },
  handler: async (ctx, { ids }) => {
    const out = [];
    for (const id of ids) out.push(await ctx.db.get(id));
    return out;
  },
});

export const related = query({
  args: { category: v.string(), excludeId: v.id("products") },
  handler: async (ctx, { category, excludeId }) => {
    const products = await ctx.db
      .query("products")
      .withIndex("category", (q) => q.eq("category", category))
      .collect();
    return products.filter((p) => p._id !== excludeId && p.active !== false).slice(0, 4);
  },
});

/* --------------------------------- Mutations --------------------------------- */

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 40) || "store"
  );
}

async function requireStore(ctx: any, userId: any) {
  const store = await ctx.db
    .query("stores")
    .withIndex("ownerId", (q: any) => q.eq("ownerId", userId))
    .first();
  if (!store) throw new Error("Create your storefront first.");
  return store;
}

export const add = mutation({
  args: {
    name: v.string(),
    description: v.string(),
    category: v.string(),
    brand: v.optional(v.string()),
    condition: v.union(v.literal("new"), v.literal("used")),
    kind: v.optional(v.union(v.literal("product"), v.literal("service"))),
    price: v.number(),
    oldPrice: v.optional(v.number()),
    stock: v.number(),
    emoji: v.optional(v.string()),
    specs: v.optional(v.array(v.string())),
    express: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sign in required.");
    const store = await requireStore(ctx, userId);

    const id = await ctx.db.insert("products", {
      ...args,
      storeId: store._id,
      ownerId: userId,
      active: true,
      rating: 4.5,
      reviewCount: 0,
      createdAt: Date.now(),
    });
    return id;
  },
});

export const update = mutation({
  args: {
    id: v.id("products"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    category: v.optional(v.string()),
    brand: v.optional(v.string()),
    condition: v.optional(v.union(v.literal("new"), v.literal("used"))),
    price: v.optional(v.number()),
    oldPrice: v.optional(v.number()),
    stock: v.optional(v.number()),
    emoji: v.optional(v.string()),
    specs: v.optional(v.array(v.string())),
    express: v.optional(v.boolean()),
    active: v.optional(v.boolean()),
  },
  handler: async (ctx, { id, ...patch }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sign in required.");
    const product = await ctx.db.get(id);
    if (!product) throw new Error("Product not found.");
    if (product.ownerId !== userId) throw new Error("Not your product.");

    const clean = Object.fromEntries(
      Object.entries(patch).filter(([, value]) => value !== undefined),
    );
    if (Object.keys(clean).length > 0) {
      await ctx.db.patch(id, { ...clean, createdAt: product.createdAt });
    }
  },
});

export const remove = mutation({
  args: { id: v.id("products") },
  handler: async (ctx, { id }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sign in required.");
    const product = await ctx.db.get(id);
    if (!product) throw new Error("Product not found.");
    if (product.ownerId !== userId) throw new Error("Not your product.");
    await ctx.db.delete(id);
  },
});

/* ----------------------------------- Seed ------------------------------------ */

export const seedIfEmpty = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("products").first();
    if (existing) return { seeded: false };

    // System seller for the demo catalog
    const systemUserId = await ctx.db.insert("users", {
      name: "Adom Basecamp",
      email: "basecamp@adom.demo",
      isAnonymous: false,
      role: "member",
      adomRole: "seller",
      city: "Lagos",
      country: "Nigeria",
      currency: "NGN",
    });

    const storeIds = new Map<string, any>();
    for (const s of SEED_STORES) {
      const id = await ctx.db.insert("stores", {
        ownerId: systemUserId,
        name: s.name,
        slug: `${s.slug}-${Math.random().toString(36).slice(2, 6)}`,
        tagline: s.tagline,
        emoji: s.emoji,
        city: s.city,
        country: s.country,
        currency: s.currency,
        distanceKm: s.distanceKm,
        rating: s.rating,
        verified: true,
        createdAt: Date.now(),
      });
      storeIds.set(s.slug, id);
    }

    for (const p of SEED_PRODUCTS) {
      await ctx.db.insert("products", {
        storeId: storeIds.get(p.store)!,
        ownerId: systemUserId,
        name: p.name,
        description: p.desc,
        category: p.category,
        brand: p.brand,
        condition: p.condition,
        kind: "product",
        price: p.price,
        oldPrice: p.oldPrice,
        stock: p.stock,
        emoji: p.emoji,
        specs: p.specs,
        express: p.express,
        active: true,
        rating: p.rating,
        reviewCount: p.reviews,
        createdAt: Date.now(),
      });
    }
    return { seeded: true };
  },
});
