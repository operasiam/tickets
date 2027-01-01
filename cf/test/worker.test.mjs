// Local tests: real Worker code on Miniflare with a local D1 seeded from cf/seed.sql.  Run: npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Miniflare } from 'miniflare';
import { beamSign } from '../src/beam.js';

const ROOT = new URL('..', import.meta.url).pathname;
let mf, db;
const EV = 'fidelio2027', PIN = '2468', ADMIN = 'adm-test-key', WHK = 'KOFELguf5L1ltuDlkDHGUkPPnQhrgYYijTR4Fqh7APc=';

before(async () => {
  mf = new Miniflare({
    modules: true, modulesRoot: ROOT + '..', scriptPath: ROOT + 'src/index.js',
    modulesRules: [{ type: 'ESModule', include: ['**/*.js'] }, { type: 'Text', include: ['**/*.html'] }],
    compatibilityDate: '2026-07-01',
    d1Databases: ['DB'],
    bindings: { BEAM_MODE: 'mock', STAFF_PIN: PIN, ADMIN_KEY: ADMIN, BEAM_WEBHOOK_KEY: WHK, SEAT_CACHE: '0' },
  });
  db = await mf.getD1Database('DB');
  const sql = (readFileSync(ROOT + 'schema.sql', 'utf8') + '\n' + readFileSync(ROOT + 'seed.sql', 'utf8'))
    .split('\n').filter(l => !l.startsWith('--')).join('\n');
  const stmts = sql.split(/;\s*\n/).map(s => s.trim()).filter(Boolean);
  for (const s of stmts) await db.prepare(s).run();
  await db.prepare("UPDATE events SET sale_open='2020-01-01T00:00:00Z'").run();
});
after(() => mf && mf.dispose());

async function call(fn, ...a) {
  const r = await mf.dispatchFetch(`http://w.test/e/${EV}?api=${fn}&a=${encodeURIComponent(JSON.stringify(a))}`);
  return r.json();
}
const buyer = (n = 1) => ({ name: 'Test Buyer ' + n, email: `b${n}@example.com`, phone: '0812345678', pdpa: true, method: 'beam' });
const seatSt = async id => (await db.prepare('SELECT status FROM seats WHERE event_id=? AND id=?').bind(EV, id).first()).status;

test('config and full seat list', async () => {
  const c = await call('getConfig');
  assert.equal(c.ok, true);
  assert.equal(c.result.zones.V.price, 4000);
  assert.equal(c.result.closed, false);
  const s = await call('getSeats');
  assert.equal(s.result.length, 1612);
  assert.equal(s.result.filter(x => x[1] === 3).length, 36, 'VIP + AC kept for TCC');
});

test('VIP/AC seats cannot be bought', async () => {
  const r = await call('hold', ['2VIP1'], buyer(1));
  assert.equal(r.ok, false);
  assert.match(r.error, /2VIP1/);
});

test('hold -> mock pay -> tickets -> check-in once', async () => {
  const h = await call('hold', ['1A13', '1A14'], buyer(2));
  assert.equal(h.ok, true, JSON.stringify(h));
  assert.match(h.result.no, /^FD27-\d{4}$/);
  assert.equal(h.result.amt, 4000);
  assert.equal(await seatSt('1A13'), 1);
  assert.equal((await call('orderStatus', h.result.no, 'b2@example.com')).result.st, 'wait');
  // the page sends the buyer to Beam; in mock mode that is our test pay page
  const page = await mf.dispatchFetch(h.result.url);
  assert.match(await page.text(), /TEST MODE/);
  const paid = await mf.dispatchFetch(h.result.url, { method: 'POST', redirect: 'manual' });
  assert.equal(paid.status, 303);
  assert.equal((await call('orderStatus', h.result.no, 'B2@example.com')).result.st, 'done');
  assert.equal(await seatSt('1A13'), 2);
  const t = await call('myTickets', h.result.no, 'b2@example.com');
  assert.equal(t.result.tickets.length, 2);
  const token = t.result.tickets[0].qr.split('t=')[1];
  assert.equal((await call('checkin', token, '0000')).result.s, 'pin');
  assert.equal((await call('checkin', token, PIN)).result.s, 'ok');
  assert.equal((await call('checkin', token, PIN)).result.s, 'used');
  assert.equal((await call('checkin', 'f'.repeat(24), PIN)).result.s, 'invalid');
  // paying twice (webhook + poll at the same moment) must not make extra tickets
  await mf.dispatchFetch(h.result.url, { method: 'POST', redirect: 'manual' });
  const n = await db.prepare('SELECT COUNT(*) n FROM tickets WHERE order_no=?').bind(h.result.no).first();
  assert.equal(n.n, 2);
  const ev = await db.prepare('SELECT price_lock FROM events WHERE id=?').bind(EV).first();
  assert.equal(ev.price_lock, 1, 'first paid order locks prices');
});

test('wrong email cannot read an order', async () => {
  const h = await call('hold', ['1A15'], buyer(3));
  const r = await call('myTickets', h.result.no, 'someone@else.com');
  assert.equal(r.ok, false);
});

test('200 buyers grab the same 4 seats at once: exactly one wins, nobody gets a partial order', async () => {
  const want = ['1B13', '1B14', '1B15', '1B16'];
  const rs = await Promise.all(Array.from({ length: 200 }, (_, i) =>
    call('hold', i % 2 ? want : [want[i % 4], '1C20'], buyer(100 + i))));
  const wins = rs.filter(r => r.ok);
  const orders = await db.prepare("SELECT no, seats FROM orders WHERE status='WAIT' AND (seats LIKE '%1B1%' OR seats LIKE '%1C20%')").all();
  // every seat is held by at most one order and every winning order holds all its seats
  const owner = {};
  for (const o of orders.results) for (const s of JSON.parse(o.seats)) { assert.ok(!owner[s], `seat ${s} sold twice`); owner[s] = o.no; }
  for (const w of wins) for (const s of (await db.prepare('SELECT seats FROM orders WHERE no=?').bind(w.result.no).first()).seats.match(/\w+/g))
    assert.equal(owner[s], w.result.no);
  assert.ok(wins.length >= 1 && wins.length <= 2, 'winners: ' + wins.length);
  for (const r of rs.filter(r => !r.ok)) assert.match(r.error, /taken|จองไปแล้ว/);
  const held = await db.prepare("SELECT COUNT(*) n FROM seats WHERE event_id=? AND status=1 AND order_no IS NULL").bind(EV).first();
  assert.equal(held.n, 0);
});

test('Family discount: 5 seats = 30% off', async () => {
  const h = await call('hold', ['1D13', '1D14', '1D15', '1D16', '1D17'], buyer(4));
  assert.equal(h.ok, true, JSON.stringify(h));
  assert.equal(h.result.disc, Math.round(h.result.base * 0.3));
});

test('once-only code: blocked while someone pays with it, free again after the order expires', async () => {
  await db.prepare("INSERT INTO codes (event_id,code,pct,once) VALUES (?, 'CAST-1', 50, 1)").bind(EV).run();
  assert.equal((await call('checkCode', 'cast-1', 1)).result.pct, 50);
  const h = await call('hold', ['1E13'], { ...buyer(5), code: 'CAST-1' });
  assert.equal(h.result.amt, h.result.base / 2);
  assert.equal((await call('checkCode', 'CAST-1', 1)).ok, false);
  // hold runs out without payment -> cron expires it -> code works again (the Carols bug)
  await db.prepare('UPDATE orders SET exp=? WHERE no=?').bind(Date.now() - 600e3, h.result.no).run();
  await db.prepare('UPDATE seats SET hold_exp=? WHERE order_no=?').bind(Date.now() - 600e3, h.result.no).run();
  const w = await mf.getWorker();
  await w.scheduled({ cron: '* * * * *' });
  assert.equal(await seatSt('1E13'), 0);
  assert.equal((await db.prepare('SELECT status FROM orders WHERE no=?').bind(h.result.no).first()).status, 'EXPIRED');
  assert.equal((await call('checkCode', 'CAST-1', 1)).ok, true);
});

test('customer cancel frees seats', async () => {
  const h = await call('hold', ['1F13'], buyer(6));
  await call('cancelByCustomer', h.result.no);
  assert.equal(await seatSt('1F13'), 0);
});

test('staff hold/release with PIN, reports seats it could not take', async () => {
  assert.equal((await call('adminSave', 'bad', ['1G13'], [], 'x')).ok, false);
  const r = await call('adminSave', PIN, ['1G13', '1A13'], [], 'HOLD · test');
  assert.deepEqual(r.result, { added: 1, released: 0, skipped: ['1A13'] });
  assert.equal(await seatSt('1G13'), 3);
  const r2 = await call('adminSave', PIN, [], ['1G13'], '');
  assert.equal(r2.result.released, 1);
});

test('Beam webhook: rejects a wrong signature, accepts a right one', async () => {
  const body = JSON.stringify({ referenceId: 'FD27-9999' });
  let r = await mf.dispatchFetch('http://w.test/beam/webhook', { method: 'POST', body, headers: { 'x-beam-signature': 'nope' } });
  assert.equal(r.status, 401);
  r = await mf.dispatchFetch('http://w.test/beam/webhook', { method: 'POST', body, headers: { 'x-beam-signature': await beamSign(WHK, body) } });
  assert.equal(r.status, 200);
});

test('dashboard admin API needs the key', async () => {
  let r = await mf.dispatchFetch('http://w.test/admin', { method: 'POST', body: JSON.stringify({ api: 'data', event: EV }) });
  assert.equal((await r.json()).ok, false);
  r = await mf.dispatchFetch('http://w.test/admin', { method: 'POST', headers: { 'x-admin-key': ADMIN }, body: JSON.stringify({ api: 'data', event: EV }) });
  const j = await r.json();
  assert.equal(j.ok, true);
  assert.equal(j.result.seats.length, 1612);
});

test('closed sales refuse holds', async () => {
  await db.prepare("UPDATE events SET sale_open=NULL WHERE id=?").bind(EV).run();
  const r = await call('hold', ['1H13'], buyer(7));
  assert.equal(r.ok, false);
  await db.prepare("UPDATE events SET sale_open='2020-01-01T00:00:00Z' WHERE id=?").bind(EV).run();
});

test('complimentary code: 0 baht order gets tickets at once, no payment step', async () => {
  await db.prepare("INSERT INTO codes (event_id,code,pct) VALUES (?, 'COMP-TEST', 100)").bind(EV).run();
  await db.prepare("INSERT INTO codes (event_id,code,pct) VALUES ('jw2027', 'COMP-TEST', 100)").run();
  const hj = await mf.dispatchFetch(`http://w.test/e/jw2027?api=hold&a=${encodeURIComponent(JSON.stringify([['1A13'], { ...buyer(9), code: 'COMP-TEST' }]))}`);
  assert.equal((await hj.json()).ok, true);
  const h = await call('hold', ['1J13', '1J14'], { ...buyer(8), code: 'COMP-TEST' });
  assert.equal(h.ok, true, JSON.stringify(h));
  assert.equal(h.result.amt, 0);
  assert.equal(await seatSt('1J13'), 2);
  assert.equal((await call('orderStatus', h.result.no, 'b8@example.com')).result.st, 'done');
  assert.equal((await call('myTickets', h.result.no, 'b8@example.com')).result.tickets.length, 2);
  const lk = await db.prepare("SELECT price_lock FROM events WHERE id='jw2027'").first();
  assert.equal(lk.price_lock, 0);
});

test('serves a copy of the sales page wired to this Worker', async () => {
  const t = await (await mf.dispatchFetch('http://w.test/fidelio/')).text();
  assert.match(t, /const API='http:\/\/w\.test\/e\/fidelio2027'/);
  assert.doesNotMatch(t, /\.\.\/og\//);
  const j = await (await mf.dispatchFetch('http://w.test/johnwilliams/')).text();
  assert.match(j, /e\/jw2027'/);
});

test('Valentine Gala: two shows, 224 seats each, word zones, sofas sold only as a pair', async () => {
  const api = async (ev, fn, ...a) => (await mf.dispatchFetch(`http://w.test/e/${ev}?api=${fn}&a=${encodeURIComponent(JSON.stringify(a))}`)).json();
  for (const ev of ['love2027sat', 'love2027']) {
    const c = await api(ev, 'getConfig');
    assert.deepEqual(Object.fromEntries(Object.entries(c.result.zones).map(([k, z]) => [k, [z.name, z.price, z.full]])),
      { L: ['Love Zone', 3500, 3500], G: ['Gold', 2000, 2500], R: ['Rose', 1250, 1500], P: ['Pearl', 1000, 1200] });
    const s = await api(ev, 'getSeats');
    assert.equal(s.result.length, 224);
  }
  // half a sofa is refused, a whole sofa is taken, and the other day's seat stays free
  const half = await api('love2027sat', 'hold', ['L1-3'], buyer(41));
  assert.equal(half.ok, false);
  assert.match(half.error, /pair/);
  const odd = await api('love2027sat', 'hold', ['L1-4', 'L1-5'], buyer(42));
  assert.equal(odd.ok, false);
  const pair = await api('love2027sat', 'hold', ['L1-3', 'L1-4'], buyer(43));
  assert.equal(pair.ok, true, pair.error);
  assert.equal(pair.result.amt <= 7000 && pair.result.base, 7000);
  assert.match(pair.result.no, /^LV13-/);
  // Family discount (4 seats = 15%) skips Love Zone: 2 sofas = 14,000 full price; 1 sofa + 4 Gold = 7,000 + 8,000 less 15% of the Gold
  const two = await api('love2027', 'hold', ['L2-1', 'L2-2', 'L2-3', 'L2-4'], buyer(44));
  assert.equal(two.ok, true, two.error);
  assert.equal(two.result.amt, 14000);
  const mix = await api('love2027', 'hold', ['L2-5', 'L2-6', 'G4-1', 'G4-2', 'G4-3', 'G4-4'], buyer(45));
  assert.equal(mix.ok, true, mix.error);
  assert.equal(mix.result.amt, 7000 + 8000 - 1200);
  const st = id => db.prepare('SELECT status FROM seats WHERE event_id=? AND id=?').bind('love2027', id).first();
  assert.equal((await st('L1-3')).status, 0);
  const tk = await api('love2027sat', 'checkin', 'nope', '0');
  assert.equal(tk.ok, true);
  const t = await (await mf.dispatchFetch('http://w.test/love/')).text();
  assert.match(t, /WEST SIDE STORY/);
  assert.match(t, /const API='http:\/\/w\.test\/e\/love2027'/);
  assert.match(t, /love2027sat/);
  assert.doesNotMatch(t, /fbevents|script\.google\.com/);
});

test('dashboard admin: data shape, hold and release', async () => {
  const post = async body => (await (await mf.dispatchFetch('http://w.test/admin', { method: 'POST', headers: { 'x-admin-key': ADMIN }, body: JSON.stringify(body) })).json());
  let r = await post({ api: 'hold', event: EV, seats: ['1K13', '1A13'], tag: 'HOLD · nath · test' });
  assert.deepEqual(r.result.seats, ['1K13']);
  assert.deepEqual(r.result.failed, ['1A13']);
  const d = (await post({ api: 'data', event: EV })).result;
  assert.deepEqual(d.seats.find(x => x[0] === '1K13'), ['1K13', 3, 'HOLD · nath · test']);
  const paid = d.orders.find(o => o.seats.includes('1A13'));
  assert.equal(paid.ok, true);
  assert.equal(paid.paid, 4000);
  assert.ok(d.first_paid);
  assert.equal(d.tix.inn >= 1, true);
  assert.equal((await post({ api: 'release', event: EV, seats: ['1A13'] })).ok, false);
  assert.deepEqual((await post({ api: 'release', event: EV, seats: ['1K13'] })).result.seats, ['1K13']);
});

test('guest tickets: one per held seat, same QR again, scans, void before release', async () => {
  const post = async body => (await (await mf.dispatchFetch('http://w.test/admin', { method: 'POST', headers: { 'x-admin-key': ADMIN }, body: JSON.stringify({ event: EV, ...body }) })).json());
  const gt = b => post({ api: 'guestTickets', order: 'FD27-VIP-001', ...b });
  await post({ api: 'hold', seats: ['1K14', '1K15'], tag: 'HOLD · x' });
  const a = (await gt({ make: ['1K14', '1K15'], name: 'Khun A' })).result, b = (await gt({ make: ['1K14', '1K15'], name: 'Khun B' })).result;
  assert.equal(a.length, 2); assert.deepEqual(a, b);
  assert.equal((await gt({ make: ['1K16'], name: 'x' })).ok, false);                            // not held
  assert.match((await gt({ order: 'FD27-VIP-002', make: ['1K14'], name: 'x' })).error, /already has a ticket/);
  const tk = a.find(x => x.seat === '1K14').qr.split('t=')[1], t2 = a.find(x => x.seat === '1K15').qr.split('t=')[1];
  const r = (await call('checkin', tk, PIN)).result; assert.equal(r.s, 'ok'); assert.equal(r.name, 'Khun B');
  assert.match((await gt({ off: ['1K14'] })).error, /checked in/);
  assert.equal((await gt({ off: ['1K15'] })).ok, true);
  assert.equal((await call('checkin', t2, PIN)).result.s, 'invalid');
  await post({ api: 'release', seats: ['1K14', '1K15'] });
});

test('step counter: totals only, right site only, known steps only', async () => {
  const SITE = 'https://tickets.maxproduction.co.th';
  const hit = (b, origin = SITE) => mf.dispatchFetch('http://w.test/c', { method: 'POST', headers: { origin }, body: typeof b === 'string' ? b : JSON.stringify(b) });
  const v = { e: 'nyc2027', k: 'visit', s: 'meta-ny27-1-reg', d: 'm', t: 1, f: 1 };
  assert.equal((await hit(v)).status, 204);
  await hit({ ...v, f: 0 });             // came back another day
  await hit({ ...v, t: 0, f: 0 });       // reloaded the same day
  await hit({ ...v, k: 'seat', email: 'a@b.co' });
  await hit(v, 'https://evil.example');  // other site
  await hit({ ...v, k: 'nope' }); await hit({ ...v, e: 'nope' }); await hit('{broken'); await hit('x'.repeat(500));
  const { results } = await db.prepare('SELECT src,dev,step,views,people,new_people FROM steps ORDER BY step').all();
  assert.deepEqual(results, [
    { src: 'meta-ny27-1-reg', dev: 'm', step: 'seat', views: 1, people: 1, new_people: 1 },
    { src: 'meta-ny27-1-reg', dev: 'm', step: 'visit', views: 3, people: 2, new_people: 1 },
  ]);
  const adm = k => mf.dispatchFetch('http://w.test/admin', { method: 'POST', headers: { 'x-admin-key': k }, body: JSON.stringify({ api: 'funnel', event: 'nyc2027' }) }).then(r => r.json());
  assert.equal((await adm('wrong')).ok, false);
  const r = (await adm(ADMIN)).result;
  assert.equal(r.rows.length, 2);
  assert.deepEqual(r.rows.find(x => x[3] === 'visit').slice(1), ['meta-ny27-1-reg', 'm', 'visit', 3, 2, 1]);
});
