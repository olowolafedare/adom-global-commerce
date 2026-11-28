import { Hono } from "hono";

import { hasDatabase } from "../packages/database/client/index.mjs";
import { setting } from "./central-auth.mjs";
import { errorResponse } from "./http.mjs";
import { authRoutes } from "./routes/auth.mjs";
import { customerRoutes } from "./routes/customers.mjs";
import { orderRoutes } from "./routes/orders.mjs";
import { productRoutes } from "./routes/products.mjs";

export const app = new Hono();

app.route("/api/auth", authRoutes);
app.route("/api", productRoutes);
app.route("/api", orderRoutes);
app.route("/api", customerRoutes);

app.get("/api/health", (c) =>
  c.json({
    ok: true,
    database: hasDatabase(),
    centralAuth: Boolean(
      setting(c.env, "XEDRUO_CENTRAL_AUTH_URL") && setting(c.env, "XEDRUO_CENTRAL_AUTH_API_KEY"),
    ),
  }),
);

app.notFound((c) => c.json({ error: "Not found." }, 404));
app.onError((err, c) => errorResponse(c, err));

export default app;