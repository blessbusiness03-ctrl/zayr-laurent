-- Zayr Laurent database tables (Neon / PostgreSQL)
-- Server start hone par ye apne aap chalta hai. "IF NOT EXISTS" ki wajah se dobara chalna safe hai.

CREATE TABLE IF NOT EXISTS categories (
  id          text PRIMARY KEY,               -- URL wala naam, jaise "nose-pin"
  name        text NOT NULL,
  image       text NOT NULL DEFAULT '',
  sort_order  integer NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS categories_name_unique ON categories (lower(name));

CREATE TABLE IF NOT EXISTS products (
  id          text PRIMARY KEY,
  slug        text NOT NULL,
  sku         text NOT NULL DEFAULT '',
  name        text NOT NULL,
  category    text NOT NULL REFERENCES categories(id),
  material    text NOT NULL DEFAULT '',
  purity      text NOT NULL DEFAULT '',
  weight      text NOT NULL DEFAULT '',
  tag         text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  price       integer NOT NULL CHECK (price > 0),
  mrp         integer CHECK (mrp IS NULL OR mrp > 0),
  stock       integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  images      jsonb NOT NULL DEFAULT '[]'::jsonb,
  featured    boolean NOT NULL DEFAULT false,
  status      text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'draft')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
-- Jewellery ka type: 'fine' (sona/heera) ya 'artificial' (fashion), aur artificial ki details
-- (plating, stones, colour, size, closure, badges, care ...) — purani tables par bhi safe
ALTER TABLE products ADD COLUMN IF NOT EXISTS jewellery_type text NOT NULL DEFAULT 'fine';
ALTER TABLE products ADD COLUMN IF NOT EXISTS details jsonb NOT NULL DEFAULT '{}'::jsonb;
-- Optional custom Google title / description per product (blank = generated automatically)
ALTER TABLE products ADD COLUMN IF NOT EXISTS seo_title text NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS seo_description text NOT NULL DEFAULT '';

CREATE UNIQUE INDEX IF NOT EXISTS products_slug_unique ON products (slug);
CREATE UNIQUE INDEX IF NOT EXISTS products_sku_unique ON products (sku) WHERE sku <> '';
CREATE INDEX IF NOT EXISTS products_category_idx ON products (category);
CREATE INDEX IF NOT EXISTS products_status_created_idx ON products (status, created_at DESC);

CREATE TABLE IF NOT EXISTS orders (
  id              text PRIMARY KEY,           -- jaise ZL261125-K7QM
  status          text NOT NULL CHECK (status IN ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  status_history  jsonb NOT NULL DEFAULT '[]'::jsonb,
  customer        jsonb NOT NULL,             -- naam, phone, address ...
  items           jsonb NOT NULL,             -- order ke waqt product ki copy (naam, price, photo)
  totals          jsonb NOT NULL,
  payment_method  text NOT NULL DEFAULT 'PREPAID',
  payment_status  text NOT NULL DEFAULT 'unpaid',
  notes           text NOT NULL DEFAULT '',
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS orders_created_idx ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders (status);
CREATE INDEX IF NOT EXISTS orders_phone_idx ON orders ((customer->>'phone'));

CREATE TABLE IF NOT EXISTS enquiries (
  id          text PRIMARY KEY,
  name        text NOT NULL,
  phone       text NOT NULL,
  interest    text NOT NULL DEFAULT '',
  message     text NOT NULL DEFAULT '',
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS enquiries_created_idx ON enquiries (created_at DESC);

-- Existing orders retain their original payment method.
ALTER TABLE orders ALTER COLUMN payment_method SET DEFAULT 'PREPAID';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS checkout_token_hash text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS gateway_order_id text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_reference text;
CREATE UNIQUE INDEX IF NOT EXISTS orders_checkout_token_unique ON orders (checkout_token_hash);
CREATE UNIQUE INDEX IF NOT EXISTS orders_gateway_unique ON orders (gateway_order_id);
CREATE UNIQUE INDEX IF NOT EXISTS orders_payment_reference_unique ON orders (payment_reference) WHERE payment_reference IS NOT NULL;

CREATE TABLE IF NOT EXISTS product_reviews (
  id text PRIMARY KEY,
  product_id text NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  order_id text NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  stars integer NOT NULL CHECK (stars BETWEEN 1 AND 5),
  body text NOT NULL DEFAULT '',
  approved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, order_id)
);

CREATE TABLE IF NOT EXISTS storefront_profile (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  profile jsonb NOT NULL DEFAULT '{}'::jsonb
);

-- Only remember URLs that were actually public. Resolving via id prevents chains.
CREATE TABLE IF NOT EXISTS product_slug_history(
  slug text PRIMARY KEY,
  product_id text NOT NULL REFERENCES products(id) ON DELETE CASCADE
);
CREATE OR REPLACE FUNCTION remember_product_slug() RETURNS trigger AS $$
BEGIN
  IF EXISTS(SELECT 1 FROM product_slug_history WHERE slug=NEW.slug AND product_id<>NEW.id) THEN
    RAISE EXCEPTION 'This address belongs to another design' USING ERRCODE='23505';
  END IF;
  IF TG_OP='UPDATE' AND OLD.status='active' AND OLD.slug<>NEW.slug THEN
    INSERT INTO product_slug_history(slug,product_id) VALUES(OLD.slug,OLD.id) ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS product_slug_change ON products;
CREATE TRIGGER product_slug_change BEFORE INSERT OR UPDATE OF slug ON products
FOR EACH ROW EXECUTE FUNCTION remember_product_slug();

CREATE TABLE IF NOT EXISTS catalogue_revisions (
  revision bigserial PRIMARY KEY, product_id text NOT NULL, payload jsonb NOT NULL,
  state text NOT NULL, actor text NOT NULL DEFAULT 'store-owner', action text NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS revision_product_idx ON catalogue_revisions(product_id,revision DESC);
CREATE TABLE IF NOT EXISTS guide_versions (
  slug text NOT NULL, title text NOT NULL, payload jsonb NOT NULL, published boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(slug,published)
);
CREATE TABLE IF NOT EXISTS media_vault (
 id text PRIMARY KEY, mime text NOT NULL, content bytea NOT NULL, created_at timestamptz DEFAULT now()
);
ALTER TABLE product_reviews ADD COLUMN IF NOT EXISTS response text NOT NULL DEFAULT '';
ALTER TABLE product_reviews ADD COLUMN IF NOT EXISTS media text NOT NULL DEFAULT '';
ALTER TABLE product_reviews ADD COLUMN IF NOT EXISTS permission boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS review_feedback(
 review_id text REFERENCES product_reviews(id) ON DELETE CASCADE, voter text NOT NULL,
 action text NOT NULL CHECK(action IN ('helpful','report')), PRIMARY KEY(review_id,voter,action)
);
