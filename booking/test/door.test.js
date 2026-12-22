// Runs Door.gs against a small in-memory copy of the sheets, Beam and Gmail: node booking/test/door.test.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '../Door.gs'), 'utf8');

function world(opt = {}) {
  const W = { mails: [], beam: { charges: {}, fail: false }, locked: 0, alerts: 0, line: 0, props: opt.props || {}, cache: {}, can: ['seats', 'vip'], n: 0 };
  const sheet = (rows, cols) => ({
    rows, cols, getLastRow() { return rows.length; }, getMaxColumns() { return this.cols; }, insertColumnsAfter(a, n) { this.cols += n; },
    getDataRange() { return this.getRange(1, 1, rows.length, Math.max(...rows.map(r => r.length))); },
    getRange(r, c, h = 1, w = 1) {
      const get = () => Array.from({ length: h }, (_, i) => Array.from({ length: w }, (_, j) => { const v = (rows[r - 1 + i] || [])[c - 1 + j]; return v === undefined ? '' : v; }));
      const set = vals => vals.forEach((l, i) => l.forEach((v, j) => {
        assert(c + j <= this.cols, 'write outside the sheet');
        while (rows.length < r + i) rows.push([]);
        rows[r - 1 + i][c - 1 + j] = typeof v === 'string' && v[0] === "'" ? v.slice(1) : v; }));
      return { getValues: get, getValue: () => get()[0][0], setValues: set, setValue: v => set([[v]]), insertCheckboxes() {} };
    }
  });
  const S = W.S = {
    Seats: sheet([['id', 'z', 'r', 'n', 'st', 'no'], ...['1G28', '1G29', '1E13', '1J3', '1K3', '1M1'].map(i => [i, 1, i[1], +i.slice(2), 'ว่าง', '']), ['1A13', 1, 'A', 13, 'กันไว้', 'HOLD']], 6),
    Orders: sheet([Array(20).fill('h')], opt.cols || 22),
    Codes: sheet([['c', '%', 'on', 'note'], ['PERFORMER', 16.6667, true, ''], ['CAST2026', 100, true, ''], ['CK-ABC', 50, true, 'ใช้ได้ครั้งเดียว'], ['OLD', 10, false, ''], ['PAIR', 10, true, 'ขั้นต่ำ 2']], 4),
    Tickets: sheet([['t', 'no', 'seat', 'name', 'in', 'st']], 6)
  };
  const g = {
    console: { warn() {}, log() {} }, JSON, Math, Date, Number, String, Object, Array, Error, encodeURIComponent,
    CFG: { ZONES: { 1: { price: 1200 } }, ROOMS: { 1: 'Banyan I' }, MAX_SEATS: 10, ORDER_PREFIX: 'CK26-', INV_PREFIX: 'ABB-CK26-', SITE_URL: 'https://x/', APP_URL: 'https://app/exec', EVENT: 'Carols', FROM: '', FROM_NAME: 'OS' },
    SH: { seats: 'Seats', orders: 'Orders', codes: 'Codes' }, OH: Array(20).fill(''), BULK: [[8, 20], [4, 15]], REMOVED: ['1M1'],
    C: { NO: 0, T: 1, NAME: 2, EMAIL: 3, PHONE: 4, FULL: 5, SEATS: 6, BASE: 7, AMT: 8, ST: 9, EXP: 10, PAID: 11, OK: 12, INV: 13, OKT: 14, MAIL: 15, CODE: 16, DISC: 17, PAY: 18, BEAM: 19 },
    ST: { WAIT: 'รอโอน', PAID: 'แจ้งโอนแล้ว', DONE: 'ยืนยันแล้ว', EXP: 'หมดเวลา', CANCEL: 'ยกเลิก' }, SEAT: { FREE: 'ว่าง', HOLD: 'ล็อก', SOLD: 'ขายแล้ว', RES: 'กันไว้' },
    sheet_: n => S[n], codesSheet_: () => S.Codes, closedRooms_: () => [], tier_: () => 1, priceOf_: () => 1200, label_: i => 'Banyan I ' + i.slice(1),
    money_: n => String(n), esc_: x => String(x), seatStr_: x => String(x), minMsg_: n => 'min ' + n, maxMsg_: n => 'max ' + n,
    bulkPct_: n => n >= 8 ? 20 : n >= 4 ? 15 : 0,
    codeInfo_: c => { const r = S.Codes.rows.slice(1).find(x => x[0] === c && x[2] === true); return r ? { code: r[0], pct: r[1], once: /ครั้งเดียว/.test(r[3]), min: +((r[3].match(/ขั้นต่ำ\s*(\d+)/) || [])[1] || 0), max: 0 } : null; },
    orderAt_: row => { const o = S.Orders, v = o.getRange(row, 1, 1, 20).getValues()[0]; return { row, v, set: (c, x) => { o.getRange(row, c + 1).setValue(x); v[c] = x; } }; },
    findOrder_: no => { const i = S.Orders.rows.findIndex(r => r[0] === no); return i < 0 ? null : g.orderAt_(i + 1); },
    releaseSeats_: no => S.Seats.rows.forEach(r => { if (r[5] === no && r[4] === 'ล็อก') { r[4] = 'ว่าง'; r[5] = ''; } }),
    releaseExpired_: () => S.Orders.rows.slice(1).forEach(r => { if (r[9] === 'รอโอน' && r[10] < Date.now()) { r[9] = 'หมดเวลา'; g.releaseSeats_(r[0]); } }),
    ensureTokens_: (no, ids, name) => { const o = {}; ids.forEach(id => { let r = S.Tickets.rows.find(x => x[1] === no && x[2] === id); if (!r) S.Tickets.rows.push(r = ['tok' + (++W.n), no, id, name, '', 'ใช้ได้']); o[id] = r[0]; }); return o; },
    alertAdmin_: () => W.alerts++, saleAlert_: () => W.line++, sendTicket_: f => W.mails.push({ to: f.v[3], subject: 'INVOICE ' + f.v[13] }),
    beamAuth_: () => 'Basic x', beamCreate_: () => { if (W.beam.failLink) throw new Error('down'); return { id: 'LINK1', url: 'https://pay/1' }; },
    beamFetch_: (m, p, b) => {
      if (m === 'post') { assert.equal(W.locked, 0, 'Beam called while holding the lock'); if (W.beam.fail) throw new Error('Beam 403'); const id = 'ch_' + b.referenceId; W.beam.charges[id] = { status: 'PENDING', amount: b.amount }; return { chargeId: id, encodedImage: { imageBase64Encoded: 'QUJD' } }; }
      if (W.beam.down) throw new Error('timeout');
      return p.includes('payment-links') ? { status: W.beam.link || 'ACTIVE' } : W.beam.charges[p.split('/').pop()];
    },
    LockService: { getScriptLock: () => ({ waitLock() { assert.equal(W.locked, 0, 'lock taken twice'); W.locked = 1; }, releaseLock() { W.locked = 0; } }) },
    CacheService: { getScriptCache: () => ({ get: k => W.cache[k] || null, put: (k, v) => { W.cache[k] = v; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => W.props[k] || null, setProperty: (k, v) => { W.props[k] = v; } }) },
    SpreadsheetApp: { flush() {} }, GmailApp: { getAliases: () => [], sendEmail: (to, subject, plain, o) => { if (W.mailDown) throw new Error('quota'); W.mails.push({ to, subject, html: o.htmlBody, imgs: Object.keys(o.inlineImages) }); } },
    Utilities: { DigestAlgorithm: {}, computeDigest: (a, t) => t, base64EncodeWebSafe: x => x, base64Decode: x => x, newBlob: x => x, formatDate: () => '19:00' },
    UrlFetchApp: { fetch: (u) => u.includes('quickchart') ? { getBlob: () => ({ setName: x => x }) } : { getContentText: () => JSON.stringify(W.can ? { ok: true, result: { email: 'staff@x.com', can: W.can } } : { ok: false, error: 'signin' }) } },
    ContentService: { MimeType: {}, createTextOutput: t => ({ setMimeType: () => t }) }
  };
  vm.createContext(g); vm.runInContext(src, g);
  W.g = g;
  W.call = (door, a) => { const r = JSON.parse(g.doorPost_(JSON.stringify({ door, a, token: 's_1' }))); assert.equal(W.locked, 0, 'lock left on'); return r; };
  W.ok = (door, a) => { const r = W.call(door, a); assert(r.ok, r.error); return r.result; };
  W.no = (door, a, re) => { const r = W.call(door, a); assert(!r.ok, 'should fail'); assert.match(r.error, re); };
  W.seat = id => S.Seats.rows.find(r => r[0] === id).slice(4);
  return W;
}
const tests = {
  'PromptPay: held, QR mailed, confirmed once when paid'() {
    const w = world({ props: { DOOR_EMAIL: 'door@x.com' } });
    const o = w.ok('sale', { seats: ['1G28'], pay: 'qr', expect: 1200, rid: 'a' });
    assert.equal(o.st, 'wait'); assert.equal(o.img, 'QUJD'); assert.equal(o.name, 'บัตรขายหน้างาน');
    assert.deepEqual(w.seat('1G28'), ['ล็อก', 'CK26-0001']); assert.equal(w.mails[0].to, 'door@x.com'); assert.deepEqual(w.mails[0].imgs, ['qr']);
    assert.equal(w.beam.charges['ch_CK26-0001'].amount, 120000);
    assert.equal(w.ok('status', { no: o.no }).st, 'wait');
    w.beam.charges['ch_CK26-0001'].status = 'SUCCEEDED';
    const d = w.ok('status', { no: o.no }); assert.equal(d.st, 'done'); assert.equal(d.tickets.length, 1);
    w.ok('status', { no: o.no }); w.g.doorPoll_();
    assert.equal(w.S.Tickets.rows.length, 2); assert.equal(w.mails.length, 2); assert.equal(w.line, 1);
    const r = w.S.Orders.rows[1]; assert.equal(r[13], 'หน้างาน · ยังไม่ออกใบกำกับ'); assert.equal(r[21], 'door'); assert.equal(r[22], 'QR_PROMPT_PAY'); assert.equal(w.props.INV_SEQ, undefined);
  },
  'background check confirms with the dashboard closed'() {
    const w = world(); const o = w.ok('sale', { seats: ['1G28'], pay: 'qr' }); w.beam.charges['ch_' + o.no].status = 'SUCCEEDED';
    w.locked = 1; w.g.doorPoll_(); w.locked = 0; assert.equal(w.seat('1G28')[0], 'ขายแล้ว'); assert.equal(w.mails.length, 2);
  },
  'wrong amount or unpaid never confirms'() {
    const w = world(); const o = w.ok('sale', { seats: ['1G28'], pay: 'qr' }); Object.assign(w.beam.charges['ch_' + o.no], { status: 'SUCCEEDED', amount: 100 });
    assert.equal(w.ok('status', { no: o.no }).st, 'wait');
  },
  'invoice switch on'() {
    const w = world({ props: { DOOR_INVOICE: '1', INV_SEQ: '7' } }); w.ok('sale', { seats: ['1G28'], pay: 'cash', expect: 1200 });
    assert.equal(w.S.Orders.rows[1][13], 'ABB-CK26-0008'); assert.equal(w.mails[0].subject, 'INVOICE ABB-CK26-0008');
  },
  'free, card, cash are recorded at once'() {
    const w = world(); assert.equal(w.ok('sale', { seats: ['1G28'], free: true, expect: 0 }).st, 'done');
    assert.equal(w.S.Orders.rows[1][8], 0); assert.equal(w.S.Orders.rows[1][13], 'บัตรเชิญ');
    assert.equal(w.ok('sale', { seats: ['1G29'], pay: 'card' }).amt, 1200); assert.match(w.S.Orders.rows[2][22], /CARD/);
    assert.equal(w.ok('sale', { seats: ['1E13'], pay: 'cash' }).tickets[0].id, '1E13'); assert.equal(w.mails[0].to, 'staff@x.com');
  },
  'discounts: list, amount, Family, min'() {
    const w = world(); assert.deepEqual(w.ok('info', {}).codes.map(c => c.code), ['PERFORMER', 'PAIR']);
    assert.equal(w.ok('sale', { seats: ['1G28'], pay: 'cash', code: 'PERFORMER', expect: 1000 }).amt, 1000);
    w.no('sale', { seats: ['1G29'], pay: 'cash', code: 'PAIR' }, /min 2/); w.no('sale', { seats: ['1G29'], pay: 'cash', code: 'CAST2026' }, /not available/); w.no('sale', { seats: ['1G29'], pay: 'cash', code: 'CK-ABC' }, /not available/);
    assert.equal(w.ok('sale', { seats: ['1G29', '1E13', '1J3', '1K3'], pay: 'cash' }).amt, 4080);
  },
  'same click twice sells once; taken, held, off-map and changed price are refused'() {
    const w = world(); const a = w.ok('sale', { seats: ['1G28'], pay: 'qr', rid: 'z' }), b = w.ok('sale', { seats: ['1G28'], pay: 'qr', rid: 'z' });
    assert.equal(a.no, b.no); assert.equal(b.img, 'QUJD'); assert.equal(w.S.Orders.rows.length, 2);
    w.no('sale', { seats: ['1G28'], pay: 'cash' }, /no longer free/); w.no('sale', { seats: ['1A13'], pay: 'cash' }, /no longer free/); w.no('sale', { seats: ['1M1'], pay: 'cash' }, /not found/);
    w.no('sale', { seats: ['1G29'], pay: 'cash', expect: 900 }, /price is now/); assert.equal(w.seat('1G29')[0], 'ว่าง');
  },
  'cancel frees the seat; late money is confirmed if the seat is free, reported once if not'() {
    const w = world(); const o = w.ok('sale', { seats: ['1G28'], pay: 'qr' }); assert.equal(w.ok('cancel', { no: o.no }).st, 'exp'); assert.equal(w.seat('1G28')[0], 'ว่าง');
    w.ok('sale', { seats: ['1G28'], pay: 'cash' }); w.beam.charges['ch_' + o.no].status = 'SUCCEEDED'; w.g.doorPoll_(); w.g.doorPoll_();
    assert.equal(w.alerts, 1); assert.equal(w.seat('1G28')[1], 'CK26-0002'); assert.match(w.ok('status', { no: o.no }).note, /จ่ายแล้วแต่/);
    const p = w.ok('sale', { seats: ['1G29'], pay: 'qr' }); w.ok('cancel', { no: p.no }); w.beam.charges['ch_' + p.no].status = 'SUCCEEDED'; w.g.doorPoll_(); assert.equal(w.seat('1G29')[0], 'ขายแล้ว');
  },
  'cancel after the customer paid keeps the sale; no cancel when Beam is silent'() {
    const w = world(); const o = w.ok('sale', { seats: ['1G28'], pay: 'qr' }); w.beam.down = 1; w.no('cancel', { no: o.no }, /timeout/); w.beam.down = 0;
    w.beam.charges['ch_' + o.no].status = 'SUCCEEDED'; assert.equal(w.ok('cancel', { no: o.no }).st, 'done');
  },
  'Beam QR refused: payment page link; both refused: seat freed'() {
    const w = world(); w.beam.fail = 1; const o = w.ok('sale', { seats: ['1G28'], pay: 'qr' }); assert.equal(o.url, 'https://pay/1'); w.beam.link = 'PAID'; assert.equal(w.ok('status', { no: o.no }).st, 'done');
    w.beam.failLink = 1; w.no('sale', { seats: ['1G29'], pay: 'qr' }, /nothing was sold/); assert.equal(w.seat('1G29')[0], 'ว่าง');
  },
  'mail failure does not undo a sale'() {
    const w = world(); w.mailDown = 1; assert.equal(w.ok('sale', { seats: ['1G28'], pay: 'qr' }).sent, false); assert.equal(w.ok('sale', { seats: ['1G29'], pay: 'cash' }).st, 'done');
  },
  'access: signed out or without the VIP right; other posts pass through'() {
    let w = world(); w.can = null; w.no('info', {}, /signin/); w = world(); w.can = ['seats']; w.no('sale', { seats: ['1G28'], pay: 'cash' }, /readonly/);
    assert.equal(w.g.doorPost_('{"events":[]}'), null); assert.equal(w.g.doorPost_('x'), null); w.can.push('vip'); w.no('constructor', {}, /unknown/); w.no('status', { no: 'CK26-9' }, /not found/);
  }
};
for (const [n, f] of Object.entries(tests)) { f(); console.log('ok  ' + n); }
