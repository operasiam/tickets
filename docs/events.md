# The events

Status on 1 January 2027. Check `getConfig` or the dashboard before you rely on a status.

| Event | Id | Date | Page | Booking | Status |
|---|---|---|---|---|---|
| From Vienna to Bangkok (New Year) | `nyc2027` | Sat 9 Jan 2027, 19:00 | `/vienna/` | Apps Script | on sale |
| Valentine Gala: West Side Story in Concert | `love2027sat`, `love2027` | Sat 13 and Sun 14 Feb 2027, 19:00 | `/love/` | Cloudflare | not on sale |
| Fidelio | `fidelio2027` | Thu 4 Mar 2027, 19:00 | `/fidelio/` | Cloudflare | not on sale |
| Infinite Worlds: The Music of John Williams | `jw2027` | **Sun** 21 Mar 2027, 18:00 | `/johnwilliams/` | Cloudflare | not on sale |
| Carols and Kings | `carols2026` | 22 Dec 2026 | `/carols/` | Apps Script | finished, closed |
| Daiku | `daiku2026` | 21 Nov 2026 | none | sold on Ticketmelon | record on the dashboard, read only |

New Year, Valentine and Carols: Banyan Tree Bangkok, 10th floor. March events: Main Hall, Thailand Cultural Centre.
Only Nath opens an event for sale.

## New Year (`nyc2027`)
- 330 seats. Seat id = room + row + number: `1A4` is Banyan I, row A, seat 4; `2C24` is Banyan II.
- Zone A 1,500, B 1,200, C 900. Early Bird ended 25 Dec 2026.
- The zone keys in the code are not in order: **3 = A, 1 = B, 2 = C**.
- Family discount for the whole order: 15% from 4 seats, 20% from 8.
- Zone C has two parts: the back of the main room, and the right wing in Banyan II, which opens as "front" and "rear" on the page.
- Row X (`2X1` and so on) is for extra chairs. They are not on the sales page and never sold online.
- The booking settings (dates, prices, closing) are in `Code.gs`, which is not here.

## Valentine Gala (`love2027sat` = 13 Feb, `love2027` = 14 Feb)
- One page; the buyer picks the day first. Each day has its own 224 seats and its own event on the dashboard.
- Love Zone: 12 sofas, 24 seats, 7,000 a sofa (3,500 a seat in the code). Gold 80, Rose 60, Pearl 60.
- Regular / Early Bird: Gold 2,500 / 2,000 · Rose 1,500 / 1,250 · Pearl 1,200 / 1,000. Love Zone has no Early Bird.
- Seat id = zone + row + `-` + seat: `G1-5` is "Gold · Row 1 · Seat 5".
- Sofas are sold only as a pair. The page and the Worker both refuse half a sofa. Keep both checks.
- The group discount leaves the Love Zone out.
- Banyan I only. White page with soft pinkish red, fonts Great Vibes and Bebas Neue, no bar drawn on the map.

## March (`fidelio2027`, `jw2027`)
- Same hall, 1,612 seats, same ids: level + row + number (`1A13`, `2VIP5`, `3AJ20`). `seats.csv` in each folder is the seat list.
- The level 2 VIP and AC rows, 36 seats, are kept by the hall and not for sale.
- Prices are still drafts, edited on the dashboard. `/fidelio/?preview` and `/johnwilliams/?preview` show them.
- `const API=''` in these pages is on purpose: the page then shows "not on sale yet". The Worker fills it in on its own copies.

## Adding a new event
It goes on Cloudflare, even a small one.
1. Agree seat map, zones and prices with Nath. Nath supplies the hall's seat plan; don't invent one.
2. Seats, zones and the event row as SQL in `cf/migrations/`, sales closed (`sale_open` empty), with its own order prefix.
3. Sales page copied from the newest zone-first page, with its own name for everything it stores in the browser.
4. `EVENTS` in `dash/index.html` **and** in `Dashboard.gs`, with the same zones and a guest-order prefix.
5. `EVENTS` in `scan/index.html`, so the door can read its tickets.
6. A name for each new link tag in `SRCN`.
7. Draft pull request with preview pictures and the go-live order.
