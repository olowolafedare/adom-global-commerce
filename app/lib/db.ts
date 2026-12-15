/* eslint-disable @typescript-eslint/no-explicit-any */
import { sql as sqlFactory } from "../../packages/database/client/index.mjs";
import { serverEnv } from "./env";

export type Db = ReturnType<typeof sqlFactory>;

let dbInstance: Db | null = null;

function isWorkerRuntime(): boolean {
  const env = serverEnv();
  return Boolean(
    env.HYPERDRIVE ||
      env.RUNTIME_TARGET === "cloudflare" ||
      env.ASSETS ||
      env.R2 ||
      env.CACHE_KV,
  );
}

export function db(): Db {
  if (isWorkerRuntime()) {
    return sqlFactory(serverEnv() as any) as Db;
  }
  if (!dbInstance) {
    dbInstance = sqlFactory(serverEnv() as any) as Db;
  }
  return dbInstance;
}

export async function query<T = Record<string, unknown>>(
  text: string,
  values: unknown[] = [],
): Promise<T[]> {
  const handle = db();
  try {
    return await handle.query(text, values);
  } finally {
    if (isWorkerRuntime()) await handle.close?.();
  }
}

export const transaction = <T>(
  operation: (tx: { query: typeof query; orm: any }) => Promise<T>
): Promise<T> => {
  const handle = db();
  if (!isWorkerRuntime()) {
    return handle.transaction(operation);
  }
  return (async () => {
    try {
      return await handle.transaction(operation);
    } finally {
      await handle.close?.();
    }
  })();
};
