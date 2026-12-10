/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";

import { app } from "../../../server/app.mjs";
import { serverEnv } from "../../lib/env";

/**
 * Initiate Google sign-in via the existing Central Auth start endpoint and
 * 302 to Central Auth, forwarding the sealed transaction cookies. The
 * intended destination is carried in `next` and validated server-side by
 * getSafeAuthReturnTo inside the start handler.
 */
export async function GET(req: NextRequest) {
  const next = req.nextUrl.searchParams.get("next") ?? "/";
  const origin = req.nextUrl.origin;
  const startUrl = new URL("/api/auth/google/login/start", origin);
  startUrl.searchParams.set("next", next);

  const internal = new Request(startUrl.toString(), {
    method: "POST",
    headers: { cookie: req.headers.get("cookie") ?? "" },
  });
  const result: Response = await (app as any).fetch(internal, serverEnv(), {});
  const payload = (await result.json().catch(() => ({}))) as {
    authorizationUrl?: string;
    error?: string;
  };
  if (!payload.authorizationUrl) {
    return NextResponse.json(
      { error: payload.error ?? "Google sign-in is unavailable right now." },
      { status: result.status || 502 },
    );
  }
  const redirect = NextResponse.redirect(payload.authorizationUrl, 302);
  const setCookies =
    typeof (result.headers as any).getSetCookie === "function"
      ? (result.headers as any).getSetCookie()
      : [result.headers.get("set-cookie")].filter(Boolean);
  for (const cookie of setCookies) redirect.headers.append("set-cookie", cookie);
  return redirect;
}
