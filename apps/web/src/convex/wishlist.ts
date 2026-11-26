import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const rows = await ctx.db
      .query("wishlist")
      .withIndex("userId", (q) => q.eq("userId", userId))
      .collect();
    const out = [] as any[];
    for (const row of rows) {
      const product = await ctx.db.get(row.productId);
      if (product) out.push(product);
    }
    return out;
  },
});

export const toggle = mutation({
  args: { productId: v.id("products") },
  handler: async (ctx, { productId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sign in required.");
    const existing = await ctx.db
      .query("wishlist")
      .withIndex("userId_productId", (q) => q.eq("userId", userId).eq("productId", productId))
      .first();
    if (existing) {
      await ctx.db.delete(existing._id);
      return { saved: false };
    }
    await ctx.db.insert("wishlist", { userId, productId, createdAt: Date.now() });
    return { saved: true };
  },
});
