-- Valentine Gala (both shows): Early Bird ends Sunday 31 January 2027, 23:59 Bangkok time (Nath, 1 Jan 2027).
-- From 1 Feb the Worker charges the regular price. Love Zone sofas have no Early Bird (eb = full), so the date changes nothing there.
UPDATE zones SET eb_until='2027-01-31T23:59:59.999+07:00' WHERE event_id IN ('love2027','love2027sat');
