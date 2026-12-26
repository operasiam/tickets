-- visitor + booking-step counter (27 Dec 2026): totals only, nothing about a person
CREATE TABLE IF NOT EXISTS steps (
  event_id TEXT NOT NULL, day TEXT NOT NULL,   -- Bangkok day, 2026-12-27
  src TEXT NOT NULL, dev TEXT NOT NULL,        -- ?src= tag ('' = direct) · m phone, d computer, a inside an app
  step TEXT NOT NULL,
  views INTEGER NOT NULL,                      -- every time
  people INTEGER NOT NULL,                     -- browsers, first time that day
  new_people INTEGER NOT NULL,                 -- browsers, first time ever
  PRIMARY KEY (event_id, day, src, dev, step)
) WITHOUT ROWID;
