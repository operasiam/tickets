-- Valentine Gala: WEST SIDE STORY in Concert (love2027), Nath 25 Dec 2026: name, zones, prices. Sales stay closed.
UPDATE events SET title='Valentine Gala: WEST SIDE STORY in Concert' WHERE id='love2027';
UPDATE zones SET full=2400, eb=2000, eb_until=NULL WHERE event_id='love2027' AND zone='3';
UPDATE zones SET full=1500, eb=1250, eb_until=NULL WHERE event_id='love2027' AND zone='1';
UPDATE zones SET full=900,  eb=750,  eb_until=NULL WHERE event_id='love2027' AND zone='2';
-- A = rows A-D in Banyan I (88), B = rows E-J in Banyan I (102), C = everything else (140)
UPDATE seats SET zone='3' WHERE event_id='love2027' AND id GLOB '1[ABCD][0-9]*';
UPDATE seats SET zone='1' WHERE event_id='love2027' AND id GLOB '1[EFGHJ][0-9]*';
UPDATE seats SET zone='2' WHERE event_id='love2027' AND NOT (id GLOB '1[ABCDEFGHJ][0-9]*');
SELECT zone, COUNT(*) AS seats FROM seats WHERE event_id='love2027' GROUP BY zone;
