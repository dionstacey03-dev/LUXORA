-- LUXORA PostgreSQL foundation for Neon.
-- Better Auth owns its user/session/account/verification tables; application
-- records are kept in separate, explicitly prefixed tables.

CREATE TABLE IF NOT EXISTS luxora_user_profiles (
  user_id text PRIMARY KEY,
  display_name text NOT NULL DEFAULT 'LUXORA Guest',
  email text NOT NULL,
  preferred_language text NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en','si','ta')),
  preferred_currency text NOT NULL DEFAULT 'LKR' CHECK (preferred_currency IN ('LKR','USD','EUR','GBP')),
  dietary_preferences jsonb NOT NULL DEFAULT '[]'::jsonb,
  favorite_dish_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  recently_viewed_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS luxora_menu_items (
  id text PRIMARY KEY,
  data jsonb NOT NULL,
  available boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS luxora_promotions (
  id text PRIMARY KEY,
  code text NOT NULL UNIQUE,
  title text NOT NULL,
  description text,
  discount_percent integer NOT NULL CHECK (discount_percent BETWEEN 1 AND 70),
  min_order_lkr integer NOT NULL CHECK (min_order_lkr >= 0),
  active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS luxora_orders (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  guest_name text NOT NULL,
  dining_mode text NOT NULL CHECK (dining_mode IN ('dine_in','room_service','takeaway','table_ordering')),
  table_number text,
  room_number text,
  delivery_instructions text,
  special_instructions text,
  subtotal_lkr integer NOT NULL CHECK (subtotal_lkr >= 0),
  service_charge_lkr integer NOT NULL CHECK (service_charge_lkr >= 0),
  tax_lkr integer NOT NULL CHECK (tax_lkr >= 0),
  discount_lkr integer NOT NULL DEFAULT 0 CHECK (discount_lkr >= 0),
  total_lkr integer NOT NULL CHECK (total_lkr >= 0),
  discount_code text,
  payment_method text NOT NULL CHECK (payment_method IN ('room_charge','card_at_table','pay_at_counter')),
  status text NOT NULL DEFAULT 'received' CHECK (status IN ('received','confirmed','preparing','plating','delivering','ready','served','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS luxora_orders_user_created_idx ON luxora_orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS luxora_orders_status_created_idx ON luxora_orders(status, created_at DESC);

CREATE TABLE IF NOT EXISTS luxora_order_items (
  id bigserial PRIMARY KEY,
  order_id text NOT NULL REFERENCES luxora_orders(id) ON DELETE CASCADE,
  dish_id text NOT NULL,
  name text NOT NULL,
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 25),
  unit_price_lkr integer NOT NULL CHECK (unit_price_lkr >= 0),
  line_total_lkr integer NOT NULL CHECK (line_total_lkr >= 0),
  customization text,
  notes text
);

CREATE TABLE IF NOT EXISTS luxora_reservations (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  guest_name text NOT NULL,
  guest_email text NOT NULL,
  guest_phone text NOT NULL,
  reservation_date date NOT NULL,
  time_slot text NOT NULL,
  guests_count integer NOT NULL CHECK (guests_count BETWEEN 1 AND 20),
  seating_preference text NOT NULL,
  occasion text,
  special_requests text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','seated','completed','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS luxora_reservations_slot_idx
  ON luxora_reservations(reservation_date, time_slot, seating_preference)
  WHERE status IN ('pending','confirmed','seated');
CREATE INDEX IF NOT EXISTS luxora_reservations_user_created_idx
  ON luxora_reservations(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS luxora_feedback (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  author_name text NOT NULL,
  author_title text,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL CHECK (char_length(comment) BETWEEN 5 AND 500),
  dish_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS luxora_feedback_created_idx ON luxora_feedback(created_at DESC);

CREATE TABLE IF NOT EXISTS luxora_staff (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL,
  role text NOT NULL CHECK (role IN ('executive_chef','sous_chef','sommelier','maitre_d','concierge','manager')),
  shift text NOT NULL CHECK (shift IN ('morning','evening','late_night')),
  active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS luxora_admins (
  user_id text PRIMARY KEY,
  granted_at timestamptz NOT NULL DEFAULT now(),
  granted_by text
);
