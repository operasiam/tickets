// End-to-end check of the step counter: the real New Year sales page, a stand-in booking API, the real Worker + D1.
// Nothing leaves this machine. Run: node test/steps-e2e.mjs  (needs Playwright + Chromium)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { Miniflare } from 'miniflare';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = new URL('..', import.meta.url).pathname, SITE = 'https://tickets.maxproduction.co.th';
const html = readFileSync(ROOT + '../vienna/index.html', 'utf8');
const mf = new Miniflare({ modules: true, modulesRoot: ROOT + '..', scriptPath: ROOT + 'src/index.js',
  modulesRules: [{ type: 'ESModule', include: ['**/*.js'] }, { type: 'Text', include: ['**/*.html'] }],
  compatibilityDate: '2026-07-01', d1Databases: ['DB'], bindings: { BEAM_MODE: 'mock', SEAT_CACHE: '0' } });
const db = await mf.getD1Database('DB');
await db.prepare(readFileSync(ROOT + 'migrations/2026-12-27-steps.sql', 'utf8').replace(/--.*$/gm, '').replace(/;\s*$/, '')).run();
const ids = JSON.parse(html.match(/const SEATS=(\[\[.*?\]\]);/)[1]).map(s => s[0] + s[1] + s[2]);
const cfg = { zones: { 1: { name: 'Zone B', full: 1200, price: 1200 }, 2: { name: 'Zone C', full: 900, price: 900 }, 3: { name: 'Zone A', full: 1500, price: 1500 } }, max: 10, beam: true, bulk: [[8, 20], [4, 15]] };
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const br = await chromium.launch({ args: ['--disable-blink-features=AutomationControlled'] });

async function visitor(o = {}) { // counter: 'ok' | 'down' | 'hang' ; booking: 'ok' | 'down'
  const c = await br.newContext({ viewport: { width: 390, height: 844 }, userAgent: o.ua || UA });
  const s = { c, hits: [], errs: [], holds: [], paid: false };
  await c.route('**/*', async r => {
    const q = r.request(), u = new URL(q.url());
    if (u.origin === SITE && u.pathname === '/vienna/') return r.fulfill({ contentType: 'text/html', body: o.html || html });
    if (u.hostname === 'script.google.com') {
      if (o.booking === 'down' || s.drop) return r.abort();
      if (o.booking === 'slow') { await new Promise(f => setTimeout(f, 4000)); }
      const fn = u.searchParams.get('api'), a = JSON.parse(u.searchParams.get('a'));
      let x = true;
      if (fn === 'getConfig') x = cfg; if (fn === 'getSeats') x = ids.map(i => [i, 0]);
      if (fn === 'hold') { s.holds.push(a); x = { no: 'NY27-T', amt: 1200 * a[0].length, base: 1200 * a[0].length, disc: 0, exp: Date.now() + 9e5, beam: true, url: 'https://pay.example/x' } }
      if (fn === 'orderStatus') x = { st: s.paid ? 'done' : 'wait' };
      if (fn === 'myTickets') x = { event: 'T', when: 'T', name: 'T', no: 'NY27-T', tickets: [] };
      return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: true, result: x }) });
    }
    if (u.pathname === '/c') {
      s.hits.push(JSON.parse(q.postData()));
      if (o.counter === 'down') return r.abort(); if (o.counter === 'hang') return;
      const w = await mf.dispatchFetch('http://w.test/c', { method: 'POST', headers: { origin: q.headers().origin || SITE }, body: q.postData() });
      return r.fulfill({ status: w.status });
    }
    if (u.hostname === 'pay.example') return r.fulfill({ contentType: 'text/html', body: 'pay' });
    return r.abort();
  });
  s.open = async (path = '/vienna/?src=meta-ny27-1-reg') => { const p = s.p = await c.newPage(); p.on('pageerror', e => s.errs.push(String(e))); await p.goto(SITE + path, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(700); return p };
  s.steps = () => s.hits.map(h => h.k);
  return s;
}
async function buy(s, p) {
  await p.click('.mbar button'); await p.waitForTimeout(400);
  await p.click('#pr [data-z=B]'); await p.waitForSelector('#s1C5', { state: 'visible' });
  for (const id of ['1C5', '1C6']) await p.dispatchEvent('#s' + id, 'click');
  await p.click('#go');
  await p.fill('#fn', 'Test Buyer'); await p.fill('#fe', 'buyer@example.com'); await p.fill('#fe2', 'buyer@example.com'); await p.fill('#fp', '0812345678'); await p.check('#pc');
  await p.click('#sb'); await p.waitForSelector('#bo');
  const [pop] = await Promise.all([s.c.waitForEvent('page'), p.click('#bo')]); await pop.close();
  s.paid = true; await p.waitForSelector('#ok', { timeout: 15000 }); await p.waitForTimeout(300);
}
const FULL = ['visit', 'book', 'map', 'seat', 'form', 'hold', 'pay', 'paid'];

const a = await visitor(); let p = await a.open(); await buy(a, p);
assert.deepEqual(a.steps().filter(k => k !== 'stay'), FULL); assert.deepEqual(a.errs, []);
assert.ok(a.hits.every(h => h.s === 'meta-ny27-1-reg' && h.d === 'm' && h.t === 1 && h.f === 1));
assert.deepEqual([...new Set(a.hits.flatMap(h => Object.keys(h)))].sort(), ['d', 'e', 'f', 'k', 's', 't'], 'nothing else is sent');
assert.doesNotMatch(JSON.stringify(a.hits), /buyer|0812345678|1C5/i);
a.hits.length = 0; await a.open(); // same person, same day: a page open, not a new person
assert.deepEqual(a.hits.filter(h => h.k === 'visit').map(h => [h.t, h.f]), [[0, 0]]);
const row = await db.prepare("SELECT views,people,new_people FROM steps WHERE step='visit'").first();
assert.deepEqual({ ...row }, { views: 2, people: 1, new_people: 1 }); console.log('ok  full purchase counted once per step; reload is not a new person');

for (const counter of ['down', 'hang']) { const s = await visitor({ counter }); p = await s.open(); await buy(s, p); assert.equal(s.holds.length, 1); assert.deepEqual(s.errs, []); console.log('ok  purchase completes with the counter ' + counter); }
{ const s = await visitor({ html: html.replace("(function(){try{\nvar URL_=", '(function(){throw 1;try{\nvar URL_=') }); p = await s.open(); await buy(s, p); assert.equal(s.holds.length, 1); assert.equal(s.hits.length, 0); console.log('ok  purchase completes with the counter script broken'); }
{ const s = await visitor({ booking: 'down' }); p = await s.open('/vienna/?src=x#book'); await p.waitForTimeout(1800); assert.ok(s.steps().includes('loadfail')); assert.ok(!s.steps().includes('map')); console.log('ok  seat map failure is counted'); }
{ const s = await visitor(); p = await s.open('/vienna/?src=x#book'); s.drop = true; await p.waitForTimeout(17500); assert.ok(!s.steps().includes('loadfail')); console.log('ok  a missed refresh after the map is up is not a failure'); }
{ const s = await visitor({ booking: 'slow' }); p = await s.open('/vienna/?src=x#book'); await p.waitForTimeout(9500); assert.ok(s.steps().includes('map')); assert.ok(!s.steps().includes('loadfail')); console.log('ok  a slow booking system still loads'); }
{ const s = await visitor({ booking: 'down' }); p = await s.open(); await p.goto('https://pay.example/x'); await p.waitForTimeout(1800); assert.deepEqual(s.steps(), ['visit']); console.log('ok  leaving while the page loads is not a failure'); }
{ const s = await visitor({ ua: UA + ' [FBAN/FBIOS;FBAV/500]' }); p = await s.open(); await p.evaluate(() => localStorage.clear()); await p.click('.mbar button'); await p.waitForTimeout(400); assert.ok(s.steps().includes('map')); assert.ok(s.hits.every(h => h.s === 'meta-ny27-1-reg')); console.log('ok  ad source survives an app that drops its storage'); }
{ const s = await visitor(); p = await s.open('/vienna/?notrack=1'); assert.equal(s.hits.length, 0); await s.open('/vienna/'); assert.equal(s.hits.length, 0); console.log('ok  ?notrack=1 browser is left out'); }
{ const s = await visitor(); p = await s.open('/vienna/?notrack=1'); await p.evaluate(() => { localStorage.removeItem('notrack'); localStorage.setItem('dses', 'x') }); await s.open('/vienna/'); assert.equal(s.hits.length, 0); console.log('ok  dashboard staff browser is left out'); }
{ const s = await visitor({ ua: UA + ' [FBAN/FBIOS;FBAV/500]' }); p = await s.open(); assert.equal(s.hits[0].d, 'a'); console.log('ok  Facebook app on iPhone counted as inside an app'); }
{ const s = await visitor({ ua: UA + ' Line/14.0' }); p = await s.open('/vienna/?src=line-oa'); await p.waitForTimeout(3500); assert.equal(s.hits.filter(h => h.k === 'visit').length, 1); console.log('ok  LINE hand-over counted once'); }
await br.close(); await mf.dispose();
