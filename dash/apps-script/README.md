# Dashboard backend (Apps Script)

Standalone project, separate from the booking projects. It reads the event sheet
and, for admins only, holds/releases seats and records VIP & comp seats in the
`VIP & บัตรเชิญ` tab. Every admin action is logged in `AdminLog`.
It never calls Beam, never sends e-mail, never touches customer holds or payments.

Setup (as nath@operasiam.com):
1. New Apps Script project "Opera Siam Dashboard", paste `Dashboard.gs`.
2. Project Settings → Script Properties: `CLIENT_ID`, `ADMINS`, `VIEWERS` (comma-separated e-mails).
3. Run `setupTabs` once and allow access.
4. Deploy → New deployment → Web app · Execute as **Me** · Who has access **Anyone**.
5. Put the `/exec` URL and the client ID at the top of `dash/index.html`.

Add an event: add it to `EVENTS` here and in `dash/index.html` (with its seat map).
