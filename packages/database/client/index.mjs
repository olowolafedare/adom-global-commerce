import { Client, Pool } from "pg";
import catalogue from "../../shared/catalog.json" with { type: "json" };

export { catalogue };

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

let pool;
let poolUrl;

function connectionDetails(env) {
  const connectionString =
    env?.HYPERDRIVE?.connectionString ||
    env?.DATABASE_URL ||
    (typeof process !== "undefined" ? process.env.DATABASE_URL : undefined);
  return {
    connectionString,
    useHyperdrive: Boolean(env?.HYPERDRIVE?.connectionString),
  };
}

export function hasDatabase(env) {
  return Boolean(connectionDetails(env).connectionString);
}

/**
 * Returns a request-scoped query interface. Vercel/Node uses a small reusable
 * pool; Workers use a short-lived pg Client backed by Cloudflare Hyperdrive's
 * own global pool. SQL and commerce operations stay runtime-independent.
 */
export function sql(env) {
  const { connectionString, useHyperdrive } = connectionDetails(env);
  if (!connectionString) {
    throw new HttpError(503, "The Adom database is not configured yet.");
  }

  if (useHyperdrive) {
    const client = new Client({ connectionString });
    let connected;
    const connect = () => (connected ??= client.connect());
    const queryOnClient = async (queryable, text, values = []) =>
      (await queryable.query(text, values)).rows;
    const database = {
      query: async (text, values = []) => {
        await connect();
        return queryOnClient(client, text, values);
      },
      transaction: async (operation) => {
        await connect();
        await client.query("BEGIN");
        try {
          const result = await operation({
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
        if (connected) {
          await connected;
          await client.end();
        }
      },
    };
    return database;
  }

  if (!pool || poolUrl !== connectionString) {
    if (pool) void pool.end();
    pool = new Pool({ connectionString, max: 5, idleTimeoutMillis: 10_000 });
    poolUrl = connectionString;
  }

  return {
    query: async (text, values = []) => (await pool.query(text, values)).rows,
    transaction: async (operation) => {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const result = await operation({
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
