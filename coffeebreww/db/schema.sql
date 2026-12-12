-- ============================================================================
-- CoffeeBreww — Neon PostgreSQL Database Schema & Seed Data
-- Created for Auriel Saturlah (NIM 241011700417)
-- ============================================================================

CREATE TABLE IF NOT EXISTS menu_items (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price > 0),
  large_addon INTEGER NOT NULL DEFAULT 6000,
  badge TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_code TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_nim TEXT NOT NULL,
  order_mode TEXT NOT NULL CHECK (order_mode IN ('Delivery', 'Dine in', 'Take away')),
  delivery_address TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  promo_code TEXT DEFAULT '',
  subtotal INTEGER NOT NULL DEFAULT 0,
  delivery_fee INTEGER NOT NULL DEFAULT 0,
  discount INTEGER NOT NULL DEFAULT 0,
  grand_total INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Preparing',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id TEXT NOT NULL,
  item_name TEXT NOT NULL,
  size TEXT NOT NULL CHECK (size IN ('Small', 'Large')),
  qty INTEGER NOT NULL CHECK (qty > 0),
  unit_price INTEGER NOT NULL CHECK (unit_price > 0)
);

CREATE TABLE IF NOT EXISTS donations (
  id SERIAL PRIMARY KEY,
  donor_name TEXT NOT NULL,
  donor_nim TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_customer_nim ON orders (customer_nim);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items (order_id);

-- Seed 15 CoffeeBreww Menu Items
INSERT INTO menu_items (id, name, category, price, large_addon, badge, image, description)
VALUES
  ('cb-cappuccino', 'Cappuccino', 'Coffee', 25000, 6000, 'Best Seller', 'assets/images/cappuccino.jpg', 'Espresso arabika Gayo berpadu susu segar kukus dan microfoam lembut bertabur bubuk kakao.'),
  ('cb-latte', 'Coffee Latte', 'Coffee', 27000, 6000, 'Signature', 'assets/images/latte.jpg', 'Racikan double espresso house blend dengan susu creamy dingin yang seimbang dan halus.'),
  ('cb-americano', 'Americano', 'Coffee', 22000, 5000, 'Classic', 'assets/images/americano.jpg', 'Ekstraksi espresso segar dengan air mineral dingin dan es kristal untuk rasa kopi yang bersih.'),
  ('cb-v60', 'V60 Pour Over', 'Coffee', 32000, 8000, 'Single Origin', 'assets/images/v60.jpg', 'Seduhan manual V60 biji Flores & Toraja dengan aroma floral, citrus cerah, dan aftertaste manis.'),
  ('cb-caramel-latte', 'Caramel Macchiato', 'Coffee', 30000, 6000, 'Sweet Brew', 'assets/images/latte.jpg', 'Lapisan susu vanila lembut, espresso panggang medium, dan saus karamel bakar rumahan.'),
  ('cb-espresso-tonic', 'Cold Brew Tonic', 'Coffee', 29000, 6000, 'Refreshing', 'assets/images/v60.jpg', 'Cold brew 16 jam dipadu sparkling tonic water menyegarkan dengan sentuhan kulit jeruk.'),
  ('cb-matcha', 'Matcha Latte', 'Non Coffee', 28000, 6000, 'Uji Matcha', 'assets/images/matcha.jpg', 'Bubuk matcha Jepang grade seremonial dikocok halus bersama susu segar dingin dan es.'),
  ('cb-hojicha', 'Roasted Hojicha', 'Non Coffee', 29000, 6000, 'Toasty', 'assets/images/cappuccino.jpg', 'Teh hijau panggang beraroma kacang hangat dengan susu oat lembut yang rendah kafein.'),
  ('cb-choco', 'Belgian Chocolate', 'Non Coffee', 26000, 6000, 'Creamy', 'assets/images/latte.jpg', 'Cokelat hitam Belgia 70% kaya rasa dipadukan susu dingin creamy tanpa rasa pahit berlebih.'),
  ('cb-katsu-sando', 'Smoked Beef Croissant', 'Food', 38000, 8000, 'Savory', 'assets/images/croissant.jpg', 'Croissant mentega renyah berisi smoked beef panggang, keju cheddar leleh, dan saus mustard madu.'),
  ('cb-truffle-toast', 'Truffle Egg Brioche', 'Food', 36000, 7000, 'Brunch', 'assets/images/croissant.jpg', 'Roti brioche panggang mentega dengan scrambled egg lembut dan sentuhan minyak truffle aromatik.'),
  ('cb-croissant', 'Butter Croissant Duo', 'Snack', 26000, 8000, 'Fresh Baked', 'assets/images/croissant.jpg', 'Croissant mentega Prancis berlapis renyah dan pain au chocolat hangat baru keluar dari oven.'),
  ('cb-almond-danish', 'Almond Chocolate Puff', 'Snack', 28000, 7000, 'Crispy', 'assets/images/croissant.jpg', 'Pastry berlapis renyah dengan isian cokelat gelap dan taburan kacang almond panggang.'),
  ('cb-affogato', 'Espresso Affogato', 'Dessert', 30000, 6000, 'Sweet Treat', 'assets/images/v60.jpg', 'Es krim vanila bean premium disiram espresso panas segar untuk perpaduan dingin dan hangat.'),
  ('cb-tiramisu', 'CoffeeBreww Tiramisu', 'Dessert', 34000, 8000, 'Chef Choice', 'assets/images/cappuccino.jpg', 'Biskuit savoiardi celup espresso dengan krim mascarpone lembut dan taburan cokelat bubuk.')
ON CONFLICT (id) DO NOTHING;
