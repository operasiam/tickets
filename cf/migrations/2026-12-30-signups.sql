-- run once on D1 before deploying the Worker that has /n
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
