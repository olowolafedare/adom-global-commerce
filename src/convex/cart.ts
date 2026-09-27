import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const get = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    return await ctx.db
      .query("cartItems")
      .withIndex("userId", (q) => q.eq("userId", userId))
      .collect();
  },
});

export const add = mutation({
  args: { productId: v.id("products"), qty: v.optional(v.number()) },
  handler: async (ctx, { productId, qty }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sign in required.");

    const existing = await ctx.db
      .query("cartItems")
      .withIndex("userId_productId", (q) => q.eq("userId", userId).eq("productId", productId))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, { qty: existing.qty + (qty ?? 1) });
      return existing._id;
    }
    return await ctx.db.insert("cartItems", {
      userId,
      productId,
      qty: qty ?? 1,
      addedAt: Date.now(),
    });
  },
});

export const setQty = mutation({
  args: { id: v.id("cartItems"), qty: v.number() },
  handler: async (ctx, { id, qty }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sign in required.");
    const item = await ctx.db.get(id);
    if (!item || item.userId !== userId) throw new Error("Not your cart item.");
    if (qty <= 0) {
      await ctx.db.delete(id);
      return;
    }
    await ctx.db.patch(id, { qty });
  },
});

export const remove = mutation({
  args: { id: v.id("cartItems") },
  handler: async (ctx, { id }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sign in required.");
    const item = await ctx.db.get(id);
    if (!item || item.userId !== userId) throw new Error("Not your cart item.");
    await ctx.db.delete(id);
  },
});

export const clear = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sign in required.");
    const items = await ctx.db
      .query("cartItems")
      .withIndex("userId", (q) => q.eq("userId", userId))
      .collect();
    for (const item of items) await ctx.db.delete(item._id);
  },
});
