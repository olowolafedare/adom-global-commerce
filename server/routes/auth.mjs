import { Hono } from "hono";

import { envOf, errorResponse } from "../http.mjs";
import {
  CentralAuthError,
  centralAuthLogin,
  centralAuthRegister,
  centralAuthMe,
  centralAuthGoogleStart,
  centralAuthGoogleExchange,
  centralAuthLogout,
  GOOGLE_STATE_COOKIE,
  parseCookies,
  isHttpsRequest,
  clearCookieHeader,
} from "../central-auth.mjs";
import {
  createApplicationGoogleLoginTransaction,
  openApplicationGoogleLoginTransaction,
  matchesApplicationGoogleLoginState,
  applicationGoogleLoginCookieOptions,
  clearApplicationGoogleLoginCookieOptions,
  ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE,
} from "./lib/auth/application-google-login-cookie.mjs";
import {
  sealRegistration,
  openRegistration,
  registrationCookieOptions,
  clearRegistrationCookieOptions,
  ADOM_REGISTRATION_COOKIE,
  googleCallbackUrl,
} from "./lib/auth/registration-cookie.mjs";
import { ensureLocalAccount } from "./lib/auth/account-store.mjs";
import { createSession, getCurrentSession, revokeSession } from "./lib/auth/session-store.mjs";
import { completeRegistration, completeGoogleLink } from "./lib/auth/registration-flow.mjs";
import { getSafeAuthReturnTo } from "./lib/auth/safe-return-to.mjs";

const LOCAL_APPLICATION_SESSION_MS = 24 * 60 * 60 * 1000;

export const authRoutes = new Hono();

function loginRedirect(env, code) {
  const origin = (env as Record<string, string | undefined>)?.ADOM_FRONTEND_ORIGIN
    ?? (typeof process !== "undefined" ? process.env.ADOM_FRONTEND_ORIGIN : undefined)
    ?? "http://localhost:8787";
  return `${origin}/?auth_error=${encodeURIComponent(code)}`;
}

function secureFlag(env, reqUrl: string, forwardedIp?: string) {
  return isHttpsRequest(env, reqUrl, forwardedIp);
}

authRoutes.post("/login", async (c) => {
  try {
    const body = await c.req.json().catch(() => null);
    const xedruoId =
      typeof body?.xedruoId === "string" ? body.xedruoId.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!xedruoId || !password) {
      return c.json({ error: "Xedruo ID and password are required." }, 400);
    }

    const env = envOf(c);
    const result = await centralAuthLogin(env, xedruoId, password, c.req.header("user-agent"));

    const identity = await centralAuthMe(env, result.tokens.accessToken);
    if (identity.user?.id !== result.user?.id) {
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

    const secure = secureFlag(env, c.req.url, c.req.header("cf-connecting-ip"));
    const session = await createSession({
      env,
      userId: account.id,
      accessToken: result.tokens.accessToken,
      refreshToken: result.tokens.refreshToken,
      accessTokenExpiresAt: new Date(Date.now() + result.tokens.expiresIn * 1000),
      expiresAt,
      userAgent: c.req.header("user-agent"),
      secure,
    });

    c.header("set-cookie", session.cookieHeader);
    return c.json({ success: true });
  } catch (error) {
    if (error instanceof CentralAuthError) {
      return errorResponse(c, error);
    }
    return errorResponse(c, error);
  }
});

authRoutes.post("/register", async (c) => {
  let stage = "central_auth_registration";
  try {
    const env = envOf(c);
    const secure = secureFlag(env, c.req.url, c.req.header("cf-connecting-ip"));
    const body = await c.req.json().catch(() => null);
    const phoneNumber =
      typeof body?.phoneNumber === "string" ? body.phoneNumber.trim() : "";
    const countryCode =
      typeof body?.countryCode === "string" ? body.countryCode.trim().toUpperCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const displayName =
      typeof body?.displayName === "string" ? body.displayName.trim() : "";
    const returnTo = getSafeAuthReturnTo(body?.returnTo);

    if (!password || password.length < 8 || password.length > 1024) {
      return c.json({ error: "Password must be between 8 and 1024 characters." }, 400);
    }
    if (!countryCode || !phoneNumber) {
      return c.json({ error: "Choose a country and enter a phone number." }, 400);
    }
    if (!displayName || displayName.length > 120) {
      return c.json({ error: "Enter a valid display name." }, 400);
    }

    const registration = await completeRegistration(
      env,
      { phoneNumber, countryCode, password, displayName },
      {
        register: (input) => centralAuthRegister(env, input),
        ensureAccount: (identity) => ensureLocalAccount(env, identity),
      },
    );

    const response = c.json({ success: true, next: "google_link" }, 201);
    response.headers.set(
      "set-cookie",
      `${ADOM_REGISTRATION_COOKIE}=${sealRegistration(env, {
        ...registration,
        returnTo,
      })}; ${registrationCookieOptions(env, secure)}`,
    );
    return response;
  } catch (error) {
    if (error instanceof CentralAuthError) {
      const status = error.status >= 400 && error.status <= 599 ? error.status : 502;
      const messages: Record<number, string> = {
        400: "Check your phone number, country, display name, and password, then try again.",
        409: "These details are already linked to an Adom identity. Try signing in or continuing an existing Google link.",
        422: "Check your phone number, country, display name, and password, then try again.",
        429: "Too many registration attempts. Please wait before trying again.",
      };
      const message =
        messages[status] ??
        (status === 429
          ? "Too many authentication requests. Please wait before trying again."
          : status === 401 || status === 403
            ? "Authentication could not be completed. Check your credentials and try again."
            : status === 400 || status === 422
              ? "The authentication request could not be completed. Check your details and try again."
              : status === 409
                ? "These account details are already in use."
                : "The authentication service is temporarily unavailable. Please try again later.");
      return c.json({ error: message }, status, {
        "Cache-Control": "no-store",
      });
    }
    return errorResponse(c, error);
  }
});

authRoutes.post("/google/login", async (c) => {
  try {
    const env = envOf(c);
    const url = new URL(c.req.url);
    const nextParam = url.searchParams.get("next");
    const secure = secureFlag(env, c.req.url, c.req.header("cf-connecting-ip"));
    const callbackUri = new URL(
      "/api/auth/google/callback",
      (env as Record<string, string | undefined>)?.ADOM_BACKEND_ORIGIN
        ?? (typeof process !== "undefined" ? process.env.ADOM_BACKEND_ORIGIN : undefined)
        ?? "http://localhost:8787",
    ).toString();

    const { transaction, sealed } = createApplicationGoogleLoginTransaction(env);
    const result = await centralAuthGoogleStart(env, callbackUri, transaction.state);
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
      `${ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE}=${sealed}; ${applicationGoogleLoginCookieOptions(env, secure)}`,
    );

    const returnTo = nextParam ? getSafeAuthReturnTo(nextParam) : null;
    if (returnTo && returnTo !== "/") {
      response.headers.append(
        "set-cookie",
        `adom_auth_return_to=${encodeURIComponent(returnTo)}; ${applicationGoogleLoginCookieOptions(env, secure)}`,
      );
    }

    return response;
  } catch (error) {
    if (error instanceof CentralAuthError) {
      return c.json(
        { error: "Google sign-in is unavailable. Please try again." },
        error.status >= 400 && error.status <= 599 ? error.status : 502,
        { "Cache-Control": "no-store" },
      );
    }
    return errorResponse(c, error);
  }
});

authRoutes.post("/google/register", async (c) => {
  try {
    const env = envOf(c);
    const url = new URL(c.req.url);
    const nextParam = url.searchParams.get("next");
    const secure = secureFlag(env, c.req.url, c.req.header("cf-connecting-ip"));
    const callbackUri = googleCallbackUrl(env);

    const registration = openRegistration(
      env,
      c.req.header("cookie") ? parseCookies(c.req.header("cookie"))[ADOM_REGISTRATION_COOKIE] : undefined,
    );
    if (!registration) {
      return c.json(
        { error: "Your registration link expired. Please create your account again." },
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

    const returnTo = nextParam ? getSafeAuthReturnTo(nextParam) : null;
    if (returnTo && returnTo !== "/") {
      response.headers.append(
        "set-cookie",
        `adom_auth_return_to=${encodeURIComponent(returnTo)}; ${applicationGoogleLoginCookieOptions(env, secure)}`,
      );
    }

    return response;
  } catch (error) {
    if (error instanceof CentralAuthError) {
      return c.json(
        { error: "Unable to start Google linking. Please try again." },
        error.status >= 400 && error.status <= 599 ? error.status : 502,
        { "Cache-Control": "no-store" },
      );
    }
    return errorResponse(c, error);
  }
});

authRoutes.get("/google/callback", async (c) => {
  const env = envOf(c);
  const secure = secureFlag(env, c.req.url, c.req.header("cf-connecting-ip"));
  const url = new URL(c.req.url);
  const code = url.searchParams.get("code")?.trim() ?? "";
  const state = url.searchParams.get("state");
  const origin = (env as Record<string, string | undefined>)?.ADOM_FRONTEND_ORIGIN
    ?? (typeof process !== "undefined" ? process.env.ADOM_FRONTEND_ORIGIN : undefined)
    ?? "http://localhost:8787";

  const cookies = parseCookies(c.req.header("cookie") ?? "");

  const clearPendingCookies = (response: Response) => {
    response.headers.append(
      "set-cookie",
      `${GOOGLE_STATE_COOKIE}=; ${clearCookieHeader(env, GOOGLE_STATE_COOKIE, "/", secure)}`,
    );
    response.headers.append(
      "set-cookie",
      `${ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE}=; ${clearApplicationGoogleLoginCookieOptions(env, secure)}`,
    );
    response.headers.append(
      "set-cookie",
      `${ADOM_REGISTRATION_COOKIE}=; ${clearRegistrationCookieOptions(env, secure)}`,
    );
    response.headers.append(
      "set-cookie",
      `adom_auth_return_to=; ${clearCookieHeader(env, "adom_auth_return_to", "/", secure)}`,
    );
    return response;
  };

  function redirectTo(path: string, clearRegistration = false) {
    const response = Response.redirect(new URL(path, origin), 302);
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    const cleared = clearPendingCookies(response);
    if (clearRegistration) {
      cleared.headers.append(
        "set-cookie",
        `${ADOM_REGISTRATION_COOKIE}=; ${clearRegistrationCookieOptions(env, secure)}`,
      );
    }
    return cleared;
  }

  if (!code) return redirectTo(`${origin}/account?auth_error=oauth_failed`);

  const registrationCookie = cookies[ADOM_REGISTRATION_COOKIE];
  const appLoginCookie = cookies[ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE];

  const registration = registrationCookie
    ? openRegistration(env, registrationCookie)
    : null;
  const appLoginTransaction = appLoginCookie
    ? openApplicationGoogleLoginTransaction(env, appLoginCookie)
    : null;

  if (registration) {
    // Registration flow: Google account linking
    if (!state) return redirectTo(`${origin}/account?auth_error=oauth_failed`);

    try {
      const sessionResult = await completeGoogleLink(
        env,
        code,
        registration.centralIdentityId,
        registration.accountId,
        registration.continuationToken,
        {
          exchange: (code) => centralAuthGoogleExchange(env, code),
          getIdentity: (accessToken) => centralAuthMe(env, accessToken),
          ensureAccount: (identity) => ensureLocalAccount(env, identity),
          createSession: (input) =>
            createSession({
              env,
              userId: input.userId,
              accessToken: input.accessToken,
              refreshToken: input.refreshToken,
              accessTokenExpiresAt: input.accessTokenExpiresAt,
              expiresAt: input.expiresAt,
              userAgent: input.userAgent,
              secure,
            }),
        },
        c.req.header("user-agent"),
        secure,
      );

      return redirectTo(`${origin}/account`, true);
    } catch (error) {
      if (error instanceof CentralAuthError) {
        console.warn("Adom Google callback rejected by Central Auth:", {
          status: error.status,
        });
      } else {
        console.error("Adom Google callback failed:", {
          errorName: error instanceof Error ? error.name : "UnknownError",
        });
      }
      return redirectTo(`${origin}/account?auth_error=oauth_failed`);
    }
  }

  if (appLoginTransaction) {
    // Login flow: existing user Google sign-in
    if (!state || !matchesApplicationGoogleLoginState(appLoginTransaction.state, state)) {
      return redirectTo(`${origin}/account?auth_error=oauth_failed`);
    }

    try {
      const result = await centralAuthGoogleExchange(env, code);
      const identityId =
        typeof result.identity?.id === "string" ? result.identity.id.trim() : "";
      if (!identityId) {
        throw new Error("Central Auth returned no authoritative identity ID.");
      }

      const account = await ensureLocalAccount(env, {
        id: identityId,
        email: null,
      });

      const expiresAt = new Date(Date.now() + LOCAL_APPLICATION_SESSION_MS);
      const session = await createSession({
        env,
        userId: account.id,
        authMode: "local_application_google",
        expiresAt,
        userAgent: c.req.header("user-agent"),
        secure,
      });

      const returnToCookie = cookies["adom_auth_return_to"];
      const next = returnToCookie ? getSafeAuthReturnTo(returnToCookie) : "/";

      return redirectTo(`${origin}${next}`);
    } catch (error) {
      if (error instanceof CentralAuthError) {
        console.warn("Adom application Google callback rejected by Central Auth:", {
          status: error.status,
        });
      } else {
        console.error("Adom application Google callback failed:", {
          errorName: error instanceof Error ? error.name : "UnknownError",
        });
      }
      return redirectTo(`${origin}/account?auth_error=oauth_failed`);
    }
  }

  return redirectTo(`${origin}/account?auth_error=oauth_failed`);
});

authRoutes.get("/me", async (c) => {
  try {
    const env = envOf(c);
    const secure = secureFlag(env, c.req.url, c.req.header("cf-connecting-ip"));
    const context = await getCurrentSession(env, c.req.header("cookie") ?? "");
    if (!context) return c.json({ error: "Not authenticated." }, 401);

    return c.json({ user: context.user, session: context.session });
  } catch (error) {
    return errorResponse(c, error);
  }
});

authRoutes.post("/logout", async (c) => {
  try {
    const env = envOf(c);
    const secure = secureFlag(env, c.req.url, c.req.header("cf-connecting-ip"));
    const context = await getCurrentSession(env, c.req.header("cookie") ?? "");
    const clearCookie = revokeSession(env, c.req.header("cookie") ?? "", secure);

    if (context?.session.accessToken) {
      await centralAuthLogout(env, context.session.accessToken);
    }

    const cookies = [clearCookie];
    c.header("set-cookie", cookies.join(", "));
    return c.json({ ok: true });
  } catch (error) {
    return errorResponse(c, error);
  }
});
