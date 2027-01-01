// Held seat → guest, end to end in memory: the dashboard page (browser) → Dashboard.gs → sheets.
// node dash/test/assign.test.js   ·   SHOTS=dir also saves screenshots
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.join(__dirname, '../..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const RES = 'กันไว้', DOOR = 'จ่ายหน้างาน', FREE = 'บัตรเชิญ (ฟรี)', VIP = 'VIP & บัตรเชิญ';

function world() {
  const W = { locked: 0, can: ['seats', 'vip', 'contacts', 'audit'], cf: [] };
  // like Sheets: a leading ' means text, and a bare 1E12 becomes a number
  const cell = v => typeof v !== 'string' ? v : v[0] === "'" ? v.slice(1) : /^\d+E\d+$/i.test(v) ? Number(v) : v;
  const sheet = rows => ({ rows, getLastRow: () => rows.length, getLastColumn: () => Math.max(...rows.map(r => r.length)), appendRow: r => rows.push(r.map(cell)), deleteRow: r => rows.splice(r - 1, 1),
    getRange(r, c, h = 1, w = 1) {
      const get = () => Array.from({ length: h }, (_, i) => Array.from({ length: w }, (_, j) => (rows[r - 1 + i] || [])[c - 1 + j] ?? ''));
      const set = vals => vals.forEach((l, i) => l.forEach((v, j) => { (rows[r - 1 + i] = rows[r - 1 + i] || [])[c - 1 + j] = cell(v); }));
      return { getValues: get, getValue: () => get()[0][0], setValues: set, setValue: v => set([[v]]) };
    } });
  const S = W.S = { Seats: sheet([['id', 'z', 'r', 'n', 'st', 'no']]), Orders: sheet([['no']]), Tickets: sheet([['t', 'no', 'seat', 'name', 'in', 'st']]), [VIP]: sheet([['id']]), AdminLog: sheet([['x']]) };
  const ids = eval(read('dash/index.html').match(/^const SEATS=(\[\[.*?\]\]);/m)[1]).map(s => s[0] + s[1] + s[2]);
  const held = { '1A6': 'HOLD · ผู้บริหาร', '1A7': 'HOLD · ผู้บริหาร', '1A8': 'HOLD · ผู้บริหาร', '1A9': 'HOLD · ผู้บริหาร', '1E12': 'HOLD · somtow · Sample Guest', '1E13': 'HOLD · somtow · Sample Guest', '2C29': 'PERF-4' };
  ids.forEach((id, i) => S.Seats.rows.push([id, 1, id[1], +id.slice(2), held[id] ? RES : i % 3 ? 'ว่าง' : 'ขายแล้ว', held[id] || '']));
  S.Orders.rows.push(['NY27-0001', new Date('2026-12-20T05:00:00Z'), 'Online Buyer', 'a@example.com', '', '', '1B1 1B2', 2400, 2400, 'ยืนยันแล้ว', '', '', true]);
  const d = W.d = { console: { ...console, warn() {} }, LockService: { getScriptLock: () => ({ waitLock() { assert.equal(W.locked, 0); W.locked = 1; }, releaseLock() { W.locked = 0; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => k.startsWith('SHEET_') ? 'x' : null }) }, Utilities: { getUuid: () => require('crypto').randomUUID() }, ContentService: { MimeType: {}, createTextOutput: t => ({ setMimeType: () => t }) },
    SpreadsheetApp: { openById: () => ({ getSheetByName: n => S[n] }), flush() {} } };
  vm.createContext(d); vm.runInContext(read('dash/apps-script/Dashboard.gs'), d);
  d.audit_ = () => {}; d.cf_ = (ev, api, b) => { if (api === 'guestTickets') { if (!b.make) return []; return b.make.map(s => ({ seat: s, qr: 'https://t/?t=' + s })); } assert.equal(api, 'seats'); return { seats: W.cf }; };
  d.auth_ = () => ({ email: 'watsiri@x.com', role: 'admin', tier: 'admin', can: W.can });
  W.api = (api, ev, p) => { const r = JSON.parse(d.doPost({ postData: { contents: JSON.stringify({ token: 's', api, a: [ev, p] }) } })); assert.equal(W.locked, 0); if (!r.ok) throw new Error(r.error); return r.result; };
  W.give = (seats, x = {}, ev = 'nyc2027') => W.api('assign', ev, { seats, guest: 'Khun A', st: DOOR, price: 1500, ...x });
  W.seat = id => S.Seats.rows.find(r => r[0] === id).slice(4);
  W.vip = () => W.api('data', 'nyc2027').vip;
  return W;
}

const tests = {
  'one seat of four: still held, now the guest\'s; the other three stay in the hold'() {
    const w = world(); assert.deepEqual(w.give(['1A6']), { id: 'NY27-VIP-001', seats: ['1A6'], tickets: 1, tixError: '' });
    assert.deepEqual(w.seat('1A6'), [RES, 'NY27-VIP-001']); assert.deepEqual(w.seat('1A7'), [RES, 'HOLD · ผู้บริหาร']);
    const v = w.vip()[0]; assert.deepEqual([v.guest, v.st, v.total, v.by, ...v.seats], ['Khun A', DOOR, 1500, 'watsiri@x.com', '1A6']);
    assert.match(w.S.AdminLog.rows.at(-1)[4], /was: HOLD · ผู้บริหาร/);
  },
  'two seats, one guest, one order; a row-E seat alone is not read as a number, also after an edit'() {
    const w = world(); w.give(['1E12', '1E13'], { st: FREE, price: 999 }); assert.equal(w.vip()[0].total, 0); assert.equal(w.vip()[0].seats.length, 2);
    w.api('release', 'nyc2027', { seats: ['1E13'] }); assert.deepEqual(w.vip()[0].seats, ['1E12']);
    w.api('vipUpdate', 'nyc2027', { id: 'NY27-VIP-001', st: 'จ่ายแล้ว', price: 1200 }); assert.deepEqual([...w.vip()[0].seats, w.vip()[0].total], ['1E12', 1200]);
  },
  'QR tickets: made at once, one per seat, the same when opened again, renamed, dead once the seat is released'() {
    const w = world(), T = w.S.Tickets.rows, open = () => w.api('guestTickets', 'nyc2027', { id: 'NY27-VIP-001' });
    assert.equal(w.give(['1E12', '1E13']).tickets, 2); assert.deepEqual(T.slice(1).map(r => r.slice(1)), [['NY27-VIP-001', '1E12', 'Khun A', '', 'ใช้ได้'], ['NY27-VIP-001', '1E13', 'Khun A', '', 'ใช้ได้']]);
    const a = open(); assert.deepEqual(a, open()); assert.match(a[0].qr, /\/exec\?t=[a-f][0-9a-f]{23}$/); assert.notEqual(a[0].qr, a[1].qr); assert.equal(T.length, 3);
    w.api('vipUpdate', 'nyc2027', { id: 'NY27-VIP-001', guest: 'Khun B' }); assert.equal(T[1][3], 'Khun B');
    w.api('release', 'nyc2027', { seats: ['1E13'] }); assert.deepEqual([T[1][5], T[2][5]], ['ใช้ได้', 'ยกเลิก']); assert.equal(open().length, 1);
    T[1][4] = new Date(); assert.throws(() => w.api('release', 'nyc2027', { seats: ['1E12'] }), /checked in/); assert.equal(w.seat('1E12')[0], RES);
    T.push(['zz', 'GUEST-A6', '1A6', '', '', 'ใช้ได้']); const r = w.give(['1A6']); assert.match(r.tixError, /already has a ticket \(GUEST-A6\)/); assert.equal(r.tickets, 0);
    const lost = w.S.Tickets.appendRow; let n = 0; w.S.Tickets.appendRow = x => { if (n++) lost(x); }; assert.equal(w.give(['1A7']).tickets, 1); // a booking took the same row: written again
    w.can = ['seats', 'contacts']; assert.throws(open, /readonly/);
  },
  'refused, and nothing written: given twice, not held, performer, unknown, no name, no price, no right'() {
    const w = world(); w.give(['1A6']); const n = w.S[VIP].rows.length, free = w.S.Seats.rows.find(r => r[4] === 'ว่าง')[0];
    for (const s of ['1A6', free, '2C29', '9Z9']) assert.throws(() => w.give(['1A7', s]), new RegExp('given:' + s));
    assert.throws(() => w.give([]), /noseats/); assert.throws(() => w.give(['1A7'], { guest: ' ' }), /noguest/); assert.throws(() => w.give(['1A7'], { price: 0 }), /noprice/); assert.throws(() => w.give(['1A7'], { st: 'ยกเลิก' }));
    w.can = ['seats']; assert.throws(() => w.give(['1A7']), /readonly/);
    assert.equal(w.S[VIP].rows.length, n); assert.deepEqual(w.seat('1A7'), [RES, 'HOLD · ผู้บริหาร']);
  },
  'Cloudflare events: same rules, Valentine seat names kept'() {
    const w = world(); w.cf = [['L1-1', 3, 'HOLD · x'], ['L1-2', 3, 'HOLD · x'], ['G1-3', 0, '']];
    assert.equal(w.give(['L1-1', 'L1-2'], { price: 3500 }, 'love2027').seats.length, 2); assert.throws(() => w.give(['L1-1'], {}, 'love2027'), /given/); assert.throws(() => w.give(['G1-3'], {}, 'love2027'), /given/);
    assert.deepEqual(w.vip()[0].seats, ['L1-1', 'L1-2']);
  },
  'extra chairs: hidden until added, held at once, given with a QR, gone again when removed'() {
    const w = world(), R = w.S.Seats.rows, n = R.length, add = (seats, note) => w.api('addChairs', 'nyc2027', { seats, note }), all = JSON.stringify(R);
    const X = eval(read('dash/index.html').match(/^const XCH=\{nyc2027:(\[\[.*?\]\])/m)[1]); assert.equal(X.length, w.d.EVENTS.nyc2027.extra, 'map and script agree'); assert.deepEqual(X.map(x => x[0]), X.map((_, i) => i + 1));
    w.S.Tickets.rows.push(['q', 'PERF-9', '2X48', 'P', '', 'ใช้ได้']); assert.deepEqual([...w.api('data', 'nyc2027').xused], ['2X48']);
    for (const s of [['2X49'], ['1X1'], ['2X0'], ['2A1'], ['2X1', '2X48'], []]) assert.throws(() => add(s)); assert.equal(JSON.stringify(R), all, 'nothing written');
    add(['2X10', '2X2'], 'Dr. A'); assert.deepEqual(R.slice(n), [['2X2', 2, 'X', 2, RES, 'HOLD · watsiri · Dr. A'], ['2X10', 2, 'X', 10, RES, 'HOLD · watsiri · Dr. A']]); assert.throws(() => add(['2X3', '2X2']), /chair:2X2/); add(['2X3']);
    assert.equal(w.give(['2X2', '2X10']).tickets, 2); w.api('release', 'nyc2027', { seats: ['2X2', '1A6'] }); assert.deepEqual(R.slice(n).map(r => r[0]), ['2X10', '2X3']); assert.equal(w.seat('1A6')[0], 'ว่าง'); assert.deepEqual(w.vip()[0].seats, ['2X10']);
    assert.equal(w.S.Tickets.rows.find(r => r[2] === '2X2')[5], 'ยกเลิก'); add(['2X2']);
    R.push(['1Z1', 1, 'Z', 1, 'ว่าง', '']); assert.throws(() => w.api('release', 'nyc2027', { seats: ['2X2'] }), /below/); R.pop();
    w.api('release', 'nyc2027', { seats: ['2X2', '2X3', '2X10'] }); assert.equal(R.length, n); assert.throws(() => w.api('addChairs', 'carols2026', { seats: ['2X1'] }), /no places/); w.can = ['vip']; assert.throws(() => add(['2X1']), /readonly/);
  },
  async 'the dashboard page'() {
    let pw; try { pw = require('playwright'); } catch { return console.log('   (no browser, skipped)'); }
    const w = world(), S = process.env.SHOTS, br = await pw.chromium.launch(), errs = [];
    try {
      const p = await br.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 }); p.on('pageerror', e => errs.push(String(e)));
      const SITE = 'https://tickets.maxproduction.co.th';
      await p.route('**/*', r => { const u = new URL(r.request().url()); if (/qrcode\.min\.js$/.test(u.pathname) && process.env.QRJS) return r.fulfill({ path: process.env.QRJS }); if (u.origin !== SITE) return r.abort(); const f = ROOT + u.pathname + (u.pathname.endsWith('/') ? 'index.html' : ''); return fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404 }); });
      await p.exposeFunction('gs', (fn, a) => fn === 'me' ? w.d.auth_() : fn === 'ping' ? [] : fn === 'performers' ? { open: true, cap: 50, send: true, rows: [{ id: 4, t: '2027-01-01T05:00:00Z', name: 'Performer One (example)', part: 'Violin', guest: '', off: false, tix: { seat: '2C29', mailed: 'x' } }, { id: 5, t: '2027-01-01T04:00:00Z', name: 'Performer Two (example)', part: 'Horn', guest: '', off: false }, { id: 6, t: '2027-01-01T04:00:00Z', name: 'Removed', part: '', off: true }] } : w.api(fn, ...a));
      await p.addInitScript(() => { window.__MOCK = (fn, a) => window.gs(fn, a); });
      const many = ['NY27-0001']; for (let i = 2; i < 16; i++) { const no = 'NY27-' + String(i).padStart(4, '0'); many.unshift(no); w.S.Orders.rows.push([no, new Date(Date.UTC(2026, 11, 20 + i % 9, 6, i)), 'Example buyer ' + i, 'buyer' + i + '@example.com', '', '', '1B' + (i * 2), 1200, 1200, 'ยืนยันแล้ว', '', '', true]); }
      many.sort((x, y) => { const t = n => +w.S.Orders.rows.find(r => r[0] === n)[1]; return t(y) - t(x); });
      const shot = async (n, sel) => { if (S) await p.locator(sel).screenshot({ path: `${S}/${n}.png` }); };
      const list = '.card:has(> .hl)';
      await p.goto(SITE + '/dash/#/nyc2027/overview'); await p.waitForSelector('[data-give="1A6"]');
      assert.equal(await p.locator('[data-give]').count(), 6, 'one row per held seat, performers left out'); await shot('1_list', list);
      const gross = () => p.evaluate(() => [M.mon.g, M.unpaid]); assert.deepEqual(await gross(), [19200, 0]);
      await p.click('[data-give="1A6"]'); assert.equal(await p.inputValue('#vp'), '1500'); await p.click('#vok'); await p.waitForSelector('text=Please enter the guest name');
      await p.fill('#vn', 'Khun Somchai (example)'); await shot('2_edit', '#vdlg'); await p.press('#vn', 'Enter'); await p.waitForSelector('#hlmsg:visible');
      assert.equal(await p.locator('[data-give]').count(), 5); await shot('3_saved', list); assert.deepEqual(await gross(), [19200, 1500], 'not revenue until paid');
      await p.click('[data-give="1E13"]'); await p.click('#vseats [data-i="1E12"]'); await p.click('#vuse'); await p.selectOption('#vs', FREE); assert.ok(await p.isDisabled('#vp')); await shot('4_two_seats', '#vdlg'); await p.click('#vok');
      await p.waitForSelector('#hlmsg >> text=NY27-VIP-002'); assert.equal(await p.locator('[data-give]').count(), 3);
      await p.click('#hlmsg a'); await p.waitForSelector('#osec table >> text=NY27-VIP-001'); await p.waitForSelector('[data-o="PERF-5"]');
      await p.click('tr[data-o="NY27-VIP-001"]'); assert.deepEqual(await p.locator('.ofr').evaluateAll(l => l.map(f => [f.className, ...[...f.querySelectorAll('tr.or')].map(r => r.dataset.o)].join(' '))), ['ofr f-online ' + many.join(' '), 'ofr f-door NY27-VIP-001', 'ofr f-free NY27-VIP-002', 'ofr f-perf PERF-4 PERF-5']); if (process.env.QRJS) { await p.click('tr[data-o="NY27-VIP-002"] [data-t]'); await p.waitForSelector('.tixs figure:nth-child(2)'); await p.click('#tclose'); await p.click('tr[data-o="NY27-VIP-001"] [data-t]'); await p.waitForSelector('.tixs img'); await shot('7_ticket', '#tdlg');
        const u = await p.getAttribute('.tixs a', 'href'); if (S) fs.writeFileSync(S + '/ticket_A6.png', Buffer.from(u.split(',')[1], 'base64')); if (S) fs.writeFileSync(S + '/qr.txt', w.api('guestTickets', 'nyc2027', { id: 'NY27-VIP-001' })[0].qr); await p.click('#tclose'); }
      await shot('5_orders', '#pg-orders .card');
      await p.click('#osec table [data-v]'); await p.selectOption('#vs', 'จ่ายแล้ว'); await p.click('#vok'); await p.waitForSelector('tr[data-o="NY27-VIP-001"] .stb.paid'); assert.deepEqual(await gross(), [20700, 0]);
      await p.locator('.osc').first().evaluate(e => { e.scrollTop = 300; }); await p.evaluate(() => ordersPage(true)); assert.equal(await p.locator('.osc').first().evaluate(e => e.scrollTop), 300, 'own scroll, kept on refresh');
      // extra chairs: hidden, picked on the map, then held seats like any other
      await p.goto(SITE + '/dash/#/nyc2027/seatmap'); await p.waitForSelector('#xopen'); const cap = () => p.evaluate(() => M.cap), c0 = await cap(); assert.equal(await p.locator('.xp').count(), 0);
      await p.click('#xopen'); assert.equal(await p.locator('.xp').count(), 48); await shot('x1_places', '#pg-seatmap'); await p.click('.xbox [data-n="5"]'); await p.click('.xp[data-x="2X1"]'); await p.click('.xp[data-x="2X7"]'); await p.fill('#xnote', 'Example guests'); await shot('x2_picked', '#pg-seatmap');
      await p.click('#xadd'); await p.waitForSelector('#s2X7.k3'); assert.equal(await cap(), c0 + 5); assert.equal(await p.locator('.xp').count(), 0); await shot('x3_added', '#pg-seatmap');
      await p.click('#s2X7'); p.once('dialog', d => { assert.match(d.message(), /^Take 1 extra chair off the map/); d.accept(); }); await p.click('#brel'); await p.waitForFunction(() => !byId['2X7'] && !busy); assert.equal(await cap(), c0 + 4);
      await p.goto(SITE + '/dash/#/nyc2027/overview'); await p.waitForSelector('[data-give="2X2"]'); await shot('x4_lobby', list);
      await p.goto(SITE + '/dash/#/nyc2027/performers'); await p.click('#pffill'); assert.equal(await p.inputValue('[data-ps="5"]'), 'II X48', 'performers start from the back');
      await p.setViewportSize({ width: 390, height: 844 }); await p.goto(SITE + '/dash/#/nyc2027/overview'); await p.click('[data-give="1A7"]');
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'fits a phone'); await shot('6_phone', '#vdlg');
      await p.click('#vcan'); assert.equal(await p.locator('[data-give]').count(), 7); assert.deepEqual(errs, []);
    } finally { await br.close(); }
  }
};
(async () => { for (const [n, f] of Object.entries(tests)) { await f(); console.log('ok  ' + n); } })().catch(e => { console.error(e); process.exit(1); });
