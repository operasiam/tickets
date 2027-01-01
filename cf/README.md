# Opera Siam tickets on Cloudflare (every event after New Year 2027)

Booking backend for **Fidelio** (Thu 4 Mar 2027) and **Infinite Worlds: The Music of John Williams** (Sun 21 Mar 2027),
Main Hall, Thailand Cultural Centre, 1,612 seats each. One Cloudflare Worker + one D1 database replaces the
per-event Google Apps Script + Sheet. NY 2027 and Carols stay on Apps Script.

**Status (1 Jan 2027): deployed on workers.dev since 23 Dec 2026, now also with the Valentine Gala (two shows). All its events are closed for sale.
No Beam keys are set, so paid orders are refused; the ticket e-mail is not live. How to deploy and check: `docs/deploy.md`.**

## What it does

The Worker speaks the same API as the Apps Script backends, so the sales pages (`/fidelio/`, `/johnwilliams/`)
and the door page (`/checkin/`) need only their API address changed:

```js
const API = 'https://operasiam-tickets.maxproduction-co-ltd.workers.dev/e/fidelio2027'; // or /e/jw2027
```

| Call | What it does |
|---|---|
| `getConfig` | zones + prices (Early Bird aware), Family discount, max seats, open/closed, test flag |
| `getSeats` | every seat with status (0 free, 1 someone paying, 2 sold, 3 not for sale) |
| `hold` | takes **all** chosen seats in one database step or none; says which seat was just taken |
| `checkCode` | discount codes (%, zones, seat cap, expiry, once-only) |
| `orderStatus` / `myTickets` | the page's 6-second payment check, asks Beam directly while the buyer waits |
| `cancelByCustomer`, `resendTo` | same as today |
| `adminSeats` / `adminSave` | staff hold/release with PIN, saves per seat and lists seats it could not take |
| `checkin` / `ticketInfo` | door scanning, each ticket admits once |

Other routes: `POST /beam/webhook` (signature checked, then confirmed with Beam), `POST /admin` (dashboard, needs
`x-admin-key`), `/mock/pay` (test events in mock mode only). A cron every minute confirms payments the webhook
missed and frees holds that ran out (2-minute grace).

Fixes over the Apps Script version: no Sheets lock queue (D1 handles 1,600-seat on-sale rushes), a hold never
half-succeeds, a once-only code is only used up by a **paid** order (Carols code-burn bug), paying twice never
makes duplicate tickets, a payment that lands after the seats went to someone else is flagged `PAID_LATE`
for a refund instead of overselling.

Seats: `scripts/seed.mjs` builds `seed.sql` from `fidelio/seats.csv` and `johnwilliams/seats.csv`.
Level 2 VIP and AC rows (36 seats) are loaded as not for sale (tag `TCC`), as Nath asked on Dec 19.

Prices: read from the dashboard "Ticket prices" page (`pubPrices`) until the first paid order, then frozen,
same rule as today. Fallback prices in the seed are drafts.

Ticket email: sent through a small Apps Script mailer (`MAILER_URL`) so the current email template,
tax-invoice PDF and Drive archive are reused. Written in pull request 76, not live; until then orders show `mail_status = pending`.

## Step counter (New Year sales page)

`/vienna/` posts anonymous step totals to `POST /c` (table `steps`): visit, stay (10 s), book, map, seat, form, hold, pay, paid,
plus loadfail, holdfail, cancel, expired. The browser remembers what it already reported, so no visitor id, IP or contact
detail is sent or stored. The dashboard page "Where buyers drop off" reads it through `/admin` (`api: funnel`).
Open the page once with `?notrack=1` to leave a browser out (`?notrack=0` undoes it).
Go live in this order: `migrations/2026-12-27-steps.sql` on D1, Worker, Dashboard.gs, then merge the pages.

## Test

```sh
cd cf && npm install && npm test         # 12 tests on a local D1 (Miniflare), incl. 200 buyers on the same seats
npm run test:steps                       # New Year page: a full purchase is counted, and works with the counter down
node test/page-e2e.mjs                   # real Fidelio page -> local Worker -> mock payment -> tickets
```

## Going live (each step needs Nath's yes)

Steps 1, 2 and 4 are done. Still open: Beam keys, the mailer, and opening each event.

1. `npx wrangler d1 create operasiam-tickets`, put the id in `wrangler.toml`
2. `npx wrangler d1 execute operasiam-tickets --remote --file schema.sql` then `--file seed.sql`
3. Secrets: `STAFF_PIN`, `ADMIN_KEY`, `MAILER_KEY`; Beam keys (`BEAM_MERCHANT`, `BEAM_KEY`, `BEAM_WEBHOOK_KEY`) typed by Nath only
4. `npx wrangler deploy` (workers.dev, test mode, mock payments) and test with the real pages on a branch preview
5. Beam playground: set `BEAM_MODE=playground`, check `BEAM_UNIT` with one link, add webhook URL in Beam Lighthouse
6. Set `sale_open`, `test=0`, `BEAM_MODE=live`; set `API` in the pages; Workers Paid ($5/month) recommended before on-sale day

## "Tell me when tickets go on sale" pages
`/fidelio/notify/` and `/johnwilliams/notify/` are written by `cf/scripts/notify-pages.mjs` (`--dates` adds full date and hall, only after the hall contract is signed).
They post to the Worker's `/n`; addresses are in the D1 table `signups`. List for a mailing: `/admin` with `{"api":"signups","event":"jw2027"}`; every mail must carry that row's link `https://<worker>/n/off?t=<token>`.
Once an event is open for sale and `test` is 0, the page sends people to the sales page, so printed QR codes stay valid.
Going live, in order: run `migrations/2026-12-30-signups.sql` on D1, deploy the Worker, merge to main.

## Performer tickets (`/performers/`)
Public form without sign-in: one free ticket per performer of the New Year Concert. It posts to the Worker's `/g`; names are in the D1 table
`performer_tickets` and never hold or take a seat. Seats and QR tickets are given out later by staff (about 8 January). The limit and open/closed are in `performer_lists`, set from the dashboard page "Performer tickets".
Going live, in order: run `migrations/2027-01-01-performer-tickets.sql` on D1, deploy the Worker, Dashboard.gs new version, merge to main.
