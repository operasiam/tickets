// One free ticket per performer: the list, its limit, staff changes, and the real form and dashboard page in a browser.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { Miniflare } from 'miniflare';

const ROOT = new URL('..', import.meta.url).pathname, SITE = 'https://tickets.maxproduction.co.th', EV = 'nyc2027';
let mf, db; const pings = [];
before(async () => {
  mf = new Miniflare({
    modules: true, modulesRoot: ROOT + '..', scriptPath: ROOT + 'src/index.js',
    modulesRules: [{ type: 'ESModule', include: ['**/*.js'] }, { type: 'Text', include: ['**/*.html'] }],
    compatibilityDate: '2026-07-01', d1Databases: ['DB'], bindings: { ADMIN_KEY: 'k', SEAT_CACHE: '0' },
    outboundService: async r => { pings.push(r.url.slice(0, 26) + ' ' + await r.text()); return new Response(null, { status: 302, headers: { location: 'https://x.test/' } }); },
  });
  db = await mf.getD1Database('DB');
  const run = async f => { for (const s of readFileSync(ROOT + f, 'utf8').split('\n').map(l => l.replace(/\s--.*$|^--.*$/, '')).join('\n').split(/;\s*\n/).map(s => s.trim()).filter(Boolean)) await db.prepare(s).run(); };
  await run('schema.sql');
  await db.prepare('DROP TABLE performer_tickets').run(); await db.prepare('DROP TABLE performer_lists').run();
  await run('migrations/2027-01-01-performer-tickets.sql'); // the live database gets the tables from the migration, so test that one
});
after(() => mf && mf.dispose());
const P = { e: EV, name: 'Ann Test', part: 'Violin', guest: '', phone: '0812345678', email: 'ann@example.com' };
const post = (b, origin = SITE, ip = '1.1.1.1') => mf.dispatchFetch('http://w.test/g', { method: 'POST', headers: { origin, 'cf-connecting-ip': ip }, body: JSON.stringify(b) });
const adm = async (api, set) => (await (await mf.dispatchFetch('http://w.test/admin', { method: 'POST', headers: { 'x-admin-key': 'k' }, body: JSON.stringify({ api, event: EV, set, who: 't' }) })).json());
const state = async () => (await (await mf.dispatchFetch('http://w.test/g?e=' + EV)).json()).state;

test('pressing Send twice is one ticket, and the answer carries no names', async () => {
  assert.deepEqual(await (await post(P)).json(), { ok: true });
  await post({ ...P, name: ' ann  TEST ', guest: 'Mum', email: ' Ann@Example.com' });
  const { rows } = (await adm('performers')).result;
  assert.equal(rows.length, 1); assert.equal(rows[0].guest, 'Mum');
  assert.deepEqual(pings, ['https://script.google.com/ {"perf":"new"}'], 'one alert for one name, nothing personal in it');
  const g = async s => (await mf.dispatchFetch('http://w.test/g?e=' + EV + '&since=' + s)).json(), last = Date.parse(rows[0].t);
  assert.deepEqual(await g(0), { ok: true, state: 'open', n: 1, cap: 50, fresh: 1, last }); assert.equal((await g(last)).fresh, 0);
});
test('bad input, other sites and other events are refused', async () => {
  for (const x of [{ name: '' }, { name: {} }, { part: ' ' }, { phone: '123' }, { phone: 'call 0812345678' }, { email: '0812345678' }, { email: 'a@c.com,b@c.com' }, { e: 'jw2027' }]) assert.equal((await post({ ...P, ...x })).status, 400, JSON.stringify(x));
  assert.equal((await post(P, 'https://evil.test')).status, 403);
  assert.equal((await (await mf.dispatchFetch('http://w.test/admin', { method: 'POST', body: `{"api":"performers","event":"${EV}"}` })).json()).ok, false);
});
test('the limit holds when many send at once; staff can remove, put back, close', async () => {
  await adm('performerSet', { cap: 5 });
  const r = await Promise.all(Array.from({ length: 20 }, (_, i) => post({ ...P, name: 'Kid ' + i }).then(x => x.json())));
  assert.equal(r.filter(x => x.ok).length, 4); assert.ok(r.filter(x => !x.ok).every(x => x.error === 'full'));
  assert.equal(await state(), 'full');
  assert.equal((await (await post(P)).json()).ok, true, 'someone already on a full list is not told it is full');
  const id = (await adm('performers')).result.rows[0].id;
  assert.equal((await adm('performerSet', { id, off: true })).result.rows[0].off, true);
  assert.equal(await state(), 'open');
  assert.equal((await adm('performerSet', { id, off: false })).result.rows[0].off, false);
  await adm('performerSet', { open: false, cap: 50 });
  assert.equal(await state(), 'closed'); assert.equal((await (await post({ ...P, name: 'Late' })).json()).error, 'closed');
  assert.equal((await adm('performerSet', { cap: -1 })).ok, false);
  await adm('performerSet', { open: true });
});

test('form and dashboard page in a browser', async t => {
  let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { return t.skip('playwright not installed'); }
  await db.prepare('DELETE FROM performer_tickets').run();
  const S = process.env.SHOTS, b = await pw.chromium.launch(), errs = [];
  try {
    let down = false;
    const wire = async p => {
      p.on('pageerror', x => errs.push(String(x)));
      await p.route('**/*', async r => {
        const q = r.request(), u = new URL(q.url());
        if (u.hostname.endsWith('workers.dev')) {
          if (down) return r.abort();
          const x = await mf.dispatchFetch('http://w.test' + u.pathname + u.search, { method: q.method(), headers: { origin: SITE }, body: q.postData() || undefined });
          return r.fulfill({ status: x.status, headers: Object.fromEntries(x.headers), body: await x.text() });
        }
        if (u.origin !== SITE) return S ? r.continue() : r.abort();
        const f = ROOT + '..' + u.pathname + (u.pathname.endsWith('/') ? 'index.html' : '');
        return existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404 });
      });
    };
    const shot = async (p, n) => { if (S) { await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: `${S}/${n}.png`, fullPage: true }); } };
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); await wire(p);
    await p.goto(SITE + '/performers/'); await shot(p, 'form');
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await p.click('#b'); assert.equal(await p.locator('.er:visible').count(), 4);
    await p.fill('#name', 'น้องตัวอย่าง หนึ่ง'); await p.fill('#part', 'ไวโอลิน'); await p.fill('#guest', 'คุณแม่ตัวอย่าง'); await p.fill('#phone', '0810000001'); await p.fill('#email', 'sample1@example.com');
    down = true; await p.click('#b'); await p.waitForSelector('#e-all:not([hidden])'); down = false;
    await p.click('#b'); await p.waitForSelector('#ok:not([hidden])'); await shot(p, 'done');
    await p.click('#more'); assert.equal(await p.inputValue('#name'), '');
    for (const x of [{ name: 'Sample Performer Two', part: 'Cello', guest: 'Sample Father', email: 'parent@example.com' }, { name: 'Sample Performer Three', part: 'Flute', email: 'three@example.com' }, { name: 'Sample Performer Two', part: 'Cello', email: 'two@example.com' }]) await post({ ...P, ...x }, SITE, '2.2.2.2');

    const d = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 }); await wire(d);
    await d.exposeFunction('adm', (api, set) => adm(api, set).then(r => { if (!r.ok) throw new Error(r.error); return r.result; }));
    await d.addInitScript(() => { window.__MOCK = async (fn, a) => {
      const me = { email: 'nath@operasiam.com', role: 'admin', tier: 'owner', can: ['seats', 'vip', 'contacts', 'export', 'audit', 'prices'] };
      if (fn === 'me') return me;
      if (fn === 'performers' || fn === 'performerSet') return window.adm(fn, a[1]);
      if (fn === 'data') return { ...me, now: new Date().toISOString(), earlyEnd: null, seats: SEATS.map(s => [s[0] + s[1] + s[2], 0, '']), orders: [], vip: [], log: [], tix: { valid: 0, inn: 0, last: '', scans: [] }, other: null };
      return null;
    }; });
    await d.goto(SITE + '/dash/#/nyc2027/performers'); await d.waitForSelector('#pftab tbody tr');
    assert.equal(await d.locator('#pftab tbody tr').count(), 4);
    assert.equal(await d.locator('text=same name twice').count(), 2);
    assert.equal(await d.inputValue('#pflink'), SITE + '/performers/');
    await shot(d, 'dash');
    await d.locator('#pftab button').nth(3).click(); await d.waitForSelector('text=Put back');
    await d.fill('#pfcap', '3'); await d.click('#pfcs'); await d.waitForSelector('#pfk >> text=Full');
    await p.goto(SITE + '/performers/'); await p.waitForSelector('#no:not([hidden])');
    await d.click('#pfo'); await d.waitForSelector('#pfk >> text=Closed');
    const [dl] = await Promise.all([d.waitForEvent('download'), d.click('#pfexp')]);
    assert.match(readFileSync(await dl.path(), 'utf8'), /"1","น้องตัวอย่าง หนึ่ง","ไวโอลิน","คุณแม่ตัวอย่าง","","081-0000001","sample1@example.com"/);
    await d.setViewportSize({ width: 390, height: 844 });
    assert.ok(await d.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'dashboard page fits a phone');
    assert.deepEqual(errs, []);
  } finally { await b.close(); }
});
