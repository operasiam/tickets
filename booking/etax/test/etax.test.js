// node booking/etax/test/etax.test.js [output dir]   Writes sample PDFs + XMLs; validate.sh then checks them against ETDA's schema and PDF/A-3U.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const dir = path.join(__dirname, '..'), out = process.argv[2];
const ctx = vm.createContext({ console, unescape, encodeURIComponent });
for (const f of ['EtaxFont.gs', 'Etax.gs']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx);
const X = ctx, date = new Date('2026-12-31T03:10:00Z');
assert.equal(X.etaxBahtText_(1800), 'หนึ่งพันแปดร้อยบาทถ้วน'); assert.equal(X.etaxBahtText_(21.5), 'ยี่สิบเอ็ดบาทห้าสิบสตางค์'); assert.equal(X.etaxBahtText_(1000001), 'หนึ่งล้านเอ็ดบาทถ้วน'); assert.equal(X.etaxBahtText_(101), 'หนึ่งร้อยเอ็ดบาทถ้วน'); assert.equal(X.etaxBahtText_(1), 'หนึ่งบาทถ้วน');
assert(X.etaxIdOk_('0135567020243')); assert(!X.etaxIdOk_('0135567020244'));
assert.equal(X.etaxBuyer_(''), null); assert(X.etaxBuyer_('บริษัท ก จำกัด').error); assert(X.etaxBuyer_('ชื่อ: ก\nเลขผู้เสียภาษี: 123\nที่อยู่: ข\nรหัสไปรษณีย์: 10110').error);
const t13 = s => { let t = 0; for (let i = 0; i < 12; i++) t += s[i] * (13 - i); return s + (11 - t % 11) % 10; };
const buyers = {
  company: 'ใบกำกับภาษีเต็มรูป\nชื่อ: บริษัท ตัวอย่างผู้ซื้อ จำกัด\nเลขผู้เสียภาษี: ' + t13('010550000001') + '\nสาขา: 00000\nที่อยู่: 99/9 อาคารตัวอย่าง ชั้น 12 ถนนสุขุมวิท แขวงคลองเตย เขตคลองเตย กรุงเทพมหานคร\nรหัสไปรษณีย์: 10110',
  person: 'ชื่อ: นายปิ่น น้ำใจดี & ลูก <ทดสอบ>\nเลขผู้เสียภาษี: ' + t13('110459900127') + '\nที่อยู่: 1 ซอยญี่ปุ่น ตำบลฐานปูที่กู้ก๊อปปี้\nรหัสไปรษณีย์: 50000',
  foreign: 'ชื่อ: Zoë Müller\nพาสปอร์ต: C01X00T47\nที่อยู่: Musterstraße 5, 1010 Vienna\nรหัสไปรษณีย์: 1010\nประเทศ: AT'
};
const ev = 'บัตรเข้าชมคอนเสิร์ต / Concert ticket: From Vienna to Bangkok (ที่นั่ง / Seat ';
const cases = {
  company: { items: [{ name: ev + '1K3, 1K4)', qty: 2, unit: 900 }], discounts: [], total: 1800 },
  person: { items: [{ name: ev + '1A1, 1A2, 1A3)', qty: 3, unit: 1500 }, { name: ev + '2C4)', qty: 1, unit: 900 }], discounts: [{ reason: 'ส่วนลด / Discount FAMILY 15%', amount: 810 }, { reason: 'Payment Gateway Discount', amount: 2.37 }], total: 4587.63, ref: { no: 'ABB-NY27-0110', date } },
  foreign: { items: [{ name: ev + '1B1)', qty: 1, unit: 1200 }], discounts: [], total: 1200 }
};
assert.throws(() => X.etaxTotals_({ items: [{ qty: 1, unit: 100 }], total: 99 }));
for (const k in cases) {
  const inv = X.etaxTotals_(Object.assign({ no: 'TIV-NY27-SAMPLE', date, order: 'NY27-SAMPLE', email: 'customer@example.com', buyer: X.etaxBuyer_(buyers[k]) }, cases[k]));
  assert(!inv.buyer.error, inv.buyer.error); assert.equal(X.etaxR2_(inv.net + inv.vat), inv.total);
  const xml = X.etaxXml_(inv), pdf = X.etaxPdf_(inv, xml, true), m = X.etaxMail_(inv, 'live');
  assert.equal(m.subject, '[31122569][INV][TIV-NY27-SAMPLE]'); assert.equal(m.cc, 'csemail@etax.teda.th'); assert(pdf.length < 3e6);
  if (out) { fs.writeFileSync(path.join(out, k + '.xml'), xml); fs.writeFileSync(path.join(out, k + '.pdf'), Buffer.from(pdf, 'latin1')); fs.writeFileSync(path.join(out, k + '.mail.txt'), JSON.stringify(m, null, 1)); }
  console.log('ok', k, pdf.length, 'bytes', inv.net, inv.vat, inv.total);
}
