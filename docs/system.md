# How the system fits together

Checked against the code on 1 January 2027.

```
buyer ── sales page (GitHub Pages)
            ├─ New Year, Carols ── Apps Script web app ── Google Sheet
            └─ every other event ── Cloudflare Worker ─── D1 database
                                          │
                     both ── Beam Checkout (card, PromptPay, wallets)
                                          │
                     ticket e-mail, one QR per seat ── /scan/ at the door

staff ── /dash/ ── Dashboard.gs (Apps Script) ── the Sheets, and the Worker's /admin
```

## Folders
| Folder | What it is |
|---|---|
| `vienna/` | New Year Concert sales page, the model for all new ones |
| `carols/` | Carols and Kings, finished, sales closed |
| `love/` | Valentine Gala, two shows on one page |
| `fidelio/`, `johnwilliams/` | March events; `notify/` inside each is the "tell me when tickets go on sale" page |
| `performers/` | sign-up form for a performer's free ticket (New Year) |
| `scan/` | door check-in with a phone or iPad camera (current) |
| `checkin/` | older door page for handheld scanners |
| `dash/` | staff dashboard; `apps-script/Dashboard.gs` is its backend |
| `booking/` | add-on files for the Apps Script booking projects: door sales, performer tickets |
| `cf/` | Worker, database schema, migrations, tests |
| `og/`, `email/` | pictures for link previews, dashboard cards and e-mails |

## The booking API
Both backends answer the same calls, so a page only needs its API address:
`GET <api>?api=<function>&a=<JSON list of arguments>` gives `{"ok":true,"result":…}` or `{"ok":false,"error":"…"}`.

| Call | Does |
|---|---|
| `getConfig` | zones and prices now, Early Bird on or off, group discount, most seats per order, test, closed |
| `getSeats` | list of `[seat id, status]` |
| `hold` | takes the seats, makes the order and the Beam payment link |
| `checkCode` | looks up a discount code |
| `orderStatus` | asked every 6 seconds while the buyer pays |
| `myTickets`, `resendTo`, `cancelByCustomer` | after or instead of payment |
| `checkin`, `ticketInfo` | door; `checkin` needs the staff PIN and marks the ticket used, `ticketInfo` only looks |
| `adminSeats`, `adminSave` | staff mode on the sales page, needs the PIN |

Seat status: **0** free, **1** someone is paying, **2** sold, **3** kept by staff.

The price a buyer pays is always worked out by the backend. A price in a page file is only for display before the backend answers.

## Apps Script events (New Year, Carols)
One Apps Script project and one Google Sheet per event. `Code.gs` lives only in Apps Script; `Door.gs` and `Performer.gs` are kept here in `booking/`.

Sheet tabs the code relies on:
- **Seats**: A id · B room · C row · D number · E status · F order number or staff note
- **Orders**: A number · B time · C name · G seats · H full price · I paid · J status · M confirmed · P mail status · Q code · R discount · S method · T Beam link · V source
- **Tickets**: A token · B order · C seat · D name · E check-in time · F status
- **Codes**, **VIP & บัตรเชิญ** (guests), **AdminLog**, **ราคาบัตร / Prices**

Words in the cells are part of the program. Never translate or retype them:
`ว่าง` free · `ล็อก` being paid · `ขายแล้ว` sold · `กันไว้` held · `ยืนยันแล้ว` confirmed · `ยกเลิก` cancelled · `ใช้ได้` valid ticket.
A QR works only while its Tickets row says `ใช้ได้`.

Every minute a timer confirms payments and frees holds that ran out.
Guest orders are numbered `NY27-VIP-001`; performer tickets `PERF-<number>`. Both are in Tickets, not in Orders.

## Cloudflare events
One Worker (`cf/src/index.js`) and one D1 database (`cf/schema.sql`) for all events. An event is a row in `events`; each show day is its own event.
- Booking: `/e/<event id>`. Others: `/beam/webhook`, `/admin` (dashboard only, key needed), `/c` (step counter), `/n` (notify list), `/g` (performer form).
- `hold` takes all the chosen seats or none.
- An event sells only when `sale_open` is set and has passed. `test = 1` shows the test banner.
- Prices come from the dashboard's **Ticket prices** page until the first paid order, then they are frozen.
- A payment that arrives after the seats went to someone else becomes `PAID_LATE`, for a refund. It never oversells.
- The Worker also serves its own copies of `/love/`, `/fidelio/` and `/johnwilliams/`, built in when it is deployed.

**Not ready for real paid sales on 1 Jan 2027:** no Beam keys are set, and the ticket e-mail (pull request 76) is not live.
Complimentary test orders with a 100% code do work.

## Dashboard
`dash/index.html` is the whole front end; it calls `Dashboard.gs` with the signed-in person's session.
- Sign-in is Google. Three levels: owner, admin, viewer. Rights are given per person on **Team & permissions**:
  `seats`, `vip`, `contacts`, `export`, `audit`, `prices`, `promo`, `refunds`, `page`. Only owners change rights.
- The backend checks the right again on every call. Hiding a button is not protection.
- Events are listed twice and both lists must match: `EVENTS` in `dash/index.html` and in `Dashboard.gs`.
- `CLOSED` lists events with sales closed. `record: true` marks a finished event that is read only.
- To see it without signing in, define `window.__MOCK = (fn, args) => data` before the page loads; `dash/test/assign.test.js` does this.
- Orders has four frames: bought through Beam, guest paying at the door, guest free, performers.

## Counting visitors
The New Year page counts steps (visit, map, seat, form, pay, paid) as anonymous totals. No visitor id, address or contact is sent.
Open the page once with `?notrack=1` to leave your own browser out. Use it when you test.
