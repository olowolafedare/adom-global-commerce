import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { newRef } from "../lib/adom";

export const place = mutation({
  args: {
    address: v.string(),
    city: v.string(),
    phone: v.string(),
    paymentMethod: v.string(),
    promoCode: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sign in required.");

    const items = await ctx.db
      .query("cartItems")
      .withIndex("userId", (q) => q.eq("userId", userId))
      .collect();
    if (items.length === 0) throw new Error("Your cart is empty.");

    // Group cart items by store — one order per store.
    const byStore = new Map<any, { item: any; product: any }[]>();
    for (const item of items) {
      const product = await ctx.db.get(item.productId);
      if (!product) continue;
      const list = byStore.get(product.storeId) ?? [];
      list.push({ item, product });
      byStore.set(product.storeId, list);
    }

    const created = [];
    for (const [storeId, list] of byStore) {
      const store = await ctx.db.get(storeId);
      if (!store) continue;
      const storeRec = store as any;

      let subtotal = 0;
      const orderItems = [] as any[];
      for (const { item, product } of list) {
        const qty = item.qty;
        subtotal += product.price * qty;
        orderItems.push({
          productId: product._id,
          name: product.name,
          emoji: product.emoji,
          qty,
          price: product.price,
        });
        if (product.kind !== "service") {
          await ctx.db.patch(product._id, {
            stock: Math.max(0, product.stock - qty),
          });
        }
        await ctx.db.delete(item._id);
      }

      const distanceKm = storeRec.distanceKm ?? 4;
      const deliveryFee = distanceKm <= 2 ? 1.5 : distanceKm <= 6 ? 2.5 : 4.5;
      let discount = 0;
      if (args.promoCode && args.promoCode.trim().toUpperCase() === "TRAIL10") {
        discount = Math.round(subtotal * 0.1 * 100) / 100;
      }
      const total = Math.max(0, subtotal + deliveryFee - discount);
      const etaMinutes = Math.max(12, Math.round(8 + (distanceKm / 22) * 60));
      const now = Date.now();
      const orderId = await ctx.db.insert("orders", {
        ref: newRef("ADOM"),
        userId,
        storeId,
        ownerId: storeRec.ownerId,
        items: orderItems,
        subtotal,
        deliveryFee,
        discount,
        total,
        currency: storeRec.currency,
        promoCode: args.promoCode,
        address: args.address,
        city: args.city,
        phone: args.phone,
        paymentMethod: args.paymentMethod,
        stage: "placed",
        distanceKm,
        etaMinutes,
        createdAt: now,
        updatedAt: now,
      });
      await ctx.db.insert("orderEvents", {
        orderId,
        stage: "placed",
        note: "Order placed and payment authorised",
        actor: "customer",
        at: now,
      });
      created.push(orderId);
    }

    return created;
  },
});

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const orders = await ctx.db
      .query("orders")
      .withIndex("userId", (q) => q.eq("userId", userId))
      .collect();
    return orders.sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const forSeller = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const orders = await ctx.db
      .query("orders")
      .withIndex("ownerId", (q) => q.eq("ownerId", userId))
      .collect();
    return orders.sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const forRider = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const orders = await ctx.db
      .query("orders")
      .withIndex("riderId", (q) => q.eq("riderId", userId))
      .collect();
    return orders.sort((a, b) => b.createdAt - a.createdAt);
  },
});

/** Open deliveries a rider can accept: confirmed/preparing and unassigned. */
export const available = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const all = await ctx.db.query("orders").collect();
    return all
      .filter(
        (o) =>
          !o.riderId &&
          (o.stage === "seller_confirmed" || o.stage === "preparing"),
      )
      .sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const get = query({
  args: { id: v.id("orders") },
  handler: async (ctx, { id }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const order = await ctx.db.get(id);
    if (!order) return null;
    if (order.userId !== userId && order.ownerId !== userId && order.riderId !== userId) {
      return null;
    }
    return order;
  },
});

export const events = query({
  args: { orderId: v.id("orders") },
  handler: async (ctx, { orderId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const order = await ctx.db.get(orderId);
    if (!order) return [];
    if (order.userId !== userId && order.ownerId !== userId && order.riderId !== userId) return [];
    return await ctx.db
      .query("orderEvents")
      .withIndex("orderId", (q) => q.eq("orderId", orderId))
      .collect();
  },
});

/** Advance order stage with role-based permissions. */
export const advance = mutation({
  args: {
    orderId: v.id("orders"),
    nextStage: v.string(),
    note: v.optional(v.string()),
  },
  handler: async (ctx, { orderId, nextStage, note }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sign in required.");
    const order = await ctx.db.get(orderId);
    if (!order) throw new Error("Order not found.");

    const isSeller = order.ownerId === userId;
    const isBuyer = order.userId === userId;
    const isRider = order.riderId === userId;

    const sellerStages = ["seller_confirmed", "preparing", "picked_up"];
    const riderStages = ["picked_up", "in_transit", "arriving", "delivered"];
    const buyerStages = ["delivered"]; // buyer can confirm receipt

    const allowed =
      (isSeller && sellerStages.includes(nextStage)) ||
      (isRider && riderStages.includes(nextStage)) ||
      (isBuyer && buyerStages.includes(nextStage) && order.stage === "arriving");

    if (!allowed) throw new Error("You can't set that status.");

    await ctx.db.patch(orderId, { stage: nextStage, updatedAt: Date.now() });
    await ctx.db.insert("orderEvents", {
      orderId,
      stage: nextStage,
      note: note ?? undefined,
      actor: isSeller ? "seller" : isRider ? "rider" : "customer",
      at: Date.now(),
    });

    // On delivered: credit rider payout and update stats.
    if (nextStage === "delivered" && isRider) {
      await creditRider(ctx, userId, order.deliveryFee);
    }
    return { ok: true };
  },
});

async function creditRider(ctx: any, riderId: any, amount: number) {
  const profile = await ctx.db
    .query("riderProfiles")
    .withIndex("userId", (q: any) => q.eq("userId", riderId))
    .first();
  if (!profile) return;
  await ctx.db.patch(profile._id, {
    earnings: (profile.earnings ?? 0) + amount,
    completedDeliveries: (profile.completedDeliveries ?? 0) + 1,
  });
}

/** Rider accepts an open delivery. */
export const acceptDelivery = mutation({
  args: { orderId: v.id("orders") },
  handler: async (ctx, { orderId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Sign in required.");
    const order = await ctx.db.get(orderId);
    if (!order) throw new Error("Order not found.");
    if (order.riderId) throw new Error("Another rider already took this delivery.");
    await ctx.db.patch(orderId, { riderId: userId, updatedAt: Date.now() });
    await ctx.db.insert("orderEvents", {
      orderId,
      stage: order.stage,
      note: "Rider accepted the delivery",
      actor: "rider",
      at: Date.now(),
    });
  },
});
