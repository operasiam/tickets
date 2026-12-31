// node booking/etax/test/backend.test.js   Runs the Apps Script part against stand-ins for Google's services.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const dir = path.join(__dirname, '..'), props = {}, mails = [], log = [], files = [];
const range = (r, c) => ({ setNumberFormat() {}, setValue(v) { log[r - 1][c - 1] = v; }, setValues(v) { log[r - 1] = v[0].slice(); } });
const sheet = { appendRow: r => log.push(r), setFrozenRows() {}, getRange: (r, c) => typeof r === 'string' ? { setNumberFormat() {} } : range(r, c), getDataRange: () => ({ getValues: () => log }), getLastRow: () => log.length };
let made = false, orders, failMail = false;
const C = { NO: 0, T: 1, NAME: 2, EMAIL: 3, PHONE: 4, FULL: 5, SEATS: 6, BASE: 7, AMT: 8, ST: 9, EXP: 10, PAID: 11, OK: 12, INV: 13, OKT: 14, MAIL: 15, CODE: 16, DISC: 17, PAY: 18, BEAM: 19 };
const ctx = vm.createContext({
  console: { log() {} }, unescape, encodeURIComponent, C, CFG: { EVENT: 'From Vienna to Bangkok' }, SH: { orders: 'o' }, ST: { DONE: 'ยืนยันแล้ว' },
  seatStr_: String, tier_: id => id[0] === '2' ? 3 : 1, priceOf_: z => z === 3 ? 900 : 1500, label_: id => id, sheet_: () => ({ getDataRange: () => ({ getValues: () => orders }) }),
  orderAt_: r => ({ v: orders[r - 1], set: (c, v) => { orders[r - 1][c] = v; } }),
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
  SpreadsheetApp: { flush() {}, getActive: () => ({ getSheetByName: () => made ? sheet : null, insertSheet: () => { made = true; return sheet; } }) },
  GmailApp: { getAliases: () => ['tickets@operasiam.com'], sendEmail: (to, subj, body, o) => { if (failMail) throw new Error('quota'); mails.push({ to, subj, body, o }); } },
  Session: { getEffectiveUser: () => ({ getEmail: () => 'x@example.com' }) }, Utilities: { newBlob: (b, t, n) => { assert(b.every(x => x >= -128 && x <= 127)); return { b, t, n }; } },
  DriveApp: { createFolder: () => ({ getId: () => 'F' }), getFolderById: () => ({ createFile: b => { files.push(b.n); return { getUrl: () => 'u' }; } }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }
});
props.ETAX_FOLDER = 'F';
for (const f of ['EtaxFont.gs', 'Etax.gs']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx);
const full = 'ใบกำกับภาษีเต็มรูป\nชื่อ: บริษัท ก จำกัด\nเลขผู้เสียภาษี: 0135567020243\nสาขา: 00000\nที่อยู่: 1 ถนนหนึ่ง\nรหัสไปรษณีย์: 10110\nประเทศ: TH';
const T = new Date('2026-12-31T04:00:00Z'), row = (o) => { const v = Array(20).fill(''); Object.assign(v, { [C.NO]: 'NY27-0200', [C.T]: T, [C.EMAIL]: 'a@b.co', [C.FULL]: full, [C.SEATS]: '1A1 2C3', [C.BASE]: 2400, [C.AMT]: 2160, [C.DISC]: 240, [C.CODE]: 'X10', [C.ST]: 'ยืนยันแล้ว', [C.OKT]: T }, o || {}); return v; };
orders = [[], row()];
// off: nothing happens, abbreviated invoice as today
assert.equal(ctx.etaxNoFor_(orders[1]), ''); ctx.etaxAfterConfirm_(2); assert.equal(mails.length + log.length, 0);
props.ETAX_MODE = 'live';
assert.equal(ctx.etaxNoFor_(row({ [C.FULL]: '' })), ''); assert.equal(ctx.etaxNoFor_(row({ [C.FULL]: 'บริษัท ก' })), ''); assert.equal(props.ETAX_SEQ, undefined);
orders[1][C.INV] = ctx.etaxNoFor_(orders[1]); assert.equal(orders[1][C.INV], 'TIV-NY27-0001');
ctx.etaxAfterConfirm_(2); assert.equal(mails.length, 1);
const m = mails[0]; assert.equal(m.to, 'a@b.co'); assert.equal(m.o.cc, 'csemail@etax.teda.th'); assert.equal(m.o.from, 'tickets@operasiam.com'); assert.equal(m.subj, '[31122569][INV][TIV-NY27-0001]'); assert.equal(m.o.attachments.length, 1);
assert.match(log[1][7], /ส่งแล้ว/); assert.equal(files.length, 1);
ctx.etaxAfterConfirm_(2); assert.equal(mails.length, 1, 'never sent twice'); assert.match(log[2][7], /เคยส่ง/);
// bad details: the sale goes on, the problem is listed
orders[1] = row({ [C.FULL]: 'บริษัท ก', [C.INV]: 'ABB-NY27-0200' }); ctx.etaxAfterConfirm_(2); assert.equal(mails.length, 1); assert.match(log[3][7], /ต้องแก้/);
// mail failure is caught, marked, not retried
orders[1] = row({ [C.INV]: 'TIV-NY27-0002' }); failMail = true; ctx.etaxAfterConfirm_(2); assert.match(log[4][7], /ส่งไม่สำเร็จ/); failMail = false; ctx.etaxAfterConfirm_(2); assert.equal(mails.length, 1);
// asked later: replaces the abbreviated invoice; test system address in uat mode
props.ETAX_MODE = 'uat'; props.ETAX_SEQ = '2'; orders[1] = row({ [C.INV]: 'ABB-NY27-0110' });
vm.runInContext("var _s = etaxIssueLater.toString().replace(\"var want = ''\", \"var want = 'NY27-0200'\"); (0, eval)('(' + _s + ')')()", ctx);
assert.equal(orders[1][C.INV], 'TIV-NY27-0003'); assert.equal(mails[1].o.cc, 'csemail@uat.etax.teda.th'); assert.equal(log[log.length - 1][9], 'ABB-NY27-0110');
console.log('backend ok');
