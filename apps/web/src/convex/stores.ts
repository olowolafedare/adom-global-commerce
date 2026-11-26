import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const myStore = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    return await ctx.db
      .query("stores")
      .withIndex("ownerId", (q) => q.eq("ownerId", userId))
      .first();
  },
});

export const all = query({
  args: {},
  handler: async (ctx) => {
    const stores = await ctx.db.query("stores").collect();
    return stores.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  },
});

export const byId = query({
  args: { id: v.id("stores") },
  handler: async (ctx, { id }) => ctx.db.get(id),
});

export const bySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const store = await ctx.db
      .query("stores")
      .withIndex("slug", (q) => q.eq("slug", slug))
      .first();
    return store;
  },
});

export const productsByStore = query({
  args: { storeId: v.id("stores") },
  handler: async (ctx, { storeId }) => {
    return await ctx.db
      .query("products")
      .withIndex("storeId", (q) => q.eq("storeId", storeId))
      .collect();
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    tagline: v.optional(v.string()),
    emoji: v.optional(v.string()),
    city: v.optional(v.string()),
    country: v.optional(v.string()),
    currency: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sign in required.");

    const existing = await ctx.db
      .query("stores")
      .withIndex("ownerId", (q) => q.eq("ownerId", userId))
      .first();
    if (existing) {
      await ctx.db.patch(existing._id, {
        name: args.name ?? existing.name,
        tagline: args.tagline ?? existing.tagline,
        emoji: args.emoji ?? existing.emoji,
        city: args.city ?? existing.city,
        country: args.country ?? existing.country,
        currency: args.currency ?? existing.currency,
      });
      return existing._id;
    }

    const user = await ctx.db.get(userId);
    const slug = `${args.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 30)}-${Math.random().toString(36).slice(2, 6)}`;

    const id = await ctx.db.insert("stores", {
      ownerId: userId,
      name: args.name,
      slug,
      tagline: args.tagline,
      emoji: args.emoji ?? "🛍️",
      city: args.city ?? user?.city,
      country: args.country ?? user?.country,
      currency: args.currency ?? user?.currency,
      distanceKm: Math.round((0.5 + Math.random() * 8) * 10) / 10,
      rating: 4.5,
      verified: false,
      createdAt: Date.now(),
    });

    // Mark the user as a seller
    await ctx.db.patch(userId, { adomRole: "seller" });
    return id;
  },
});

export const update = mutation({
  args: {
    name: v.optional(v.string()),
    tagline: v.optional(v.string()),
    emoji: v.optional(v.string()),
    city: v.optional(v.string()),
    country: v.optional(v.string()),
    currency: v.optional(v.string()),
  },
  handler: async (ctx, patch) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sign in required.");
    const store = await ctx.db
      .query("stores")
      .withIndex("ownerId", (q) => q.eq("ownerId", userId))
      .first();
    if (!store) throw new Error("No storefront.");
    const clean = Object.fromEntries(Object.entries(patch).filter(([, value]) => value !== undefined));
    if (Object.keys(clean).length > 0) await ctx.db.patch(store._id, clean);
  },
});
