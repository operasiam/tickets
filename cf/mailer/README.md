# Ticket mailer (Apps Script) for Cloudflare events

`Mailer.gs` e-mails the QR tickets and the abbreviated tax invoice (PDF) for every paid Cloudflare order.

Setup (needs Nath's yes, once):
1. New Apps Script project "Opera Siam ticket mailer" in nath@operasiam.com, paste `Mailer.gs`.
2. Script Properties: `MAILER_KEY` (random), `FROM` = tickets@operasiam.com, `FROM_NAME`, `SELLER` (JSON from the seller's ภ.พ.20; Valentine = MusicNow: {"name":"บริษัท มิวสิคนาว จำกัด","name_en":"MUSICNOW COMPANY LIMITED","tax_id":"0105556153131","branch":"สำนักงานใหญ่","address":"48 ซอยสุขุมวิท 33 (แดงอุดม) แขวงคลองตันเหนือ เขตวัฒนา กรุงเทพมหานคร 10110"}), `INV_PREFIX` (e.g. `MN27-`), optional `TEST_TO`.
3. Deploy as web app: execute as me, anyone can access. Copy the /exec URL.
4. Worker: var `MAILER_URL` = that URL, secret `MAILER_KEY` = same value.
5. Live test with `TEST_TO` set, then remove `TEST_TO`.

Test: `node --test cf/mailer/test/mailer.test.mjs`
