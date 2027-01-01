# Door sales in the booking projects (Apps Script)

`Door.gs` is added as its own file to each booking project ("ระบบจองบัตร Carols 2026", "ระบบจองบัตร NYC2027").
The rest of the booking code (Code.gs) lives only in Apps Script.

Then add the event's web-app URL to `DOORAPI` in `dash/index.html`: the Door sales box only shows for events listed there.

Hooks in Code.gs:
1. `doPost`, right after `const raw = …`: `const door = doorPost_(raw); if (door) return door;`
2. `beamPoll`, after the `beamRows_(…)` line inside the `try`: `try { doorPoll_(); } catch (x) {}`
3. `SRCN_`: add `door: 'At the door'` (name in the LINE sales alert)
4. Carols only, `logAssign_`: cash and card terminal sales are named as such in the guest list instead of "จ่ายผ่าน Beam"

Time triggers run the saved code at once; the web app needs a new deployment version.

Script Properties (optional): `DOOR_EMAIL` = where this event's QR codes and tickets go (empty = whoever is signed in),
`DOOR_INVOICE` = `1` to issue the abbreviated tax invoice at the sale.

Test: `node booking/test/door.test.js`

Closing an event's sales: `const SALES_CLOSED = true;` in Code.gs (checked first in `hold`, returned as `ended` by `getConfig`, and checked in `doorSale_`),
then deploy a new version. Orders already waiting for payment can still be paid. Also set `ENDED` in the sales page and add the event to `CLOSED` in `dash/index.html`.

# Performer tickets (NYC2027 only)

`Performer.gs` is its own file in "ระบบจองบัตร NYC2027". It makes and e-mails the free performer tickets for the dashboard page
"Performer tickets". It does not need `Door.gs`. Hook in Code.gs `doPost`, right after `const raw = …`:
`const perf = perfPost_(raw); if (perf) return perf;`

The ticket is a normal Tickets row, order `PERF-<id on the list>`; column G = when the e-mail went out. Extra chairs are row X (`2X1`), not in the Seats tab.

LINE alert: each new name on /performers/ makes the Worker post `{perf:'new'}` here; `perfNew_` then sends the numbers (no names) to everyone who gets the sales alerts (`LINE_TO`).

Test: `node booking/test/performer.test.js`
