import { Hono } from "hono";

import { envOf, errorResponse } from "../../../server/http.mjs";
import {
  CentralAuthError,
  centralAuthLogin,
  centralAuthMe,
} from "../../../server/central-auth.mjs";
import { ensureLocalAccount } from "../../../server/lib/auth/account-store.mjs";
import { createSession } from "../../../server/lib/auth/session-store.mjs";

export const loginRoute = new Hono();

loginRoute.post("/", async (c) => {
  try {
    const body = await c.req.json().catch(() => null);
    const xedruoId =
      typeof body.xedruoId === "string" ? body.xedruoId.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!xedruoId || !password) {
      return c.json({ error: "Xedruo ID and password are required." }, 400);
    }

    const env = envOf(c);
    const result = await centralAuthLogin(
      env,
      xedruoId,
      password,
      c.req.header("user-agent"),
    );

    const identity = await centralAuthMe(env, result.tokens.accessToken);
    if (identity.user.id !== result.user.id) {
      return c.json({ error: "Identity verification failed." }, 401);
    }

    const account = await ensureLocalAccount(env, {
      id: identity.user.id,
      email: identity.user.email ?? null,
    });

    const expiresAt = new Date(result.session.expiresAt);
    if (!Number.isFinite(expiresAt.getTime()) || expiresAt <= new Date()) {
      throw new Error("Central Auth returned an invalid session expiry.");
    }

    const secure =
      new URL(c.req.url).protocol === "https:" ||
      c.req.header("cf-connecting-ip") !== undefined;
    const session = await createSession({
      env,
      userId: account.id,
      accessToken: result.tokens.accessToken,
      refreshToken: result.tokens.refreshToken,
      accessTokenExpiresAt: new Date(
        Date.now() + result.tokens.expiresIn * 1000,
      ),
      expiresAt,
      userAgent: c.req.header("user-agent"),
      secure,
    });

    c.header("set-cookie", session.cookieHeader);
    return c.json({ success: true });
  } catch (error) {
    return errorResponse(c, error);
  }
});

export default loginRoute;

