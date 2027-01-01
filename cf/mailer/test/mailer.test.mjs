// node --test cf/mailer/test/mailer.test.mjs  (runs Mailer.gs with stand-ins for the Apps Script services)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import vm from 'node:vm';

const SRC = readFileSync(new URL('../Mailer.gs', import.meta.url), 'utf8');

function load(props) {
  const sent = [], files = [], store = { ...props };
  const P = { getProperty: k => (k in store ? store[k] : null), setProperty: (k, v) => { store[k] = String(v); } };
  const blob = (data, type, name) => ({ data, type, name, getAs: t => blob(data, t, name), setName(n) { this.name = n; return this; }, getName() { return this.name; } });
  const ctx = {
    PropertiesService: { getScriptProperties: () => P },
    ContentService: { createTextOutput: s => ({ s, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
    UrlFetchApp: { fetch: u => ({ getBlob: () => blob('png:' + u, 'image/png', 'qr') }) },
    Utilities: { newBlob: (d, t, n) => blob(d, t, n) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    DriveApp: {
      getFolderById: () => ({ getFilesByName: n => ({ hasNext: () => files.some(f => f.name === n) }), createFile: f => files.push(f) }),
      createFolder: () => ({ getId: () => 'F1', getFilesByName: n => ({ hasNext: () => files.some(f => f.name === n) }), createFile: f => files.push(f) }),
    },
    GmailApp: { getAliases: () => ['tickets@operasiam.com'], sendEmail: (to, subj, body, opt) => sent.push({ to, subj, body, opt }) },
  };
  vm.createContext(ctx); vm.runInContext(SRC, ctx);
  const post = b => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(b) } }).s);
  return { post, sent, files, store, ctx };
}

const SELLER = JSON.stringify({ name: 'บริษัท มิวสิคนาว จำกัด', name_en: 'MUSICNOW COMPANY LIMITED', tax_id: '0105556153131', branch: 'สำนักงานใหญ่', address: '48 ซอยสุขุมวิท 33 (แดงอุดม) แขวงคลองตันเหนือ เขตวัฒนา กรุงเทพมหานคร 10110' });
const BODY = {
  key: 'k1', type: 'tickets', event: { id: 'love2027sat', title: 'Valentine Gala: WEST SIDE STORY in Concert', when: 'Saturday 13 February 2027 · 7:00 PM', venue: 'Banyan Ballroom' },
  order: { no: 'LV13-0001', name: 'Test Buyer', email: 'buyer@example.com', phone: '0800000000', base: 4000, disc: 0, amt: 4000, code: null, paid_at: '2027-01-07T05:00:00Z' },
  tickets: [{ seat: 'G1-5', label: 'Gold · Row 1 · Seat 5', qr: 'https://tickets.maxproduction.co.th/t/?k=aaa' }, { seat: 'G1-6', label: 'Gold · Row 1 · Seat 6', qr: 'https://tickets.maxproduction.co.th/t/?k=bbb' }],
};

test('refuses a wrong key', () => {
  const m = load({ MAILER_KEY: 'k1', SELLER });
  assert.deepEqual(m.post({ ...BODY, key: 'x' }), { ok: false, error: 'forbidden' });
  assert.equal(m.sent.length, 0);
});

test('refuses without seller details', () => {
  const m = load({ MAILER_KEY: 'k1' });
  assert.equal(m.post(BODY).error, 'SELLER not set');
});

test('sends one mail with a QR per seat and the invoice; same order keeps its number', () => {
  const m = load({ MAILER_KEY: 'k1', SELLER, FROM: 'tickets@operasiam.com', INV_PREFIX: 'MN27-' });
  const r = m.post(BODY);
  assert.deepEqual(r, { ok: true, inv: 'MN27-00001' });
  assert.equal(m.sent.length, 1);
  const s = m.sent[0];
  assert.equal(s.to, 'buyer@example.com');
  assert.equal(s.opt.from, 'tickets@operasiam.com');
  assert.equal(Object.keys(s.opt.inlineImages).length, 2);
  assert.match(s.opt.htmlBody, /Gold · Row 1 · Seat 6/);
  assert.equal(s.opt.attachments[0].type, 'application/pdf');
  assert.match(s.opt.attachments[0].data, /ใบกำกับภาษีอย่างย่อ/);
  assert.match(s.opt.attachments[0].data, /3,738\.32/); // 4,000 incl. VAT -> 3,738.32 + 261.68
  assert.match(s.opt.attachments[0].data, /261\.68/);
  assert.equal(m.files.length, 1);
  assert.equal(m.post(BODY).inv, 'MN27-00001'); // resend
  assert.equal(m.files.length, 1);
  assert.equal(m.post({ ...BODY, order: { ...BODY.order, no: 'LV13-0002' } }).inv, 'MN27-00002');
  mkdirSync('/tmp/mailer-preview', { recursive: true });
  writeFileSync('/tmp/mailer-preview/email.html', s.opt.htmlBody.replace(/cid:q\d/g, 'https://quickchart.io/qr?size=300&text=sample'));
  writeFileSync('/tmp/mailer-preview/invoice.html', s.opt.attachments[0].data);
});

test('TEST_TO sends every mail to the tester', () => {
  const m = load({ MAILER_KEY: 'k1', SELLER, TEST_TO: 'me@example.com' });
  m.post(BODY);
  assert.equal(m.sent[0].to, 'me@example.com');
  assert.match(m.sent[0].subj, /^\[TEST\]/);
});

test('rejects odd input', () => {
  const m = load({ MAILER_KEY: 'k1', SELLER });
  assert.equal(m.post({ ...BODY, order: { ...BODY.order, email: 'x' } }).error, 'email');
  assert.equal(m.post({ ...BODY, tickets: [{ seat: 'A1', qr: 'javascript:1' }] }).error, 'ticket link');
});
