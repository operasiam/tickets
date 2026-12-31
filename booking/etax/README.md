# Full tax invoice, e-Tax Invoice by Time Stamp

A customer who ticks "full tax invoice" on the sales page gets, besides the ticket mail, a separate mail
from tickets@operasiam.com with one PDF/A-3U (ETDA-invoice.xml inside), CC csemail@etax.teda.th.
ETDA stamps it and mails the stamped copy. Everyone else keeps the abbreviated invoice, unchanged.

Files: `Etax.gs` (code), `EtaxFont.gs` (generated: Sarabun, SIL Open Font License 1.1). Add both to the booking project.

## Hooks in Code.gs (NYC2027)
1. `confirmRow_`, in `if (Number(f.v[C.AMT]) > 0) {`: put `const full = etaxNoFor_(f.v); if (full) f.set(C.INV, full); else {` before `const p = …` and close the brace after the `f.set(C.INV, CFG.INV_PREFIX…)` line.
2. `confirmRow_`, right after `sendTicket_(orderAt_(row));`: `etaxAfterConfirm_(row);`
3. `sendTicket_`, `inv:`: `(amt <= 0 && …) || etaxIsFull_(v[C.INV]) ? null : {…}` so the ticket mail carries no abbreviated invoice;
   same test around the `invoicePdf_`/`archiveInvoice_` line, and in `plain` say "ใบกำกับภาษีเต็มรูปส่งแยกอีกหนึ่งอีเมล / Your full tax invoice comes in a separate email".
4. `getConfig`: return `etax: etaxOn_()`. The sales page shows the fields only when this is true.

## Switch (Script Property `ETAX_MODE`)
- empty: off, everything as before (also the page fields)
- `uat`: CC goes to ETDA's test system (register with ETDA first)
- `live`: real

Before `live`: tickets@operasiam.com registered with the Revenue Department, ETDA's go-ahead mail received, one test mail accepted.

`ETAX_SEQ` = last number used (TIV-NY27-0001…). `ETAX_FOLDER` = Drive folder for copies (made on first use).
Each invoice has a row in the `eTax` tab, written before the mail goes, so nothing is ever sent twice.
A failed mail is NOT resent by itself: check the Sent folder first. Rows starting "ต้องแก้" need a person.

Asked for after the sale: fill Orders column F in the sales-page format, set the order number in `etaxIssueLater`, Run.
That invoice cancels the abbreviated one and says so.

## Tests
    node booking/etax/test/etax.test.js out/
    node booking/etax/test/backend.test.js
    python3 booking/etax/tools/validate.py out/ <e-tax-invoice-receipt-v2.1> <verapdf greenfield-apps jar>

`validate.py` checks the XML against ETDA's schema and rules (gitlab.com/etdath-teda-schema, ขมธอ.3-2569 v2.1) and the PDF against PDF/A-3U.
Only ETDA's own system can confirm that a real mail is accepted.
