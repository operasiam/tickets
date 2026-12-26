-- D1 rows-read fix (25 Dec 2026): the every-minute sweep scanned all ~3,550 seat rows (~5.1M rows/day, over the free 5M)
CREATE INDEX IF NOT EXISTS seats_hold ON seats(status, hold_exp);
CREATE INDEX IF NOT EXISTS orders_wait ON orders(status, exp);
