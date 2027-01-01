// Performer tickets end to end in memory: the dashboard page (browser) → Dashboard.gs → Performer.gs → sheets and Gmail.
// node booking/test/performer.test.js   ·   SHOTS=dir also saves screenshots
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.join(__dirname, '../..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function world(people = 3) {
  const W = { mails: [], locked: 0, can: ['seats', 'vip', 'contacts'], cache: {}, n: 0, audit: [] };
  const sheet = rows => ({
    rows, getLastRow: () => rows.length, getLastColumn: () => Math.max(...rows.map(r => r.length)),
    getDataRange() { return this.getRange(1, 1, rows.length, this.getLastColumn()); },
    getRange(r, c, h = 1, w = 1) {
      const get = () => Array.from({ length: h }, (_, i) => Array.from({ length: w }, (_, j) => { const v = (rows[r - 1 + i] || [])[c - 1 + j]; return v === undefined ? '' : v; }));
      const set = vals => vals.forEach((l, i) => l.forEach((v, j) => { rows[r - 1 + i][c - 1 + j] = v; }));
      return { getValues: get, getValue: () => get()[0][0], setValues: set, setValue: v => set([[v]]) };
    }
  });
  const S = W.S = {
    Seats: sheet([['id', 'z', 'r', 'n', 'st', 'no'], ...['1A3', '2C24', '2C25', '2D27'].map(i => [i, 1, i[1], +i.slice(2), 'ว่าง', '']), ['1A6', 1, 'A', 6, 'กันไว้', 'HOLD · x'], ['1A7', 1, 'A', 7, 'ขายแล้ว', 'NY27-0001']]),
    Tickets: sheet([['t', 'no', 'seat', 'name', 'in', 'st']]),
    'VIP & บัตรเชิญ': sheet([['x']]), AdminLog: sheet([['x']])
  };
  W.people = Array.from({ length: people }, (_, i) => ({ id: i + 1, t: '2027-01-01T05:00:00Z', name: 'Performer ' + (i + 1), part: 'Violin', guest: i ? '' : '=Mum', phone: '0810000001', email: `p${i + 1}@example.com`, off: false }));
  const lock = { getScriptLock: () => ({ waitLock() { assert.equal(W.locked, 0, 'lock taken twice'); W.locked = 1; }, releaseLock() { W.locked = 0; } }) };
  const base = { console, JSON, Math, Date, Number, String, Object, Array, Error, RegExp, encodeURIComponent, LockService: lock,
    ContentService: { MimeType: {}, createTextOutput: t => ({ setMimeType: () => t }) },
    Utilities: { DigestAlgorithm: {}, computeDigest: (a, t) => t, base64EncodeWebSafe: x => x, formatDate: () => '19:00' },
    CacheService: { getScriptCache: () => ({ get: k => W.cache[k] || null, put: (k, v) => { W.cache[k] = v; }, remove: k => { delete W.cache[k]; } }) } };
  const b = W.b = { ...base,
    CFG: { ROOMS: { 1: 'Banyan I', 2: 'Banyan II' }, APP_URL: 'https://app/exec', EVENT: 'From Vienna to Bangkok', FROM: 'tickets@x', FROM_NAME: 'OS' },
    SH: { seats: 'Seats' }, SEAT: { FREE: 'ว่าง' }, sheet_: n => S[n], tixSheet_: () => S.Tickets, seatStr_: x => String(x), label_: i => i, esc_: x => String(x).replace(/</g, '&lt;'),
    ticketEmailHtml_: d => `${d.name}|ขอบคุณที่ซื้อบัตร กรุณา<br>Thank you for your purchase. Please|${d.tickets[0].room} ${d.tickets[0].row} ${d.tickets[0].seat}`,
    findTicket_: tk => { const i = S.Tickets.rows.findIndex(r => r[0] === tk); return { row: i + 1, r: S.Tickets.rows[i] }; },
    ensureTokens_: (no, ids, name) => { const o = {}; ids.forEach(id => { let r = S.Tickets.rows.find(x => x[1] === no && x[2] === id && x[5] === 'ใช้ได้'); if (!r) S.Tickets.rows.push(r = ['tok' + (++W.n), no, id, name, '', 'ใช้ได้']); o[id] = r[0]; }); return o; },
    SpreadsheetApp: { flush() {} }, GmailApp: { getAliases: () => ['tickets@x'], sendEmail: (to, subject, plain, o) => { assert.equal(W.locked, 0, 'mail while holding the lock'); if (W.down === to) throw new Error('quota'); W.mails.push({ to, subject, plain, html: o.htmlBody, from: o.from }); } },
    UrlFetchApp: { fetch: u => u.includes('quickchart') ? { getBlob: () => ({ setName: x => x }) } : { getContentText: () => W.can ? JSON.stringify({ ok: true, result: { email: 'staff@x.com', can: W.can } }) : '{"ok":false,"error":"signin"}' } } };
  vm.createContext(b); vm.runInContext(read('booking/Performer.gs'), b);
  const d = W.d = { ...base, SpreadsheetApp: { openById: () => ({ getSheetByName: n => S[n] }), flush() {} },
    UrlFetchApp: { fetch: (u, o) => ({ getContentText: () => b.perfPost_(o.payload) || 'ok' }) } };
  vm.createContext(d); vm.runInContext(read('dash/apps-script/Dashboard.gs'), d);
  d.cf_ = (ev, api, p) => { if (p && p.set && p.set.id) W.people.find(x => x.id === p.set.id).off = p.set.off; return { open: true, cap: 50, rows: W.people.map(x => ({ ...x })) }; };
  d.audit_ = (...a) => W.audit.push(a); d.logRow_ = () => {}; d.vipSheet_ = d.logSheet_ = () => S.AdminLog;
  d.auth_ = () => ({ email: 'staff@x.com', role: 'admin', tier: 'owner', can: W.can });
  W.api = (api, ...a) => { const r = JSON.parse(d.doPost({ postData: { contents: JSON.stringify({ token: 's_1', api, a: ['nyc2027', ...a] }) } })); assert.equal(W.locked, 0, 'lock left on'); if (!r.ok) throw new Error(r.error); return r.result; };
  W.send = (list, again) => W.api('performerSend', { list: list.map(([id, seat]) => ({ id, seat })), again });
  W.seat = id => S.Seats.rows.find(r => r[0] === id).slice(4);
  return W;
}

const tests = {
  'LINE alert: everyone already there once, then one per new name, kept when LINE is down, no names'() {
    const w = world(), b = w.b, props = { LINE_OWNER: 'U1' }, sent = []; let made = [10, 20], down = '';
    b.PropertiesService = { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) };
    b.linePush_ = (t, to) => { assert.equal(w.locked, 0); if (!down) sent.push([to, t]); return down; };
    b.UrlFetchApp = { fetch: u => { const s = +u.split('since=')[1], f = made.filter(x => x > s); return { getContentText: () => JSON.stringify({ ok: true, n: made.length, cap: 50, fresh: f.length, last: Math.max(0, ...f) }) }; } };
    const ping = () => assert.equal(b.perfPost_('{"perf":"new"}'), '{"ok":true}');
    ping(); ping(); assert.equal(sent.length, 1);
    assert.deepEqual(sent[0], ['U1', '🎵 From Vienna to Bangkok\n2 new performer ticket requests\n\nOn the list: 2 of 50\n\nSee who: https://tickets.maxproduction.co.th/dash/#/nyc2027/performers']);
    made.push(30); down = 'LINE 429'; ping(); down = ''; made.push(40); ping();
    assert.equal(sent.length, 2); assert.match(sent[1][1], /2 new performer ticket requests\n\nOn the list: 4/);
    ping(); assert.equal(sent.length, 2);
  },
  'a map seat and an extra chair: held, ticket row, e-mail, shown on the list'() {
    const w = world(), v = w.send([[1, '2C24'], [2, '2X1']]);
    assert.deepEqual(v.done.map(x => [x.ok, x.token]), [[true, undefined], [true, undefined]], 'ticket codes never leave the booking project');
    assert.deepEqual(w.seat('2C24'), ['กันไว้', 'PERF-1']);
    assert.deepEqual(w.S.Tickets.rows[1].slice(0, 6), ['tok1', 'PERF-1', '2C24', "'=Mum", '', 'ใช้ได้']);
    assert.equal(v.rows[1].tix.seat, '2X1'); assert.ok(v.rows[1].tix.mailed); assert.equal(v.rows[2].tix, undefined);
    assert.deepEqual(w.mails.map(m => m.to), ['p1@example.com', 'p2@example.com']); assert.equal(w.mails[0].from, 'tickets@x');
    assert.match(w.mails[0].html, /^Performer 1\|/); assert.doesNotMatch(w.mails[0].html, /purchase|ซื้อบัตร/); assert.match(w.mails[0].plain, /\?t=tok1$/);
  },
  'sending again: same QR, never a second ticket, even with another seat'() {
    const w = world(); w.send([[1, '2C24']]); w.send([[1, '2C25']]);
    assert.equal(w.mails.length, 1); assert.deepEqual(w.seat('2C25'), ['ว่าง', '']);
    w.send([[1, '']], true);
    assert.equal(w.mails.length, 2); assert.equal(w.mails[1].plain, w.mails[0].plain); assert.equal(w.S.Tickets.rows.length, 2);
  },
  'sold, held, unknown and twice-given seats are refused; the others still go'() {
    const w = world(5), v = w.send([[1, '1A7'], [2, '1A6'], [3, '9Z9'], [4, '2X1'], [5, '2X1']]);
    assert.deepEqual(v.done.map(x => x.ok), [false, false, false, true, false]); assert.equal(w.mails.length, 1);
    assert.deepEqual(w.seat('1A7'), ['ขายแล้ว', 'NY27-0001']); assert.deepEqual(w.seat('1A6'), ['กันไว้', 'HOLD · x']);
  },
  'e-mail down: ticket kept, sent on the next try'() {
    const w = world(); w.down = 'p1@example.com'; const v = w.send([[1, '2C24'], [2, '2C25']]);
    assert.match(v.done[0].error, /not sent: quota/); assert.equal(v.rows[0].tix.mailed, ''); assert.equal(v.done[1].ok, true);
    w.down = ''; assert.equal(w.send([[1, '2C24']]).done[0].ok, true); assert.equal(w.S.Tickets.rows.length, 3);
  },
  'cancel frees the seat and kills the QR; not after check-in; a person with a ticket stays on the list'() {
    const w = world(); w.send([[1, '2C24'], [2, '2X1']]);
    assert.throws(() => w.api('performerSet', { id: 1, off: true }), /Cancel the ticket first/);
    assert.throws(() => w.api('release', { seats: ['2C24'] }), /performer ticket/); assert.equal(w.seat('2C24')[1], 'PERF-1');
    assert.equal(w.api('performerCancel', { id: 1 }).rows[0].tix, undefined);
    assert.deepEqual(w.seat('2C24'), ['ว่าง', '']); assert.equal(w.S.Tickets.rows[1][5], 'ยกเลิก');
    assert.equal(w.send([[1, '2C25']]).rows[0].tix.seat, '2C25');
    w.S.Tickets.rows[2][4] = new Date(); assert.throws(() => w.api('performerCancel', { id: 2 }), /checked in/);
  },
  'rights, other events, other posts, sample'() {
    const w = world(); w.can = ['seats']; assert.throws(() => w.send([[1, '2C24']]), /readonly/); assert.throws(() => w.api('performerTest', {}), /readonly/);
    assert.match(w.b.perfPost_('{"perf":"send","token":"x","a":{"list":[{"id":1,"seat":"2C24"}]}}'), /readonly/);
    w.can = ['vip']; assert.throws(() => w.d.performerSend_(w.d.auth_(), w.d.ev_('carols2026'), { list: [] }, 's'), /cannot be sent/);
    assert.equal(w.b.perfPost_('{"events":[],"destination":"x"}'), null); assert.equal(w.b.perfPost_('not json'), null);
    assert.equal(w.send([[1, '2C24']]).rows[0].email, undefined);
    w.api('performerTest', {}); assert.equal(w.mails[1].to, 'staff@x.com'); assert.match(w.mails[1].subject, /^\[TEST\]/); assert.equal(w.S.Tickets.rows.length, 2);
  },
  async 'the dashboard page'() {
    let pw; try { pw = require('playwright'); } catch { return console.log('   (no browser, skipped)'); }
    const w = world(7), S = process.env.SHOTS, br = await pw.chromium.launch(), errs = [];
    try {
      const p = await br.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
      p.on('pageerror', e => errs.push(String(e)));
      const SITE = 'https://tickets.maxproduction.co.th';
      await p.route('**/*', r => { const u = new URL(r.request().url()); if (u.origin !== SITE) return S ? r.continue() : r.abort(); const f = ROOT + u.pathname + (u.pathname.endsWith('/') ? 'index.html' : ''); return fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404 }); });
      const ids = eval(read('dash/index.html').match(/^const SEATS=(\[\[.*?\]\]);/m)[1]).map(s => s[0] + s[1] + s[2]);
      w.S.Seats.rows.splice(1, 9, ...ids.map((id, i) => [id, 1, id[1], +id.slice(2), i % 3 ? 'ขายแล้ว' : 'ว่าง', '']));
      await p.exposeFunction('gs', (fn, a) => fn === 'me' ? w.d.auth_() : fn === 'data' ? { ...w.d.auth_(), now: new Date().toISOString(), earlyEnd: null, seats: w.d.seatRows_({ getSheetByName: n => w.S[n] }), orders: [], vip: [], log: [], tix: { valid: 0, inn: 0, last: '', scans: [] }, other: null }
        : /^performer/.test(fn) ? w.api(fn, ...a.slice(1)) : null);
      await p.addInitScript(() => { window.__MOCK = (fn, a) => window.gs(fn, a); });
      const shot = async n => { if (S) { await p.evaluate(() => { document.fonts.ready; document.activeElement.blur(); scrollTo(0, 0); }); await p.screenshot({ path: `${S}/${n}.png`, fullPage: true }); } };
      await p.goto(SITE + '/dash/#/nyc2027/performers'); await p.waitForSelector('#pfask');
      assert.ok(await p.isDisabled('#pfask'));
      await p.fill('[data-ps="1"]', 'c99'); await p.press('[data-ps="1"]', 'Enter'); await p.waitForSelector('text=No such seat'); assert.ok(await p.isDisabled('#pfask'));
      const free = ids.filter((_, i) => i % 3 === 0 && ids[i][0] === '2')[0]; // typed the way staff say it
      await p.fill('[data-ps="1"]', 'ii ' + free.slice(1).toLowerCase()); await p.press('[data-ps="1"]', 'Enter');
      await p.waitForTimeout(50); assert.equal(await p.evaluate(() => document.activeElement.dataset.ps), '2', 'Enter goes to the next person');
      await p.selectOption('#pfsrc', 'z'); await p.click('#pffill'); await p.waitForSelector('text=Send 7 tickets by e-mail'); await shot('1_plan');
      assert.equal(w.mails.length, 0); await p.click('#pfask'); assert.equal(w.mails.length, 0); await shot('2_confirm');
      w.down = 'p6@example.com'; await p.click('#pfyes'); await p.waitForSelector('text=6 tickets sent · 1 not sent');
      assert.equal(w.mails.length, 6); assert.equal(w.S.Tickets.rows[1][2], free);
      w.down = ''; await p.click('#pfask'); await p.click('#pfyes'); await p.waitForSelector('text=1 ticket sent'); assert.equal(w.mails.length, 7); await shot('3_sent');
      await p.click('[data-pc="3"]'); await p.click('[data-px="3"]'); await p.waitForSelector('text=Ticket cancelled');
      await p.selectOption('#pfsrc', 'x2'); await p.click('#pffill'); assert.equal(await p.inputValue('[data-ps="3"]'), 'II X1');
      await p.click('#pfask'); await p.click('#pfyes'); await p.waitForSelector('text=1 ticket sent'); assert.equal(w.S.Tickets.rows.at(-1)[2], '2X1');
      await p.setViewportSize({ width: 390, height: 844 }); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'fits a phone');
      assert.deepEqual(errs, []);
    } finally { await br.close(); }
  }
};
(async () => { for (const [n, f] of Object.entries(tests)) { await f(); console.log('ok  ' + n); } })().catch(e => { console.error(e); process.exit(1); });
