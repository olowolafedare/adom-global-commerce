import { neon } from "@neondatabase/serverless";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

/** Shared catalogue — the same file the React app renders from. */
export const catalogue = JSON.parse(
  readFileSync(path.join(here, "..", "shared", "catalog.json"), "utf8"),
);

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

let client;

export function hasDatabase() {
  return Boolean(process.env.DATABASE_URL);
}

/** Returns the Neon serverless SQL client (HTTP driver, no pool to drain). */
export function sql() {
  if (!hasDatabase()) {
    throw new HttpError(
      503,
      "The Adom database is not configured yet. Add DATABASE_URL to .env and restart the API.",
    );
  }
  if (!client) client = neon(process.env.DATABASE_URL);
  return client;
}

const DDL = [
  `CREATE TABLE IF NOT EXISTS users (
     id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
     email TEXT NOT NULL UNIQUE,
     name TEXT,
     avatar_url TEXT,
     provider TEXT NOT NULL DEFAULT 'email',
     password_hash TEXT,
     email_verified BOOLEAN NOT NULL DEFAULT FALSE,
     created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
     last_login_at TIMESTAMPTZ
   )`,
  `CREATE TABLE IF NOT EXISTS sessions (
     id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
     user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     token_hash TEXT NOT NULL UNIQUE,
     expires_at TIMESTAMPTZ NOT NULL,
     created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
   )`,
  `CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id)`,
  `CREATE TABLE IF NOT EXISTS products (
     id TEXT PRIMARY KEY,
     name TEXT NOT NULL,
     category TEXT NOT NULL,
     seller TEXT NOT NULL,
     location TEXT,
     price NUMERIC(12, 2) NOT NULL,
     old_price NUMERIC(12, 2),
     badge TEXT,
     icon TEXT,
     image TEXT,
     rating NUMERIC(3, 2) NOT NULL DEFAULT 0,
     reviews INTEGER NOT NULL DEFAULT 0,
     stock INTEGER NOT NULL DEFAULT 0,
     express BOOLEAN NOT NULL DEFAULT FALSE,
     blurb TEXT,
     specs JSONB NOT NULL DEFAULT '[]'::jsonb,
     created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
   )`,
  `ALTER TABLE products ADD COLUMN IF NOT EXISTS icon TEXT`,
  `CREATE INDEX IF NOT EXISTS products_category_idx ON products (category)`,
  `CREATE TABLE IF NOT EXISTS orders (
     id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
     ref TEXT NOT NULL UNIQUE,
     user_id UUID REFERENCES users(id) ON DELETE SET NULL,
     email TEXT,
     items JSONB NOT NULL,
     subtotal NUMERIC(12, 2) NOT NULL,
     delivery_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
     total NUMERIC(12, 2) NOT NULL,
     currency TEXT NOT NULL DEFAULT 'NGN',
     address TEXT NOT NULL,
     city TEXT,
     phone TEXT,
     status TEXT NOT NULL DEFAULT 'placed',
     created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
   )`,
  `CREATE INDEX IF NOT EXISTS orders_user_idx ON orders (user_id, created_at DESC)`,
];

async function seedCatalogue() {
  const db = sql();
  for (const product of catalogue.products) {
    await db.query(
      `INSERT INTO products
         (id, name, category, seller, location, price, old_price, badge, icon, image,
          rating, reviews, stock, express, blurb, specs)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16::jsonb)
       ON CONFLICT (id) DO NOTHING`,
      [
        product.id,
        product.name,
        product.category,
        product.seller,
        product.location ?? null,
        product.price,
        product.oldPrice ?? null,
        product.badge ?? null,
        product.icon ?? null,
        product.image ?? null,
        product.rating ?? 0,
        product.reviews ?? 0,
        product.stock ?? 0,
        Boolean(product.express),
        product.blurb ?? null,
        JSON.stringify(product.specs ?? []),
      ],
    );
  }
}

let schemaReady;

/** Creates tables and seeds the catalogue once per process. */
export function ensureSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      const db = sql();
      for (const statement of DDL) await db.query(statement);
      await seedCatalogue();
      return true;
    })().catch((error) => {
      schemaReady = undefined;
      throw error;
    });
  }
  return schemaReady;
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
