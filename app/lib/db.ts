/* eslint-disable @typescript-eslint/no-explicit-any */
import { sql as sqlFactory } from "../../packages/database/client/index.mjs";
import { serverEnv } from "./env";

export type Db = ReturnType<typeof sqlFactory>;

let dbInstance: Db | null = null;

export function db(): Db {
  if (!dbInstance) {
    dbInstance = sqlFactory(serverEnv() as any) as Db;
  }
  return dbInstance;
}

function getDb(): Db {
  return db();
}

export async function query<T = Record<string, unknown>>(
  text: string,
  values: unknown[] = [],
): Promise<T[]> {
  return getDb().query(text, values);
}

export const transaction = <T>(
  operation: (tx: { query: typeof query; orm: any }) => Promise<T>
): Promise<T> => {
  return getDb().transaction(operation);
}
