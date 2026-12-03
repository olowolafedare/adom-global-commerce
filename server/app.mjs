import { Hono } from "hono";

import { hasDatabase } from "../packages/database/client/index.mjs";
import { envOf, errorResponse } from "./http.mjs";
import { setting } from "./central-auth.mjs";
import { authRoutes } from "../api/auth/index.mjs";
import { customerRoutes } from "../api/customers/index.mjs";
import { adminRoutes } from "../api/admin/index.mjs";
import { orderRoutes } from "../api/orders/index.mjs";
import { productRoutes } from "../api/products/index.mjs";

export const app = new Hono();

app.route("/api/auth", authRoutes);
app.route("/api", productRoutes);
app.route("/api", orderRoutes);
app.route("/api", customerRoutes);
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

app.get("/api/health", (c) =>
  c.json({
    ok: true,
    database: hasDatabase(c.env),
    centralAuth: Boolean(
      setting(c.env, "XEDRUO_CENTRAL_AUTH_URL") && setting(c.env, "XEDRUO_CENTRAL_AUTH_API_KEY"),
    ),
  }),
);

app.notFound((c) => c.json({ error: "Not found." }, 404));
app.onError((err, c) => errorResponse(c, err));

export default app;