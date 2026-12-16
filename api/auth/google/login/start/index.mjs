import { Hono } from "hono";

import { envOf, errorResponse } from "../../../../../server/http.mjs";
import {
  CentralAuthError,
  centralAuthGoogleStart,
} from "../../../../../server/central-auth.mjs";
import {
  createApplicationGoogleLoginTransaction,
  applicationGoogleLoginCookieOptions,
  ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE,
} from "../../../../../server/lib/auth/application-google-login-cookie.mjs";
import { getSafeAuthReturnTo } from "../../../../../server/lib/auth/safe-return-to.ts";
import { getAdomOrigin } from "../../../../../server/lib/auth/registration-cookie.mjs";

export const googleLoginStartRoute = new Hono();

googleLoginStartRoute.post("/", async (c) => {
  try {
    const env = envOf(c);
    const url = new URL(c.req.url);
    const nextParam = url.searchParams.get("next");
    const secure =
      new URL(c.req.url).protocol === "https:" ||
      c.req.header("cf-connecting-ip") !== undefined;
    const callbackUri = new URL("/api/auth/google/callback", getAdomOrigin(env)).toString();

    const { transaction, sealed } =
      await createApplicationGoogleLoginTransaction(env);
    const result = await centralAuthGoogleStart(
      env,
      callbackUri,
      transaction.state,
    );
    const authorizationUrl = new URL(result.authorizationUrl);
    if (authorizationUrl.protocol !== "https:") {
      throw new Error("Invalid Google authorization URL protocol.");
    }

    const response = c.json(
      { authorizationUrl: authorizationUrl.toString() },
      { headers: { "Cache-Control": "no-store" } },
    );
    response.headers.set(
      "set-cookie",
      ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE +
        "=" +
        sealed +
        "; " +
        applicationGoogleLoginCookieOptions(env, secure),
    );

    let returnTo = null;
    try {
      const body = await c.req.json().catch(() => null);
      returnTo =
        typeof body?.returnTo === "string" ? body.returnTo : nextParam;
    } catch {
      returnTo = nextParam;
    }
    const sanitized = returnTo ? getSafeAuthReturnTo(returnTo) : null;
    if (sanitized) {
      response.headers.append(
        "set-cookie",
        "adom_auth_return_to=" +
          encodeURIComponent(sanitized) +
          "; " +
          applicationGoogleLoginCookieOptions(env, secure),
      );
    }

    return response;
  } catch (error) {
    if (error instanceof CentralAuthError) {
      return c.json(
        { error: "Google sign-in is unavailable Please try again." },
        error.status >= 400 && error.status <= 599 ? error.status : 502,
        { "Cache-Control": "no-store" },
      );
    }
    return errorResponse(c, error);
  }
});

export default googleLoginStartRoute;

