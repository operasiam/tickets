-- Opera Siam ticketing on Cloudflare D1 (March 2027 shows and later)
-- Seat status: 0 free · 1 held while paying · 2 sold · 3 kept by staff (กันไว้)

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,              -- 'fidelio2027', 'jw2027'
  prefix TEXT NOT NULL,             -- order number prefix, e.g. 'FD27'
  title TEXT NOT NULL,
  when_text TEXT NOT NULL,          -- shown on tickets
  venue TEXT NOT NULL,
  site_url TEXT NOT NULL,           -- sales page (Beam returns here)
  sale_open TEXT,                   -- ISO time sales open (NULL = closed)
  sale_close TEXT,                  -- ISO time sales close
  max_seats INTEGER NOT NULL DEFAULT 10,
  hold_min INTEGER NOT NULL DEFAULT 15,
  bulk TEXT NOT NULL DEFAULT '[]',  -- JSON [[min seats, % off], ...] biggest first
  price_src TEXT,                   -- dashboard event key for pubPrices, e.g. 'fidelio2027'
  price_lock INTEGER NOT NULL DEFAULT 0,  -- 1 = prices frozen (first paid order)
  test INTEGER NOT NULL DEFAULT 1   -- 1 = test event (banner on page, mock payments allowed)
);

CREATE TABLE IF NOT EXISTS zones (
  event_id TEXT NOT NULL,
  zone TEXT NOT NULL,               -- 'V','P','G','S','T'
  name TEXT NOT NULL,
  full INTEGER NOT NULL,            -- regular price THB incl. VAT
  eb INTEGER,                       -- Early Bird price, NULL = none
  eb_until TEXT,                    -- ISO time Early Bird ends
  PRIMARY KEY (event_id, zone)
);

CREATE TABLE IF NOT EXISTS seats (
  event_id TEXT NOT NULL,
  id TEXT NOT NULL,                 -- '1A13' (level + row + number), same ids as seats.csv
  zone TEXT NOT NULL,
  status INTEGER NOT NULL DEFAULT 0,
  order_no TEXT,
  hold_exp INTEGER,                 -- ms epoch while status = 1
  tag TEXT,                         -- staff note for status 3
  PRIMARY KEY (event_id, id)
);
CREATE INDEX IF NOT EXISTS seats_order ON seats(order_no);
-- the every-minute sweep looks for running-out holds (status 1); without this it read every seat row each minute
CREATE INDEX IF NOT EXISTS seats_hold ON seats(status, hold_exp);

CREATE TABLE IF NOT EXISTS orders (
  no TEXT PRIMARY KEY,              -- 'FD27-0001'
  event_id TEXT NOT NULL,
  created INTEGER NOT NULL,         -- ms epoch
  exp INTEGER NOT NULL,             -- hold expiry ms epoch
  status TEXT NOT NULL,             -- WAIT, DONE, EXPIRED, CANCELLED, PAID_LATE (paid after seats went)
  seats TEXT NOT NULL,              -- JSON array of seat ids
  name TEXT, email TEXT, phone TEXT,
  base INTEGER NOT NULL, disc INTEGER NOT NULL, amt INTEGER NOT NULL,
  code TEXT, method TEXT, src TEXT, pdpa INTEGER, news INTEGER,
  beam_id TEXT, beam_url TEXT, paid_at INTEGER, pay_ref TEXT,
  mail_status TEXT, note TEXT
);
CREATE INDEX IF NOT EXISTS orders_event ON orders(event_id, status);
CREATE INDEX IF NOT EXISTS orders_beam ON orders(beam_id);
CREATE INDEX IF NOT EXISTS orders_wait ON orders(status, exp);

CREATE TABLE IF NOT EXISTS tickets (
  token TEXT PRIMARY KEY,           -- 24 hex chars, inside the QR
  event_id TEXT NOT NULL,
  order_no TEXT NOT NULL,
  seat TEXT NOT NULL,
  name TEXT,
  status TEXT NOT NULL DEFAULT 'ok',  -- ok, void
  checked_at INTEGER, checked_by TEXT
);
CREATE INDEX IF NOT EXISTS tickets_order ON tickets(order_no);
-- one valid ticket per seat per order: a second confirmation of the same payment can't make duplicates
CREATE UNIQUE INDEX IF NOT EXISTS tickets_one ON tickets(order_no, seat) WHERE status='ok';

CREATE TABLE IF NOT EXISTS codes (
  event_id TEXT NOT NULL,
  code TEXT NOT NULL,
  pct INTEGER NOT NULL,             -- % off
  active INTEGER NOT NULL DEFAULT 1,
  once INTEGER NOT NULL DEFAULT 0,  -- 1 = one paid order only
  max_seats INTEGER,                -- NULL = no cap
  zones TEXT,                       -- JSON list of zones it applies to, NULL = all
  expires INTEGER,                  -- ms epoch, NULL = until event
  note TEXT,
  PRIMARY KEY (event_id, code)
);

CREATE TABLE IF NOT EXISTS counters (name TEXT PRIMARY KEY, n INTEGER NOT NULL);

CREATE TABLE IF NOT EXISTS log (
  at INTEGER NOT NULL, event_id TEXT, who TEXT, what TEXT, detail TEXT
);

-- visitor + booking-step counter for the sales pages: totals only, nothing about a person
CREATE TABLE IF NOT EXISTS steps (
  event_id TEXT NOT NULL, day TEXT NOT NULL,   -- Bangkok day, 2026-12-27
  src TEXT NOT NULL, dev TEXT NOT NULL,        -- ?src= tag ('' = direct) · m phone, d computer, a inside an app
  step TEXT NOT NULL,
  views INTEGER NOT NULL,                      -- every time
  people INTEGER NOT NULL,                     -- browsers, first time that day
  new_people INTEGER NOT NULL,                 -- browsers, first time ever
  PRIMARY KEY (event_id, day, src, dev, step)
) WITHOUT ROWID;

-- "tell me when tickets go on sale" list (/fidelio/notify/, /johnwilliams/notify/): one row per email and event
CREATE TABLE IF NOT EXISTS signups (
  email TEXT NOT NULL,              -- lower case
  event_id TEXT NOT NULL,
  news INTEGER NOT NULL DEFAULT 0,  -- 1 = also ticked news of other concerts
  src TEXT NOT NULL,                -- ?src= tag of the first visit that signed up ('' = direct)
  created INTEGER NOT NULL,         -- ms epoch
  token TEXT NOT NULL,              -- unsubscribe link /n/off?t=
  off_at INTEGER,                   -- unsubscribed (ms epoch); never mail while set
  PRIMARY KEY (email, event_id)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS signups_token ON signups(token);

-- one free ticket per performer (/performers/): names only, never touches seats. Staff see it on the dashboard page "Performer tickets"
CREATE TABLE IF NOT EXISTS performer_lists (
  event_id TEXT PRIMARY KEY,
  open INTEGER NOT NULL DEFAULT 1,  -- 0 = staff closed the form
  cap INTEGER NOT NULL              -- the form closes by itself at this many names
);
CREATE TABLE IF NOT EXISTS performer_tickets (
  id INTEGER PRIMARY KEY,
  event_id TEXT NOT NULL,
  key TEXT NOT NULL,                -- name + email, lower case: pressing Send twice stays one row
  name TEXT NOT NULL,
  part TEXT NOT NULL,               -- instrument or group
  guest TEXT NOT NULL,              -- who will use the ticket ('' = not said yet)
  phone TEXT NOT NULL,
  email TEXT NOT NULL,              -- the QR ticket is sent here later
  created INTEGER NOT NULL,         -- ms epoch
  off_at INTEGER,                   -- removed by staff
  UNIQUE (event_id, key)
);
INSERT OR IGNORE INTO performer_lists (event_id, open, cap) VALUES ('nyc2027', 1, 50);
