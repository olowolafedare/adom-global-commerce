/* eslint-disable @typescript-eslint/no-explicit-any */
import { sql as sqlFactory } from "../../packages/database/client/index.mjs";
import { serverEnv } from "./env";

export type Db = ReturnType<typeof sqlFactory>;

/** Request-scoped DB handle using the existing client (pg Pool locally,
 *  per-request pg Client over Hyperdrive on Cloudflare). */
export function db(): Db {
  return sqlFactory(serverEnv() as any) as Db;
}

export async function query<T = Record<string, unknown>>(
  text: string,
  values: unknown[] = [],
): Promise<T[]> {
  const handle = db();
  try {
    return (await handle.query(text, values)) as T[];
  } finally {
    await handle.close();
  }
}
