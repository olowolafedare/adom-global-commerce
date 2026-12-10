import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const headerSource = readFileSync("apps/web/src/components/adom/SiteHeader.tsx", "utf8");
const callbackSource = readFileSync("api/auth/google/callback/index.mjs", "utf8");
const accountSource = readFileSync("apps/web/src/pages/AccountPage.tsx", "utf8");
const providerSource = readFileSync("apps/web/src/context/adom.tsx", "utf8");

test("SiteHeader does not show Sign In while auth is still loading", () => {
  assert.ok(
    headerSource.includes("authLoading ?"),
    "header must branch on authLoading before rendering Sign In",
  );
  assert.ok(
    headerSource.indexOf("authLoading ?") < headerSource.indexOf("Sign in"),
    "the loading branch must precede the Sign In button",
  );
});

test("callback returns to the intended destination or storefront, never forced to the profile dashboard", () => {
  assert.ok(
    callbackSource.includes('getSafeAuthReturnTo(returnToCookie, "/")'),
    "post-login redirect must default to / when no destination was intended",
  );
  assert.ok(
    callbackSource.includes('getSafeAuthReturnTo(registration.returnTo, "/")'),
    "post-registration redirect must honour the intended destination or /",
  );
  assert.ok(
    !callbackSource.includes('origin + "/account",'),
    "successful auth must not force a redirect to /account",
  );
});

test("AccountPage navigates client-side to preserve auth state", () => {
  assert.ok(accountSource.includes("useNavigate"), "must use client-side navigation");
  assert.ok(
    !accountSource.includes('window.location.href = "/"'),
    "must not hard-reload the storefront (which resets shared state)",
  );
});

test("auth state lives in a single provider above the router", () => {
  assert.ok(
    providerSource.includes("api.me()"),
    "provider must restore the session from the server",
  );
  assert.ok(
    providerSource.includes("authLoading"),
    "provider must expose a loading state distinct from logged-out",
  );
});