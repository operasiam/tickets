# Fidelio · Opera Siam · 4 March 2027 · TCC Main Hall

Sales page: `fidelio/index.html` (built from the Vienna booking page, same booking API).

**Status: not on sale.** `API` is empty, so the page shows the seat map with a
"not on sale yet" banner and the checkout button is disabled. Prices are hidden;
open `/fidelio/?preview` to see the draft prices and try selecting seats.
The page has `noindex` and is not linked from anywhere.

## Change prices, zones, discounts
Everything is in one block at the top of the script in `index.html`:
- `ZONES`: zone name, regular price, colour
- `EARLY`: Early Bird % for all zones (0 = off: zone labels show full price; on: full price struck through + Early Bird line), rounded to 10 baht
- `EARLY_UNTIL`: Early Bird end date (after it, full price again)
- `GROUP`: discount by number of seats in one booking, e.g. `[[5,30],[4,25]]`
- `LAYOUT`: zone letter per seat (V/P/G/S/T, X = not for sale)

Once the backend is connected, live prices come from the Apps Script `getConfig`
(same as Vienna), so prices must also be set there.

## How the map works
The map opens on a zone overview: each zone is drawn as the shape of its seats (by colour,
front and rear of Level 1 separately, Level 2, Level 3). Tap a zone to zoom in and pick seats;
"Other zones" goes back.

## Seats: 1,612 for sale
Level 1 = 1,092 · Level 2 = 198 · Level 3 = 322. Not for sale: row N sides,
AA, AB, Level 2 VIP/AC right side. Seat id = level + row + seat, e.g. `1A13`, `2VIP5`, `3AJ20`.
`seats.csv` lists every seat with its zone, ready to paste into the event sheet's Seats tab.

## To open sales (later)
**Out of date since 23 Dec 2026:** this event books on the Cloudflare Worker (`cf/`), not on a copy of the Vienna script, and is already on the dashboard.
Follow `docs/events.md` and `docs/deploy.md`. The steps below are kept for history.
1. Sheet created: https://docs.google.com/spreadsheets/d/1_0WIpckN-pQesCuOxTfCfrFR0kPmraOqF13wygbV9Dw
   (Seats tab filled: id, level, row, seat, status, order, price zone). Copy the Vienna booking Apps Script
   onto it and set zone prices in the script.
2. Deploy the script and put its `/exec` URL in `const API=''` in `index.html`.
3. Add `fidelio2027` to `EVENTS` in `dash/apps-script/Dashboard.gs` (sheet id) and in `dash/index.html`
   (with this seat map), so it shows in the dashboard.
4. Add an OG image and the show time, then remove `noindex`.

## Prices from the dashboard (Dec 2026)
Admins with the **Prices** right edit prices on the dashboard page **Ticket prices** while the event is a draft.
They are saved in the event sheet, tab `ราคาบัตร / Prices` (A zone · B name · C regular · D early bird · E early bird until).
While `API` is empty this page reads them through the dashboard's public `pubPrices` call (falls back to `ZONES`).
**When the booking backend is connected, its `getConfig` and its price check at booking must read that same tab**, so
the price customers pay is the one set on the dashboard. Prices lock for good at the first paid order, or when someone
presses Published / Ads are out on the dashboard.
