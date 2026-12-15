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

const CONNECT_TIMEOUT_MS = 10000;
const QUERY_TIMEOUT_MS = 15000;

function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms),
    ),
  ]);
}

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
 * Drizzle ORM (`orm`) Cloudflare Workers use a per-request pg.Client backed
 * by Hyperdrive (or direct Neon connection string); Node.js uses a small Pool
 */
export function sql(env) {
  const { connectionString, requestScoped } = connectionDetails(env);
  if (!connectionString) {
    throw new HttpError(503, "The Adom database is not configured yet.");
  }

  if (requestScoped) {
    const client = new Client({
      connectionString,
      connectionTimeoutMillis: CONNECT_TIMEOUT_MS,
      query_timeout: QUERY_TIMEOUT_MS,
      statement_timeout: QUERY_TIMEOUT_MS,
    });
    let connected;
    let ended = false;
    const endClient = () => {
      if (ended) return;
      ended = true;
      try {
        void client.end().catch(() => {});
      } catch {
        /* Client already closed */
      }
    };
    const connect = () =>
      (connected ??= withTimeout(client.connect(), CONNECT_TIMEOUT_MS, "Database connect").catch(
        (error) => {
          endClient();
          throw error;
        },
      ));
    const queryOnClient = async (queryable, text, values = []) => {
      try {
        return (await withTimeout(queryable.query(text, values), QUERY_TIMEOUT_MS, "Database query")).rows;
      } catch (error) {
        endClient();
        throw error;
      }
    };
    const orm = drizzle(client, { schema });
    return {
      orm,
      query: async (text, values = []) => {
        await connect();
        return queryOnClient(client, text, values);
      },
      transaction: async (operation) => {
        await connect();
        await queryOnClient(client, "BEGIN");
        try {
          const txOrm = drizzle(client, { schema });
          const result = await operation({
            orm: txOrm,
            query: (text, values = []) => queryOnClient(client, text, values),
          });
          await queryOnClient(client, "COMMIT");
          return result;
        } catch (error) {
          try {
            await queryOnClient(client, "ROLLBACK");
          } catch {
            endClient();
          }
          throw error;
        }
      },
      close: async () => {
        endClient();
      },
    };
  }

  if (!pool || poolUrl !== connectionString) {
    if (pool) void pool.end();
    pool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: CONNECT_TIMEOUT_MS,
      query_timeout: QUERY_TIMEOUT_MS,
      statement_timeout: QUERY_TIMEOUT_MS,
    });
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

// Accepts both the bundled catalogue (camelCase, price/stock on the product)
// and migrated rows (category_slug plus price/is_available from a variant)
export function mapProduct(row) {
  const oldPrice = row.old_price ?? row.oldPrice ?? null;
  const stock = row.stock ?? (row.is_available === false ? 0 : 1);
  return {
    id: row.id,
    name: row.name,
    category: row.category_slug ?? row.category,
    seller: row.seller,
    location: row.location ?? null,
    country: row.country ?? "Nigeria",
    condition: row.condition ?? null,
    brand: row.brand ?? null,
    model: row.model ?? null,
    buyerScope: row.buyer_scope ?? "local",
    priceType: row.price_type ?? "fixed",
    minimumOffer: row.minimum_offer == null ? null : Number(row.minimum_offer),
    deliveryFee: row.delivery_fee == null ? null : Number(row.delivery_fee),
    deliveryMode: row.delivery_mode ?? "delivery",
    deliveryTime: row.delivery_time ?? null,
    warranty: row.warranty ?? null,
    returnPolicy: row.return_policy ?? null,
    price: Number(row.price ?? 0),
    oldPrice: oldPrice === null ? null : Number(oldPrice),
    badge: row.badge ?? null,
    icon: row.icon ?? "bag",
    image: row.image ?? null,
    rating: Number(row.rating ?? 0),
    reviews: Number(row.reviews ?? 0),
    stock: Number(stock),
    express: Boolean(row.express),
    blurb: row.blurb ?? "",
    specs: Array.isArray(row.specs) ? row.specs : [],
  };
}
