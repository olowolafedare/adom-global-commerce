import { Client, Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "../schema/index.mjs";
import catalogue from "../../shared/catalog.json" with { type: "json" };

export { catalogue, schema };

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

let pool;
let poolUrl;

function isWorkerRuntime(env) {
  return Boolean(
    env?.RUNTIME_TARGET === "cloudflare" ||
      env?.HYPERDRIVE ||
      env?.ASSETS ||
      env?.R2 ||
      env?.CACHE_KV ||
      typeof globalThis.WebSocketPair !== "undefined",
  );
}

function connectionDetails(env) {
  const connectionString =
    env?.HYPERDRIVE?.connectionString ||
    env?.DATABASE_URL ||
    (typeof process !== "undefined" ? process.env.DATABASE_URL : undefined);
  return {
    connectionString,
    requestScoped: Boolean(env?.HYPERDRIVE?.connectionString) || isWorkerRuntime(env),
  };
}

export function hasDatabase(env) {
  return Boolean(connectionDetails(env).connectionString);
}

/**
 * Returns a request-scoped database interface with both parameterized SQL and
 * Drizzle ORM (`orm`). Cloudflare Workers use a per-request pg.Client backed
 * by Hyperdrive (or direct Neon connection string); Node.js uses a small Pool.
 */
export function sql(env) {
  const { connectionString, requestScoped } = connectionDetails(env);
  if (!connectionString) {
    throw new HttpError(503, "The Adom database is not configured yet.");
  }

  if (requestScoped) {
    const client = new Client({ connectionString });
    let connected;
    const connect = () => (connected ??= client.connect());
    const orm = drizzle(client, { schema });
    const queryOnClient = async (queryable, text, values = []) =>
      (await queryable.query(text, values)).rows;
    return {
      orm,
      query: async (text, values = []) => {
        await connect();
        return queryOnClient(client, text, values);
      },
      transaction: async (operation) => {
        await connect();
        await client.query("BEGIN");
        try {
          const txOrm = drizzle(client, { schema });
          const result = await operation({
            orm: txOrm,
            query: (text, values = []) => queryOnClient(client, text, values),
          });
          await client.query("COMMIT");
          return result;
        } catch (error) {
          await client.query("ROLLBACK");
          throw error;
        }
      },
      close: async () => {
        if (!connected) return;
        try {
          await connected;
          await client.end();
        } catch {
          /* Connection failed or already closed. */
        }
      },
    };
  }

  if (!pool || poolUrl !== connectionString) {
    if (pool) void pool.end();
    pool = new Pool({ connectionString, max: 5, idleTimeoutMillis: 10_000 });
    poolUrl = connectionString;
  }

  return {
    orm: drizzle(pool, { schema }),
    query: async (text, values = []) => (await pool.query(text, values)).rows,
    transaction: async (operation) => {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const txOrm = drizzle(client, { schema });
        const result = await operation({
          orm: txOrm,
          query: async (text, values = []) => (await client.query(text, values)).rows,
        });
        await client.query("COMMIT");
        return result;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    },
    close: async () => {},
  };
}

export function mapProduct(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    seller: row.seller,
    location: row.location,
    price: Number(row.price),
    oldPrice: row.old_price === null ? null : Number(row.old_price),
    badge: row.badge,
    icon: row.icon ?? "bag",
    image: row.image,
    rating: Number(row.rating),
    reviews: Number(row.reviews),
    stock: Number(row.stock),
    express: Boolean(row.express),
    blurb: row.blurb,
    specs: Array.isArray(row.specs) ? row.specs : [],
  };
}
