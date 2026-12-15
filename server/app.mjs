import { Hono } from "hono";

import { hasDatabase, sql } from "../packages/database/client/index.mjs";
import { envOf, errorResponse } from "./http.mjs";
import { setting } from "./central-auth.mjs";
import { authRoutes } from "../api/auth/index.mjs";
import { customerRoutes } from "../api/customers/index.mjs";
import { adminRoutes } from "../api/admin/index.mjs";
import { sellerRoutes } from "../api/seller/index.mjs";
import { orderRoutes } from "../api/orders/index.mjs";
import { productRoutes } from "../api/products/index.mjs";

export const app = new Hono();

app.route("/api/auth", authRoutes);
app.route("/api", productRoutes);
app.route("/api", orderRoutes);
app.route("/api", customerRoutes);
app.route("/api", sellerRoutes);
app.route("/api", adminRoutes);

app.get("/api/config", (c) => {
  const env = envOf(c);
  return c.json({
    googleClientId: null,
    currency: "NGN",
    deliveryFee: 3500,
    freeDeliveryFrom: 150000,
  });
});

app.get("/api/media/*", async (c) => {
  const env = envOf(c);
  const pathname = new URL(c.req.url).pathname;
  const key = pathname.slice("/api/media/".length);
  if (!key || !env.R2) return c.json({ error: "Media not found." }, 404);

  const object = await env.R2.get(key);
  if (!object) return c.json({ error: "Media not found." }, 404);

  const headers = new Headers();
  if (object.httpMetadata?.contentType) {
    headers.set("Content-Type", object.httpMetadata.contentType);
  }
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  headers.set("X-Content-Type-Options", "nosniff");
  return new Response(object.body, { headers });
});

app.get("/api/health", async (c) => {
  const env = envOf(c);
  let database = false;
  if (hasDatabase(env)) {
    try {
      const db = sql(env);
      await db.query("select 1 as one");
      database = true;
    } catch {
      database = false;
    }
  }
  return c.json({
    ok: true,
    database,
    centralAuth: Boolean(
      setting(env, "XEDRUO_CENTRAL_AUTH_URL") && setting(env, "XEDRUO_CENTRAL_AUTH_API_KEY"),
    ),
  });
});

app.notFound((c) => c.json({ error: "Not found." }, 404));
app.onError((err, c) => errorResponse(c, err));

export default app;