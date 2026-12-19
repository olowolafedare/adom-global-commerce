import { Hono } from "hono";

import { envOf, errorResponse, logApiError } from "../../../server/http.mjs";
import {
  CentralAuthError,
  centralAuthRegister,
  parseCookies,
} from "../../../server/central-auth.mjs";
import { completeRegistration } from "../../../server/lib/auth/registration-flow.mjs";
import { ensureLocalAccount } from "../../../server/lib/auth/account-store.mjs";
import {
  sealRegistration,
  registrationCookieOptions,
  ADOM_REGISTRATION_COOKIE,
} from "../../../server/lib/auth/registration-cookie.mjs";
import { openRegistration } from "../../../server/lib/auth/registration-cookie.mjs";
import { normalizeRegistrationPhone } from "../../../server/lib/auth/registration-phone.mjs";
import { getSafeAuthReturnTo } from "../../../server/lib/auth/safe-return-to.ts";

export const registerRoute = new Hono();

registerRoute.post("/", async (c) => {
  let caughtError;
  try {
    const env = envOf(c);
    const secure =
      new URL(c.req.url).protocol === "https:" ||
      c.req.header("cf-connecting-ip") !== undefined;
    const body = await c.req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return c.json({ error: "Invalid request body." }, 400);
    }
    const phoneNumber =
      typeof body.phoneNumber === "string" ? body.phoneNumber.trim() : "";
    const countryCode =
      typeof body.countryCode === "string"
        ? body.countryCode.trim().toUpperCase()
        : "";
    const password = typeof body.password === "string" ? body.password : "";
    const displayName =
      typeof body.displayName === "string"
        ? body.displayName.trim()
        : typeof body.name === "string"
          ? body.name.trim()
          : "";
    const returnTo = getSafeAuthReturnTo(body.returnTo);

    const cookies = parseCookies(c.req.header("cookie") ?? "");
    const existingRegistration = cookies[ADOM_REGISTRATION_COOKIE]
      ? await openRegistration(env, cookies[ADOM_REGISTRATION_COOKIE])
      : null;

    // If a valid registration continuation cookie already exists, skip Central
    // Auth registration and proceed directly to Google linking This handles
    // interruption and retry: the user already created a pending identity but
    // did not complete Google linking
    if (existingRegistration) {
      const response = c.json({ success: true, next: "google_link" }, 201);
      response.headers.set(
        "set-cookie",
        ADOM_REGISTRATION_COOKIE +
          "=" +
          existingRegistration.continuationToken +
          "; " +
          registrationCookieOptions(env, secure),
      );
      return response;
    }

    const logScope = "register";
    if (!password || password.length < 8 || password.length > 1024) {
      logApiError(logScope, new Error("Password validation failed"));
      return c.json(
        { error: "Password must be between 8 and 1024 characters." },
        400,
      );
    }
    if (!countryCode || !phoneNumber) {
      logApiError(logScope, new Error("Phone/country validation failed"));
      return c.json(
        { error: "Choose a country and enter a phone number." },
        400,
      );
    }
    if (!displayName || displayName.length > 120) {
      logApiError(logScope, new Error("Display name validation failed"));
      return c.json({ error: "Enter a valid display name." }, 400);
    }

    const normalizedPhone = normalizeRegistrationPhone(phoneNumber, countryCode);

    logApiError(logScope, new Error("Calling Central Auth registration"));
    const registration = await completeRegistration(
      env,
      { phoneNumber: normalizedPhone, countryCode, password, displayName },
      {
        register: (input) => centralAuthRegister(env, input),
        ensureAccount: (identity) => ensureLocalAccount(env, identity),
      },
    );

    const response = c.json({ success: true, next: "google_link" }, 201);
    response.headers.set(
      "set-cookie",
      ADOM_REGISTRATION_COOKIE +
        "=" +
        (await sealRegistration(env, { ...registration, returnTo })) +
        "; " +
        registrationCookieOptions(env, secure),
    );
    return response;
  } catch (error) {
    caughtError = error;
    if (error instanceof CentralAuthError) {
      logApiError(logScope, error);
      const status = error.status >= 400 && error.status <= 599 ? error.status : 502;
      const messages = {
        400: "Check your phone number, country, display name, and password, then try again.",
        409: "These details are already linked to a Xedruo identity Try signing in or continuing an existing Google link.",
        422: "Check your phone number, country, display name, and password, then try again.",
        429: "Too many registration attempts Please wait before trying again.",
      };
      const message =
        messages[status] ??
        (status === 429
          ? "Too many authentication requests Please wait before trying again."
          : status === 401 || status === 403
            ? "Authentication could not be completed Check your credentials and try again."
            : status === 400 || status === 422
              ? "The authentication request could not be completed Check your details and try again."
              : status === 409
                ? "These account details are already in use."
                : "The authentication service is temporarily unavailable Please try again later.");
      return c.json({ error: message }, status, {
        "Cache-Control": "no-store",
      });
    }
    return errorResponse(c, error);
  } finally {
    if (caughtError && !(caughtError instanceof CentralAuthError)) {
      console.error(`[api] register stack: ${caughtError?.stack ?? String(caughtError)}`);
    }
  }
});

export default registerRoute;

