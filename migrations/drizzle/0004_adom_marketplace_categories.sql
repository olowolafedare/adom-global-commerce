INSERT INTO product_categories (slug, name, icon, sort_order, is_active)
VALUES
  ('all', 'All', 'grid', 0, true),
  ('electronics', 'Phones & Electronics', 'smartphone', 1, true),
  ('fashion', 'Fashion', 'shirt', 2, true),
  ('home', 'Home & Living', 'sofa', 3, true),
  ('food', 'Food & Meals', 'utensils', 4, true),
  ('groceries', 'Supermarket & Groceries', 'shopping-basket', 5, true),
  ('beauty', 'Beauty', 'sparkles', 6, true),
  ('vehicles', 'Vehicles', 'car', 7, true),
  ('services', 'Services', 'wrench', 8, true)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  icon = EXCLUDED.icon,
  sort_order = EXCLUDED.sort_order,
  is_active = true;
