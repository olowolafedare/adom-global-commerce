import { Client } from "pg";
import catalogue from "../shared/catalog.json" with { type: "json" };

if (process.env.NODE_ENV === "production") {
  throw new Error("The sample catalogue seed is disabled in production.");
}
if (process.env.SEED_CATALOGUE !== "1") {
  throw new Error("Set SEED_CATALOGUE=1 to seed development catalogue data.");
}
if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL before seeding.");

const client = new Client({ connectionString: process.env.DATABASE_URL });
try {
  await client.connect();
  await client.query("BEGIN");
  for (const [position, category] of catalogue.categories.entries()) {
    await client.query(
      `INSERT INTO categories(slug, name, position) VALUES ($1,$2,$3)
       ON CONFLICT(slug) DO UPDATE SET name = EXCLUDED.name, position = EXCLUDED.position`,
      [category.id, category.label, position],
    );
  }
  for (const [position, product] of catalogue.products.entries()) {
    await client.query(
      `INSERT INTO products
         (id, category_slug, name, seller, location, badge, icon, rating, reviews, express, blurb, specs, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,'published')
       ON CONFLICT(id) DO UPDATE SET
         category_slug=EXCLUDED.category_slug, name=EXCLUDED.name, seller=EXCLUDED.seller,
         location=EXCLUDED.location, badge=EXCLUDED.badge, icon=EXCLUDED.icon,
         rating=EXCLUDED.rating, reviews=EXCLUDED.reviews, express=EXCLUDED.express,
         blurb=EXCLUDED.blurb, specs=EXCLUDED.specs, status='published', updated_at=now()`,
      [product.id, product.category, product.name, product.seller, product.location ?? null,
        product.badge ?? null, product.icon ?? null, product.rating ?? 0, product.reviews ?? 0,
        Boolean(product.express), product.blurb ?? null, JSON.stringify(product.specs ?? [])],
    );

    const sku = `ADOM-${product.id.toUpperCase().replace(/[^A-Z0-9-]/g, "-")}`;
    const variant = await client.query(
      `INSERT INTO product_variants(product_id, sku, name, price, compare_at_price, is_default)
       VALUES ($1,$2,'Default',$3,$4,TRUE)
       ON CONFLICT(sku) DO UPDATE SET price=EXCLUDED.price, compare_at_price=EXCLUDED.compare_at_price,
         is_available=TRUE, updated_at=now()
       RETURNING id`,
      [product.id, sku, product.price, product.oldPrice ?? null],
    );
    await client.query(
      `INSERT INTO inventory(variant_id, quantity) VALUES ($1,$2)
       ON CONFLICT(variant_id) DO UPDATE SET quantity=EXCLUDED.quantity, updated_at=now()`,
      [variant.rows[0].id, Math.max(0, Number(product.stock ?? 0))],
    );
    if (product.image) {
      await client.query(
        `INSERT INTO product_images(product_id,url,alt_text,position) VALUES($1,$2,$3,0)
         ON CONFLICT(product_id,position) DO UPDATE SET url=EXCLUDED.url, alt_text=EXCLUDED.alt_text`,
        [product.id, product.image, product.name],
      );
    }
  }
  await client.query(
    `INSERT INTO store_settings(key,value) VALUES
      ('delivery', jsonb_build_object('currency',$1,'deliveryFee',$2,'freeDeliveryFrom',$3))
     ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value, updated_at=now()`,
    [catalogue.currency, catalogue.deliveryFee, catalogue.freeDeliveryFrom],
  );
  await client.query("COMMIT");
  console.log(`Seeded ${catalogue.products.length} sample products for development.`);
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}
