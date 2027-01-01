# Dashboard backend (Apps Script)

Standalone project, separate from the booking projects. It reads the event sheet
and, for admins only, holds/releases seats and records VIP & comp seats in the
`VIP & บัตรเชิญ` tab. Every admin action is logged in `AdminLog`.
It never calls Beam, never sends e-mail, never touches customer holds or payments.

Held seats wait on the Overview page, one per row. Edit (`assign`) gives one or more seats of a hold to a named guest: a row in
`VIP & บัตรเชิญ`, which the Orders page shows as an order. The seat stays `กันไว้` in the Seats tab the whole time.
Its QR tickets (one per seat, order = the VIP id) are made at once in the Tickets tab, or by the Worker's `guestTickets` for Cloudflare events.
Releasing a seat kills its QR. Nothing is e-mailed: staff open the picture from the Orders page.
Test: `node dash/test/assign.test.js`
(`QRJS=path/to/qrcode.min.js` also draws the ticket)

Setup (as nath@operasiam.com):
1. New Apps Script project "Opera Siam Dashboard", paste `Dashboard.gs`.
2. Project Settings → Script Properties: `CLIENT_ID`, `ADMINS`, `VIEWERS` (comma-separated e-mails).
3. Run `setupTabs` once and allow access.
4. Deploy → New deployment → Web app · Execute as **Me** · Who has access **Anyone**.
5. Put the `/exec` URL and the client ID at the top of `dash/index.html`.

Add an event: add it to `EVENTS` here and in `dash/index.html` (with its seat map).

## Extra chairs (New Year Concert)

The 48 places (`2X1`…`2X48`) are fixed in `XCH` in `dash/index.html`; `extra` in `EVENTS.nyc2027` must be the same number.
A place is hidden until staff add it (`addChairs`, right "Hold seats"). Adding writes a held row at the bottom of the Seats tab; removing the chair
deletes that row. It is never free, so never sold online. Performer tickets use the same places, from the back.
Deploy order: new Dashboard.gs version first, then the page.
