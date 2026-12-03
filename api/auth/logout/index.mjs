import { Hono } from "hono";

import { envOf, errorResponse } from "../../../server/http.mjs";
import { centralAuthLogout } from "../../../server/central-auth.mjs";
import { getCurrentSession, revokeSession } from "../../../server/lib/auth/session-store.mjs";

export const logoutRoute = new Hono();

logoutRoute.post("/", async (c) => {
  try {
    const env = envOf(c);
    const secure =
      new URL(c.req.url).protocol === "https:" ||
      c.req.header("cf-connecting-ip") !== undefined;
    const context = await getCurrentSession(
      env,
      c.req.header("cookie") ?? "",
    );
    const clearCookie = await revokeSession(
      env,
      c.req.header("cookie") ?? "",
      secure,
    );

    if (context && context.session.accessToken) {
      await centralAuthLogout(env, context.session.accessToken);
    }

    c.header("set-cookie", clearCookie);
    return c.json({ ok: true });
  } catch (error) {
    return errorResponse(c, error);
  }
});

export default logoutRoute;

