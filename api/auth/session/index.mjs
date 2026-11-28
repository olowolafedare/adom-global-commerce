import { Hono } from "hono";

import { envOf, errorResponse } from "../../../server/http.mjs";
import { getCurrentSession } from "../../../server/lib/auth/session-store.mjs";

export const sessionRoute = new Hono();

sessionRoute.get("/", async (c) => {
  try {
    const env = envOf(c);
    const context = await getCurrentSession(
      env,
      c.req.header("cookie") ?? "",
    );
    if (!context) return c.json({ error: "Not authenticated." }, 401);

    return c.json({ user: context.user, session: context.session });
  } catch (error) {
    return errorResponse(c, error);
  }
});

export default sessionRoute;

