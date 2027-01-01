-- run once on D1 before deploying the Worker that has /g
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
