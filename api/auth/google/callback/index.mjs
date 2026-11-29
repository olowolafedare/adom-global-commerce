import { Hono } from "hono";

import { envOf, errorResponse, logApiError, logStage } from "../../../../server/http.mjs";
import {
  CentralAuthError,
  centralAuthGoogleExchange,
  centralAuthMe,
  GOOGLE_STATE_COOKIE,
  parseCookies,
  clearCookieHeader,
} from "../../../../server/central-auth.mjs";
import {
  openApplicationGoogleLoginTransaction,
  matchesApplicationGoogleLoginState,
  applicationGoogleLoginCookieOptions,
  clearApplicationGoogleLoginCookieOptions,
  ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE,
} from "../../../../server/lib/auth/application-google-login-cookie.mjs";
import {
  openRegistration,
  registrationCookieOptions,
  clearRegistrationCookieOptions,
  ADOM_REGISTRATION_COOKIE,
} from "../../../../server/lib/auth/registration-cookie.mjs";
import { ensureLocalAccount } from "../../../../server/lib/auth/account-store.mjs";
import { createSession } from "../../../../server/lib/auth/session-store.mjs";
import { completeGoogleLink } from "../../../../server/lib/auth/registration-flow.mjs";
import { getSafeAuthReturnTo } from "../../../../server/lib/auth/safe-return-to.ts";

const LOCAL_APPLICATION_SESSION_MS = 24 * 60 * 60 * 1000;

export const googleCallbackRoute = new Hono();

googleCallbackRoute.get("/", async (c) => {
  const scope = "google_callback";
  try {
    const env = envOf(c);
    const secure =
      new URL(c.req.url).protocol === "https:" ||
      c.req.header("cf-connecting-ip") !== undefined;
    const url = new URL(c.req.url);
    const code = url.searchParams.get("code")?.trim() ?? "";
    const state = url.searchParams.get("state");
    const origin =
      env.ADOM_FRONTEND_ORIGIN ||
      (typeof process !== "undefined"
        ? process.env.ADOM_FRONTEND_ORIGIN
        : undefined);
    if (!origin) {
      logApiError(scope, new Error("ADOM_FRONTEND_ORIGIN is not configured."));
      return c.json(
        { error: "Authentication configuration is missing." },
        500,
        { "Cache-Control": "no-store" },
      );
    }

    logStage(scope, "parsing_callback", {
      hasCode: Boolean(code),
      hasState: Boolean(state),
    });
    const cookies = parseCookies(c.req.header("cookie") ?? "");

    const appendClearCookies = (headers) => {
      headers.append(
        "set-cookie",
        GOOGLE_STATE_COOKIE +
          "=; " +
          clearCookieHeader(env, GOOGLE_STATE_COOKIE, "/", secure),
      );
      headers.append(
        "set-cookie",
        ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE +
          "=; " +
          clearApplicationGoogleLoginCookieOptions(env, secure),
      );
      headers.append(
        "set-cookie",
        ADOM_REGISTRATION_COOKIE +
          "=; " +
          clearRegistrationCookieOptions(env, secure),
      );
      headers.append(
        "set-cookie",
        "adom_auth_return_to=; " +
          clearCookieHeader(env, "adom_auth_return_to", "/", secure),
      );
      return headers;
    };

    function redirectTo(path, clearRegistration, sessionCookie) {
      const headers = appendClearCookies(new Headers());
      headers.set("Location", new URL(path, origin).toString());
      headers.set("Cache-Control", "no-store");
      headers.set("Referrer-Policy", "no-referrer");
      if (sessionCookie) {
        headers.append("set-cookie", sessionCookie);
      }
      if (clearRegistration) {
        headers.append(
          "set-cookie",
          ADOM_REGISTRATION_COOKIE +
            "=; " +
            clearRegistrationCookieOptions(env, secure),
        );
      }
      return new Response(null, { status: 302, headers });
    }

    if (!code) {
      logStage(scope, "missing_authorization_code");
      return redirectTo(origin + "/account?auth_error=oauth_failed");
    }

    const registrationCookie = cookies[ADOM_REGISTRATION_COOKIE];
    const appLoginCookie = cookies[ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE];

    const registration = registrationCookie
      ? await openRegistration(env, registrationCookie)
      : null;
    const appLoginTransaction = appLoginCookie
      ? await openApplicationGoogleLoginTransaction(env, appLoginCookie)
      : null;

    logStage(scope, "resolved_transactions", {
      hasRegistrationCookie: Boolean(registrationCookie),
      hasAppLoginCookie: Boolean(appLoginCookie),
      hasRegistration: Boolean(registration),
      hasAppLoginTransaction: Boolean(appLoginTransaction),
    });

    if (registration) {
      if (!state) {
        logStage(scope, "registration_missing_state");
        return redirectTo(origin + "/account?auth_error=oauth_failed");
      }

      logStage(scope, "completing_registration_link");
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

        logStage(scope, "registration_link_completed");
        return redirectTo(
          origin + "/account",
          true,
          sessionResult.cookieHeader,
        );
      } catch (error) {
        if (error instanceof CentralAuthError) {
          logApiError(scope, error);
          console.warn("Adom Google callback rejected by Central Auth:", {
            status: error.status,
          });
        } else {
          logApiError(scope, error);
          console.error("Adom Google callback failed:", {
            errorName: error instanceof Error ? error.name : "UnknownError",
          });
        }
        return redirectTo(origin + "/account?auth_error=oauth_failed");
      }
    }

    if (appLoginTransaction) {
      const stateMatches = Boolean(
        state && matchesApplicationGoogleLoginState(appLoginTransaction.state, state),
      );
      logStage(scope, "app_login_state_check", { hasState: Boolean(state), stateMatches });
      if (!stateMatches) {
        return redirectTo(origin + "/account?auth_error=oauth_failed");
      }

      logStage(scope, "exchanging_authorization_code");
      try {
        const result = await centralAuthGoogleExchange(env, code);
        const identityId =
          typeof result.identity.id === "string"
            ? result.identity.id.trim()
            : "";
        if (!identityId) {
          throw new Error(
            "Central Auth returned no authoritative identity ID.",
          );
        }

        logStage(scope, "provisioning_account");
        const account = await ensureLocalAccount(env, {
          id: identityId,
          email: null,
        });

        const expiresAt = new Date(
          Date.now() + LOCAL_APPLICATION_SESSION_MS,
        );
        logStage(scope, "creating_session");
        const session = await createSession({
          env,
          userId: account.id,
          authMode: "local_application_google",
          expiresAt,
          userAgent: c.req.header("user-agent"),
          secure,
        });

        const returnToCookie = cookies["adom_auth_return_to"];
        const next = returnToCookie
          ? getSafeAuthReturnTo(returnToCookie)
          : "/";

        logStage(scope, "google_sign_in_complete");
        return redirectTo(origin + next, false, session.cookieHeader);
      } catch (error) {
        if (error instanceof CentralAuthError) {
          logApiError(scope, error);
          console.warn(
            "Adom application Google callback rejected by Central Auth:",
            {
              status: error.status,
            },
          );
        } else {
          logApiError(scope, error);
          console.error("Adom application Google callback failed:", {
            errorName: error instanceof Error ? error.name : "UnknownError",
          });
        }
        return redirectTo(origin + "/account?auth_error=oauth_failed");
      }
    }

    logStage(scope, "no_applicable_transaction", {
      hasRegistrationCookie: Boolean(registrationCookie),
      hasAppLoginCookie: Boolean(appLoginCookie),
      hasRegistration: Boolean(registration),
      hasAppLoginTransaction: Boolean(appLoginTransaction),
      hasCode: Boolean(code),
      hasState: Boolean(state),
    });
    return redirectTo(origin + "/account?auth_error=oauth_failed");
  } catch (error) {
    logApiError(scope, error);
    return errorResponse(c, error);
  }
});

export default googleCallbackRoute;

