import { HttpError } from "./db.mjs";

/**
 * Verifies a Google credential (ID token) or OAuth access token with Google.
 * tokeninfo validates the token signature server-side, so the browser can never
 * invent an identity — we only trust what Google returns for our client id.
 */
export async function verifyGoogleIdentity({ credential, accessToken }) {
  const field = credential ? "id_token" : "access_token";
  const token = credential || accessToken;
  if (typeof token !== "string" || token.length < 20) {
    throw new HttpError(400, "Google did not return a sign-in token. Please try again.");
  }

  let response;
  try {
    response = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?${field}=${encodeURIComponent(token)}`,
      { signal: AbortSignal.timeout(10_000) },
    );
  } catch {
    throw new HttpError(502, "Could not reach Google to confirm your sign-in. Try again.");
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload || payload.error_description || payload.error) {
    throw new HttpError(401, "Google rejected this sign-in. Please try again.");
  }

  const expectedClient = process.env.GOOGLE_CLIENT_ID;
  if (expectedClient && payload.aud && payload.aud !== expectedClient) {
    throw new HttpError(401, "This Google client is not allowed to sign in to Adom.");
  }
  if (!expectedClient) {
    throw new HttpError(
      503,
      "Google sign-in is not configured on the server. Add GOOGLE_CLIENT_ID to .env.",
    );
  }

  const verified =
    payload.email_verified === true || payload.email_verified === "true";
  if (!payload.sub || !payload.email) {
    throw new HttpError(401, "Google did not share an email for this account.");
  }
  if (!verified) {
    throw new HttpError(403, "This Google email is not verified yet.");
  }

  return {
    googleId: payload.sub,
    email: String(payload.email).trim().toLowerCase(),
    name: payload.name ?? null,
    picture: payload.picture ?? null,
  };
}
