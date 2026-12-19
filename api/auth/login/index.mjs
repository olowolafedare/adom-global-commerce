import { Hono } from "hono";

import { envOf, errorResponse, logApiError } from "../../../server/http.mjs";
import {
  CentralAuthError,
  centralAuthLogin,
  centralAuthMe,
} from "../../../server/central-auth.mjs";
import { ensureLocalAccount } from "../../../server/lib/auth/account-store.mjs";
import { createSession } from "../../../server/lib/auth/session-store.mjs";

export const loginRoute = new Hono();

const scope = "login";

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

    logApiError(scope, new Error("Calling Central Auth login"));
    const result = await centralAuthLogin(
      env,
      xedruoId,
      password,
      c.req.header("user-agent"),
    );

    logApiError(scope, new Error("Calling Central Auth me"));
    const identity = await centralAuthMe(env, result.tokens.accessToken);
    if (identity.user.id !== result.user.id) {
      return c.json({ error: "Identity verification failed." }, 401);
    }

    logApiError(scope, new Error("Provisioning Adom account"));
    const account = await ensureLocalAccount(env, {
      id: identity.user.id,
      email: identity.user.email ?? null,
    });

    const expiresAt = new Date(result.session.expiresAt);
    if (!Number.isFinite(expiresAt.getTime()) || expiresAt <= new Date()) {
      logApiError(scope, new Error("Invalid session expiry from Central Auth"));
      throw new Error("Central Auth returned an invalid session expiry.");
    }

    const secure =
      new URL(c.req.url).protocol === "https:" ||
      c.req.header("cf-connecting-ip") !== undefined;
    logApiError(scope, new Error("Creating Adom session"));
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
    if (error instanceof CentralAuthError) {
      logApiError(scope, error);
      const messages = {
        401: "Invalid Xedruo ID or password.",
        403: "Invalid Xedruo ID or password.",
        409: "Complete Google linking before signing in.",
        429: "Too many sign-in attempts Please wait before trying again.",
      };
      const message = messages[error.status] ?? error.message;
      return c.json({ error: message }, error.status, {
        "Cache-Control": "no-store",
      });
    }
    logApiError(scope, error);
    return errorResponse(c, error);
  }
});

export default loginRoute;

