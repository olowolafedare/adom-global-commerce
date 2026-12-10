/* eslint-disable @typescript-eslint/no-explicit-any */
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextRequest } from "next/server";

import { app } from "../../../server/app.mjs";
import { serverEnv } from "../../lib/env";


async function handle(req: NextRequest): Promise<Response> {
  let ctx: unknown = {};
  try {
    ctx = getCloudflareContext() as unknown;
  } catch {
    ctx = {};
  }
  return (app as any).fetch(req, serverEnv(), ctx);
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
