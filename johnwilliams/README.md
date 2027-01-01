# Infinite Worlds: The Music of John Williams · Siam Sinfonietta · Sun 21 March 2027, 6:00 PM · TCC Main Hall

Sales page: `johnwilliams/index.html`, built from `fidelio/index.html` (same hall, same seat map code, same booking API).
Black / starfield theme with yellow text so it is never confused with Fidelio (light gold).

**Status: not on sale.** `API` is empty: the page shows the seat map with a "not on sale yet" banner and the
checkout button is disabled. Prices are hidden; open `/johnwilliams/?preview` to see the draft prices. `noindex`.

## Zones and prices
Zones follow Nath's black John Williams TCC price map (concert of 21 March 2026), seat for seat:

| Zone | Seats | Where | Price |
|---|---|---|---|
| Super VIP | 45 | L1 centre N–P | 4,900 |
| Premium | 75 | L1 centre A–B and K–M | 2,900 |
| Gold | 397 | L1 side blocks A–D, centre C–J, rear inner sides O–R, centre Q–S; L2 VIP/AC left + AD–AF centre | 1,900 |
| Silver | 305 | L1 side blocks E–M, rear inner sides S–T, centre T | 1,500 |
| Standard | 790 | L1 outer sides and U–Z, L2 sides, all of L3 | 900 |

Prices chosen by Nath on 19 Dec 2026 (rounded from the team's 4,999/2,999/1,999/1,599/999); gross 2,415,000 if all 1,612 sell at full price. Last year's map was 3,000/2,000/1,500/1,200/800. Change them in the one block at the
top of the script (`ZONES`, `EARLY`, `EARLY_UNTIL`, `GROUP`, `LAYOUT`), and in `dash/index.html` (`jw2027.zones`).

## Files
- `seats.csv`: 1,612 seats with zones (same seat ids as Fidelio: level + row + seat, e.g. `1A13`, `2VIP5`).
- `../og/johnwilliams.jpg` share image (1200×630), `../og/johnwilliams-poster.jpg` dashboard card,
  `../og/johnwilliams-stars.jpg` header background. Taken from the Ticketmelon poster with the Ticketmelon logo cut off.
  The poster says "Saturday"; 21 March 2027 is a **Sunday** (the page says Sunday).

## Booking sheet
https://docs.google.com/spreadsheets/d/1pZTGaItxxtV0FFym3Nn6DvQ2sAQBUCz0q1Us2zVwuc8
(copy of the Fidelio sheet; Seats tab zones set to the John Williams map).

## To open sales (needs Nath)
**Out of date since 23 Dec 2026:** this event books on the Cloudflare Worker (`cf/`), not on a copy of the Vienna script, and is already on the dashboard.
Follow `docs/events.md` and `docs/deploy.md`. The steps below are kept for history.
1. Copy the Vienna booking Apps Script onto the sheet, set zone prices, deploy, put the `/exec` URL in `const API=''`.
2. Paste `dash/apps-script/Dashboard.gs` into the "Opera Siam Dashboard" Apps Script and deploy a new version
   (adds `jw2027`), so the dashboard can read the sheet.
3. Remove `noindex` when ready.

## Prices from the dashboard (Dec 2026)
Admins with the **Prices** right edit prices on the dashboard page **Ticket prices** while the event is a draft.
They are saved in the event sheet, tab `ราคาบัตร / Prices` (A zone · B name · C regular · D early bird · E early bird until).
While `API` is empty this page reads them through the dashboard's public `pubPrices` call (falls back to `ZONES`).
**When the booking backend is connected, its `getConfig` and its price check at booking must read that same tab**, so
the price customers pay is the one set on the dashboard. Prices lock for good at the first paid order, or when someone
presses Published / Ads are out on the dashboard.
