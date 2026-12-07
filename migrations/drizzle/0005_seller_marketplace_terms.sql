ALTER TABLE products
  ADD COLUMN IF NOT EXISTS seller_subject text,
  ADD COLUMN IF NOT EXISTS condition text,
  ADD COLUMN IF NOT EXISTS brand text,
  ADD COLUMN IF NOT EXISTS model text,
  ADD COLUMN IF NOT EXISTS country text NOT NULL DEFAULT 'Nigeria',
  ADD COLUMN IF NOT EXISTS buyer_scope text NOT NULL DEFAULT 'local',
  ADD COLUMN IF NOT EXISTS price_type text NOT NULL DEFAULT 'fixed',
  ADD COLUMN IF NOT EXISTS minimum_offer numeric(12,2),
  ADD COLUMN IF NOT EXISTS delivery_fee numeric(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS delivery_mode text NOT NULL DEFAULT 'delivery',
  ADD COLUMN IF NOT EXISTS delivery_time text,
  ADD COLUMN IF NOT EXISTS warranty text,
  ADD COLUMN IF NOT EXISTS return_policy text;

CREATE INDEX IF NOT EXISTS products_seller_subject_idx ON products (seller_subject);
CREATE INDEX IF NOT EXISTS products_price_type_idx ON products (price_type);
