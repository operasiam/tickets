# Ticket mailer (Apps Script) for Cloudflare events

`Mailer.gs` e-mails the QR tickets and the abbreviated tax invoice (PDF) for every paid Cloudflare order.

Setup (needs Nath's yes, once):
1. New Apps Script project "Opera Siam ticket mailer" in nath@operasiam.com, paste `Mailer.gs`.
2. Script Properties: `MAILER_KEY` (random), `FROM` = tickets@operasiam.com, `FROM_NAME`, `SELLER` (JSON: name, name_en, tax_id, branch, address from the seller's ภ.พ.20), `INV_PREFIX` (e.g. `MN27-`), optional `TEST_TO`.
3. Deploy as web app: execute as me, anyone can access. Copy the /exec URL.
4. Worker: var `MAILER_URL` = that URL, secret `MAILER_KEY` = same value.
5. Live test with `TEST_TO` set, then remove `TEST_TO`.

Test: `node --test cf/mailer/test/mailer.test.mjs`
