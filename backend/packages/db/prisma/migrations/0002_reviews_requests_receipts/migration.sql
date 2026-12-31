-- Additive columns & tables for digital NGO receipts, reviews, and store requests (idempotent)
DO $$ BEGIN
  ALTER TABLE donations ADD COLUMN IF NOT EXISTS collector_signature TEXT;
  ALTER TABLE donations ADD COLUMN IF NOT EXISTS receipt_number TEXT;
EXCEPTION WHEN duplicate_column THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  author_id TEXT,
  author_name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'customer',
  target_id TEXT NOT NULL,
  area_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON reviews (created_at DESC);

CREATE TABLE IF NOT EXISTS store_requests (
  id TEXT PRIMARY KEY,
  shop_name TEXT NOT NULL,
  area_name TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  votes INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_store_requests_votes ON store_requests (votes DESC, created_at DESC);
