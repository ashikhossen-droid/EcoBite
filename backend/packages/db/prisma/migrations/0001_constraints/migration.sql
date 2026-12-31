-- CHECK constraints for EcoBite invariants (idempotent)
DO $$ BEGIN
  ALTER TABLE items ADD CONSTRAINT chk_items_qty_non_negative CHECK (qty >= 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE items ADD CONSTRAINT chk_items_min_price_positive CHECK (min_price > 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE items ADD CONSTRAINT chk_items_min_lte_base CHECK (min_price <= base_price);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE items ADD CONSTRAINT chk_items_safe_gte_closes CHECK (safe_until >= closes_at);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Partial unique index: at most one open donation (pending or accepted) per item
CREATE UNIQUE INDEX IF NOT EXISTS uniq_open_donation_per_item
  ON donations (item_id)
  WHERE status IN ('pending', 'accepted');

-- Partial unique index: pickup code hash unique among a shop's active reservations
CREATE UNIQUE INDEX IF NOT EXISTS uniq_active_pickup_code_per_shop
  ON reservations (shop_id, code_hash)
  WHERE status = 'reserved';
