PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, sku TEXT NOT NULL,
  price_cents INTEGER NOT NULL CHECK(price_cents > 0),
  currency TEXT NOT NULL DEFAULT 'usd',
  stock INTEGER NOT NULL CHECK(stock >= 0),
  shipping_cents INTEGER NOT NULL DEFAULT 0 CHECK(shipping_cents >= 0),
  active INTEGER NOT NULL DEFAULT 1
);
INSERT OR IGNORE INTO products(id,name,sku,price_cents,currency,stock,shipping_cents)
VALUES('pin','FedFam Custom Lapel Pin','36523641234523',1200,'usd',100,0);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY, request_key TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK(kind IN ('pin','donation')),
  quantity INTEGER NOT NULL CHECK(quantity > 0), amount_cents INTEGER NOT NULL CHECK(amount_cents > 0),
  currency TEXT NOT NULL, frequency TEXT NOT NULL DEFAULT 'One time',
  status TEXT NOT NULL DEFAULT 'awaiting_payment',
  stripe_session_id TEXT UNIQUE, checkout_url TEXT, payment_intent_id TEXT, subscription_id TEXT,
  customer_name TEXT, customer_email TEXT, customer_phone TEXT, shipping_json TEXT,
  reserved INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, paid_at INTEGER,
  fulfillment_status TEXT NOT NULL DEFAULT 'unfulfilled', tracking TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS orders_created ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS orders_subscription ON orders(subscription_id);
CREATE INDEX IF NOT EXISTS orders_intent ON orders(payment_intent_id);
CREATE TABLE IF NOT EXISTS admin_sessions(token_hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS rate_limits(bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS stripe_events(id TEXT PRIMARY KEY, processed_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS inventory_audit(
  id TEXT PRIMARY KEY, stock_before INTEGER NOT NULL, stock_after INTEGER NOT NULL,
  reason TEXT NOT NULL, created_at INTEGER NOT NULL
);
