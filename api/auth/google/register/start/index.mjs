import { Hono } from "hono";

import { envOf, errorResponse } from "../../../../../server/http.mjs";
import {
  CentralAuthError,
  centralAuthGoogleStart,
} from "../../../../../server/central-auth.mjs";
import {
  openRegistration,
  registrationCookieOptions,
  ADOM_REGISTRATION_COOKIE,
  googleCallbackUrl,
} from "../../../../../server/lib/auth/registration-cookie.mjs";
import {
  applicationGoogleLoginCookieOptions,
} from "../../../../../server/lib/auth/application-google-login-cookie.mjs";
import { parseCookies } from "../../../../../server/central-auth.mjs";
import { getSafeAuthReturnTo } from "../../../../../server/lib/auth/safe-return-to.ts";

export const googleRegisterStartRoute = new Hono();

googleRegisterStartRoute.post("/", async (c) => {
  try {
    const env = envOf(c);
    const url = new URL(c.req.url);
    const nextParam = url.searchParams.get("next");
    const secure =
      new URL(c.req.url).protocol === "https:" ||
      c.req.header("cf-connecting-ip") !== undefined;
    const callbackUri = googleCallbackUrl(env);

    const cookieHeader = c.req.header("cookie") ?? "";
    const cookies = parseCookies(cookieHeader);
    const registration = await openRegistration(
      env,
      cookies[ADOM_REGISTRATION_COOKIE],
    );
    if (!registration) {
      return c.json(
        {
          error: "Your registration link expired Please create your account again.",
        },
        410,
        { "Cache-Control": "no-store" },
      );
    }

    const result = await centralAuthGoogleStart(
      env,
      callbackUri,
      registration.continuationToken,
    );
    const authorizationUrl = new URL(result.authorizationUrl);
    if (authorizationUrl.protocol !== "https:") {
      throw new Error("Invalid authorization URL protocol.");
    }

    const response = c.json(
      { authorizationUrl: authorizationUrl.toString() },
      { headers: { "Cache-Control": "no-store" } },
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
        { error: "Unable to start Google linking Please try again." },
        error.status >= 400 && error.status <= 599 ? error.status : 502,
        { "Cache-Control": "no-store" },
      );
    }
    return errorResponse(c, error);
  }
});

export default googleRegisterStartRoute;

