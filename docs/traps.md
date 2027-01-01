# Known traps

Each of these has happened or nearly happened.

## Seats and tickets
- **Row E looks like a number.** Google Sheets turns `1E12` into 1,000,000,000,000. Always write seat ids as text (a leading `'`) and read them back with the helper (`seatCell_` in `Dashboard.gs`).
- **A seat can be green and still impossible to buy.** The booking script has its own list of removed seats. Once, new back-row seats showed as free but were refused for most of a day. When seats change, look at every list: page, Sheet, script, dashboard.
- **Never renumber a sold seat.** Tickets are already out. An added aisle seat gets a suffix (`J11A`); a renamed row must not reuse an old row's ids.
- **Check, then write, under the lock.** Two confirmations of one payment can arrive in the same second. Anything that confirms an order or makes a ticket must hold the lock, read again inside it, and be safe to run twice.
- **Seat numbers in `SEATS…` lists in the dashboard are per event** (`SEATS`, `SEATS_CK`, `SEATS_FD`, `SEATS_LV`, `SEATS_DK`). A loose search-and-replace once put one hall's positions into another. Change one named line and compare before and after.
- **Keep the prefix of a hold note** (`HOLD · who · guest`). The dashboard splits it to show who held the seat and for whom.
- **Don't delete Orders rows.** The next order number comes from the row number.

## Prices and dates
- A price or date appears in several places: backend, page text, `EVENTS` twice, link-preview text. Change all of them together.
- Times are Bangkok time. Write `+07:00` in every date; servers run on UTC.
- 21 March 2027 is a Sunday. An early poster says Saturday.

## Pages
- **Most buyers come from inside the Facebook, Instagram or LINE app.** The script at the top of `vienna/` and `carols/` moves them to a real browser and keeps the channel tag. Keep it first in `<head>`, and carry it into new pages.
- **Coming back from Beam:** the page remembers the unpaid order in the browser and picks it up again. Each event needs its own storage name.
- **A `//` comment swallows the rest of its line.** These files have very long lines, so put a comment on its own line, or use `/* */`.
- The seat data lines are up to 50,000 characters. Don't print the whole file. Search with a cut, and edit with an exact replacement that must match once.
- Names typed by buyers and guests go into the page through `esc()`.
- Use the real brand name and date from `docs/events.md`; don't copy text from an older event's page.

## Cloudflare
- The free database plan has a daily limit on rows read. A query that runs every minute must use an index. One that didn't used three quarters of the limit.
- `compatibility_date` can't be later than the local test tool knows. Keep it unless you have a reason.
- Dashboard reads are cached for 30 seconds, so a change can take that long to show.

## Dashboard
- `Dashboard.gs` here and the deployed one can differ. If a new button answers "unknown api", the script wasn't deployed.
- Anything new that shows money from ads is for owners only, and the check belongs in `Dashboard.gs`.
- Finished events (`record: true`) must refuse every change: call `noRecord_` in new admin actions.
