module.exports=[(()=>{"use strict";return["[project]/api/admin/index.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
__turbopack_context__.s([
    "adminRoutes",
    ()=>adminRoutes
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/hono.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/database/client/index.mjs [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$catalog$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/shared/catalog.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/http.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$marketplace$2f$moderation$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/lib/marketplace/moderation.mjs [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
;
;
;
const adminRoutes = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Hono"]();
adminRoutes.post("/admin/products/media", async (c)=>{
    try {
        const auth = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireAdmin"])(c);
        if (auth.response) return auth.response;
        const form = await c.req.formData();
        const file = form.get("file");
        if (!(file instanceof File)) {
            return c.json({
                error: "Choose an image file."
            }, 400);
        }
        const allowedTypes = new Set([
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif",
            "image/avif"
        ]);
        if (!allowedTypes.has(file.type)) {
            return c.json({
                error: "Only JPEG, PNG, WebP, GIF or AVIF images are allowed."
            }, 400);
        }
        if (file.size > 10 * 1024 * 1024) {
            return c.json({
                error: "The product image must be 10 MB or smaller."
            }, 413);
        }
        if (!c.env.R2) {
            return c.json({
                error: "The product media R2 bucket is not configured."
            }, 503);
        }
        const extension = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1].replace("jpeg", "jpg");
        const key = `product-media/${crypto.randomUUID()}.${extension}`;
        await c.env.R2.put(key, await file.arrayBuffer(), {
            httpMetadata: {
                contentType: file.type
            }
        });
        const mediaBase = String(c.env.PUBLIC_MEDIA_URL || c.env.ADOM_BACKEND_ORIGIN || "").replace(/\/+$/, "");
        const publicUrl = c.env.PUBLIC_MEDIA_URL ? `${mediaBase}/${key}` : `${mediaBase}/api/media/${key}`;
        return c.json({
            ok: true,
            key,
            publicUrl
        }, 201);
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
const ORDER_STATUSES = [
    "placed",
    "confirmed",
    "packed",
    "shipped",
    "delivered",
    "cancelled"
];
const PRODUCT_STATUSES = [
    "active",
    "approved",
    "draft",
    "pending_review",
    "rejected",
    "suspended",
    "archived"
];
const PRODUCT_ICONS = new Set([
    "bag",
    "smartphone",
    "sneakers",
    "cooker",
    "grocery",
    "headphones"
]);
const ORDER_SELECT = `
  select o.id, o.ref, o.status, o.total, o.currency, o.created_at,
         o.address, o.city, o.phone,
         c.name as customer_name, c.email as customer_email,
         (select coalesce(sum(oi.quantity), 0) from order_items oi where oi.order_id = o.id) as item_count
    from orders o
    join customers c on c.id = o.customer_id`;
function mapOrder(row) {
    return {
        id: row.id,
        reference: row.ref,
        status: row.status,
        total: Number(row.total),
        currency: row.currency,
        createdAt: row.created_at,
        address: row.address,
        city: row.city,
        phone: row.phone ?? null,
        itemCount: Number(row.item_count ?? 0),
        customer: {
            name: row.customer_name ?? null,
            email: row.customer_email ?? null
        }
    };
}
const PRODUCT_SELECT = `
  select p.id, p.name, p.category_slug, p.seller, p.status, p.express,
         p.rating, p.reviews, p.created_at, p.location, p.badge, p.icon, p.blurb, p.specs,
         v.price, v.compare_at_price as old_price, v.is_available,
         (select url from product_images where product_id = p.id order by position asc limit 1) as image,
         (select i.quantity from inventory i where i.variant_id = v.id) as stock
    from products p
    left join lateral (
      select id, price, compare_at_price, is_available
        from product_variants
       where product_id = p.id
       order by is_default desc, created_at asc
       limit 1
    ) v on true`;
function mapProduct(row) {
    return {
        id: row.id,
        name: row.name,
        category: row.category_slug,
        seller: row.seller,
        status: row.status,
        express: Boolean(row.express),
        rating: Number(row.rating ?? 0),
        reviews: Number(row.reviews ?? 0),
        price: Number(row.price ?? 0),
        oldPrice: row.old_price === null || row.old_price === undefined ? null : Number(row.old_price),
        available: Boolean(row.is_available),
        image: row.image ?? null,
        stock: Number(row.stock ?? 0),
        location: row.location ?? null,
        badge: row.badge ?? null,
        icon: row.icon ?? "bag",
        blurb: row.blurb ?? "",
        specs: Array.isArray(row.specs) ? row.specs : []
    };
}
function text(value, max = 160) {
    return String(value ?? "").trim().slice(0, max);
}
/**
 * Normalises and validates the product fields shared by create and update.
 * Returns field errors so the form can highlight the exact input.
 */ function readProductBody(body = {}) {
    const price = Number(body.price);
    const hasOldPrice = body.oldPrice !== "" && body.oldPrice !== null && body.oldPrice !== undefined;
    const oldPrice = hasOldPrice ? Number(body.oldPrice) : null;
    const rawSpecs = Array.isArray(body.specs) ? body.specs : String(body.specs ?? "").split(/[\n,]+/);
    const specs = rawSpecs.map((entry)=>text(entry, 80)).filter(Boolean).slice(0, 12);
    const fields = {
        name: text(body.name, 120),
        category: text(body.category ?? body.categorySlug, 60),
        seller: text(body.seller, 120) || "Adom Supply",
        location: text(body.location, 120) || "Lagos",
        badge: text(body.badge, 40) || "New",
        icon: PRODUCT_ICONS.has(body.icon) ? body.icon : "bag",
        blurb: text(body.blurb, 320),
        specs,
        price,
        oldPrice,
        stock: Math.max(0, Math.floor(Number(body.stock ?? 0) || 0)),
        status: PRODUCT_STATUSES.includes(body.status) ? body.status : "draft",
        express: body.express === true || body.express === "true",
        image: text(body.image, 600) || null
    };
    const fieldErrors = {};
    if (fields.name.length < 2) fieldErrors.name = "Give this product a name.";
    if (!fields.category) fieldErrors.category = "Choose a category.";
    if (!Number.isFinite(fields.price) || fields.price < 0) {
        fieldErrors.price = "Enter a valid price in naira.";
    }
    if (fields.oldPrice !== null && (!Number.isFinite(fields.oldPrice) || fields.oldPrice < 0)) {
        fieldErrors.oldPrice = "Enter a valid compare-at price.";
    }
    return {
        fields,
        fieldErrors
    };
}
function productIdFor(name) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "product";
    return `${slug}-${crypto.randomUUID().slice(0, 8)}`;
}
async function writeProductMedia({ query }, productId, fields) {
    await query(`delete from product_images where product_id = $1`, [
        productId
    ]);
    if (fields.image) {
        await query(`insert into product_images (product_id, url, alt_text, position)
       values ($1, $2, $3, 0)`, [
            productId,
            fields.image,
            fields.name
        ]);
    }
}
adminRoutes.get("/admin/overview", async (c)=>{
    try {
        const auth = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireAdmin"])(c);
        if (auth.response) return auth.response;
        const { customer } = auth;
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(customer.env);
        try {
            const statsRows = await db.query(`select (select coalesce(sum(total), 0) from orders where status <> 'cancelled') as revenue,
                (select count(*) from orders) as order_count,
                (select count(*) from orders where status in ('placed', 'confirmed', 'packed')) as open_orders,
                (select count(*) from customers) as customer_count,
                (select count(*) from products) as product_count,
                (select count(*) from products where status = 'active') as live_product_count`);
            const stats = statsRows[0] ?? {};
            const recent = await db.query(`${ORDER_SELECT} order by o.created_at desc limit 6`);
            return c.json({
                stats: {
                    revenue: Number(stats.revenue ?? 0),
                    orders: Number(stats.order_count ?? 0),
                    openOrders: Number(stats.open_orders ?? 0),
                    customers: Number(stats.customer_count ?? 0),
                    products: Number(stats.product_count ?? 0),
                    liveProducts: Number(stats.live_product_count ?? 0)
                },
                recentOrders: recent.map(mapOrder)
            });
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
adminRoutes.get("/admin/orders", async (c)=>{
    try {
        const auth = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireAdmin"])(c);
        if (auth.response) return auth.response;
        const { customer } = auth;
        const status = ORDER_STATUSES.includes(c.req.query("status")) ? c.req.query("status") : "all";
        const query = String(c.req.query("q") ?? "").trim();
        const pattern = query ? `%${query}%` : "";
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(customer.env);
        try {
            const rows = await db.query(`${ORDER_SELECT}
          where ($1 = 'all' or o.status = $1)
            and ($2 = '' or o.ref ilike $3 or c.name ilike $3 or c.email ilike $3)
          order by o.created_at desc
          limit 120`, [
                status,
                query,
                pattern
            ]);
            return c.json({
                orders: rows.map(mapOrder)
            });
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
adminRoutes.patch("/admin/orders/:id/status", async (c)=>{
    try {
        const auth = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireAdmin"])(c);
        if (auth.response) return auth.response;
        const { customer } = auth;
        const body = await c.req.json().catch(()=>({}));
        const status = String(body.status ?? "").trim().toLowerCase();
        if (!ORDER_STATUSES.includes(status)) {
            return c.json({
                error: "Choose a valid order status."
            }, 400);
        }
        const orderId = c.req.param("id");
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(customer.env);
        try {
            const updated = await db.transaction(async ({ query })=>{
                const rows = await query(`select id, ref, status from orders where id = $1 limit 1 for update`, [
                    orderId
                ]);
                const existing = rows[0];
                if (!existing) return null;
                await query(`update orders set status = $1, updated_at = now() where id = $2`, [
                    status,
                    orderId
                ]);
                await query(`insert into order_status_history (order_id, from_status, to_status)
           values ($1, $2, $3)`, [
                    orderId,
                    existing.status,
                    status
                ]);
                await query(`insert into audit_logs (actor_subject, action, entity_type, entity_id, metadata)
           values ($1, $2, $3, $4, $5)`, [
                    customer.customer.auth_subject,
                    "order.status.updated",
                    "order",
                    orderId,
                    JSON.stringify({
                        from: existing.status,
                        to: status
                    })
                ]);
                return {
                    ...existing,
                    status
                };
            });
            if (!updated) return c.json({
                error: "Order not found."
            }, 404);
            return c.json({
                ok: true,
                order: {
                    id: updated.id,
                    reference: updated.ref,
                    status: updated.status
                }
            });
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
adminRoutes.get("/admin/products", async (c)=>{
    try {
        const auth = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireAdmin"])(c);
        if (auth.response) return auth.response;
        const { customer } = auth;
        const status = PRODUCT_STATUSES.includes(c.req.query("status")) ? c.req.query("status") : "all";
        const query = String(c.req.query("q") ?? "").trim();
        const pattern = query ? `%${query}%` : "";
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(customer.env);
        try {
            const rows = await db.query(`${PRODUCT_SELECT}
          where ($1 = '' or p.name ilike $2 or p.seller ilike $2 or p.category_slug ilike $2)
            and ($3 = 'all' or p.status = $3)
          order by p.created_at desc
          limit 120`, [
                query,
                pattern,
                status
            ]);
            return c.json({
                products: rows.map(mapProduct)
            });
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
adminRoutes.patch("/admin/products/:id/status", async (c)=>{
    try {
        const auth = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireAdmin"])(c);
        if (auth.response) return auth.response;
        const { customer } = auth;
        const body = await c.req.json().catch(()=>({}));
        const status = String(body.status ?? "").trim().toLowerCase();
        if (!PRODUCT_STATUSES.includes(status)) {
            return c.json({
                error: "Choose a valid product status."
            }, 400);
        }
        const productId = c.req.param("id");
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(customer.env);
        try {
            const rows = await db.query(`update products set status = $1, updated_at = now()
          where id = $2
          returning id, name, status`, [
                status,
                productId
            ]);
            const updated = rows[0];
            if (!updated) return c.json({
                error: "Product not found."
            }, 404);
            await db.query(`insert into audit_logs (actor_subject, action, entity_type, entity_id, metadata)
         values ($1, $2, $3, $4, $5)`, [
                customer.customer.auth_subject,
                "product.status.updated",
                "product",
                productId,
                JSON.stringify({
                    status
                })
            ]);
            return c.json({
                ok: true,
                product: {
                    id: updated.id,
                    name: updated.name,
                    status: updated.status
                }
            });
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
/**
 * Moderation workflow (directive Part 9): approve / reject / suspend a product.
 * Seller submissions enter `pending_review` and only become publicly visible
 * after an administrator approves them here. Every decision is recorded in
 * product_moderation_history and audit_logs with the administrator identity.
 */ adminRoutes.post("/admin/products/:id/moderate", async (c)=>{
    try {
        const auth = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireAdmin"])(c);
        if (auth.response) return auth.response;
        const { customer } = auth;
        const body = await c.req.json().catch(()=>({}));
        const action = String(body.action ?? "").trim().toLowerCase();
        const target = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$marketplace$2f$moderation$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["moderationTargetStatus"])(action);
        if (!target || !(0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$marketplace$2f$moderation$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["isProductStatus"])(target)) {
            return c.json({
                error: "Choose a moderation action: approve, reject, suspend, restore or archive."
            }, 400);
        }
        const reason = String(body.reason ?? "").trim().slice(0, 1000) || null;
        if (action === "reject" && !reason) {
            return c.json({
                error: "A rejection reason is required so the seller can correct the listing."
            }, 400);
        }
        const productId = c.req.param("id");
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(customer.env);
        try {
            const updated = await db.transaction(async ({ query })=>{
                const rows = await query(`select id, name, status from products where id = $1 limit 1 for update`, [
                    productId
                ]);
                const existing = rows[0];
                if (!existing) return null;
                if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$marketplace$2f$moderation$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["canTransitionProduct"])(existing.status, target)) {
                    return {
                        invalidTransition: true,
                        from: existing.status,
                        to: target
                    };
                }
                await query(`update products set status = $1, updated_at = now() where id = $2`, [
                    target,
                    productId
                ]);
                // History table arrives with migration 0006; tolerate its absence so
                // moderation still works before the migration is applied.
                try {
                    await query(`insert into product_moderation_history (product_id, actor_subject, action, from_status, to_status, reason) values ($1, $2, $3, $4, $5, $6)`, [
                        productId,
                        customer.customer.auth_subject,
                        action,
                        existing.status,
                        target,
                        reason
                    ]);
                } catch  {
                // product_moderation_history not migrated yet; audit trail below still applies.
                }
                await query(`insert into audit_logs (actor_subject, action, entity_type, entity_id, metadata) values ($1, $2, $3, $4, $5)`, [
                    customer.customer.auth_subject,
                    `product.moderation.${action}`,
                    "product",
                    productId,
                    JSON.stringify({
                        from: existing.status,
                        to: target,
                        reason
                    })
                ]);
                return {
                    ...existing,
                    status: target
                };
            });
            if (!updated) return c.json({
                error: "Product not found."
            }, 404);
            if (updated.invalidTransition) {
                return c.json({
                    error: `Cannot move a product from ${updated.from} to ${updated.to}.`
                }, 409);
            }
            return c.json({
                ok: true,
                product: {
                    id: updated.id,
                    name: updated.name,
                    status: updated.status
                }
            });
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
adminRoutes.get("/admin/categories", async (c)=>{
    try {
        const auth = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireAdmin"])(c);
        if (auth.response) return auth.response;
        const { customer } = auth;
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(customer.env);
        try {
            let rows = [];
            try {
                rows = await db.query(`select slug, name, icon from product_categories where is_active = true order by sort_order asc`);
            } catch  {
                rows = [];
            }
            if (!rows.length) {
                try {
                    rows = await db.query(`select slug, name, null as icon from categories where is_active = true order by name asc`);
                } catch  {
                    rows = [];
                }
            }
            const merged = new Map();
            for (const row of rows){
                merged.set(row.slug, {
                    id: row.slug,
                    label: row.name,
                    icon: row.icon ?? "bag"
                });
            }
            for (const category of __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$catalog$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["CATEGORY_LIST"]){
                if (!merged.has(category.id)) {
                    merged.set(category.id, {
                        id: category.id,
                        label: category.label,
                        icon: "bag"
                    });
                }
            }
            return c.json({
                categories: [
                    ...merged.values()
                ]
            });
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
adminRoutes.post("/admin/products", async (c)=>{
    try {
        const auth = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireAdmin"])(c);
        if (auth.response) return auth.response;
        const { customer } = auth;
        const body = await c.req.json().catch(()=>({}));
        const { fields, fieldErrors } = readProductBody(body);
        if (Object.keys(fieldErrors).length) {
            return c.json({
                error: "Please fix the highlighted fields and try again.",
                fieldErrors
            }, 400);
        }
        const productId = productIdFor(fields.name);
        const sku = `ADOM-${productId.toUpperCase().replace(/[^A-Z0-9]/g, "-")}`;
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(customer.env);
        try {
            const created = await db.transaction(async ({ query })=>{
                // A category added from the form must exist before the product FK is checked
                await query(`insert into categories (slug, name) values ($1, $2) on conflict (slug) do nothing`, [
                    fields.category,
                    fields.category.replace(/-/g, " ")
                ]);
                await query(`insert into products
             (id, category_slug, name, seller, location, badge, icon, rating, reviews, express, blurb, specs, status)
           values ($1, $2, $3, $4, $5, $6, $7, 0, 0, $8, $9, $10::jsonb, $11)`, [
                    productId,
                    fields.category,
                    fields.name,
                    fields.seller,
                    fields.location,
                    fields.badge,
                    fields.icon,
                    fields.express,
                    fields.blurb,
                    JSON.stringify(fields.specs),
                    fields.status
                ]);
                const variants = await query(`insert into product_variants
             (product_id, sku, name, price, compare_at_price, is_default, is_available)
           values ($1, $2, 'Default', $3, $4, true, true)
           returning id`, [
                    productId,
                    sku,
                    fields.price,
                    fields.oldPrice
                ]);
                const variant = variants[0];
                if (!variant) throw new Error("Could not create the product variant.");
                await query(`insert into inventory (variant_id, quantity) values ($1, $2)
           on conflict (variant_id) do update set quantity = excluded.quantity, updated_at = now()`, [
                    variant.id,
                    fields.stock
                ]);
                await writeProductMedia({
                    query
                }, productId, fields);
                await query(`insert into audit_logs (actor_subject, action, entity_type, entity_id, metadata)
           values ($1, $2, $3, $4, $5)`, [
                    customer.customer.auth_subject,
                    "product.created",
                    "product",
                    productId,
                    JSON.stringify({
                        name: fields.name,
                        status: fields.status
                    })
                ]);
                return {
                    id: productId,
                    name: fields.name,
                    status: fields.status
                };
            });
            return c.json({
                ok: true,
                product: created
            }, 201);
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
adminRoutes.patch("/admin/products/:id", async (c)=>{
    try {
        const auth = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireAdmin"])(c);
        if (auth.response) return auth.response;
        const { customer } = auth;
        const body = await c.req.json().catch(()=>({}));
        const { fields, fieldErrors } = readProductBody(body);
        if (Object.keys(fieldErrors).length) {
            return c.json({
                error: "Please fix the highlighted fields and try again.",
                fieldErrors
            }, 400);
        }
        const productId = c.req.param("id");
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(customer.env);
        try {
            const updated = await db.transaction(async ({ query })=>{
                const existingRows = await query(`select id from products where id = $1 limit 1`, [
                    productId
                ]);
                if (!existingRows[0]) return null;
                await query(`insert into categories (slug, name) values ($1, $2) on conflict (slug) do nothing`, [
                    fields.category,
                    fields.category.replace(/-/g, " ")
                ]);
                await query(`update products
              set category_slug = $1, name = $2, seller = $3, location = $4,
                  badge = $5, icon = $6, express = $7, blurb = $8, specs = $9::jsonb,
                  status = $10, updated_at = now()
            where id = $11`, [
                    fields.category,
                    fields.name,
                    fields.seller,
                    fields.location,
                    fields.badge,
                    fields.icon,
                    fields.express,
                    fields.blurb,
                    JSON.stringify(fields.specs),
                    fields.status,
                    productId
                ]);
                const variants = await query(`select id from product_variants
            where product_id = $1
            order by is_default desc, created_at asc
            limit 1`, [
                    productId
                ]);
                const variant = variants[0];
                if (variant) {
                    await query(`update product_variants
                set price = $1, compare_at_price = $2, is_available = true, updated_at = now()
              where id = $3`, [
                        fields.price,
                        fields.oldPrice,
                        variant.id
                    ]);
                    await query(`insert into inventory (variant_id, quantity) values ($1, $2)
             on conflict (variant_id) do update set quantity = excluded.quantity, updated_at = now()`, [
                        variant.id,
                        fields.stock
                    ]);
                }
                await writeProductMedia({
                    query
                }, productId, fields);
                await query(`insert into audit_logs (actor_subject, action, entity_type, entity_id, metadata)
           values ($1, $2, $3, $4, $5)`, [
                    customer.customer.auth_subject,
                    "product.updated",
                    "product",
                    productId,
                    JSON.stringify({
                        status: fields.status,
                        price: fields.price
                    })
                ]);
                return {
                    id: productId,
                    name: fields.name,
                    status: fields.status
                };
            });
            if (!updated) return c.json({
                error: "Product not found."
            }, 404);
            return c.json({
                ok: true,
                product: updated
            });
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
adminRoutes.delete("/admin/products/:id", async (c)=>{
    try {
        const auth = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireAdmin"])(c);
        if (auth.response) return auth.response;
        const { customer } = auth;
        const productId = c.req.param("id");
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(customer.env);
        try {
            const rows = await db.query(`delete from products where id = $1 returning id, name`, [
                productId
            ]);
            const removed = rows[0];
            if (!removed) return c.json({
                error: "Product not found."
            }, 404);
            await db.query(`insert into audit_logs (actor_subject, action, entity_type, entity_id, metadata)
         values ($1, $2, $3, $4, $5)`, [
                customer.customer.auth_subject,
                "product.deleted",
                "product",
                productId,
                JSON.stringify({
                    name: removed.name
                })
            ]);
            return c.json({
                ok: true
            });
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),"[project]/api/auth/google/callback/index.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__,
    "googleCallbackRoute",
    ()=>googleCallbackRoute
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/hono.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/http.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/central-auth.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$application$2d$google$2d$login$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/lib/auth/application-google-login-cookie.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/lib/auth/registration-cookie.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$account$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/lib/auth/account-store.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$session$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/lib/auth/session-store.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$flow$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/lib/auth/registration-flow.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$safe$2d$return$2d$to$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/lib/auth/safe-return-to.ts [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$account$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$session$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$account$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$session$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
;
;
;
;
;
;
;
const LOCAL_APPLICATION_SESSION_MS = 24 * 60 * 60 * 1000;
const googleCallbackRoute = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Hono"]();
googleCallbackRoute.get("/", async (c)=>{
    const scope = "google_callback";
    try {
        const env = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["envOf"])(c);
        const secure = new URL(c.req.url).protocol === "https:" || c.req.header("cf-connecting-ip") !== undefined;
        const url = new URL(c.req.url);
        const code = url.searchParams.get("code")?.trim() ?? "";
        const state = url.searchParams.get("state");
        const origin = env.ADOM_FRONTEND_ORIGIN || (typeof process !== "undefined" ? process.env.ADOM_FRONTEND_ORIGIN : undefined);
        if (!origin) {
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logApiError"])(scope, new Error("ADOM_FRONTEND_ORIGIN is not configured."));
            return c.json({
                error: "Authentication configuration is missing."
            }, 500, {
                "Cache-Control": "no-store"
            });
        }
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logStage"])(scope, "parsing_callback", {
            hasCode: Boolean(code),
            hasState: Boolean(state)
        });
        const cookies = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["parseCookies"])(c.req.header("cookie") ?? "");
        const appendClearCookies = (headers)=>{
            headers.append("set-cookie", __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["GOOGLE_STATE_COOKIE"] + "=; " + (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["clearCookieHeader"])(env, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["GOOGLE_STATE_COOKIE"], "/", secure));
            headers.append("set-cookie", __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$application$2d$google$2d$login$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE"] + "=; " + (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$application$2d$google$2d$login$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["clearApplicationGoogleLoginCookieOptions"])(env, secure));
            headers.append("set-cookie", __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ADOM_REGISTRATION_COOKIE"] + "=; " + (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["clearRegistrationCookieOptions"])(env, secure));
            headers.append("set-cookie", "adom_auth_return_to=; " + (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["clearCookieHeader"])(env, "adom_auth_return_to", "/", secure));
            return headers;
        };
        function redirectTo(path, clearRegistration, sessionCookie) {
            const headers = appendClearCookies(new Headers());
            headers.set("Location", new URL(path, origin).toString());
            headers.set("Cache-Control", "no-store");
            headers.set("Referrer-Policy", "no-referrer");
            if (sessionCookie) {
                headers.append("set-cookie", sessionCookie);
            }
            if (clearRegistration) {
                headers.append("set-cookie", __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ADOM_REGISTRATION_COOKIE"] + "=; " + (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["clearRegistrationCookieOptions"])(env, secure));
            }
            return new Response(null, {
                status: 302,
                headers
            });
        }
        if (!code) {
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logStage"])(scope, "missing_authorization_code");
            return redirectTo(origin + "/account?auth_error=oauth_failed");
        }
        const registrationCookie = cookies[__TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ADOM_REGISTRATION_COOKIE"]];
        const appLoginCookie = cookies[__TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$application$2d$google$2d$login$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE"]];
        const registration = registrationCookie ? await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["openRegistration"])(env, registrationCookie) : null;
        const appLoginTransaction = appLoginCookie ? await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$application$2d$google$2d$login$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["openApplicationGoogleLoginTransaction"])(env, appLoginCookie) : null;
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logStage"])(scope, "resolved_transactions", {
            hasRegistrationCookie: Boolean(registrationCookie),
            hasAppLoginCookie: Boolean(appLoginCookie),
            hasRegistration: Boolean(registration),
            hasAppLoginTransaction: Boolean(appLoginTransaction)
        });
        if (registration) {
            if (!state) {
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logStage"])(scope, "registration_missing_state");
                return redirectTo(origin + "/account?auth_error=oauth_failed");
            }
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logStage"])(scope, "completing_registration_link");
            try {
                const sessionResult = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$flow$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["completeGoogleLink"])(env, code, registration.centralIdentityId, registration.accountId, registration.continuationToken, {
                    exchange: (code)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["centralAuthGoogleExchange"])(env, code),
                    getIdentity: (accessToken)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["centralAuthMe"])(env, accessToken),
                    ensureAccount: (identity)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$account$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ensureLocalAccount"])(env, identity),
                    createSession: (input)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$session$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createSession"])({
                            env,
                            userId: input.userId,
                            accessToken: input.accessToken,
                            refreshToken: input.refreshToken,
                            accessTokenExpiresAt: input.accessTokenExpiresAt,
                            expiresAt: input.expiresAt,
                            userAgent: input.userAgent,
                            secure
                        })
                }, c.req.header("user-agent"), secure);
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logStage"])(scope, "registration_link_completed");
                return redirectTo(origin + (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$safe$2d$return$2d$to$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSafeAuthReturnTo"])(registration.returnTo, "/"), true, sessionResult.cookieHeader);
            } catch (error) {
                if (error instanceof __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["CentralAuthError"]) {
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logApiError"])(scope, error);
                    console.warn("Adom Google callback rejected by Central Auth:", {
                        status: error.status
                    });
                } else {
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logApiError"])(scope, error);
                    console.error("Adom Google callback failed:", {
                        errorName: error instanceof Error ? error.name : "UnknownError"
                    });
                }
                return redirectTo(origin + "/account?auth_error=oauth_failed");
            }
        }
        if (appLoginTransaction) {
            const stateMatches = Boolean(state && (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$application$2d$google$2d$login$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["matchesApplicationGoogleLoginState"])(appLoginTransaction.state, state));
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logStage"])(scope, "app_login_state_check", {
                hasState: Boolean(state),
                stateMatches
            });
            if (!stateMatches) {
                return redirectTo(origin + "/account?auth_error=oauth_failed");
            }
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logStage"])(scope, "exchanging_authorization_code");
            try {
                const result = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["centralAuthGoogleExchange"])(env, code);
                const identityId = typeof result.identity.id === "string" ? result.identity.id.trim() : "";
                if (!identityId) {
                    throw new Error("Central Auth returned no authoritative identity ID.");
                }
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logStage"])(scope, "provisioning_account");
                const account = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$account$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ensureLocalAccount"])(env, {
                    id: identityId,
                    email: null
                });
                const expiresAt = new Date(Date.now() + LOCAL_APPLICATION_SESSION_MS);
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logStage"])(scope, "creating_session");
                const session = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$session$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createSession"])({
                    env,
                    userId: account.id,
                    authMode: "local_application_google",
                    expiresAt,
                    userAgent: c.req.header("user-agent"),
                    secure
                });
                const returnToCookie = cookies["adom_auth_return_to"];
                const next = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$safe$2d$return$2d$to$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSafeAuthReturnTo"])(returnToCookie, "/");
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logStage"])(scope, "google_sign_in_complete");
                return redirectTo(origin + next, false, session.cookieHeader);
            } catch (error) {
                if (error instanceof __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["CentralAuthError"]) {
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logApiError"])(scope, error);
                    console.warn("Adom application Google callback rejected by Central Auth:", {
                        status: error.status
                    });
                } else {
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logApiError"])(scope, error);
                    console.error("Adom application Google callback failed:", {
                        errorName: error instanceof Error ? error.name : "UnknownError"
                    });
                }
                return redirectTo(origin + "/account?auth_error=oauth_failed");
            }
        }
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logStage"])(scope, "no_applicable_transaction", {
            hasRegistrationCookie: Boolean(registrationCookie),
            hasAppLoginCookie: Boolean(appLoginCookie),
            hasRegistration: Boolean(registration),
            hasAppLoginTransaction: Boolean(appLoginTransaction),
            hasCode: Boolean(code),
            hasState: Boolean(state)
        });
        return redirectTo(origin + "/account?auth_error=oauth_failed");
    } catch (error) {
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logApiError"])(scope, error);
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
const __TURBOPACK__default__export__ = googleCallbackRoute;
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),"[project]/api/auth/google/login/start/index.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__,
    "googleLoginStartRoute",
    ()=>googleLoginStartRoute
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/hono.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/http.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/central-auth.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$application$2d$google$2d$login$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/lib/auth/application-google-login-cookie.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$safe$2d$return$2d$to$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/lib/auth/safe-return-to.ts [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
;
;
;
const googleLoginStartRoute = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Hono"]();
googleLoginStartRoute.post("/", async (c)=>{
    try {
        const env = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["envOf"])(c);
        const url = new URL(c.req.url);
        const nextParam = url.searchParams.get("next");
        const secure = new URL(c.req.url).protocol === "https:" || c.req.header("cf-connecting-ip") !== undefined;
        const backendOrigin = env.ADOM_BACKEND_ORIGIN || (typeof process !== "undefined" ? process.env.ADOM_BACKEND_ORIGIN : undefined);
        if (!backendOrigin) {
            throw new Error("ADOM_BACKEND_ORIGIN is not configured.");
        }
        const callbackUri = new URL("/api/auth/google/callback", backendOrigin).toString();
        const { transaction, sealed } = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$application$2d$google$2d$login$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createApplicationGoogleLoginTransaction"])(env);
        const result = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["centralAuthGoogleStart"])(env, callbackUri, transaction.state);
        const authorizationUrl = new URL(result.authorizationUrl);
        if (authorizationUrl.protocol !== "https:") {
            throw new Error("Invalid Google authorization URL protocol.");
        }
        const response = c.json({
            authorizationUrl: authorizationUrl.toString()
        }, {
            headers: {
                "Cache-Control": "no-store"
            }
        });
        response.headers.set("set-cookie", __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$application$2d$google$2d$login$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE"] + "=" + sealed + "; " + (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$application$2d$google$2d$login$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["applicationGoogleLoginCookieOptions"])(env, secure));
        const returnTo = nextParam ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$safe$2d$return$2d$to$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSafeAuthReturnTo"])(nextParam) : null;
        if (returnTo) {
            response.headers.append("set-cookie", "adom_auth_return_to=" + encodeURIComponent(returnTo) + "; " + (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$application$2d$google$2d$login$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["applicationGoogleLoginCookieOptions"])(env, secure));
        }
        return response;
    } catch (error) {
        if (error instanceof __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["CentralAuthError"]) {
            return c.json({
                error: "Google sign-in is unavailable Please try again."
            }, error.status >= 400 && error.status <= 599 ? error.status : 502, {
                "Cache-Control": "no-store"
            });
        }
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
const __TURBOPACK__default__export__ = googleLoginStartRoute;
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),"[project]/api/auth/google/register/start/index.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__,
    "googleRegisterStartRoute",
    ()=>googleRegisterStartRoute
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/hono.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/http.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/central-auth.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/lib/auth/registration-cookie.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$application$2d$google$2d$login$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/lib/auth/application-google-login-cookie.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$safe$2d$return$2d$to$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/lib/auth/safe-return-to.ts [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
;
;
;
;
;
const googleRegisterStartRoute = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Hono"]();
googleRegisterStartRoute.post("/", async (c)=>{
    try {
        const env = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["envOf"])(c);
        const url = new URL(c.req.url);
        const nextParam = url.searchParams.get("next");
        const secure = new URL(c.req.url).protocol === "https:" || c.req.header("cf-connecting-ip") !== undefined;
        const callbackUri = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["googleCallbackUrl"])(env);
        const cookieHeader = c.req.header("cookie") ?? "";
        const cookies = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["parseCookies"])(cookieHeader);
        const registration = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["openRegistration"])(env, cookies[__TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ADOM_REGISTRATION_COOKIE"]]);
        if (!registration) {
            return c.json({
                error: "Your registration link expired Please create your account again."
            }, 410, {
                "Cache-Control": "no-store"
            });
        }
        const result = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["centralAuthGoogleStart"])(env, callbackUri, registration.continuationToken);
        const authorizationUrl = new URL(result.authorizationUrl);
        if (authorizationUrl.protocol !== "https:") {
            throw new Error("Invalid authorization URL protocol.");
        }
        const response = c.json({
            authorizationUrl: authorizationUrl.toString()
        }, {
            headers: {
                "Cache-Control": "no-store"
            }
        });
        const returnTo = nextParam ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$safe$2d$return$2d$to$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSafeAuthReturnTo"])(nextParam) : null;
        if (returnTo) {
            response.headers.append("set-cookie", "adom_auth_return_to=" + encodeURIComponent(returnTo) + "; " + (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$application$2d$google$2d$login$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["applicationGoogleLoginCookieOptions"])(env, secure));
        }
        return response;
    } catch (error) {
        if (error instanceof __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["CentralAuthError"]) {
            return c.json({
                error: "Unable to start Google linking Please try again."
            }, error.status >= 400 && error.status <= 599 ? error.status : 502, {
                "Cache-Control": "no-store"
            });
        }
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
const __TURBOPACK__default__export__ = googleRegisterStartRoute;
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),"[project]/api/auth/index.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
__turbopack_context__.s([
    "authRoutes",
    ()=>authRoutes,
    "default",
    ()=>__TURBOPACK__default__export__
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/hono.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$login$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/api/auth/login/index.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$register$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/api/auth/register/index.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$logout$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/api/auth/logout/index.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$session$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/api/auth/session/index.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$google$2f$login$2f$start$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/api/auth/google/login/start/index.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$google$2f$register$2f$start$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/api/auth/google/register/start/index.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$google$2f$callback$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/api/auth/google/callback/index.mjs [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$login$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$register$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$logout$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$session$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$google$2f$login$2f$start$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$google$2f$register$2f$start$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$google$2f$callback$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$login$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$register$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$logout$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$session$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$google$2f$login$2f$start$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$google$2f$register$2f$start$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$google$2f$callback$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
;
;
;
;
;
;
const authRoutes = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Hono"]();
authRoutes.route("/login", __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$login$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["loginRoute"]);
authRoutes.route("/register", __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$register$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["registerRoute"]);
authRoutes.route("/logout", __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$logout$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logoutRoute"]);
authRoutes.route("/session", __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$session$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["sessionRoute"]);
authRoutes.route("/google/login", __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$google$2f$login$2f$start$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["googleLoginStartRoute"]);
authRoutes.route("/google/register", __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$google$2f$register$2f$start$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["googleRegisterStartRoute"]);
authRoutes.route("/google/callback", __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$google$2f$callback$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["googleCallbackRoute"]);
const __TURBOPACK__default__export__ = authRoutes;
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),"[project]/api/auth/login/index.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__,
    "loginRoute",
    ()=>loginRoute
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/hono.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/http.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/central-auth.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$account$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/lib/auth/account-store.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$session$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/lib/auth/session-store.mjs [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$account$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$session$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$account$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$session$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
;
;
;
const loginRoute = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Hono"]();
const scope = "login";
loginRoute.post("/", async (c)=>{
    try {
        const body = await c.req.json().catch(()=>null);
        const xedruoId = typeof body.xedruoId === "string" ? body.xedruoId.trim() : "";
        const password = typeof body.password === "string" ? body.password : "";
        if (!xedruoId || !password) {
            return c.json({
                error: "Xedruo ID and password are required."
            }, 400);
        }
        const env = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["envOf"])(c);
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logApiError"])(scope, new Error("Calling Central Auth login"));
        const result = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["centralAuthLogin"])(env, xedruoId, password, c.req.header("user-agent"));
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logApiError"])(scope, new Error("Calling Central Auth me"));
        const identity = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["centralAuthMe"])(env, result.tokens.accessToken);
        if (identity.user.id !== result.user.id) {
            return c.json({
                error: "Identity verification failed."
            }, 401);
        }
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logApiError"])(scope, new Error("Provisioning Adom account"));
        const account = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$account$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ensureLocalAccount"])(env, {
            id: identity.user.id,
            email: identity.user.email ?? null
        });
        const expiresAt = new Date(result.session.expiresAt);
        if (!Number.isFinite(expiresAt.getTime()) || expiresAt <= new Date()) {
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logApiError"])(scope, new Error("Invalid session expiry from Central Auth"));
            throw new Error("Central Auth returned an invalid session expiry.");
        }
        const secure = new URL(c.req.url).protocol === "https:" || c.req.header("cf-connecting-ip") !== undefined;
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logApiError"])(scope, new Error("Creating Adom session"));
        const session = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$session$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createSession"])({
            env,
            userId: account.id,
            accessToken: result.tokens.accessToken,
            refreshToken: result.tokens.refreshToken,
            accessTokenExpiresAt: new Date(Date.now() + result.tokens.expiresIn * 1000),
            expiresAt,
            userAgent: c.req.header("user-agent"),
            secure
        });
        c.header("set-cookie", session.cookieHeader);
        return c.json({
            success: true
        });
    } catch (error) {
        if (error instanceof __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["CentralAuthError"]) {
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logApiError"])(scope, error);
            if (error.status === 401) {
                return c.json({
                    error: "Authentication failed."
                }, 401);
            }
            return c.json({
                error: error.message
            }, error.status);
        }
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logApiError"])(scope, error);
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
const __TURBOPACK__default__export__ = loginRoute;
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),"[project]/api/auth/logout/index.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__,
    "logoutRoute",
    ()=>logoutRoute
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/hono.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/http.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/central-auth.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$session$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/lib/auth/session-store.mjs [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$session$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$session$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
;
;
const logoutRoute = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Hono"]();
logoutRoute.post("/", async (c)=>{
    try {
        const env = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["envOf"])(c);
        const secure = new URL(c.req.url).protocol === "https:" || c.req.header("cf-connecting-ip") !== undefined;
        const context = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$session$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getCurrentSession"])(env, c.req.header("cookie") ?? "");
        const clearCookie = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$session$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["revokeSession"])(env, c.req.header("cookie") ?? "", secure);
        if (context && context.session.accessToken) {
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["centralAuthLogout"])(env, context.session.accessToken);
        }
        c.header("set-cookie", clearCookie);
        return c.json({
            ok: true
        });
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
const __TURBOPACK__default__export__ = logoutRoute;
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),"[project]/api/auth/register/index.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__,
    "registerRoute",
    ()=>registerRoute
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/hono.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/http.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/central-auth.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$flow$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/lib/auth/registration-flow.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$account$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/lib/auth/account-store.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/lib/auth/registration-cookie.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$phone$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/lib/auth/registration-phone.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$safe$2d$return$2d$to$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/lib/auth/safe-return-to.ts [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$account$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$account$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
;
;
;
;
;
;
;
const registerRoute = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Hono"]();
registerRoute.post("/", async (c)=>{
    try {
        const env = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["envOf"])(c);
        const secure = new URL(c.req.url).protocol === "https:" || c.req.header("cf-connecting-ip") !== undefined;
        const body = await c.req.json().catch(()=>null);
        const phoneNumber = typeof body.phoneNumber === "string" ? body.phoneNumber.trim() : "";
        const countryCode = typeof body.countryCode === "string" ? body.countryCode.trim().toUpperCase() : "";
        const password = typeof body.password === "string" ? body.password : "";
        const displayName = typeof body.displayName === "string" ? body.displayName.trim() : typeof body.name === "string" ? body.name.trim() : "";
        const returnTo = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$safe$2d$return$2d$to$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSafeAuthReturnTo"])(body.returnTo);
        const cookies = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["parseCookies"])(c.req.header("cookie") ?? "");
        const existingRegistration = cookies[__TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ADOM_REGISTRATION_COOKIE"]] ? await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["openRegistration"])(env, cookies[__TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ADOM_REGISTRATION_COOKIE"]]) : null;
        // If a valid registration continuation cookie already exists, skip Central
        // Auth registration and proceed directly to Google linking This handles
        // interruption and retry: the user already created a pending identity but
        // did not complete Google linking
        if (existingRegistration) {
            const response = c.json({
                success: true,
                next: "google_link"
            }, 201);
            response.headers.set("set-cookie", __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ADOM_REGISTRATION_COOKIE"] + "=" + existingRegistration.continuationToken + "; " + (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["registrationCookieOptions"])(env, secure));
            return response;
        }
        const scope1 = "register";
        if (!password || password.length < 8 || password.length > 1024) {
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logApiError"])(scope1, new Error("Password validation failed"));
            return c.json({
                error: "Password must be between 8 and 1024 characters."
            }, 400);
        }
        if (!countryCode || !phoneNumber) {
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logApiError"])(scope1, new Error("Phone/country validation failed"));
            return c.json({
                error: "Choose a country and enter a phone number."
            }, 400);
        }
        if (!displayName || displayName.length > 120) {
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logApiError"])(scope1, new Error("Display name validation failed"));
            return c.json({
                error: "Enter a valid display name."
            }, 400);
        }
        const normalizedPhone = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$phone$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["normalizeRegistrationPhone"])(phoneNumber, countryCode);
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logApiError"])(scope1, new Error("Calling Central Auth registration"));
        const registration = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$flow$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["completeRegistration"])(env, {
            phoneNumber: normalizedPhone,
            countryCode,
            password,
            displayName
        }, {
            register: (input)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["centralAuthRegister"])(env, input),
            ensureAccount: (identity)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$account$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ensureLocalAccount"])(env, identity)
        });
        const response = c.json({
            success: true,
            next: "google_link"
        }, 201);
        response.headers.set("set-cookie", __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ADOM_REGISTRATION_COOKIE"] + "=" + await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["sealRegistration"])(env, {
            ...registration,
            returnTo
        }) + "; " + (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$registration$2d$cookie$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["registrationCookieOptions"])(env, secure));
        return response;
    } catch (error) {
        if (error instanceof __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["CentralAuthError"]) {
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logApiError"])(scope, error);
            const status = error.status >= 400 && error.status <= 599 ? error.status : 502;
            const messages = {
                400: "Check your phone number, country, display name, and password, then try again.",
                409: "These details are already linked to an Adom identity Try signing in or continuing an existing Google link.",
                422: "Check your phone number, country, display name, and password, then try again.",
                429: "Too many registration attempts Please wait before trying again."
            };
            const message = messages[status] ?? (status === 429 ? "Too many authentication requests Please wait before trying again." : status === 401 || status === 403 ? "Authentication could not be completed Check your credentials and try again." : status === 400 || status === 422 ? "The authentication request could not be completed Check your details and try again." : status === 409 ? "These account details are already in use." : "The authentication service is temporarily unavailable Please try again later.");
            return c.json({
                error: message
            }, status, {
                "Cache-Control": "no-store"
            });
        }
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
const __TURBOPACK__default__export__ = registerRoute;
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),"[project]/api/auth/session/index.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__,
    "sessionRoute",
    ()=>sessionRoute
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/hono.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/http.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$session$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/lib/auth/session-store.mjs [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$session$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$session$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
;
const sessionRoute = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Hono"]();
sessionRoute.get("/", async (c)=>{
    try {
        const env = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["envOf"])(c);
        const context = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$session$2d$store$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getCurrentSession"])(env, c.req.header("cookie") ?? "");
        if (!context) return c.json({
            error: "Not authenticated."
        }, 401);
        return c.json({
            user: context.user,
            session: context.session
        });
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
const __TURBOPACK__default__export__ = sessionRoute;
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),"[project]/api/customers/index.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
__turbopack_context__.s([
    "customerRoutes",
    ()=>customerRoutes
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/hono.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/database/client/index.mjs [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/http.mjs [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
;
const customerRoutes = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Hono"]();
const COUNTRY_CODE_PATTERN = /^[A-Z]{2}$/;
async function loadDefaultAddress(db, customerId) {
    const rows = await db.query(`select id, recipient, phone, address, city, region, country_code
       from customer_addresses
      where customer_id = $1
      order by is_default desc, updated_at desc
      limit 1`, [
        customerId
    ]);
    return rows[0] ?? null;
}
async function profileFor(db, customer) {
    const rows = await db.query(`select id, name, phone from customers where id = $1 limit 1`, [
        customer.customer.id
    ]);
    const current = rows[0] ?? customer.customer;
    const address = await loadDefaultAddress(db, customer.customer.id);
    const role = customer.session.role ?? "customer";
    return {
        id: current.id,
        name: current.name,
        email: customer.session.email,
        phone: address?.phone || current.phone || customer.session.phone_number || null,
        recipient: address?.recipient ?? null,
        address: address?.address ?? null,
        city: address?.city ?? null,
        region: address?.region ?? null,
        countryCode: address?.country_code ?? customer.session.country_code ?? null,
        role
    };
}
customerRoutes.get("/customers", async (c)=>{
    try {
        const customer = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireCustomer"])(c);
        if (!customer) return c.json({
            error: "Not authenticated."
        }, 401);
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(customer.env);
        try {
            const profile = await profileFor(db, customer);
            return c.json({
                customer: profile,
                role: profile.role
            });
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
const TEXT_FIELDS = {
    recipient: {
        label: "Recipient name",
        max: 120
    },
    phone: {
        label: "Phone number",
        max: 30
    },
    address: {
        label: "Delivery address",
        max: 255
    },
    city: {
        label: "City",
        max: 120
    },
    region: {
        label: "State / region",
        max: 120,
        optional: true
    }
};
// PATCH accepts any subset of fields so the account page can save one field at
// a time; omitted fields keep their stored values
customerRoutes.patch("/customers/profile", async (c)=>{
    try {
        const customer = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireCustomer"])(c);
        if (!customer) return c.json({
            error: "Not authenticated."
        }, 401);
        const body = await c.req.json().catch(()=>({}));
        const has = (key)=>Object.prototype.hasOwnProperty.call(body, key);
        const provided = {};
        if (has("recipient")) provided.recipient = body.recipient;
        else if (has("name")) provided.recipient = body.name;
        if (has("phone")) provided.phone = body.phone;
        if (has("address")) provided.address = body.address;
        if (has("city")) provided.city = body.city;
        if (has("region")) provided.region = body.region;
        if (has("countryCode")) provided.countryCode = body.countryCode;
        if (!Object.keys(provided).length) {
            return c.json({
                error: "Nothing to update. Send the field you want to change.",
                fieldErrors: {}
            }, 400);
        }
        const fieldErrors = {};
        const values = {};
        const text = (value)=>String(value ?? "").trim();
        for (const [key, rules] of Object.entries(TEXT_FIELDS)){
            if (provided[key] === undefined) continue;
            const value = text(provided[key]);
            if (!value && !rules.optional) {
                fieldErrors[key] = `${rules.label} is required.`;
            } else if (value.length > rules.max) {
                fieldErrors[key] = `${rules.label} is too long.`;
            } else {
                values[key] = value || null;
            }
        }
        if (provided.countryCode !== undefined) {
            const value = text(provided.countryCode).toUpperCase();
            if (!COUNTRY_CODE_PATTERN.test(value)) {
                fieldErrors.countryCode = "Choose a valid country.";
            } else {
                values.countryCode = value;
            }
        }
        if (Object.keys(fieldErrors).length) {
            return c.json({
                error: "Please fix the highlighted field and try again.",
                fieldErrors
            }, 400);
        }
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(customer.env);
        try {
            await db.transaction(async ({ query })=>{
                const currentRows = await query(`select id, name, phone from customers where id = $1 limit 1`, [
                    customer.customer.id
                ]);
                const current = currentRows[0] ?? customer.customer;
                if (values.recipient !== undefined || values.phone !== undefined) {
                    await query(`update customers set name = $1, phone = $2, updated_at = now() where id = $3`, [
                        values.recipient ?? current.name ?? null,
                        values.phone ?? current.phone ?? null,
                        customer.customer.id
                    ]);
                }
                const existing = await loadDefaultAddress({
                    query
                }, customer.customer.id);
                const touchesAddress = [
                    "address",
                    "city",
                    "region",
                    "countryCode"
                ].some((key)=>values[key] !== undefined);
                if (existing || touchesAddress) {
                    const next = {
                        recipient: values.recipient ?? existing?.recipient ?? current.name ?? "",
                        phone: values.phone ?? existing?.phone ?? current.phone ?? "",
                        address: values.address ?? existing?.address ?? "",
                        city: values.city ?? existing?.city ?? "",
                        region: values.region !== undefined ? values.region : existing?.region ?? null,
                        countryCode: values.countryCode ?? existing?.country_code ?? "NG"
                    };
                    if (existing) {
                        await query(`update customer_addresses
                  set recipient = $1, phone = $2, address = $3, city = $4,
                      region = $5, country_code = $6, updated_at = now()
                where id = $7`, [
                            next.recipient,
                            next.phone,
                            next.address,
                            next.city,
                            next.region,
                            next.countryCode,
                            existing.id
                        ]);
                    } else {
                        await query(`insert into customer_addresses
                 (customer_id, label, recipient, phone, address, city, region, country_code, is_default)
               values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`, [
                            customer.customer.id,
                            "Delivery address",
                            next.recipient,
                            next.phone,
                            next.address,
                            next.city,
                            next.region,
                            next.countryCode,
                            true
                        ]);
                    }
                }
            });
            const profile = await profileFor(db, customer);
            return c.json({
                ok: true,
                customer: profile
            });
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
customerRoutes.post("/customers/privacy/request", async (c)=>{
    try {
        const customer = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireCustomer"])(c);
        if (!customer) return c.json({
            error: "Not authenticated."
        }, 401);
        const body = await c.req.json().catch(()=>({}));
        const requestType = body.requestType === "delete" ? "delete" : "export";
        const reference = `PRIV-${Date.now().toString(36).toUpperCase()}`;
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(customer.env);
        try {
            await db.query(`insert into privacy_requests (customer_id, request_type, status, reference)
         values ($1, $2, 'received', $3)`, [
                customer.customer.id,
                requestType,
                reference
            ]);
            try {
                const { storage } = await __turbopack_context__.A("[project]/packages/storage/r2.mjs [app-route] (ecmascript, async loader)");
                await storage.signal((0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["envOf"])(c), "privacy.request", {
                    requestType,
                    reference,
                    requester: customer.customer.name
                });
            } catch (error) {
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["logApiError"])("customers/privacy", error);
            }
            return c.json({
                ok: true,
                reference,
                requestType
            });
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),"[project]/api/orders/index.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
__turbopack_context__.s([
    "orderRoutes",
    ()=>orderRoutes
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/hono.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/database/client/index.mjs [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$catalog$2e$json$2e5b$json$5d2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__default__as__catalogue$3e$__ = __turbopack_context__.i("[project]/packages/shared/catalog.json.[json].mjs [app-route] (ecmascript) <export default as catalogue>");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/http.mjs [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
;
const orderRoutes = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Hono"]();
const MAX_LINE_QUANTITY = 20;
async function defaultVariantFor(db, productId) {
    const rows = await db.query(`select id from product_variants
     where product_id = $1 and is_available = true
     order by is_default desc, created_at asc
     limit 1`, [
        productId
    ]);
    return rows[0] ?? null;
}
orderRoutes.get("/cart", async (c)=>{
    try {
        const customer = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireCustomer"])(c);
        if (!customer) return c.json({
            error: "Not authenticated."
        }, 401);
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(customer.env);
        try {
            const rows = await db.query(`select p.id, p.name, p.seller, p.location, p.badge, p.icon, p.category_slug,
                v.id as variant_id, v.name as variant_name, v.price, v.compare_at_price,
                ci.quantity
         from cart_items ci
         join carts ca on ca.id = ci.cart_id
         join product_variants v on v.id = ci.variant_id
         join products p on p.id = v.product_id
         where ca.customer_id = $1
         order by ci.updated_at asc`, [
                customer.customer.id
            ]);
            return c.json({
                items: rows.map((row)=>({
                        id: row.id,
                        productId: row.id,
                        variantId: row.variant_id,
                        qty: row.quantity,
                        quantity: row.quantity,
                        name: row.name,
                        seller: row.seller,
                        location: row.location,
                        badge: row.badge,
                        icon: row.icon,
                        categorySlug: row.category_slug,
                        variantName: row.variant_name,
                        price: Number(row.price),
                        priceKobo: Math.round(Number(row.price) * 100),
                        compareAtPrice: row.compare_at_price === null ? null : Number(row.compare_at_price),
                        imagePath: null,
                        size: null,
                        color: null
                    }))
            });
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
orderRoutes.put("/cart", async (c)=>{
    try {
        const customer = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireCustomer"])(c);
        if (!customer) return c.json({
            error: "Not authenticated."
        }, 401);
        const body = await c.req.json().catch(()=>({}));
        if (!Array.isArray(body.items)) return c.json({
            error: "Invalid cart."
        }, 400);
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(customer.env);
        try {
            // One transaction: a failed line must not leave the cart emptied
            await db.transaction(async ({ query })=>{
                await query(`insert into carts (customer_id) values ($1) on conflict (customer_id) do nothing`, [
                    customer.customer.id
                ]);
                const carts = await query(`select id from carts where customer_id = $1 limit 1`, [
                    customer.customer.id
                ]);
                const cartId = carts[0]?.id;
                if (!cartId) throw new Error("Could not save your cart.");
                await query(`delete from cart_items where cart_id = $1`, [
                    cartId
                ]);
                for (const item of body.items){
                    const productId = item.productId ?? item.id;
                    const quantity = Number(item.quantity ?? item.qty);
                    if (!productId || !Number.isInteger(quantity) || quantity <= 0) continue;
                    const variant = await defaultVariantFor({
                        query
                    }, productId);
                    if (!variant) continue;
                    await query(`insert into cart_items (cart_id, variant_id, quantity)
             values ($1, $2, $3)
             on conflict (cart_id, variant_id) do update
               set quantity = excluded.quantity, updated_at = now()`, [
                        cartId,
                        variant.id,
                        Math.min(MAX_LINE_QUANTITY, quantity)
                    ]);
                }
            });
        } finally{
            await db.close();
        }
        return c.json({
            ok: true
        });
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
orderRoutes.get("/addresses", async (c)=>{
    try {
        const customer = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireCustomer"])(c);
        if (!customer) return c.json({
            error: "Not authenticated."
        }, 401);
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(customer.env);
        try {
            const rows = await db.query(`select id, label, recipient, phone, address, city, region, country_code, is_default
         from customer_addresses where customer_id = $1
         order by is_default desc, updated_at desc`, [
                customer.customer.id
            ]);
            return c.json({
                addresses: rows
            });
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
orderRoutes.post("/addresses", async (c)=>{
    try {
        const customer = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireCustomer"])(c);
        if (!customer) return c.json({
            error: "Not authenticated."
        }, 401);
        const body = await c.req.json().catch(()=>({}));
        const address = String(body.address ?? body.line1 ?? "").trim();
        const city = String(body.city ?? "").trim();
        if (!address || !city) {
            return c.json({
                error: "Street address and city are required."
            }, 400);
        }
        const label = String(body.label ?? "Delivery address").trim() || "Delivery address";
        const recipient = String(body.recipient ?? body.recipientName ?? "").trim() || null;
        const phone = String(body.phone ?? body.phoneNumber ?? "").trim() || null;
        const region = String(body.region ?? body.state ?? body.line2 ?? "").trim() || null;
        const countryCode = String(body.countryCode ?? "NG").trim().toUpperCase();
        if (!/^[A-Z]{2}$/.test(countryCode)) {
            return c.json({
                error: "Choose a valid country."
            }, 400);
        }
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(customer.env);
        try {
            if (body.isDefault) {
                await db.query(`update customer_addresses set is_default = false where customer_id = $1`, [
                    customer.customer.id
                ]);
            }
            const rows = await db.query(`insert into customer_addresses (customer_id, label, recipient, phone, address, city, region, country_code, is_default)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         returning id, label, recipient, phone, address, city, region, country_code, is_default`, [
                customer.customer.id,
                label,
                recipient,
                phone,
                address,
                city,
                region,
                countryCode,
                Boolean(body.isDefault)
            ]);
            return c.json({
                address: rows[0]
            }, 201);
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
orderRoutes.delete("/addresses/:id", async (c)=>{
    try {
        const customer = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireCustomer"])(c);
        if (!customer) return c.json({
            error: "Not authenticated."
        }, 401);
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(customer.env);
        try {
            await db.query(`delete from customer_addresses where id = $1 and customer_id = $2`, [
                c.req.param("id"),
                customer.customer.id
            ]);
        } finally{
            await db.close();
        }
        return c.json({
            ok: true
        });
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
orderRoutes.get("/orders", async (c)=>{
    try {
        const customer = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireCustomer"])(c);
        if (!customer) return c.json({
            error: "Not authenticated."
        }, 401);
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(customer.env);
        try {
            const rows = await db.query(`select id, ref, status, total, created_at, address, city
         from orders where customer_id = $1 order by created_at desc`, [
                customer.customer.id
            ]);
            return c.json({
                orders: rows.map((row)=>({
                        id: row.id,
                        reference: row.ref,
                        stage: row.status,
                        total: Number(row.total),
                        placedAt: row.created_at,
                        delivery: {
                            line1: row.address,
                            city: row.city,
                            state: null
                        }
                    }))
            });
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
orderRoutes.post("/orders", async (c)=>{
    try {
        const customer = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireCustomer"])(c);
        if (!customer) return c.json({
            error: "Not authenticated."
        }, 401);
        const body = await c.req.json().catch(()=>({}));
        const requested = Array.isArray(body.items) ? body.items : [];
        if (!requested.length) return c.json({
            error: "Your pack is empty."
        }, 400);
        const addressBody = body.address;
        const address = typeof addressBody === "string" ? addressBody.trim() : String(addressBody?.line1 ?? "").trim();
        const city = String(body.city ?? addressBody?.city ?? "").trim();
        const phone = String(body.phone ?? addressBody?.phone ?? "").trim() || null;
        if (!address || !city) {
            return c.json({
                error: "A delivery address is required."
            }, 400);
        }
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(customer.env);
        try {
            const lines = [];
            for (const item of requested){
                const productId = item.productId ?? item.id;
                const quantity = Number(item.quantity ?? item.qty);
                if (!productId || !Number.isInteger(quantity) || quantity <= 0) continue;
                if (quantity > MAX_LINE_QUANTITY) {
                    return c.json({
                        error: `You can order at most ${MAX_LINE_QUANTITY} of one item.`
                    }, 400);
                }
                const variants = await db.query(`select v.id as variant_id, v.sku, v.price, v.name as variant_name,
                  p.name as product_name, p.seller, p.seller_subject,
                  p.delivery_fee, p.delivery_mode
           from product_variants v
           join products p on p.id = v.product_id
           where v.product_id = $1 and v.is_available = true and p.status in ('active', 'approved')
           order by v.is_default desc, v.created_at asc
           limit 1`, [
                    productId
                ]);
                const variant = variants[0];
                if (!variant) {
                    return c.json({
                        error: "One of the items is no longer available."
                    }, 400);
                }
                const unitPrice = Number(variant.price);
                if (!Number.isFinite(unitPrice) || unitPrice < 0) {
                    return c.json({
                        error: "One of the items has an invalid price."
                    }, 400);
                }
                lines.push({
                    productId,
                    variantId: variant.variant_id,
                    sku: variant.sku,
                    productName: variant.product_name,
                    quantity,
                    unitPrice,
                    lineTotal: unitPrice * quantity,
                    sellerKey: variant.seller_subject || variant.seller || productId,
                    sellerDeliveryFee: variant.delivery_fee == null ? null : Number(variant.delivery_fee),
                    deliveryMode: variant.delivery_mode || "delivery"
                });
            }
            if (!lines.length) return c.json({
                error: "Your pack is empty."
            }, 400);
            const subtotal = lines.reduce((sum, line)=>sum + line.lineTotal, 0);
            const fallbackDeliveryFee = subtotal >= __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$catalog$2e$json$2e5b$json$5d2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__default__as__catalogue$3e$__["catalogue"].freeDeliveryFrom ? 0 : __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$catalog$2e$json$2e5b$json$5d2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__default__as__catalogue$3e$__["catalogue"].deliveryFee;
            const deliveryBySeller = new Map();
            for (const line of lines){
                const fee = line.deliveryMode === "pickup" ? 0 : line.sellerDeliveryFee ?? fallbackDeliveryFee;
                deliveryBySeller.set(line.sellerKey, Math.max(deliveryBySeller.get(line.sellerKey) ?? 0, fee));
            }
            const deliveryFee = [
                ...deliveryBySeller.values()
            ].reduce((sum, fee)=>sum + fee, 0);
            const total = subtotal + deliveryFee;
            const reference = `ADM-${Date.now().toString(36).toUpperCase()}`;
            let order;
            try {
                order = await db.transaction(async ({ query })=>{
                    const orderRows = await query(`insert into orders (ref, customer_id, address, city, phone, subtotal, delivery_fee, total, currency, status)
             values ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'placed')
             returning id, ref, status, subtotal, delivery_fee, total, currency, created_at`, [
                        reference,
                        customer.customer.id,
                        address,
                        city,
                        phone,
                        subtotal,
                        deliveryFee,
                        total,
                        __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$catalog$2e$json$2e5b$json$5d2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$export__default__as__catalogue$3e$__["catalogue"].currency ?? "NGN"
                    ]);
                    const created = orderRows[0];
                    for (const line of lines){
                        await query(`insert into order_items (order_id, product_id, variant_id, sku, product_name, image_url, quantity, unit_price, line_total)
               values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`, [
                            created.id,
                            line.productId,
                            line.variantId,
                            line.sku,
                            line.productName,
                            null,
                            line.quantity,
                            line.unitPrice,
                            line.lineTotal
                        ]);
                        // Atomic inventory decrement: never oversell. Rolling back the whole
                        // transaction (including the order) when stock is insufficient.
                        const decremented = await query(`update inventory set quantity = quantity - $2, updated_at = now()
                where variant_id = $1 and quantity >= $2
                returning variant_id`, [
                            line.variantId,
                            line.quantity
                        ]);
                        if (!decremented[0]) {
                            throw new Error("INSUFFICIENT_STOCK");
                        }
                        await query(`insert into inventory_movements (variant_id, quantity_change, reason, reference)
               values ($1, $2, 'order', $3)`, [
                            line.variantId,
                            -line.quantity,
                            created.ref
                        ]);
                    }
                    return created;
                });
            } catch (error) {
                if (error?.message === "INSUFFICIENT_STOCK") {
                    return c.json({
                        error: "One of the items no longer has enough stock."
                    }, 400);
                }
                throw error;
            }
            return c.json({
                order: {
                    id: order.id,
                    ref: order.ref,
                    items: lines.map((line)=>({
                            id: line.productId,
                            name: line.productName,
                            image: null,
                            qty: line.quantity,
                            price: line.unitPrice,
                            lineTotal: line.lineTotal
                        })),
                    subtotal: Number(order.subtotal),
                    deliveryFee: Number(order.delivery_fee),
                    total: Number(order.total),
                    currency: order.currency,
                    status: order.status,
                    createdAt: order.created_at
                }
            }, 201);
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
orderRoutes.post("/guest-checkout", async (c)=>{
    try {
        const body = await c.req.json();
        if (!body.items?.length) return c.json({
            error: "Your pack is empty."
        }, 400);
        if (!body.address?.line1?.trim() || !body.address?.city?.trim()) {
            return c.json({
                error: "A delivery address is required."
            }, 400);
        }
        const reference = `ADM-${Date.now().toString(36).toUpperCase()}`;
        return c.json({
            order: {
                id: reference,
                ref: reference,
                stage: "placed",
                total: body.items.reduce((sum, item)=>sum + Number(item.priceKobo ?? 0) * item.quantity, 0) / 100,
                items: body.items.map((item)=>({
                        id: item.variantId ?? item.productId,
                        name: item.name,
                        qty: item.quantity,
                        lineTotal: Number(item.priceKobo ?? 0) * item.quantity / 100
                    }))
            }
        }, 201);
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),"[project]/api/products/index.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
__turbopack_context__.s([
    "productRoutes",
    ()=>productRoutes
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/hono.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/database/client/index.mjs [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$catalog$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/shared/catalog.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/http.mjs [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
;
;
const productRoutes = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Hono"]();
// products has no price/image/stock columns in the migrated schema: price and
// availability live on the default variant, images in product_images
const PRODUCT_SELECT = `
  select p.id, p.category_slug, p.name, p.seller, p.location, p.badge, p.icon,
         p.rating, p.reviews, p.express, p.blurb, p.specs,
         p.condition, p.brand, p.model, p.country, p.buyer_scope, p.price_type,
         p.minimum_offer, p.delivery_fee, p.delivery_mode, p.delivery_time,
         p.warranty, p.return_policy,
         v.price, v.compare_at_price as old_price, v.is_available,
         (select url from product_images where product_id = p.id order by position asc limit 1) as image
    from products p
    left join lateral (
      select price, compare_at_price, is_available
        from product_variants
       where product_id = p.id
       order by is_default desc, created_at asc
       limit 1
    ) v on true`;
const bundledProducts = ()=>__TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$catalog$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["PRODUCT_CATALOGUE"].filter((product)=>product.status === "active").map(__TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["mapProduct"]);
function mediaBase(env) {
    return (env.PUBLIC_MEDIA_URL || env.ADOM_BACKEND_ORIGIN || "").replace(/\/+$/, "");
}
productRoutes.get("/products", async (c)=>{
    try {
        const env = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["envOf"])(c);
        if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["hasDatabase"])(env)) return c.json({
            source: "bundled",
            products: bundledProducts()
        });
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(env);
        try {
            const rows = await db.query(`${PRODUCT_SELECT} where p.status in ('active', 'approved') order by p.created_at asc limit 240`);
            return c.json({
                source: "database",
                products: rows.map(__TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["mapProduct"])
            });
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
productRoutes.get("/products/:id", async (c)=>{
    try {
        const env = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["envOf"])(c);
        if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["hasDatabase"])(env)) {
            const product = bundledProducts().find((entry)=>entry.id === c.req.param("id"));
            return product ? c.json((0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["mapProduct"])(product)) : c.json({
                error: "Product not found."
            }, 404);
        }
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(env);
        try {
            const rows = await db.query(`${PRODUCT_SELECT} where p.id = $1 and p.status in ('active', 'approved') limit 1`, [
                c.req.param("id")
            ]);
            if (!rows[0]) return c.json({
                error: "Product not found."
            }, 404);
            return c.json((0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["mapProduct"])(rows[0]));
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
productRoutes.post("/seller/products/media", async (c)=>{
    try {
        const auth = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireCustomer"])(c);
        if (!auth) return c.json({
            error: "Sign in before uploading product photos."
        }, 401);
        const form = await c.req.formData();
        const file = form.get("file");
        if (!(file instanceof File)) return c.json({
            error: "Choose an image file."
        }, 400);
        const allowedTypes = new Set([
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif",
            "image/avif"
        ]);
        if (!allowedTypes.has(file.type)) return c.json({
            error: "Use a JPEG, PNG, WebP, GIF or AVIF image."
        }, 400);
        if (file.size > 10 * 1024 * 1024) return c.json({
            error: "Each product photo must be 10 MB or smaller."
        }, 413);
        if (!c.env.R2) return c.json({
            error: "Seller photo storage is not configured yet."
        }, 503);
        const extension = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1].replace("jpeg", "jpg");
        const key = "seller-product-media/" + auth.customer.id + "/" + crypto.randomUUID() + "." + extension;
        await c.env.R2.put(key, await file.arrayBuffer(), {
            httpMetadata: {
                contentType: file.type
            }
        });
        const base = String(c.env.PUBLIC_MEDIA_URL || c.env.ADOM_BACKEND_ORIGIN || "").replace(/\/+$/, "");
        const publicUrl = c.env.PUBLIC_MEDIA_URL ? base + "/" + key : base + "/api/media/" + key;
        return c.json({
            ok: true,
            key,
            publicUrl
        }, 201);
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
productRoutes.post("/seller/products", async (c)=>{
    try {
        const auth = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireCustomer"])(c);
        if (!auth) return c.json({
            error: "Sign in with an Adom account before listing a product."
        }, 401);
        const body = await c.req.json().catch(()=>({}));
        const name = String(body.name ?? "").trim().slice(0, 120);
        const category = String(body.category ?? "").trim().toLowerCase();
        const description = String(body.description ?? "").trim().slice(0, 5000);
        const location = String(body.location ?? "").trim().slice(0, 160);
        const country = String(body.country ?? "Nigeria").trim().slice(0, 100);
        const price = Number(body.price);
        const quantity = Math.floor(Number(body.quantity));
        const priceType = body.priceType === "negotiable" ? "negotiable" : "fixed";
        const condition = [
            "new",
            "used",
            "refurbished"
        ].includes(body.condition) ? body.condition : "new";
        const buyerScope = [
            "local",
            "international",
            "both"
        ].includes(body.buyerScope) ? body.buyerScope : "local";
        const deliveryMode = [
            "delivery",
            "pickup",
            "both"
        ].includes(body.deliveryMode) ? body.deliveryMode : "delivery";
        const deliveryFee = Math.max(0, Number(body.deliveryFee) || 0);
        const minimumOffer = body.minimumOffer == null ? null : Number(body.minimumOffer);
        const imageUrls = Array.isArray(body.imageUrls) ? body.imageUrls.slice(0, 6).map((value)=>String(value).trim()) : [];
        if (!name || !description || !location || !country || !Number.isFinite(price) || price <= 0 || !Number.isInteger(quantity) || quantity < 1) {
            return c.json({
                error: "Complete the product name, description, location, price and a valid quantity."
            }, 400);
        }
        if (!__TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$catalog$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["CATEGORY_LIST"].some((item)=>item.id === category && item.id !== "all")) {
            return c.json({
                error: "Choose a valid product category."
            }, 400);
        }
        if (!imageUrls.length) return c.json({
            error: "Upload at least one product photo before publishing."
        }, 400);
        if (imageUrls.some((url)=>!/^https?:\/\//i.test(url))) {
            return c.json({
                error: "Product photo links must be valid HTTP or HTTPS URLs."
            }, 400);
        }
        if (priceType === "negotiable" && minimumOffer != null && (!Number.isFinite(minimumOffer) || minimumOffer <= 0 || minimumOffer > price)) {
            return c.json({
                error: "Minimum offer must be positive and no higher than the listed price."
            }, 400);
        }
        if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["hasDatabase"])(auth.env)) return c.json({
            error: "Seller listings require the Adom database to be configured."
        }, 503);
        const productId = "seller-" + crypto.randomUUID();
        const seller = String(auth.customer.name || auth.customer.email || "Adom seller").slice(0, 120);
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(auth.env);
        try {
            const created = await db.transaction(async ({ query })=>{
                const categoryLabel = __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$catalog$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["CATEGORY_LIST"].find((item)=>item.id === category)?.label || category;
                await query("insert into categories (slug, name) values ($1, $2) on conflict (slug) do nothing", [
                    category,
                    categoryLabel
                ]);
                await query("insert into products (id, category_slug, name, seller, location, badge, icon, blurb, specs, status, seller_subject, condition, brand, model, country, buyer_scope, price_type, minimum_offer, delivery_fee, delivery_mode, delivery_time, warranty, return_policy) values ($1,$2,$3,$4,$5,'New','bag',$6,$7::jsonb,'pending_review',$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)", [
                    productId,
                    category,
                    name,
                    seller,
                    location,
                    description,
                    JSON.stringify([
                        body.brand,
                        body.model
                    ].filter(Boolean).map(String)),
                    auth.customer.auth_subject,
                    condition,
                    String(body.brand || "").slice(0, 100),
                    String(body.model || "").slice(0, 100),
                    country,
                    buyerScope,
                    priceType,
                    minimumOffer,
                    deliveryFee,
                    deliveryMode,
                    String(body.deliveryTime || "").slice(0, 120),
                    String(body.warranty || "").slice(0, 300),
                    String(body.returnPolicy || "").slice(0, 1000)
                ]);
                const sku = "ADOM-" + productId.toUpperCase().replace(/[^A-Z0-9]/g, "-");
                const variants = await query("insert into product_variants (product_id, sku, name, price, is_default, is_available) values ($1,$2,'Default',$3,true,true) returning id", [
                    productId,
                    sku,
                    price
                ]);
                if (!variants[0]) throw new Error("Could not create the product price.");
                await query("insert into inventory (variant_id, quantity) values ($1,$2)", [
                    variants[0].id,
                    quantity
                ]);
                for(let index = 0; index < imageUrls.length; index += 1){
                    await query("insert into product_images (product_id, url, alt_text, position) values ($1,$2,$3,$4)", [
                        productId,
                        imageUrls[index],
                        name,
                        index
                    ]);
                }
                return {
                    id: productId,
                    name,
                    category,
                    seller,
                    location,
                    price,
                    oldPrice: null,
                    badge: "New",
                    icon: "bag",
                    image: imageUrls[0] || null,
                    rating: 0,
                    reviews: 0,
                    stock: quantity,
                    express: false,
                    blurb: description,
                    specs: [
                        body.brand,
                        body.model
                    ].filter(Boolean).map(String),
                    condition,
                    country,
                    buyerScope,
                    priceType,
                    minimumOffer,
                    deliveryFee,
                    deliveryMode,
                    deliveryTime: body.deliveryTime || null,
                    warranty: body.warranty || null,
                    returnPolicy: body.returnPolicy || null
                };
            });
            return c.json({
                ok: true,
                product: created
            }, 201);
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
productRoutes.post("/products/:id/reviews", async (c)=>{
    try {
        const customer = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireCustomer"])(c);
        if (!customer) return c.json({
            error: "Not authenticated."
        }, 401);
        const body = await c.req.json();
        if (body.productId !== c.req.param("id")) {
            return c.json({
                error: "Product mismatch."
            }, 400);
        }
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(customer.env);
        try {
            await db.query(`insert into product_reviews (product_id, customer_id, author_name, rating, comment)
         values ($1, $2, $3, $4, $5)`, [
                body.productId,
                customer.customer.id,
                body.authorName,
                body.rating,
                body.comment
            ]);
        } finally{
            await db.close();
        }
        return c.json({
            ok: true
        }, 201);
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
productRoutes.get("/categories", async (c)=>{
    try {
        const env = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["envOf"])(c);
        if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["hasDatabase"])(env)) {
            return c.json({
                source: "bundled",
                categories: __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$catalog$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["CATEGORY_LIST"]
            });
        }
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(env);
        try {
            const rows = await db.query(`select slug, name, icon, sort_order from product_categories where is_active = true order by sort_order asc`);
            return c.json({
                source: "database",
                categories: rows.map((row)=>({
                        id: row.slug,
                        label: row.name,
                        icon: row.icon
                    }))
            });
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),"[project]/api/seller/index.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__,
    "sellerRoutes",
    ()=>sellerRoutes,
    "validateSellerRegistration",
    ()=>validateSellerRegistration
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/hono.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/database/client/index.mjs [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/http.mjs [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
;
const sellerRoutes = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Hono"]();
function text(value, max = 200) {
    return String(value ?? "").trim().slice(0, max);
}
function validateSellerRegistration(body = {}) {
    const sellerType = body.sellerType === "business" ? "business" : "individual";
    const fields = {
        sellerType,
        legalName: text(body.legalName, 160),
        storeName: text(body.storeName, 120),
        storeDescription: text(body.storeDescription, 1000) || null,
        contactEmail: text(body.contactEmail, 200) || null,
        contactPhone: text(body.contactPhone, 40) || null,
        businessRegistrationNumber: text(body.businessRegistrationNumber, 80) || null,
        authorizedRepresentative: text(body.authorizedRepresentative, 160) || null,
        addressLine1: text(body.addressLine1, 300) || null,
        city: text(body.city, 120) || null,
        stateRegion: text(body.stateRegion, 120) || null,
        country: text(body.country, 100) || "Nigeria",
        categories: Array.isArray(body.categories) ? body.categories.map((c)=>text(c, 60)).filter(Boolean).slice(0, 20) : [],
        payoutBeneficiaryName: text(body.payoutBeneficiaryName, 160) || null,
        payoutAccountNumber: text(body.payoutAccountNumber, 40) || null,
        payoutBankName: text(body.payoutBankName, 120) || null
    };
    const fieldErrors = {};
    if (fields.legalName.length < 2) fieldErrors.legalName = "Enter your full legal name (or registered business name).";
    if (fields.storeName.length < 2) fieldErrors.storeName = "Choose a store name.";
    if (!fields.contactEmail && !fields.contactPhone) {
        fieldErrors.contact = "Provide a contact email or phone number.";
    }
    if (fields.sellerType === "business" && !fields.authorizedRepresentative) {
        fieldErrors.authorizedRepresentative = "Business sellers need an authorized representative.";
    }
    if (!body.termsAccepted) fieldErrors.termsAccepted = "You must accept the seller agreement.";
    return {
        fields,
        fieldErrors
    };
}
function sellerMissingTable(error) {
    return /seller_profiles|seller_members/.test(error?.message ?? "") && /does not exist/.test(error?.message ?? "");
}
sellerRoutes.post("/seller/register", async (c)=>{
    try {
        const auth = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireCustomer"])(c);
        if (!auth) return c.json({
            error: "Sign in before registering as a seller."
        }, 401);
        const body = await c.req.json().catch(()=>({}));
        const { fields, fieldErrors } = validateSellerRegistration(body);
        if (Object.keys(fieldErrors).length) {
            return c.json({
                error: "Please fix the highlighted fields and try again.",
                fieldErrors
            }, 400);
        }
        const ownerUserId = auth.session.id;
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(auth.env);
        try {
            const seller = await db.transaction(async ({ query })=>{
                const existing = await query(`select id from seller_profiles where owner_user_id = $1 limit 1`, [
                    ownerUserId
                ]);
                if (existing[0]) {
                    const err = new Error("SELLER_EXISTS");
                    err.existingId = existing[0].id;
                    throw err;
                }
                const rows = await query(`insert into seller_profiles
             (owner_user_id, seller_type, legal_name, store_name, store_description,
              contact_email, contact_phone, business_registration_number, authorized_representative,
              address_line1, city, state_region, country, status,
              payout_beneficiary_name, payout_account_number, payout_bank_name, terms_accepted_at)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'active',$14,$15,$16, now())
           returning id, store_name, status`, [
                    ownerUserId,
                    fields.sellerType,
                    fields.legalName,
                    fields.storeName,
                    fields.storeDescription,
                    fields.contactEmail ?? auth.customer.email ?? null,
                    fields.contactPhone,
                    fields.businessRegistrationNumber,
                    fields.authorizedRepresentative,
                    fields.addressLine1,
                    fields.city,
                    fields.stateRegion,
                    fields.country,
                    fields.payoutBeneficiaryName,
                    fields.payoutAccountNumber,
                    fields.payoutBankName
                ]);
                const created = rows[0];
                if (!created) throw new Error("Could not create seller profile.");
                await query(`insert into seller_members (seller_id, user_id, role) values ($1, $2, 'owner')`, [
                    created.id,
                    ownerUserId
                ]);
                await query(`insert into audit_logs (actor_subject, action, entity_type, entity_id, metadata) values ($1, $2, $3, $4, $5)`, [
                    auth.customer.auth_subject,
                    "seller.registered",
                    "seller",
                    created.id,
                    JSON.stringify({
                        sellerType: fields.sellerType,
                        storeName: fields.storeName
                    })
                ]);
                return created;
            });
            return c.json({
                ok: true,
                seller
            }, 201);
        } catch (error) {
            if (error?.message === "SELLER_EXISTS") {
                return c.json({
                    error: "You already have a seller account.",
                    sellerId: error.existingId
                }, 409);
            }
            if (sellerMissingTable(error)) {
                return c.json({
                    error: "Seller registration is being enabled. Please try again shortly."
                }, 503);
            }
            throw error;
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
sellerRoutes.get("/seller/me", async (c)=>{
    try {
        const auth = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requireCustomer"])(c);
        if (!auth) return c.json({
            error: "Not authenticated."
        }, 401);
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(auth.env);
        try {
            const rows = await db.query(`select sp.id, sp.seller_type, sp.store_name, sp.status, sp.payouts_restricted, sm.role
             from seller_profiles sp
             join seller_members sm on sm.seller_id = sp.id
            where sm.user_id = $1 and sm.is_active = true
            order by sp.created_at asc limit 1`, [
                auth.session.id
            ]).catch((error)=>{
                if (sellerMissingTable(error)) return [];
                throw error;
            });
            return c.json({
                seller: rows[0] ?? null
            });
        } finally{
            await db.close();
        }
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, error);
    }
});
const __TURBOPACK__default__export__ = sellerRoutes;
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),"[project]/app/api/[...path]/route.ts [app-route] (ecmascript)",((__turbopack_context__) => {


return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
__turbopack_context__.s([
    "DELETE",
    ()=>DELETE,
    "GET",
    ()=>GET,
    "PATCH",
    ()=>PATCH,
    "POST",
    ()=>POST,
    "PUT",
    ()=>PUT
]);
/* eslint-disable @typescript-eslint/no-explicit-any */ var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$opennextjs$2f$cloudflare$2f$dist$2f$api$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/@opennextjs/cloudflare/dist/api/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$opennextjs$2f$cloudflare$2f$dist$2f$api$2f$cloudflare$2d$context$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@opennextjs/cloudflare/dist/api/cloudflare-context.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$app$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/app.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$lib$2f$env$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/app/lib/env.ts [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$app$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$server$2f$app$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
;
async function handle(req) {
    let ctx = {};
    try {
        ctx = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$opennextjs$2f$cloudflare$2f$dist$2f$api$2f$cloudflare$2d$context$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getCloudflareContext"])();
    } catch  {
        ctx = {};
    }
    return __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$app$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["app"].fetch(req, (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$lib$2f$env$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["serverEnv"])(), ctx);
}
const GET = handle;
const POST = handle;
const PUT = handle;
const PATCH = handle;
const DELETE = handle;
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),"[project]/app/lib/env.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "cloudflareEnv",
    ()=>cloudflareEnv,
    "serverEnv",
    ()=>serverEnv
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$opennextjs$2f$cloudflare$2f$dist$2f$api$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/@opennextjs/cloudflare/dist/api/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$opennextjs$2f$cloudflare$2f$dist$2f$api$2f$cloudflare$2d$context$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@opennextjs/cloudflare/dist/api/cloudflare-context.js [app-route] (ecmascript)");
;
function cloudflareEnv() {
    try {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$opennextjs$2f$cloudflare$2f$dist$2f$api$2f$cloudflare$2d$context$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getCloudflareContext"])().env ?? {};
    } catch  {
        return {};
    }
}
function serverEnv() {
    return {
        ...process.env,
        ...cloudflareEnv()
    };
}
}),"[project]/packages/database/client/index.mjs [app-route] (ecmascript) <locals>",((__turbopack_context__) => {


return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
__turbopack_context__.s([
    "HttpError",
    ()=>HttpError,
    "hasDatabase",
    ()=>hasDatabase,
    "mapProduct",
    ()=>mapProduct,
    "sql",
    ()=>sql
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$pg__$5b$external$5d$__$28$pg$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$pg$29$__ = __turbopack_context__.i("[externals]/pg [external] (pg, esm_import, [project]/node_modules/pg)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$node$2d$postgres$2f$driver$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/drizzle-orm/node-postgres/driver.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$schema$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/database/schema/index.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$catalog$2e$json$2e5b$json$5d2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/shared/catalog.json.[json].mjs [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$externals$5d2f$pg__$5b$external$5d$__$28$pg$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$pg$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$node$2d$postgres$2f$driver$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$externals$5d2f$pg__$5b$external$5d$__$28$pg$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$pg$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$node$2d$postgres$2f$driver$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
;
;
;
class HttpError extends Error {
    constructor(status, message){
        super(message);
        this.name = "HttpError";
        this.status = status;
    }
}
let pool;
let poolUrl;
function isWorkerRuntime(env) {
    return Boolean(env?.RUNTIME_TARGET === "cloudflare" || env?.HYPERDRIVE || env?.ASSETS || env?.R2 || env?.CACHE_KV || typeof globalThis.WebSocketPair !== "undefined");
}
function connectionDetails(env) {
    const connectionString = env?.HYPERDRIVE?.connectionString || env?.DATABASE_URL || (typeof process !== "undefined" ? process.env.DATABASE_URL : undefined);
    return {
        connectionString,
        requestScoped: Boolean(env?.HYPERDRIVE?.connectionString) || isWorkerRuntime(env)
    };
}
function hasDatabase(env) {
    return Boolean(connectionDetails(env).connectionString);
}
function sql(env) {
    const { connectionString, requestScoped } = connectionDetails(env);
    if (!connectionString) {
        throw new HttpError(503, "The Adom database is not configured yet.");
    }
    if (requestScoped) {
        const client = new __TURBOPACK__imported__module__$5b$externals$5d2f$pg__$5b$external$5d$__$28$pg$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$pg$29$__["Client"]({
            connectionString
        });
        let connected;
        const connect = ()=>connected ??= client.connect();
        const orm = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$node$2d$postgres$2f$driver$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["drizzle"])(client, {
            schema: __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$schema$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__
        });
        const queryOnClient = async (queryable, text, values = [])=>(await queryable.query(text, values)).rows;
        return {
            orm,
            query: async (text, values = [])=>{
                await connect();
                return queryOnClient(client, text, values);
            },
            transaction: async (operation)=>{
                await connect();
                await client.query("BEGIN");
                try {
                    const txOrm = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$node$2d$postgres$2f$driver$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["drizzle"])(client, {
                        schema: __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$schema$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__
                    });
                    const result = await operation({
                        orm: txOrm,
                        query: (text, values = [])=>queryOnClient(client, text, values)
                    });
                    await client.query("COMMIT");
                    return result;
                } catch (error) {
                    await client.query("ROLLBACK");
                    throw error;
                }
            },
            close: async ()=>{
                if (!connected) return;
                try {
                    await connected;
                    await client.end();
                } catch  {
                /* Connection failed or already closed */ }
            }
        };
    }
    if (!pool || poolUrl !== connectionString) {
        if (pool) void pool.end();
        pool = new __TURBOPACK__imported__module__$5b$externals$5d2f$pg__$5b$external$5d$__$28$pg$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$pg$29$__["Pool"]({
            connectionString,
            max: 5,
            idleTimeoutMillis: 10_000
        });
        poolUrl = connectionString;
    }
    return {
        orm: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$node$2d$postgres$2f$driver$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["drizzle"])(pool, {
            schema: __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$schema$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__
        }),
        query: async (text, values = [])=>(await pool.query(text, values)).rows,
        transaction: async (operation)=>{
            const client = await pool.connect();
            try {
                await client.query("BEGIN");
                const txOrm = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$node$2d$postgres$2f$driver$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["drizzle"])(client, {
                    schema: __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$schema$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__
                });
                const result = await operation({
                    orm: txOrm,
                    query: async (text, values = [])=>(await client.query(text, values)).rows
                });
                await client.query("COMMIT");
                return result;
            } catch (error) {
                await client.query("ROLLBACK");
                throw error;
            } finally{
                client.release();
            }
        },
        close: async ()=>{}
    };
}
function mapProduct(row) {
    const oldPrice = row.old_price ?? row.oldPrice ?? null;
    const stock = row.stock ?? (row.is_available === false ? 0 : 1);
    return {
        id: row.id,
        name: row.name,
        category: row.category_slug ?? row.category,
        seller: row.seller,
        location: row.location ?? null,
        country: row.country ?? "Nigeria",
        condition: row.condition ?? null,
        brand: row.brand ?? null,
        model: row.model ?? null,
        buyerScope: row.buyer_scope ?? "local",
        priceType: row.price_type ?? "fixed",
        minimumOffer: row.minimum_offer == null ? null : Number(row.minimum_offer),
        deliveryFee: row.delivery_fee == null ? null : Number(row.delivery_fee),
        deliveryMode: row.delivery_mode ?? "delivery",
        deliveryTime: row.delivery_time ?? null,
        warranty: row.warranty ?? null,
        returnPolicy: row.return_policy ?? null,
        price: Number(row.price ?? 0),
        oldPrice: oldPrice === null ? null : Number(oldPrice),
        badge: row.badge ?? null,
        icon: row.icon ?? "bag",
        image: row.image ?? null,
        rating: Number(row.rating ?? 0),
        reviews: Number(row.reviews ?? 0),
        stock: Number(stock),
        express: Boolean(row.express),
        blurb: row.blurb ?? "",
        specs: Array.isArray(row.specs) ? row.specs : []
    };
}
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),"[project]/packages/database/schema/index.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "adomAdminPermissions",
    ()=>adomAdminPermissions,
    "adomRoles",
    ()=>adomRoles,
    "auditLogs",
    ()=>auditLogs,
    "cartItems",
    ()=>cartItems,
    "carts",
    ()=>carts,
    "categories",
    ()=>categories,
    "customerAddresses",
    ()=>customerAddresses,
    "customers",
    ()=>customers,
    "disputes",
    ()=>disputes,
    "inventory",
    ()=>inventory,
    "inventoryMovements",
    ()=>inventoryMovements,
    "mediaAssets",
    ()=>mediaAssets,
    "notificationPreferences",
    ()=>notificationPreferences,
    "notifications",
    ()=>notifications,
    "orderItems",
    ()=>orderItems,
    "orderStatusHistory",
    ()=>orderStatusHistory,
    "orders",
    ()=>orders,
    "paymentEvents",
    ()=>paymentEvents,
    "payments",
    ()=>payments,
    "payoutEvents",
    ()=>payoutEvents,
    "platformCommissions",
    ()=>platformCommissions,
    "productImages",
    ()=>productImages,
    "productModerationHistory",
    ()=>productModerationHistory,
    "productReviews",
    ()=>productReviews,
    "productVariants",
    ()=>productVariants,
    "products",
    ()=>products,
    "refunds",
    ()=>refunds,
    "registrationIntents",
    ()=>registrationIntents,
    "sellerDocuments",
    ()=>sellerDocuments,
    "sellerLedgerEntries",
    ()=>sellerLedgerEntries,
    "sellerMembers",
    ()=>sellerMembers,
    "sellerOrders",
    ()=>sellerOrders,
    "sellerPayouts",
    ()=>sellerPayouts,
    "sellerProfiles",
    ()=>sellerProfiles,
    "sessions",
    ()=>sessions,
    "storeSettings",
    ()=>storeSettings,
    "users",
    ()=>users,
    "wishlistItems",
    ()=>wishlistItems,
    "wishlists",
    ()=>wishlists
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/drizzle-orm/pg-core/table.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/drizzle-orm/pg-core/columns/text.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/drizzle-orm/pg-core/columns/timestamp.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/drizzle-orm/pg-core/columns/uuid.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$integer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/drizzle-orm/pg-core/columns/integer.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$numeric$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/drizzle-orm/pg-core/columns/numeric.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$boolean$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/drizzle-orm/pg-core/columns/boolean.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$jsonb$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/drizzle-orm/pg-core/columns/jsonb.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$char$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/drizzle-orm/pg-core/columns/char.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$bigint$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/drizzle-orm/pg-core/columns/bigint.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/drizzle-orm/pg-core/indexes.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$primary$2d$keys$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/drizzle-orm/pg-core/primary-keys.js [app-route] (ecmascript)");
;
const users = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("users", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    centralAuthSubject: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("central_auth_subject").unique(),
    authSubject: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("auth_subject").notNull().unique(),
    email: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("email").unique(),
    name: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("name"),
    avatarUrl: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("avatar_url"),
    provider: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("provider").notNull().default("email"),
    emailVerified: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$boolean$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["boolean"])("email_verified").notNull().default(false),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull(),
    updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("updated_at", {
        withTimezone: true
    }).defaultNow().notNull(),
    lastLoginAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("last_login_at", {
        withTimezone: true
    })
});
const sessions = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("sessions", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    userId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("user_id").notNull().references(()=>users.id, {
        onDelete: "cascade"
    }),
    tokenHash: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("token_hash").notNull().unique(),
    expiresAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("expires_at", {
        withTimezone: true
    }).notNull(),
    revokedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("revoked_at", {
        withTimezone: true
    }),
    lastUsedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("last_used_at", {
        withTimezone: true
    }),
    userAgent: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("user_agent"),
    ipAddress: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("ip_address"),
    authMode: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("auth_mode").notNull().default("central_auth"),
    accessTokenEncrypted: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("access_token_encrypted"),
    refreshTokenEncrypted: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("refresh_token_encrypted"),
    accessTokenExpiresAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("access_token_expires_at", {
        withTimezone: true
    }),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull(),
    updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("updated_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("sessions_user_idx").on(table.userId),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("sessions_expiry_idx").on(table.expiresAt),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("sessions_active_idx").on(table.tokenHash, table.expiresAt, table.revokedAt)
    ]);
const adomAdminPermissions = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("adom_admin_permissions", {
    identityId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("identity_id").notNull(),
    permission: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("permission").notNull(),
    isActive: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$boolean$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["boolean"])("is_active").notNull().default(true),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull(),
    updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("updated_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$primary$2d$keys$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["primaryKey"])({
            columns: [
                table.identityId,
                table.permission
            ]
        }),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("adom_admin_permissions_active_idx").on(table.identityId, table.isActive)
    ]);
const adomRoles = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("adom_roles", {
    identityId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("identity_id").notNull(),
    role: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("role").notNull(),
    isActive: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$boolean$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["boolean"])("is_active").notNull().default(true),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull(),
    updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("updated_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$primary$2d$keys$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["primaryKey"])({
            columns: [
                table.identityId,
                table.role
            ]
        }),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("adom_roles_active_idx").on(table.identityId, table.isActive)
    ]);
const categories = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("categories", {
    slug: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("slug").primaryKey(),
    name: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("name").notNull(),
    position: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$integer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["integer"])("position").notNull().default(0),
    isActive: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$boolean$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["boolean"])("is_active").notNull().default(true),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull(),
    updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("updated_at", {
        withTimezone: true
    }).defaultNow().notNull()
});
const products = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("products", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("id").primaryKey(),
    categorySlug: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("category_slug").notNull().references(()=>categories.slug),
    name: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("name").notNull(),
    seller: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("seller").notNull(),
    location: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("location"),
    sellerId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("seller_id").references(()=>sellerProfiles.id, {
        onDelete: "set null"
    }),
    sellerSubject: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("seller_subject"),
    condition: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("condition"),
    brand: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("brand"),
    model: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("model"),
    country: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("country").notNull().default("Nigeria"),
    buyerScope: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("buyer_scope").notNull().default("local"),
    priceType: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("price_type").notNull().default("fixed"),
    minimumOffer: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$numeric$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["numeric"])("minimum_offer", {
        precision: 12,
        scale: 2
    }),
    deliveryFee: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$numeric$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["numeric"])("delivery_fee", {
        precision: 12,
        scale: 2
    }),
    deliveryMode: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("delivery_mode").notNull().default("delivery"),
    deliveryTime: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("delivery_time"),
    warranty: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("warranty"),
    returnPolicy: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("return_policy"),
    badge: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("badge"),
    icon: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("icon"),
    rating: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$numeric$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["numeric"])("rating", {
        precision: 3,
        scale: 2
    }).notNull().default("0"),
    reviews: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$integer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["integer"])("reviews").notNull().default(0),
    express: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$boolean$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["boolean"])("express").notNull().default(false),
    blurb: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("blurb"),
    specs: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$jsonb$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["jsonb"])("specs").notNull().default([]),
    status: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("status").notNull().default("draft"),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull(),
    updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("updated_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("products_category_status_idx").on(table.categorySlug, table.status, table.createdAt)
    ]);
const productImages = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("product_images", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    productId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("product_id").notNull().references(()=>products.id, {
        onDelete: "cascade"
    }),
    url: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("url").notNull(),
    altText: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("alt_text"),
    position: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$integer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["integer"])("position").notNull().default(0),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull()
});
const productVariants = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("product_variants", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    productId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("product_id").notNull().references(()=>products.id, {
        onDelete: "cascade"
    }),
    sku: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("sku").notNull().unique(),
    name: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("name").notNull().default("Default"),
    price: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$numeric$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["numeric"])("price", {
        precision: 12,
        scale: 2
    }).notNull(),
    compareAtPrice: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$numeric$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["numeric"])("compare_at_price", {
        precision: 12,
        scale: 2
    }),
    isDefault: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$boolean$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["boolean"])("is_default").notNull().default(false),
    isAvailable: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$boolean$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["boolean"])("is_available").notNull().default(true),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull(),
    updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("updated_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("product_variants_product_idx").on(table.productId, table.isAvailable)
    ]);
const inventory = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("inventory", {
    variantId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("variant_id").primaryKey().references(()=>productVariants.id, {
        onDelete: "cascade"
    }),
    quantity: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$integer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["integer"])("quantity").notNull().default(0),
    reserved: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$integer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["integer"])("reserved").notNull().default(0),
    updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("updated_at", {
        withTimezone: true
    }).defaultNow().notNull()
});
const inventoryMovements = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("inventory_movements", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    variantId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("variant_id").notNull().references(()=>productVariants.id),
    quantityChange: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$integer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["integer"])("quantity_change").notNull(),
    reason: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("reason").notNull(),
    reference: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("reference"),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("inventory_movements_variant_idx").on(table.variantId, table.createdAt)
    ]);
const customers = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("customers", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    authSubject: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("auth_subject").notNull().unique(),
    email: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("email").notNull(),
    name: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("name"),
    phone: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("phone"),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull(),
    updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("updated_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("customers_email_idx").on(table.email)
    ]);
const customerAddresses = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("customer_addresses", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    customerId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("customer_id").notNull().references(()=>customers.id, {
        onDelete: "cascade"
    }),
    label: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("label").notNull().default("Delivery address"),
    recipient: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("recipient"),
    phone: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("phone"),
    address: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("address").notNull(),
    city: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("city").notNull(),
    region: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("region"),
    countryCode: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$char$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["char"])("country_code", {
        length: 2
    }).notNull().default("NG"),
    isDefault: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$boolean$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["boolean"])("is_default").notNull().default(false),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull(),
    updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("updated_at", {
        withTimezone: true
    }).defaultNow().notNull()
});
const carts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("carts", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    customerId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("customer_id").notNull().unique().references(()=>customers.id, {
        onDelete: "cascade"
    }),
    updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("updated_at", {
        withTimezone: true
    }).defaultNow().notNull()
});
const cartItems = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("cart_items", {
    cartId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("cart_id").notNull().references(()=>carts.id, {
        onDelete: "cascade"
    }),
    variantId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("variant_id").notNull().references(()=>productVariants.id),
    quantity: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$integer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["integer"])("quantity").notNull(),
    updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("updated_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$primary$2d$keys$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["primaryKey"])({
            columns: [
                table.cartId,
                table.variantId
            ]
        })
    ]);
const orders = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("orders", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    ref: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("ref").notNull().unique(),
    customerId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("customer_id").notNull().references(()=>customers.id),
    address: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("address").notNull(),
    city: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("city").notNull(),
    phone: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("phone"),
    subtotal: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$numeric$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["numeric"])("subtotal", {
        precision: 12,
        scale: 2
    }).notNull(),
    deliveryFee: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$numeric$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["numeric"])("delivery_fee", {
        precision: 12,
        scale: 2
    }).notNull().default("0"),
    discountTotal: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$numeric$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["numeric"])("discount_total", {
        precision: 12,
        scale: 2
    }).notNull().default("0"),
    total: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$numeric$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["numeric"])("total", {
        precision: 12,
        scale: 2
    }).notNull(),
    currency: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$char$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["char"])("currency", {
        length: 3
    }).notNull().default("NGN"),
    status: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("status").notNull().default("placed"),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull(),
    updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("updated_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("orders_customer_idx").on(table.customerId, table.createdAt),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("orders_status_idx").on(table.status, table.createdAt)
    ]);
const orderItems = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("order_items", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    orderId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("order_id").notNull().references(()=>orders.id, {
        onDelete: "cascade"
    }),
    productId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("product_id").references(()=>products.id, {
        onDelete: "set null"
    }),
    variantId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("variant_id").references(()=>productVariants.id, {
        onDelete: "set null"
    }),
    sku: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("sku").notNull(),
    productName: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("product_name").notNull(),
    imageUrl: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("image_url"),
    quantity: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$integer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["integer"])("quantity").notNull(),
    unitPrice: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$numeric$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["numeric"])("unit_price", {
        precision: 12,
        scale: 2
    }).notNull(),
    lineTotal: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$numeric$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["numeric"])("line_total", {
        precision: 12,
        scale: 2
    }).notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("order_items_order_idx").on(table.orderId)
    ]);
const orderStatusHistory = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("order_status_history", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    orderId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("order_id").notNull().references(()=>orders.id, {
        onDelete: "cascade"
    }),
    fromStatus: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("from_status"),
    toStatus: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("to_status").notNull(),
    note: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("note"),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("order_status_history_order_idx").on(table.orderId, table.createdAt)
    ]);
const payments = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("payments", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    orderId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("order_id").notNull().references(()=>orders.id),
    provider: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("provider").notNull(),
    transactionRef: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("transaction_ref").notNull().unique(),
    status: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("status").notNull(),
    amount: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$numeric$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["numeric"])("amount", {
        precision: 12,
        scale: 2
    }).notNull(),
    currency: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$char$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["char"])("currency", {
        length: 3
    }).notNull(),
    providerReference: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("provider_reference"),
    metadata: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$jsonb$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["jsonb"])("metadata").notNull().default({}),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull(),
    updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("updated_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("payments_order_idx").on(table.orderId, table.createdAt)
    ]);
const paymentEvents = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("payment_events", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    provider: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("provider").notNull(),
    eventId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("event_id").notNull(),
    transactionRef: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("transaction_ref").notNull(),
    eventType: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("event_type").notNull(),
    receivedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("received_at", {
        withTimezone: true
    }).defaultNow().notNull()
});
const refunds = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("refunds", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    paymentId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("payment_id").notNull().references(()=>payments.id),
    refundRef: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("refund_ref").notNull().unique(),
    amount: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$numeric$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["numeric"])("amount", {
        precision: 12,
        scale: 2
    }).notNull(),
    status: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("status").notNull(),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull()
});
const storeSettings = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("store_settings", {
    key: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("key").primaryKey(),
    value: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$jsonb$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["jsonb"])("value").notNull(),
    updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("updated_at", {
        withTimezone: true
    }).defaultNow().notNull()
});
const registrationIntents = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("registration_intents", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    centralRegistrationId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("central_registration_id"),
    name: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("name").notNull(),
    phoneNumber: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("phone_number").notNull(),
    countryCode: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$char$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["char"])("country_code", {
        length: 2
    }).notNull().default("NG"),
    passwordHash: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("password_hash").notNull(),
    subjectId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("subject_id"),
    expiresAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("expires_at", {
        withTimezone: true
    }).notNull(),
    consumedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("consumed_at", {
        withTimezone: true
    }),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("registration_intents_expires_idx").on(table.expiresAt)
    ]);
const mediaAssets = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("media_assets", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    ownerType: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("owner_type").notNull(),
    ownerId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("owner_id").notNull(),
    bucket: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("bucket").notNull(),
    objectKey: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("object_key").notNull(),
    publicUrl: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("public_url"),
    contentType: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("content_type").notNull(),
    sizeBytes: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$bigint$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["bigint"])("size_bytes", {
        mode: "number"
    }).notNull(),
    visibility: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("visibility").notNull(),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull()
});
const auditLogs = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("audit_logs", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    actorSubject: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("actor_subject"),
    action: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("action").notNull(),
    entityType: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("entity_type").notNull(),
    entityId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("entity_id"),
    metadata: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$jsonb$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["jsonb"])("metadata").notNull().default({}),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("audit_entity_idx").on(table.entityType, table.entityId, table.createdAt)
    ]);
const sellerProfiles = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("seller_profiles", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    // The Adom user who owns this seller account (one owner per seller).
    ownerUserId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("owner_user_id").notNull().references(()=>users.id),
    sellerType: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("seller_type").notNull(),
    legalName: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("legal_name").notNull(),
    storeName: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("store_name").notNull(),
    storeDescription: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("store_description"),
    contactEmail: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("contact_email"),
    contactPhone: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("contact_phone"),
    businessRegistrationNumber: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("business_registration_number"),
    authorizedRepresentative: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("authorized_representative"),
    addressLine1: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("address_line1"),
    city: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("city"),
    stateRegion: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("state_region"),
    country: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("country").notNull().default("Nigeria"),
    // automatic activation per business decision; administrators may suspend.
    status: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("status").notNull().default("active"),
    payoutsRestricted: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$boolean$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["boolean"])("payouts_restricted").notNull().default(false),
    payoutBeneficiaryName: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("payout_beneficiary_name"),
    payoutAccountNumber: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("payout_account_number"),
    payoutBankName: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("payout_bank_name"),
    termsAcceptedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("terms_accepted_at", {
        withTimezone: true
    }),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull(),
    updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("updated_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uniqueIndex"])("seller_profiles_owner_idx").on(table.ownerUserId),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("seller_profiles_status_idx").on(table.status)
    ]);
const sellerMembers = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("seller_members", {
    sellerId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("seller_id").notNull().references(()=>sellerProfiles.id, {
        onDelete: "cascade"
    }),
    userId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("user_id").notNull().references(()=>users.id, {
        onDelete: "cascade"
    }),
    role: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("role").notNull().default("owner"),
    isActive: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$boolean$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["boolean"])("is_active").notNull().default(true),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$primary$2d$keys$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["primaryKey"])({
            columns: [
                table.sellerId,
                table.userId
            ]
        }),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("seller_members_user_idx").on(table.userId)
    ]);
const sellerOrders = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("seller_orders", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    orderId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("order_id").notNull().references(()=>orders.id, {
        onDelete: "cascade"
    }),
    sellerId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("seller_id").notNull().references(()=>sellerProfiles.id),
    sellerSubject: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("seller_subject"),
    status: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("status").notNull().default("awaiting_processing"),
    subtotal: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$numeric$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["numeric"])("subtotal", {
        precision: 12,
        scale: 2
    }).notNull(),
    deliveryFee: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$numeric$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["numeric"])("delivery_fee", {
        precision: 12,
        scale: 2
    }).notNull().default("0"),
    commissionRateBps: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$integer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["integer"])("commission_rate_bps").notNull().default(0),
    commissionSource: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("commission_source").notNull().default("default"),
    commissionAmount: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$numeric$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["numeric"])("commission_amount", {
        precision: 12,
        scale: 2
    }).notNull().default("0"),
    entitlementAmount: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$numeric$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["numeric"])("entitlement_amount", {
        precision: 12,
        scale: 2
    }).notNull().default("0"),
    courierName: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("courier_name"),
    trackingReference: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("tracking_reference"),
    dispatchedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("dispatched_at", {
        withTimezone: true
    }),
    deliveredAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("delivered_at", {
        withTimezone: true
    }),
    customerConfirmedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("customer_confirmed_at", {
        withTimezone: true
    }),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull(),
    updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("updated_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uniqueIndex"])("seller_orders_order_seller_idx").on(table.orderId, table.sellerId),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("seller_orders_seller_status_idx").on(table.sellerId, table.status)
    ]);
const productModerationHistory = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("product_moderation_history", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    productId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("product_id").notNull().references(()=>products.id, {
        onDelete: "cascade"
    }),
    actorSubject: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("actor_subject"),
    action: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("action").notNull(),
    fromStatus: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("from_status"),
    toStatus: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("to_status").notNull(),
    reason: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("reason"),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("product_moderation_history_product_idx").on(table.productId, table.createdAt)
    ]);
const productReviews = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("product_reviews", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    productId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("product_id").notNull().references(()=>products.id, {
        onDelete: "cascade"
    }),
    customerId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("customer_id").references(()=>customers.id, {
        onDelete: "set null"
    }),
    authorName: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("author_name"),
    rating: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$integer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["integer"])("rating").notNull(),
    comment: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("comment"),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("product_reviews_product_idx").on(table.productId, table.createdAt)
    ]);
const platformCommissions = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("platform_commissions", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    scope: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("scope").notNull(),
    categorySlug: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("category_slug"),
    rateBps: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$integer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["integer"])("rate_bps").notNull(),
    isEnabled: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$boolean$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["boolean"])("is_enabled").notNull().default(true),
    updatedBy: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("updated_by"),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull(),
    updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("updated_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uniqueIndex"])("platform_commissions_scope_category_idx").on(table.scope, table.categorySlug)
    ]);
const sellerLedgerEntries = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("seller_ledger_entries", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    sellerId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("seller_id").references(()=>sellerProfiles.id),
    orderId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("order_id").references(()=>orders.id),
    sellerOrderId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("seller_order_id").references(()=>sellerOrders.id),
    paymentId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("payment_id").references(()=>payments.id),
    type: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("type").notNull(),
    direction: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("direction").notNull(),
    amount: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$numeric$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["numeric"])("amount", {
        precision: 12,
        scale: 2
    }).notNull(),
    currency: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$char$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["char"])("currency", {
        length: 3
    }).notNull().default("NGN"),
    status: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("status").notNull().default("posted"),
    idempotencyKey: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("idempotency_key").notNull().unique(),
    actor: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("actor").notNull().default("system"),
    metadata: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$jsonb$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["jsonb"])("metadata").notNull().default({}),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("seller_ledger_seller_created_idx").on(table.sellerId, table.createdAt),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("seller_ledger_order_idx").on(table.orderId)
    ]);
const sellerPayouts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("seller_payouts", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    sellerId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("seller_id").notNull().references(()=>sellerProfiles.id),
    amount: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$numeric$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["numeric"])("amount", {
        precision: 12,
        scale: 2
    }).notNull(),
    currency: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$char$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["char"])("currency", {
        length: 3
    }).notNull().default("NGN"),
    status: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("status").notNull().default("requested"),
    providerReference: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("provider_reference"),
    requestedBy: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("requested_by"),
    processedBy: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("processed_by"),
    processedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("processed_at", {
        withTimezone: true
    }),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull(),
    updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("updated_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("seller_payouts_seller_status_idx").on(table.sellerId, table.status)
    ]);
const wishlists = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("wishlists", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    customerId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("customer_id").notNull().unique().references(()=>customers.id, {
        onDelete: "cascade"
    }),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull()
});
const wishlistItems = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("wishlist_items", {
    wishlistId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("wishlist_id").notNull().references(()=>wishlists.id, {
        onDelete: "cascade"
    }),
    productId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("product_id").notNull().references(()=>products.id, {
        onDelete: "cascade"
    }),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$primary$2d$keys$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["primaryKey"])({
            columns: [
                table.wishlistId,
                table.productId
            ]
        })
    ]);
const notifications = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("notifications", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    userId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("user_id").references(()=>users.id, {
        onDelete: "cascade"
    }),
    sellerId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("seller_id").references(()=>sellerProfiles.id, {
        onDelete: "cascade"
    }),
    type: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("type").notNull(),
    title: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("title").notNull(),
    body: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("body"),
    metadata: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$jsonb$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["jsonb"])("metadata").notNull().default({}),
    readAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("read_at", {
        withTimezone: true
    }),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("notifications_user_created_idx").on(table.userId, table.createdAt)
    ]);
const disputes = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("disputes", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    orderId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("order_id").notNull().references(()=>orders.id),
    sellerOrderId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("seller_order_id").references(()=>sellerOrders.id),
    openedBy: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("opened_by"),
    reason: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("reason"),
    status: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("status").notNull().default("open"),
    resolution: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("resolution"),
    resolvedBy: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("resolved_by"),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull(),
    updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("updated_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("disputes_order_idx").on(table.orderId, table.status)
    ]);
const sellerDocuments = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("seller_documents", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    sellerId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("seller_id").notNull().references(()=>sellerProfiles.id, {
        onDelete: "cascade"
    }),
    uploadedBy: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("uploaded_by").references(()=>users.id, {
        onDelete: "set null"
    }),
    kind: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("kind").notNull(),
    storageKey: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("storage_key").notNull().unique(),
    contentType: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("content_type"),
    sizeBytes: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$integer$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["integer"])("size_bytes"),
    status: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("status").notNull().default("submitted"),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("seller_documents_seller_idx").on(table.sellerId, table.createdAt)
    ]);
const payoutEvents = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("payout_events", {
    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("id").defaultRandom().primaryKey(),
    payoutId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("payout_id").notNull().references(()=>sellerPayouts.id),
    type: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("type").notNull(),
    providerReference: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("provider_reference"),
    actor: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$text$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["text"])("actor"),
    metadata: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$jsonb$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["jsonb"])("metadata").notNull().default({}),
    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("created_at", {
        withTimezone: true
    }).defaultNow().notNull()
}, (table)=>[
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$indexes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["index"])("payout_events_payout_idx").on(table.payoutId, table.createdAt)
    ]);
const notificationPreferences = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$table$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pgTable"])("notification_preferences", {
    userId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$uuid$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["uuid"])("user_id").primaryKey().references(()=>users.id, {
        onDelete: "cascade"
    }),
    preferences: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$jsonb$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["jsonb"])("preferences").notNull().default({}),
    updatedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$drizzle$2d$orm$2f$pg$2d$core$2f$columns$2f$timestamp$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["timestamp"])("updated_at", {
        withTimezone: true
    }).defaultNow().notNull()
});
}),"[project]/packages/shared/catalog.json.[json].mjs [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__
]);
"use turbopack: no side effects";
const __TURBOPACK__default__export__ = {
    "currency": "NGN",
    "deliveryFee": 1500,
    "freeDeliveryFrom": 150000,
    "categories": [
        {
            "id": "all",
            "label": "All"
        },
        {
            "id": "electronics",
            "label": "Phones & Electronics"
        },
        {
            "id": "fashion",
            "label": "Fashion"
        },
        {
            "id": "home",
            "label": "Home & Living"
        },
        {
            "id": "food",
            "label": "Food & Meals"
        },
        {
            "id": "groceries",
            "label": "Supermarket & Groceries"
        },
        {
            "id": "beauty",
            "label": "Beauty"
        },
        {
            "id": "vehicles",
            "label": "Vehicles"
        },
        {
            "id": "services",
            "label": "Services"
        }
    ],
    "sellers": [
        "Adom Tech Store",
        "Urban Steps",
        "HomePlus",
        "Fresh Basket",
        "Sound Hub",
        "Adom Fashion",
        "Peak Produce",
        "Orbit Mobiles"
    ],
    "products": [
        {
            "id": "smartphone-pro",
            "name": "Smartphone Pro 256GB",
            "category": "electronics",
            "seller": "Adom Tech Store",
            "location": "Lagos",
            "price": 485000,
            "oldPrice": 529000,
            "badge": "Verified",
            "icon": "smartphone",
            "rating": 4.8,
            "reviews": 312,
            "stock": 18,
            "express": true,
            "blurb": "A 6.7-inch OLED flagship with a 50MP camera, all-day battery and dual SIM for crossing borders.",
            "specs": [
                "8GB RAM / 256GB",
                "Dual SIM + eSIM",
                "2-year warranty"
            ]
        },
        {
            "id": "premium-sneakers",
            "name": "Premium Sneakers",
            "category": "fashion",
            "seller": "Urban Steps",
            "location": "Ikeja",
            "price": 58000,
            "oldPrice": 72000,
            "badge": "Top seller",
            "icon": "sneakers",
            "rating": 4.7,
            "reviews": 404,
            "stock": 42,
            "express": true,
            "blurb": "Full-grain leather uppers on a cushioned trail sole Broken in from the first walk.",
            "specs": [
                "Sizes 38â€“46",
                "Leather upper",
                "Rubber grip sole"
            ]
        },
        {
            "id": "gas-cooker",
            "name": "4-Burner Gas Cooker",
            "category": "home",
            "seller": "HomePlus",
            "location": "Lekki",
            "price": 145000,
            "oldPrice": null,
            "badge": "Fast delivery",
            "icon": "cooker",
            "rating": 4.6,
            "reviews": 188,
            "stock": 9,
            "express": false,
            "blurb": "Stainless steel body, auto-ignition burners and a tempered glass lid that survives a busy kitchen.",
            "specs": [
                "4 auto-ignition burners",
                "Tempered glass lid",
                "1-year warranty"
            ]
        },
        {
            "id": "grocery-box",
            "name": "Weekly Grocery Box",
            "category": "groceries",
            "seller": "Fresh Basket",
            "location": "Yaba",
            "price": 42500,
            "oldPrice": 50000,
            "badge": "Nearby",
            "icon": "grocery",
            "rating": 4.9,
            "reviews": 521,
            "stock": 120,
            "express": true,
            "blurb": "Farm-fresh tomatoes, peppers, greens and fruit picked the same morning your rider sets off.",
            "specs": [
                "Feeds a family of 4",
                "Harvested within 24h",
                "Plastic-free packing"
            ]
        },
        {
            "id": "headphones-anc",
            "name": "Wireless Headphones ANC",
            "category": "electronics",
            "seller": "Sound Hub",
            "location": "Surulere",
            "price": 39900,
            "oldPrice": 52900,
            "badge": "Verified",
            "icon": "headphones",
            "rating": 4.6,
            "reviews": 233,
            "stock": 33,
            "express": true,
            "blurb": "Hybrid noise cancelling, 40 hours of battery and a folding hinge that survives real commutes.",
            "specs": [
                "Bluetooth 5.3",
                "USB-C fast charge",
                "40h playtime"
            ]
        },
        {
            "id": "designer-handbag",
            "name": "Designer Handbag",
            "category": "fashion",
            "seller": "Adom Fashion",
            "location": "Victoria Island",
            "price": 72000,
            "oldPrice": null,
            "badge": "New",
            "icon": "bag",
            "rating": 4.5,
            "reviews": 96,
            "stock": 14,
            "express": false,
            "blurb": "Structured forest-green leather with brushed gold hardware and room for a 13-inch laptop.",
            "specs": [
                "Full-grain leather",
                "Cotton-lined interior",
                "Detachable strap"
            ]
        }
    ]
};
}),"[project]/packages/shared/catalog.json.[json].mjs [app-route] (ecmascript) <export default as catalogue>",((__turbopack_context__) => {


__turbopack_context__.s([
    "catalogue",
    ()=>__TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$catalog$2e$json$2e5b$json$5d2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"]
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$catalog$2e$json$2e5b$json$5d2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/shared/catalog.json.[json].mjs [app-route] (ecmascript)");
}),"[project]/packages/shared/catalog.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "CATEGORY_LIST",
    ()=>CATEGORY_LIST,
    "PRODUCT_CATALOGUE",
    ()=>PRODUCT_CATALOGUE,
    "SELLER_NAMES",
    ()=>SELLER_NAMES,
    "default",
    ()=>__TURBOPACK__default__export__
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$catalog$2e$json$2e5b$json$5d2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/shared/catalog.json.[json].mjs [app-route] (ecmascript)");
;
const PRODUCT_CATALOGUE = __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$catalog$2e$json$2e5b$json$5d2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"].products;
const CATEGORY_LIST = __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$catalog$2e$json$2e5b$json$5d2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"].categories;
const SELLER_NAMES = __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$catalog$2e$json$2e5b$json$5d2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"].sellers;
const __TURBOPACK__default__export__ = __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$catalog$2e$json$2e5b$json$5d2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"];
}),"[project]/server/app.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
__turbopack_context__.s([
    "app",
    ()=>app,
    "default",
    ()=>__TURBOPACK__default__export__
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/hono.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/database/client/index.mjs [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/http.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/central-auth.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/api/auth/index.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$customers$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/api/customers/index.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$admin$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/api/admin/index.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$seller$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/api/seller/index.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$orders$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/api/orders/index.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$products$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/api/products/index.mjs [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$customers$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$admin$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$seller$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$orders$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$products$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$customers$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$admin$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$seller$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$orders$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$products$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
;
;
;
;
;
;
;
;
const app = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Hono"]();
app.route("/api/auth", __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$auth$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["authRoutes"]);
app.route("/api", __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$products$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["productRoutes"]);
app.route("/api", __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$orders$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["orderRoutes"]);
app.route("/api", __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$customers$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["customerRoutes"]);
app.route("/api", __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$seller$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["sellerRoutes"]);
app.route("/api", __TURBOPACK__imported__module__$5b$project$5d2f$api$2f$admin$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["adminRoutes"]);
app.get("/api/config", (c)=>{
    const env = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["envOf"])(c);
    return c.json({
        googleClientId: null,
        currency: "NGN",
        deliveryFee: 3500,
        freeDeliveryFrom: 150000
    });
});
app.get("/api/media/*", async (c)=>{
    const env = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["envOf"])(c);
    const pathname = new URL(c.req.url).pathname;
    const key = pathname.slice("/api/media/".length);
    if (!key || !env.R2) return c.json({
        error: "Media not found."
    }, 404);
    const object = await env.R2.get(key);
    if (!object) return c.json({
        error: "Media not found."
    }, 404);
    const headers = new Headers();
    if (object.httpMetadata?.contentType) {
        headers.set("Content-Type", object.httpMetadata.contentType);
    }
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
    headers.set("X-Content-Type-Options", "nosniff");
    return new Response(object.body, {
        headers
    });
});
app.get("/api/health", (c)=>c.json({
        ok: true,
        database: (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["hasDatabase"])(c.env),
        centralAuth: Boolean((0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["setting"])(c.env, "XEDRUO_CENTRAL_AUTH_URL") && (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["setting"])(c.env, "XEDRUO_CENTRAL_AUTH_API_KEY"))
    }));
app.notFound((c)=>c.json({
        error: "Not found."
    }, 404));
app.onError((err, c)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$http$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorResponse"])(c, err));
const __TURBOPACK__default__export__ = app;
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),"[project]/server/central-auth.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "ADOM_SESSION_COOKIE",
    ()=>ADOM_SESSION_COOKIE,
    "CentralAuthError",
    ()=>CentralAuthError,
    "GOOGLE_STATE_COOKIE",
    ()=>GOOGLE_STATE_COOKIE,
    "centralAuthGoogleExchange",
    ()=>centralAuthGoogleExchange,
    "centralAuthGoogleStart",
    ()=>centralAuthGoogleStart,
    "centralAuthLogin",
    ()=>centralAuthLogin,
    "centralAuthLogout",
    ()=>centralAuthLogout,
    "centralAuthMe",
    ()=>centralAuthMe,
    "centralAuthRegister",
    ()=>centralAuthRegister,
    "clearCookieHeader",
    ()=>clearCookieHeader,
    "cookieOptions",
    ()=>cookieOptions,
    "decryptToken",
    ()=>decryptToken,
    "encryptToken",
    ()=>encryptToken,
    "expiresAt",
    ()=>expiresAt,
    "generateSessionToken",
    ()=>generateSessionToken,
    "hashSessionToken",
    ()=>hashSessionToken,
    "isHttpsRequest",
    ()=>isHttpsRequest,
    "openState",
    ()=>openState,
    "parseCookies",
    ()=>parseCookies,
    "sealState",
    ()=>sealState,
    "sessionCookieHeader",
    ()=>sessionCookieHeader,
    "setting",
    ()=>setting
]);
const ADOM_SESSION_COOKIE = "adom_session";
const GOOGLE_STATE_COOKIE = "adom_google_login";
const SESSION_MS = 24 * 60 * 60 * 1000;
const encoder = new TextEncoder();
const decoder = new TextDecoder();
function setting(env, name) {
    return env?.[name] ?? (typeof process !== "undefined" ? process.env[name] : undefined);
}
function requiredSetting(env, name) {
    const value = setting(env, name)?.trim();
    if (!value) throw new Error(`${name} is not configured.`);
    return value;
}
function baseUrl(env) {
    const value = requiredSetting(env, "XEDRUO_CENTRAL_AUTH_URL");
    const url = new URL(value);
    if (setting(env, "NODE_ENV") === "production" && url.protocol !== "https:") {
        throw new Error("Central Auth must use HTTPS in production.");
    }
    return url.toString().replace(/\/+$/, "");
}
class CentralAuthError extends Error {
    constructor(status, message){
        super(message);
        this.status = status;
    }
}
async function upstream(env, path, init = {}) {
    let response;
    try {
        response = await fetch(`${baseUrl(env)}${path}`, init);
    } catch  {
        throw new CentralAuthError(502, "Unable to reach Xedruo Central Auth.");
    }
    const payload = await response.json().catch(()=>({}));
    if (!response.ok) {
        throw new CentralAuthError(response.status, payload.error || "Central Auth request failed.");
    }
    return payload;
}
function applicationHeaders(env) {
    return {
        Authorization: `Bearer ${requiredSetting(env, "XEDRUO_CENTRAL_AUTH_API_KEY")}`,
        "Content-Type": "application/json"
    };
}
async function centralAuthLogin(env, xedruoId, password, userAgent) {
    const result = await upstream(env, "/v1/auth/login", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            ...userAgent ? {
                "User-Agent": userAgent
            } : {}
        },
        body: JSON.stringify({
            xedruoId,
            password
        })
    });
    if (result.registrationPending) {
        throw new CentralAuthError(409, "Complete Google linking before signing in.");
    }
    return result;
}
async function centralAuthRegister(env, input) {
    return upstream(env, "/v1/auth/registration", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(input)
    });
}
async function centralAuthMe(env, accessToken) {
    return upstream(env, "/v1/auth/me", {
        method: "GET",
        headers: {
            Authorization: `Bearer ${accessToken}`
        }
    });
}
async function centralAuthGoogleStart(env, callbackUri, state) {
    return upstream(env, "/v1/oauth/google/application/start", {
        method: "POST",
        headers: applicationHeaders(env),
        body: JSON.stringify({
            callbackUri,
            state
        })
    });
}
async function centralAuthGoogleExchange(env, code) {
    return upstream(env, "/v1/oauth/google/application/exchange", {
        method: "POST",
        headers: applicationHeaders(env),
        body: JSON.stringify({
            code
        })
    });
}
async function centralAuthLogout(env, accessToken) {
    if (!accessToken) return;
    try {
        await upstream(env, "/v1/auth/logout", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
    } catch  {
    /* Local revocation still completes */ }
}
function secret(env) {
    return requiredSetting(env, "ADOM_SESSION_SECRET");
}
function toBase64(bytes) {
    let binary = "";
    for (const byte of bytes)binary += String.fromCharCode(byte);
    return btoa(binary);
}
function fromBase64(value) {
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for(let i = 0; i < binary.length; i += 1)bytes[i] = binary.charCodeAt(i);
    return bytes;
}
function toBase64Url(bytes) {
    return toBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function fromBase64Url(value) {
    const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
    const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - normalized.length % 4);
    return fromBase64(`${normalized}${padding}`);
}
function toHex(bytes) {
    return [
        ...bytes
    ].map((byte)=>byte.toString(16).padStart(2, "0")).join("");
}
function randomBytes(length) {
    const bytes = new Uint8Array(length);
    globalThis.crypto.getRandomValues(bytes);
    return bytes;
}
async function importHmacKey(env, usages) {
    return globalThis.crypto.subtle.importKey("raw", encoder.encode(secret(env)), {
        name: "HMAC",
        hash: "SHA-256"
    }, false, usages);
}
async function sealState(env, state) {
    const nonce = toBase64Url(randomBytes(12));
    const payload = toBase64Url(encoder.encode(`${state}.${nonce}`));
    const key = await importHmacKey(env, [
        "sign"
    ]);
    const signature = new Uint8Array(await globalThis.crypto.subtle.sign("HMAC", key, encoder.encode(state)));
    return `${payload}.${toBase64Url(signature)}`;
}
async function openState(env, sealed) {
    if (!sealed) return null;
    const parts = sealed.split(".");
    if (parts.length !== 2) return null;
    const [payload, signature] = parts;
    if (!payload || !signature) return null;
    let decoded;
    try {
        decoded = decoder.decode(fromBase64Url(payload));
    } catch  {
        return null;
    }
    const state = decoded.split(".")[0];
    if (!state || state.length < 32) return null;
    try {
        const key = await importHmacKey(env, [
            "verify"
        ]);
        const ok = await globalThis.crypto.subtle.verify("HMAC", key, fromBase64Url(signature), encoder.encode(state));
        return ok ? state : null;
    } catch  {
        return null;
    }
}
async function encryptionKey(env) {
    const encoded = setting(env, "ADOM_SESSION_ENCRYPTION_KEY")?.trim();
    if (encoded) {
        try {
            const raw = fromBase64(encoded);
            if (raw.length === 32) {
                return globalThis.crypto.subtle.importKey("raw", raw, {
                    name: "AES-GCM"
                }, false, [
                    "encrypt",
                    "decrypt"
                ]);
            }
        } catch  {
        /* Fall back to HKDF key derivation from ADOM_SESSION_SECRET */ }
    }
    const baseKey = await globalThis.crypto.subtle.importKey("raw", encoder.encode(secret(env)), "HKDF", false, [
        "deriveKey"
    ]);
    return globalThis.crypto.subtle.deriveKey({
        name: "HKDF",
        hash: "SHA-256",
        salt: encoder.encode("adom-central-auth-session"),
        info: encoder.encode("aes-256-gcm-token")
    }, baseKey, {
        name: "AES-GCM",
        length: 256
    }, false, [
        "encrypt",
        "decrypt"
    ]);
}
async function encryptToken(env, value) {
    if (!value) return null;
    const iv = randomBytes(12);
    const key = await encryptionKey(env);
    const encrypted = new Uint8Array(await globalThis.crypto.subtle.encrypt({
        name: "AES-GCM",
        iv,
        tagLength: 128
    }, key, encoder.encode(value)));
    const combined = new Uint8Array(iv.length + encrypted.length);
    combined.set(iv, 0);
    combined.set(encrypted, iv.length);
    return toBase64(combined);
}
async function decryptToken(env, value) {
    if (!value) return null;
    try {
        const data = fromBase64(value);
        if (data.length <= 28) return null;
        const iv = data.subarray(0, 12);
        const ciphertextWithTag = data.subarray(12);
        const key = await encryptionKey(env);
        const decrypted = await globalThis.crypto.subtle.decrypt({
            name: "AES-GCM",
            iv,
            tagLength: 128
        }, key, ciphertextWithTag);
        return decoder.decode(decrypted);
    } catch  {
        return null;
    }
}
async function hashSessionToken(token) {
    const digest = new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256", encoder.encode(token)));
    return toHex(digest);
}
function generateSessionToken() {
    return toBase64Url(randomBytes(32));
}
function expiresAt() {
    return new Date(Date.now() + SESSION_MS);
}
function parseCookies(header) {
    const result = {};
    for (const pair of (header || "").split(";")){
        const index = pair.indexOf("=");
        if (index > 0) {
            try {
                result[pair.slice(0, index).trim()] = decodeURIComponent(pair.slice(index + 1).trim());
            } catch  {
                result[pair.slice(0, index).trim()] = pair.slice(index + 1).trim();
            }
        }
    }
    return result;
}
function isHttpsRequest(env, requestUrl = "", forwardedProto = "") {
    if (setting(env, "NODE_ENV") === "production") return true;
    if (String(forwardedProto).toLowerCase() === "https") return true;
    if (typeof requestUrl === "string" && requestUrl.startsWith("https://")) return true;
    return false;
}
function cookieOptions(env, expires, path = "/", secure = false) {
    const parts = [
        "HttpOnly",
        "SameSite=Lax",
        `Path=${path}`
    ];
    if (secure || setting(env, "NODE_ENV") === "production") parts.push("Secure");
    if (expires) parts.push(`Expires=${expires.toUTCString()}`);
    return parts.join("; ");
}
function sessionCookieHeader(env, token, expires, secure = false) {
    return `${ADOM_SESSION_COOKIE}=${encodeURIComponent(token)}; ${cookieOptions(env, expires, "/", secure)}`;
}
function clearCookieHeader(env, name, path = "/", secure = false) {
    return `${name}=; ${cookieOptions(env, new Date(0), path, secure)}; Max-Age=0`;
}
}),"[project]/server/http.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
__turbopack_context__.s([
    "envOf",
    ()=>envOf,
    "errorResponse",
    ()=>errorResponse,
    "issueSession",
    ()=>issueSession,
    "logApiError",
    ()=>logApiError,
    "logStage",
    ()=>logStage,
    "requireAdmin",
    ()=>requireAdmin,
    "requireCustomer",
    ()=>requireCustomer,
    "sessionContext",
    ()=>sessionContext
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/database/client/index.mjs [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/central-auth.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$roles$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/roles.mjs [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
;
function envOf(c) {
    return c.env ?? process.env ?? {};
}
function logApiError(scope, error) {
    const status = error instanceof __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["CentralAuthError"] ? error.status : error?.status;
    const name = error?.name || "Error";
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error(`[api] ${scope} failed (${name}${status ? ` ${status}` : ""}): ${message}`);
}
function logStage(scope, stage, details = {}) {
    const safe = Object.entries(details).filter(([, value])=>typeof value === "boolean" || typeof value === "number").map(([key, value])=>`${key}=${value}`).join(" ");
    console.log(`[api] ${scope} stage: ${stage}${safe ? ` (${safe})` : ""}`);
}
function errorResponse(c, error) {
    if (error instanceof __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["CentralAuthError"]) {
        if (error.status === 401) {
            return c.json({
                error: "Authentication failed."
            }, 401);
        }
        return c.json({
            error: error.message
        }, error.status);
    }
    logApiError(c.req.path, error);
    return c.json({
        error: "Something went wrong Please try again."
    }, 500);
}
async function issueSession(c, env, user, centralResult, secure) {
    const sessionToken = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["generateSessionToken"])();
    const sessionHash = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["hashSessionToken"])(sessionToken);
    const encryptedAccess = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["encryptToken"])(env, centralResult.tokens.accessToken);
    const encryptedRefresh = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["encryptToken"])(env, centralResult.tokens.refreshToken);
    const expires = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["expiresAt"])();
    if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["hasDatabase"])(env)) {
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(env);
        try {
            await db.query(`insert into sessions (user_id, central_auth_token, encrypted_access_token, encrypted_refresh_token, session_hash, expires_at)
         values ($1, $2, $3, $4, $5, $6)`, [
                user.id,
                centralResult.user.id,
                encryptedAccess,
                encryptedRefresh,
                sessionHash,
                expires
            ]);
        } finally{
            await db.close();
        }
    }
    c.header("set-cookie", (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["sessionCookieHeader"])(env, sessionToken, expires, secure));
}
async function sessionContext(c) {
    const env = envOf(c);
    const token = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["parseCookies"])(c.req.header("cookie"))[__TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ADOM_SESSION_COOKIE"]];
    if (!token || !(0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["hasDatabase"])(env)) return null;
    const sessionHash = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["hashSessionToken"])(token);
    const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(env);
    try {
        const rows = await db.query(`select u.id, u.email, u.name, u.auth_subject,
              (select r.role from adom_roles r
                where r.identity_id = u.auth_subject and r.is_active = true and r.role = 'admin'
                limit 1) as stored_role,
              s.auth_mode, s.token_hash, s.access_token_encrypted,
              s.access_token_expires_at, s.refresh_token_encrypted, s.expires_at
       from sessions s
       join users u on u.id = s.user_id
       where s.token_hash = $1 and s.expires_at > now()
       limit 1`, [
            sessionHash
        ]);
        const row = rows[0];
        if (!row) return null;
        const session = {
            ...row,
            role: (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$roles$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["resolveRole"])(env, row.email, row.stored_role, row.auth_subject)
        };
        const accessToken = session.access_token_encrypted ? await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["decryptToken"])(env, session.access_token_encrypted) : null;
        return {
            env,
            token,
            sessionHash,
            session,
            accessToken
        };
    } finally{
        await db.close();
    }
}
async function requireCustomer(c) {
    const context = await sessionContext(c);
    if (!context) return null;
    const { env, session, accessToken } = context;
    const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(env);
    try {
        // Get user's auth_subject first
        const userRows = await db.query(`select auth_subject from users where id = $1 limit 1`, [
            session.id
        ]);
        const user = userRows[0];
        if (!user) return null;
        // Now get customer using auth_subject
        const rows = await db.query(`select id, auth_subject, email, name, phone
       from customers where auth_subject = $1 limit 1`, [
            user.auth_subject
        ]);
        const customer = rows[0];
        if (!customer) return null;
        // The httpOnly Adom session cookie is the credential Local application
        // Google sessions never receive a Central Auth access token, and an expired
        // upstream token must not sign out a session that is still valid here
        // Central Auth is consulted only while a usable token exists, to confirm the
        // identity behind it has not changed
        if (session.auth_mode !== "local_application_google" && accessToken) {
            const tokenExpiresAt = session.access_token_expires_at ? new Date(session.access_token_expires_at) : null;
            if (!tokenExpiresAt || tokenExpiresAt > new Date()) {
                try {
                    const identity = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["centralAuthMe"])(env, accessToken);
                    if (!identity.user?.id || identity.user.id !== user.auth_subject) {
                        logStage("requireCustomer", "identity_mismatch");
                        return null;
                    }
                } catch (error) {
                    if (error instanceof __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["CentralAuthError"] && error.status === 401) {
                        // Expired or revoked upstream token; the local session stays valid
                        logStage("requireCustomer", "upstream_token_rejected", {
                            status: 401
                        });
                    } else {
                        throw error;
                    }
                }
            }
        }
        return {
            ...context,
            customer,
            customerId: customer.id,
            customerEmail: customer.email,
            customerName: customer.name,
            customerPhone: customer.phone
        };
    } finally{
        await db.close();
    }
}
async function requireAdmin(c) {
    const customer = await requireCustomer(c);
    if (!customer) {
        return {
            response: c.json({
                error: "Not authenticated."
            }, 401)
        };
    }
    if (customer.session.role !== "admin") {
        return {
            response: c.json({
                error: "Administrator access is required."
            }, 403)
        };
    }
    return {
        customer
    };
}
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),"[project]/server/lib/auth/account-store.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
__turbopack_context__.s([
    "ensureLocalAccount",
    ()=>ensureLocalAccount
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/database/client/index.mjs [app-route] (ecmascript) <locals>");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
async function ensureLocalAccount(env, identity) {
    if (!identity.id) {
        throw new Error("Central Auth identity ID is required");
    }
    const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(env);
    try {
        const email = identity.email?.trim().toLowerCase() || null;
        const phoneNumber = identity.phoneNumber ?? null;
        const user = await db.transaction(async ({ query })=>{
            const userRows = await query(`INSERT INTO users (central_auth_subject, auth_subject, email, provider, email_verified)
         VALUES ($1, $1, $2, 'central_auth', $3)
         ON CONFLICT (central_auth_subject) DO UPDATE SET
           auth_subject = COALESCE(EXCLUDED.auth_subject, users.auth_subject),
           email = COALESCE(EXCLUDED.email, users.email),
           provider = 'central_auth',
           email_verified = EXCLUDED.email_verified,
           updated_at = now()
         RETURNING id, email, name, central_auth_subject`, [
                identity.id,
                email,
                Boolean(email)
            ]);
            const created = userRows[0];
            if (!created) {
                throw new Error("Unable to provision Adom account");
            }
            await query(`INSERT INTO customers (auth_subject, email, name, phone)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (auth_subject) DO UPDATE SET
           email = COALESCE(EXCLUDED.email, customers.email),
           name = COALESCE(EXCLUDED.name, customers.name),
           phone = COALESCE(EXCLUDED.phone, customers.phone),
           updated_at = now()`, [
                identity.id,
                email ?? "",
                created.name ?? null,
                phoneNumber ?? ""
            ]);
            return created;
        });
        return {
            id: user.id,
            email: user.email ?? null,
            name: user.name ?? null
        };
    } finally{
        await db.close();
    }
}
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),"[project]/server/lib/auth/application-google-login-cookie.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE",
    ()=>ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE,
    "ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE_PATH",
    ()=>ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE_PATH,
    "ADOM_APPLICATION_GOOGLE_LOGIN_MAX_AGE",
    ()=>ADOM_APPLICATION_GOOGLE_LOGIN_MAX_AGE,
    "applicationGoogleLoginCookieOptions",
    ()=>applicationGoogleLoginCookieOptions,
    "clearApplicationGoogleLoginCookieOptions",
    ()=>clearApplicationGoogleLoginCookieOptions,
    "createApplicationGoogleLoginTransaction",
    ()=>createApplicationGoogleLoginTransaction,
    "matchesApplicationGoogleLoginState",
    ()=>matchesApplicationGoogleLoginState,
    "openApplicationGoogleLoginTransaction",
    ()=>openApplicationGoogleLoginTransaction
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/central-auth.mjs [app-route] (ecmascript)");
;
const ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE = "adom_application_google_login";
const ADOM_APPLICATION_GOOGLE_LOGIN_MAX_AGE = 10 * 60;
const ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE_PATH = "/api/auth/google";
async function createApplicationGoogleLoginTransaction(env) {
    const transaction = {
        state: (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["generateSessionToken"])(),
        expiresAt: Date.now() + ADOM_APPLICATION_GOOGLE_LOGIN_MAX_AGE * 1000
    };
    return {
        transaction,
        sealed: await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["encryptToken"])(env, JSON.stringify(transaction))
    };
}
async function openApplicationGoogleLoginTransaction(env, value) {
    if (!value) return null;
    let decrypted;
    try {
        decrypted = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["decryptToken"])(env, value);
    } catch  {
        return null;
    }
    try {
        const parsed = JSON.parse(decrypted);
        if (typeof parsed.state !== "string" || parsed.state.length < 32 || typeof parsed.expiresAt !== "number" || parsed.expiresAt <= Date.now()) return null;
        return {
            state: parsed.state,
            expiresAt: parsed.expiresAt
        };
    } catch  {
        return null;
    }
}
function matchesApplicationGoogleLoginState(expectedState, returnedState) {
    if (!returnedState) return false;
    if (expectedState.length !== returnedState.length) return false;
    const expected = new TextEncoder().encode(expectedState);
    const returned = new TextEncoder().encode(returnedState);
    let result = 0;
    for(let i = 0; i < expected.length; i++){
        result |= expected[i] ^ returned[i];
    }
    return result === 0;
}
function applicationGoogleLoginCookieOptions(env, secure) {
    const parts = [
        "HttpOnly",
        "SameSite=Lax",
        `Path=${ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE_PATH}`
    ];
    if (secure || ("TURBOPACK compile-time value", "development") === "production") parts.push("Secure");
    parts.push(`Max-Age=${ADOM_APPLICATION_GOOGLE_LOGIN_MAX_AGE}`);
    return parts.join("; ");
}
function clearApplicationGoogleLoginCookieOptions(env, secure) {
    const parts = [
        "HttpOnly",
        "SameSite=Lax",
        `Path=${ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE_PATH}`
    ];
    if (secure || ("TURBOPACK compile-time value", "development") === "production") parts.push("Secure");
    parts.push("Max-Age=0");
    return parts.join("; ");
}
}),"[project]/server/lib/auth/registration-cookie.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "ADOM_REGISTRATION_COOKIE",
    ()=>ADOM_REGISTRATION_COOKIE,
    "ADOM_REGISTRATION_COOKIE_MAX_AGE",
    ()=>ADOM_REGISTRATION_COOKIE_MAX_AGE,
    "ADOM_REGISTRATION_COOKIE_PATH",
    ()=>ADOM_REGISTRATION_COOKIE_PATH,
    "clearRegistrationCookieOptions",
    ()=>clearRegistrationCookieOptions,
    "getAdomOrigin",
    ()=>getAdomOrigin,
    "googleCallbackUrl",
    ()=>googleCallbackUrl,
    "openRegistration",
    ()=>openRegistration,
    "registrationCookieOptions",
    ()=>registrationCookieOptions,
    "sealRegistration",
    ()=>sealRegistration
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/central-auth.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$safe$2d$return$2d$to$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/lib/auth/safe-return-to.ts [app-route] (ecmascript)");
;
;
const ADOM_REGISTRATION_COOKIE = "adom_registration_continuation";
const ADOM_REGISTRATION_COOKIE_MAX_AGE = 10 * 60;
const ADOM_REGISTRATION_COOKIE_PATH = "/api/auth";
async function sealRegistration(env, input) {
    const payload = JSON.stringify({
        ...input,
        returnTo: (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$safe$2d$return$2d$to$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSafeAuthReturnTo"])(input.returnTo),
        expiresAt: Date.now() + ADOM_REGISTRATION_COOKIE_MAX_AGE * 1000
    });
    return await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["encryptToken"])(env, payload);
}
async function openRegistration(env, value) {
    if (!value) return null;
    let decrypted;
    try {
        decrypted = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["decryptToken"])(env, value);
    } catch  {
        return null;
    }
    try {
        const parsed = JSON.parse(decrypted);
        if (typeof parsed.accountId !== "string" || typeof parsed.centralIdentityId !== "string" || typeof parsed.continuationToken !== "string" || typeof parsed.expiresAt !== "number" || parsed.expiresAt <= Date.now()) return null;
        return {
            ...parsed,
            returnTo: (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$lib$2f$auth$2f$safe$2d$return$2d$to$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSafeAuthReturnTo"])(parsed.returnTo)
        };
    } catch  {
        return null;
    }
}
function registrationCookieOptions(env, secure) {
    const parts = [
        "HttpOnly",
        "SameSite=Lax",
        `Path=${ADOM_REGISTRATION_COOKIE_PATH}`
    ];
    if (secure || ("TURBOPACK compile-time value", "development") === "production") parts.push("Secure");
    parts.push(`Max-Age=${ADOM_REGISTRATION_COOKIE_MAX_AGE}`);
    return parts.join("; ");
}
function clearRegistrationCookieOptions(env, secure) {
    const parts = [
        "HttpOnly",
        "SameSite=Lax",
        `Path=${ADOM_REGISTRATION_COOKIE_PATH}`
    ];
    if (secure || ("TURBOPACK compile-time value", "development") === "production") parts.push("Secure");
    parts.push("Max-Age=0");
    return parts.join("; ");
}
function getAdomOrigin(env) {
    const configured = env.ADOM_FRONTEND_ORIGIN ?? (typeof process !== "undefined" ? process.env.ADOM_FRONTEND_ORIGIN : undefined);
    if (!configured) throw new Error("ADOM_FRONTEND_ORIGIN is not configured.");
    const url = new URL(configured);
    if (url.protocol !== "https:" || url.username || url.password) {
        throw new Error("ADOM_FRONTEND_ORIGIN must be an HTTPS origin.");
    }
    return url.origin;
}
function googleCallbackUrl(env) {
    return new URL("/api/auth/google/callback", getAdomOrigin(env)).toString();
}
}),"[project]/server/lib/auth/registration-flow.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "completeGoogleLink",
    ()=>completeGoogleLink,
    "completeRegistration",
    ()=>completeRegistration
]);
async function completeRegistration(env, input, dependencies) {
    const result = await dependencies.register(input);
    if (!result.user?.id || result.user.status !== "pending_google_link" || result.registration?.status !== "pending_google_link" || !result.registration.continuationToken) {
        throw new Error("Central Auth returned an invalid registration response.");
    }
    const account = await dependencies.ensureAccount({
        id: result.user.id,
        email: null
    });
    return {
        accountId: account.id,
        centralIdentityId: result.user.id,
        continuationToken: result.registration.continuationToken,
        xedruoId: result.user.xedruoId
    };
}
async function completeGoogleLink(env, code, expectedIdentityId, expectedAccountId, expectedRegistrationKey, dependencies, userAgent, secure = false) {
    const result = await dependencies.exchange(code);
    if (!result.tokens?.accessToken || !result.tokens.refreshToken) {
        throw new Error("Central Auth returned an invalid exchange response.");
    }
    const identity = await dependencies.getIdentity(result.tokens.accessToken);
    if (!identity.user?.id || identity.user.id !== expectedIdentityId) {
        throw new Error("Central Auth identity did not match the registration.");
    }
    const account = await dependencies.ensureAccount(identity.user);
    if (account.id !== expectedAccountId) {
        throw new Error("Adom account did not match the registration.");
    }
    const expiresAt = result.session?.expiresAt ? new Date(result.session.expiresAt) : new Date(Date.now() + result.tokens.expiresIn * 1000);
    if (!Number.isFinite(expiresAt.getTime()) || expiresAt <= new Date()) {
        throw new Error("Central Auth returned an invalid session expiry.");
    }
    const sessionResult = await dependencies.createSession({
        userId: account.id,
        accessToken: result.tokens.accessToken,
        refreshToken: result.tokens.refreshToken,
        accessTokenExpiresAt: new Date(Date.now() + result.tokens.expiresIn * 1000),
        expiresAt,
        userAgent,
        secure
    });
    return {
        rawToken: sessionResult.rawToken,
        sessionExpiresAt: sessionResult.sessionExpiresAt,
        cookieHeader: sessionResult.cookieHeader
    };
}
}),"[project]/server/lib/auth/registration-phone.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "normalizeRegistrationPhone",
    ()=>normalizeRegistrationPhone
]);
const COUNTRY_DIAL_CODES = {
    NG: "234",
    GH: "233",
    KE: "254",
    ZA: "27",
    GB: "44",
    US: "1",
    CA: "1",
    IN: "91",
    AE: "971"
};
function stripNonDigits(value) {
    return value.replace(/\D/g, "");
}
function normalizeRegistrationPhone(phoneNumber, countryCode) {
    const digits = stripNonDigits(phoneNumber);
    if (!digits) return phoneNumber;
    const dialCode = COUNTRY_DIAL_CODES[countryCode];
    if (!dialCode) return phoneNumber;
    if (digits.startsWith(dialCode) && digits.length > dialCode.length) {
        return "+" + digits;
    }
    if (digits.startsWith("0")) {
        return "+" + dialCode + digits.slice(1);
    }
    return "+" + dialCode + digits;
}
}),"[project]/server/lib/auth/safe-return-to.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "getSafeAuthReturnTo",
    ()=>getSafeAuthReturnTo
]);
const FIXED_DESTINATIONS = new Set([
    "/",
    "/account",
    "/orders",
    "/cart",
    "/addresses",
    "/checkout",
    "/sell"
]);
// Internal prefixes a signed-in user may legitimately return to after auth
// (directive Part 5.4: preserve product/checkout/seller context through login).
const ALLOWED_PREFIXES = [
    "/account/",
    "/product/",
    "/products/",
    "/category/",
    "/categories/",
    "/search",
    "/checkout",
    "/seller/",
    "/admin/",
    "/orders/",
    "/wishlist"
];
function isSafeInternalPath(value) {
    if (!value.startsWith("/") || value.startsWith("//")) return false;
    if (value.includes("\\")) return false;
    // No control characters or whitespace anywhere in the path.
    // eslint-disable-next-line no-control-regex
    if (/[\s\u0000-\u001f\u007f]/.test(value)) return false;
    return true;
}
function getSafeAuthReturnTo(value, fallback = "/") {
    if (typeof value !== "string" || value.length > 500) return fallback;
    if (FIXED_DESTINATIONS.has(value)) {
        return value;
    }
    if (isSafeInternalPath(value) && ALLOWED_PREFIXES.some((prefix)=>value.startsWith(prefix))) {
        return value;
    }
    return fallback;
}
}),"[project]/server/lib/auth/session-store.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
__turbopack_context__.s([
    "createSession",
    ()=>createSession,
    "getCurrentSession",
    ()=>getCurrentSession,
    "revokeSession",
    ()=>revokeSession
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/central-auth.mjs [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/database/client/index.mjs [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$roles$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/server/roles.mjs [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
;
const COOKIE_NAME = "adom_session";
function cookieOptions(env, expiresAt, secure) {
    const parts = [
        "HttpOnly",
        "SameSite=Lax",
        "Path=/"
    ];
    if (secure || ("TURBOPACK compile-time value", "development") === "production") parts.push("Secure");
    parts.push(`Expires=${expiresAt.toUTCString()}`);
    return parts.join("; ");
}
async function createSession({ env, userId, authMode = "central_auth", accessToken, refreshToken, accessTokenExpiresAt, expiresAt, userAgent, ipAddress, secure }) {
    if (expiresAt <= new Date()) {
        throw new Error("Cannot create an already expired session");
    }
    const rawToken = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["generateSessionToken"])();
    const tokenHash = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["hashSessionToken"])(rawToken);
    const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(env);
    try {
        await db.query(`INSERT INTO sessions (user_id, token_hash, auth_mode, access_token_encrypted, refresh_token_encrypted, access_token_expires_at, expires_at, user_agent, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (token_hash) DO NOTHING`, [
            userId,
            tokenHash,
            authMode,
            accessToken ? await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["encryptToken"])(env, accessToken) : null,
            refreshToken ? await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["encryptToken"])(env, refreshToken) : null,
            accessTokenExpiresAt ?? null,
            expiresAt,
            userAgent ?? null,
            ipAddress ?? null
        ]);
        return {
            rawToken,
            sessionExpiresAt: expiresAt,
            cookieHeader: `${COOKIE_NAME}=${encodeURIComponent(rawToken)}; ${cookieOptions(env, expiresAt, secure)}`
        };
    } finally{
        await db.close();
    }
}
async function getCurrentSession(env, cookieHeader) {
    const cookies = parseCookieHeader(cookieHeader);
    const rawToken = cookies[COOKIE_NAME];
    if (!rawToken) return null;
    const tokenHash = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["hashSessionToken"])(rawToken);
    const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(env);
    try {
        const now = new Date();
        const rows = await db.query(`SELECT s.id, s.user_id, s.auth_mode, s.access_token_encrypted, s.refresh_token_encrypted, s.access_token_expires_at, s.expires_at, u.email, u.name, u.auth_subject,
              (SELECT r.role FROM adom_roles r
                WHERE r.identity_id = u.auth_subject AND r.is_active = true AND r.role = 'admin'
                LIMIT 1) AS stored_role
       FROM sessions s
       INNER JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > $2
       LIMIT 1`, [
            tokenHash,
            now
        ]);
        if (!rows.length) return null;
        const row = rows[0];
        await db.query(`UPDATE sessions SET last_used_at = $1 WHERE id = $2`, [
            now,
            row.id
        ]);
        const authMode = row.auth_mode ?? "central_auth";
        const role = (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$roles$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["resolveRole"])(env, row.email, row.stored_role, row.auth_subject);
        return {
            user: {
                id: row.user_id,
                email: row.email ?? null,
                name: row.name ?? null,
                role
            },
            session: {
                id: row.id,
                authMode,
                role,
                accessToken: authMode === "central_auth" && row.access_token_encrypted ? await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["decryptToken"])(env, row.access_token_encrypted) : null,
                refreshToken: authMode === "central_auth" && row.refresh_token_encrypted ? await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["decryptToken"])(env, row.refresh_token_encrypted) : null,
                accessTokenExpiresAt: row.access_token_expires_at ? new Date(row.access_token_expires_at) : null,
                expiresAt: new Date(row.expires_at)
            }
        };
    } finally{
        await db.close();
    }
}
async function revokeSession(env, cookieHeader, secure) {
    const cookies = parseCookieHeader(cookieHeader);
    const rawToken = cookies[COOKIE_NAME];
    const clearCookie = `${COOKIE_NAME}=; ${cookieOptions(env, new Date(0), secure)}; Max-Age=0`;
    if (rawToken) {
        const tokenHash = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$server$2f$central$2d$auth$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__["hashSessionToken"])(rawToken);
        const db = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$database$2f$client$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["sql"])(env);
        try {
            await db.query(`UPDATE sessions SET revoked_at = $1, updated_at = $1 WHERE token_hash = $2 AND revoked_at IS NULL`, [
                new Date(),
                tokenHash
            ]);
        } finally{
            await db.close();
        }
    }
    return clearCookie;
}
function parseCookieHeader(header) {
    const result = {};
    for (const pair of (header || "").split(";")){
        const index = pair.indexOf("=");
        if (index > 0) {
            try {
                result[pair.slice(0, index).trim()] = decodeURIComponent(pair.slice(index + 1).trim());
            } catch  {
                result[pair.slice(0, index).trim()] = pair.slice(index + 1).trim();
            }
        }
    }
    return result;
}
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),"[project]/server/lib/marketplace/moderation.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "MODERATION_ACTIONS",
    ()=>MODERATION_ACTIONS,
    "PRODUCT_STATUSES",
    ()=>PRODUCT_STATUSES,
    "PUBLIC_PRODUCT_STATUSES",
    ()=>PUBLIC_PRODUCT_STATUSES,
    "canTransitionProduct",
    ()=>canTransitionProduct,
    "isProductStatus",
    ()=>isProductStatus,
    "isPublicProductStatus",
    ()=>isPublicProductStatus,
    "moderationTargetStatus",
    ()=>moderationTargetStatus
]);
const PRODUCT_STATUSES = Object.freeze([
    "draft",
    "pending_review",
    "approved",
    "rejected",
    "suspended",
    "active",
    "archived"
]);
const PUBLIC_PRODUCT_STATUSES = Object.freeze([
    "active",
    "approved"
]);
const TRANSITIONS = Object.freeze({
    draft: [
        "pending_review",
        "archived"
    ],
    pending_review: [
        "approved",
        "rejected",
        "draft"
    ],
    approved: [
        "suspended",
        "archived"
    ],
    active: [
        "suspended",
        "archived"
    ],
    rejected: [
        "pending_review",
        "draft",
        "archived"
    ],
    suspended: [
        "approved",
        "active",
        "archived"
    ],
    archived: [
        "draft"
    ]
});
function isProductStatus(value) {
    return PRODUCT_STATUSES.includes(value);
}
function isPublicProductStatus(value) {
    return PUBLIC_PRODUCT_STATUSES.includes(value);
}
function canTransitionProduct(fromStatus, toStatus) {
    if (!isProductStatus(fromStatus) || !isProductStatus(toStatus)) return false;
    if (fromStatus === toStatus) return true;
    return (TRANSITIONS[fromStatus] ?? []).includes(toStatus);
}
const MODERATION_ACTIONS = Object.freeze({
    approve: "approved",
    reject: "rejected",
    suspend: "suspended",
    restore: "approved",
    archive: "archived"
});
function moderationTargetStatus(action) {
    return MODERATION_ACTIONS[action] ?? null;
}
}),"[project]/server/roles.mjs [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "resolveRole",
    ()=>resolveRole
]);
/**
 * Role resolution for the Adom admin console.
 *
 * Stored roles live in adom_roles keyed by the Central Auth identity
 * (users.auth_subject). The env allowlists are an explicit bootstrap path so
 * the first administrator does not need direct database access:
 * - ADOM_ADMIN_EMAILS: comma-separated account emails
 * - XEDRUO_SUPER_ADMIN_SUBJECT_IDS: comma-separated Central Auth subjects
 */ function allowlist(value) {
    return String(value ?? "").split(",").map((entry)=>entry.trim().toLowerCase()).filter(Boolean);
}
function resolveRole(env, email, storedRole, subject) {
    if (storedRole === "admin") return "admin";
    const normalizedEmail = String(email ?? "").trim().toLowerCase();
    if (normalizedEmail && allowlist(env?.ADOM_ADMIN_EMAILS).includes(normalizedEmail)) {
        return "admin";
    }
    const normalizedSubject = String(subject ?? "").trim().toLowerCase();
    if (normalizedSubject && allowlist(env?.XEDRUO_SUPER_ADMIN_SUBJECT_IDS).includes(normalizedSubject)) {
        return "admin";
    }
    return "customer";
}
})]})(),"[externals]/crypto [external] (crypto, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("crypto", () => require("crypto"));

module.exports = mod;
}),"[externals]/next/dist/compiled/@opentelemetry/api [external] (next/dist/compiled/@opentelemetry/api, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/@opentelemetry/api", () => require("next/dist/compiled/@opentelemetry/api"));

module.exports = mod;
}),"[externals]/next/dist/compiled/next-server/app-page-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-page-turbo.runtime.dev.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js"));

module.exports = mod;
}),"[externals]/next/dist/compiled/next-server/app-route-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-route-turbo.runtime.dev.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/work-async-storage.external.js [external] (next/dist/server/app-render/work-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/work-async-storage.external.js", () => require("next/dist/server/app-render/work-async-storage.external.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/work-unit-async-storage.external.js [external] (next/dist/server/app-render/work-unit-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/work-unit-async-storage.external.js", () => require("next/dist/server/app-render/work-unit-async-storage.external.js"));

module.exports = mod;
}),"[externals]/next/dist/server/runtime-reacts.external.js [external] (next/dist/server/runtime-reacts.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/runtime-reacts.external.js", () => require("next/dist/server/runtime-reacts.external.js"));

module.exports = mod;
}),"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

module.exports = mod;
}),"[externals]/node:stream [external] (node:stream, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:stream", () => require("node:stream"));

module.exports = mod;
}),"[externals]/path [external] (path, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("path", () => require("path"));

module.exports = mod;
})];

//# sourceMappingURL=%5Broot-of-the-server%5D__07dt3a37pz401._.js.map