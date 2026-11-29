import assert from "node:assert/strict";
import { after, test } from "node:test";

import { app } from "../server/app.mjs";
import {
  ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE,
  ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE_PATH,
  applicationGoogleLoginCookieOptions,
  createApplicationGoogleLoginTransaction,
  matchesApplicationGoogleLoginState,
} from "../server/lib/auth/application-google-login-cookie.mjs";

// A cookie is only sent to a request path when the path equals the cookie path
// or is nested beneath it (RFC 6265 path-match).
function cookieSentFor(cookiePath, requestPath) {
  if (requestPath === cookiePath) return true;
  if (cookiePath.endsWith("/")) return requestPath.startsWith(cookiePath);
  return requestPath.startsWith(cookiePath + "/");
}

const env = {
  ADOM_FRONTEND_ORIGIN: "https://adom.example",
  ADOM_BACKEND_ORIGIN: "https://adom.example",
  XEDRUO_CENTRAL_AUTH_URL: "https://auth.example",
  XEDRUO_CENTRAL_AUTH_API_KEY: "test-api-key",
  ADOM_SESSION_SECRET: "unit-test-session-secret-value-0123456789",
  ADOM_SESSION_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64"),
};

const LOGIN_PATH = "/api/auth/google/login";
const CALLBACK_PATH = "/api/auth/google/callback";

// ---------------------------------------------------------------------------
// Regression: the transaction cookie must reach the callback route.
// The original bug scoped it to "/api/auth/google/login", which is NOT a prefix
// of "/api/auth/google/callback", so the cookie was never sent and the flow
// aborted before the Central Auth exchange.
// ---------------------------------------------------------------------------

test("application google login cookie path is sent to both login and callback", () => {
  assert.ok(
    cookieSentFor(ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE_PATH, LOGIN_PATH),
    "cookie must be sent to the login start route",
  );
  assert.ok(
    cookieSentFor(ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE_PATH, CALLBACK_PATH),
    "cookie must be sent to the callback route",
  );
});

test("application google login Set-Cookie uses the shared google path", () => {
  const options = applicationGoogleLoginCookieOptions(env, false);
  assert.match(options, /Path=\/api\/auth\/google/);
});

// ---------------------------------------------------------------------------
// State validation
// ---------------------------------------------------------------------------

test("matchesApplicationGoogleLoginState accepts equal state and rejects others", () => {
  const state = "a".repeat(43);
  assert.equal(matchesApplicationGoogleLoginState(state, state), true);
  assert.equal(matchesApplicationGoogleLoginState(state, "b".repeat(43)), false);
  assert.equal(matchesApplicationGoogleLoginState(state, ""), false);
});

// ---------------------------------------------------------------------------
// Callback behaviour (no DB required: we stop at/around the exchange)
// ---------------------------------------------------------------------------

test("callback without code redirects to oauth_failed and clears cookies", async () => {
  const response = await app.request(CALLBACK_PATH, {}, env);
  assert.equal(response.status, 302);
  assert.equal(
    response.headers.get("location"),
    "https://adom.example/account?auth_error=oauth_failed",
  );
  const setCookies = response.headers.getSetCookie();
  assert.ok(
    setCookies.some((c) =>
      c.startsWith(`${ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE}=`),
    ),
    "callback must clear the application login cookie",
  );
});

test("callback with valid transaction cookie but wrong state aborts before exchange", async () => {
  const { transaction, sealed } =
    await createApplicationGoogleLoginTransaction(env);

  let exchangeCalled = false;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    exchangeCalled = true;
    return new Response(JSON.stringify({ identity: { id: "x" } }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };
  try {
    const response = await app.request(
      `${CALLBACK_PATH}?code=test-code&state=${"b".repeat(43)}`,
      { headers: { cookie: `${ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE}=${sealed}` } },
      env,
    );
    assert.equal(response.status, 302);
    assert.equal(
      response.headers.get("location"),
      "https://adom.example/account?auth_error=oauth_failed",
    );
    assert.equal(exchangeCalled, false, "exchange must not run on state mismatch");
    // sanity: the transaction state really differs from the returned one
    assert.notEqual(transaction.state, "b".repeat(43));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("callback with valid state reaches the Central Auth exchange with the contract", async () => {
  const { transaction, sealed } =
    await createApplicationGoogleLoginTransaction(env);

  const calls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    calls.push({ input: String(input), init });
    // Empty identity id forces the callback to abort after the exchange, so no
    // database access is required while still exercising the real request.
    return new Response(JSON.stringify({ identity: { id: "" } }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };
  try {
    const response = await app.request(
      `${CALLBACK_PATH}?code=completion-code&state=${transaction.state}`,
      { headers: { cookie: `${ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE}=${sealed}` } },
      env,
    );
    assert.equal(response.status, 302);
    assert.equal(
      response.headers.get("location"),
      "https://adom.example/account?auth_error=oauth_failed",
    );

    assert.equal(calls.length, 1, "exactly one exchange request must be made");
    const { input, init } = calls[0];
    assert.equal(
      input,
      "https://auth.example/v1/oauth/google/application/exchange",
    );
    assert.equal(init.method, "POST");
    assert.equal(
      init.headers.Authorization,
      "Bearer test-api-key",
    );
    assert.deepEqual(JSON.parse(init.body), { code: "completion-code" });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

after(() => {
  delete process.env.DATABASE_URL;
});