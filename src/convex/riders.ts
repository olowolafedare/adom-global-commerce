import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const myProfile = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    return await ctx.db
      .query("riderProfiles")
      .withIndex("userId", (q) => q.eq("userId", userId))
      .first();
  },
});

export const join = mutation({
  args: { vehicle: v.string(), city: v.optional(v.string()) },
  handler: async (ctx, { vehicle, city }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sign in required.");

    const existing = await ctx.db
      .query("riderProfiles")
      .withIndex("userId", (q) => q.eq("userId", userId))
      .first();
    if (existing) {
      await ctx.db.patch(existing._id, { vehicle, city: city ?? existing.city });
      return existing._id;
    }

    const id = await ctx.db.insert("riderProfiles", {
      userId,
      vehicle,
      city,
      status: "verified", // v1: auto-verified to keep the flow usable in demo
      isOnline: true,
      earnings: 0,
      completedDeliveries: 0,
      rating: 5,
      createdAt: Date.now(),
    });
    await ctx.db.patch(userId, { adomRole: "rider" });
    return id;
  },
});

export const toggleOnline = mutation({
  args: { online: v.boolean() },
  handler: async (ctx, { online }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sign in required.");
    const profile = await ctx.db
      .query("riderProfiles")
      .withIndex("userId", (q) => q.eq("userId", userId))
      .first();
    if (!profile) throw new Error("No rider profile.");
    await ctx.db.patch(profile._id, { isOnline: online });
  },
});

export const updateProfile = mutation({
  args: {
    vehicle: v.optional(v.string()),
    city: v.optional(v.string()),
    isOnline: v.optional(v.boolean()),
  },
  handler: async (ctx, patch) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sign in required.");
    const profile = await ctx.db
      .query("riderProfiles")
      .withIndex("userId", (q) => q.eq("userId", userId))
      .first();
    if (!profile) throw new Error("No rider profile.");
    const clean = Object.fromEntries(
      Object.entries(patch).filter(([, value]) => value !== undefined),
    );
    if (Object.keys(clean).length > 0) await ctx.db.patch(profile._id, clean);
  },
});
