// "Tell me when tickets go on sale": the list, unsubscribing, and both real pages in a browser against the local Worker.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { Miniflare } from 'miniflare';

const ROOT = new URL('..', import.meta.url).pathname, SITE = 'https://tickets.maxproduction.co.th';
let mf, db;
before(async () => {
  mf = new Miniflare({
    modules: true, modulesRoot: ROOT + '..', scriptPath: ROOT + 'src/index.js',
    modulesRules: [{ type: 'ESModule', include: ['**/*.js'] }, { type: 'Text', include: ['**/*.html'] }],
    compatibilityDate: '2026-07-01', d1Databases: ['DB'], bindings: { ADMIN_KEY: 'k', SEAT_CACHE: '0' },
  });
  db = await mf.getD1Database('DB');
  const run = async f => { for (const s of readFileSync(ROOT + f, 'utf8').split('\n').filter(l => !l.startsWith('--')).join('\n').split(/;\s*\n/).map(s => s.trim()).filter(Boolean)) await db.prepare(s).run(); };
  await run('schema.sql'); await run('seed.sql');
  await db.prepare('DROP TABLE signups').run(); // the live database gets the table from the migration, so test that one
  await run('migrations/2026-12-30-signups.sql');
});
after(() => mf && mf.dispose());
const post = (b, origin = SITE) => mf.dispatchFetch('http://w.test/n', { method: 'POST', headers: { origin }, body: typeof b === 'string' ? b : JSON.stringify(b) });
const row = (m, ev) => db.prepare('SELECT * FROM signups WHERE email=? AND event_id=?').bind(m, ev).first();
const list = async ev => (await (await mf.dispatchFetch('http://w.test/admin', { method: 'POST', headers: { 'x-admin-key': 'k' }, body: JSON.stringify({ api: 'signups', event: ev }) })).json()).result;

test('sign up, again, and for both concerts', async () => {
  assert.equal((await post({ e: 'jw2027', email: ' Ann@Example.com ', s: 'QR-ny27' })).status, 200);
  assert.equal((await row('ann@example.com', 'jw2027')).src, 'qr-ny27');
  assert.equal(await row('ann@example.com', 'fidelio2027'), null);
  await post({ e: 'jw2027', email: 'ann@example.com', other: true, news: true, s: 'fb' });
  const r = await row('ann@example.com', 'jw2027');
  assert.deepEqual([r.src, r.news], ['qr-ny27', 1]);
  assert.ok(await row('ann@example.com', 'fidelio2027'));
  assert.deepEqual((await list('jw2027')).by_src, { 'qr-ny27': 1 });
});
test('bad input and other sites are refused', async () => {
  for (const email of ['', 'a@b', 'a b@c.com', '<x>@c.com', 'a@c.com,b@c.com', 'x'.repeat(120) + '@c.com', null, {}]) assert.equal((await post({ e: 'jw2027', email })).status, 400, String(email));
  assert.equal((await post({ e: 'nyc2027', email: 'a@c.com' })).status, 400);
  assert.equal((await post('not json')).status, 400);
  assert.equal((await post({ e: 'jw2027', email: 'a@c.com' }, 'https://evil.test')).status, 403);
  assert.equal((await mf.dispatchFetch('http://w.test/admin', { method: 'POST', body: '{"api":"signups","event":"jw2027"}' }).then(r => r.json())).ok, false);
});
test('unsubscribe needs the button, covers both concerts, and signing up again works', async () => {
  const { token } = await row('ann@example.com', 'jw2027'), u = 'http://w.test/n/off?t=' + token;
  assert.match(await (await mf.dispatchFetch(u)).text(), /Unsubscribe/);
  assert.equal((await list('jw2027')).total, 1);
  assert.match(await (await mf.dispatchFetch(u, { method: 'POST' })).text(), /Done/);
  assert.deepEqual([(await list('jw2027')).total, (await list('fidelio2027')).total], [0, 0]);
  await post({ e: 'jw2027', email: 'ann@example.com' });
  const r = await row('ann@example.com', 'jw2027');
  assert.deepEqual([r.off_at, r.news], [null, 0], 'back on, without the old news consent');
  assert.equal((await mf.dispatchFetch('http://w.test/n/off?t=')).status, 404);
});
test('flood limit', async () => {
  const s = await Promise.all(Array.from({ length: 130 }, () => mf.dispatchFetch('http://w.test/n', { method: 'POST', headers: { origin: SITE, 'cf-connecting-ip': '9.9.9.9' }, body: '{}' }).then(r => r.status)));
  assert.ok(s.includes(429));
});

test('both pages in a browser: save, failure message, redirect once sales open', async t => {
  let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { return t.skip('playwright not installed'); }
  const b = await pw.chromium.launch();
  try {
    for (const [dir, ev, width] of [['johnwilliams', 'jw2027', 390], ['fidelio', 'fidelio2027', 1280]]) {
      let down = false; const errs = [];
      const p = await b.newPage({ viewport: { width, height: 844 } });
      p.on('pageerror', x => errs.push(String(x)));
      await p.route('**/*', async r => {
        const q = r.request(), u = new URL(q.url());
        if (u.hostname.endsWith('workers.dev')) {
          if (down) return r.abort();
          const x = await mf.dispatchFetch('http://w.test' + u.pathname + u.search, { method: q.method(), headers: { origin: SITE }, body: q.postData() || undefined });
          return r.fulfill({ status: x.status, headers: Object.fromEntries(x.headers), body: await x.text() });
        }
        if (u.origin !== SITE) return process.env.SHOTS ? r.continue() : r.abort();
        const f = ROOT + '..' + u.pathname + (u.pathname.endsWith('/') ? 'index.html' : '');
        return existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404 });
      });
      const url = `${SITE}/${dir}/notify/?src=qr-ny27`, mail = `page-${dir}@example.com`;
      await p.goto(url);
      assert.ok(await p.evaluate(() => document.querySelector('img').naturalWidth > 0 && document.documentElement.scrollWidth <= innerWidth));
      if (process.env.SHOTS) { await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: `${process.env.SHOTS}/${dir}.png`, fullPage: true }); }
      await p.click('#b'); assert.match(await p.textContent('#er'), /check your email/);
      await p.fill('#e', mail); await p.check('#o');
      down = true; await p.click('#b'); await p.waitForFunction(() => /Not saved/.test(document.getElementById('er').textContent));
      assert.equal(await row(mail, ev), null);
      down = false; await p.click('#b'); await p.waitForSelector('#ok:not([hidden])');
      if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${dir}-ok.png`, fullPage: true });
      assert.equal((await row(mail, ev)).src, 'qr-ny27');
      assert.ok(await row(mail, ev === 'jw2027' ? 'fidelio2027' : 'jw2027'));
      await db.prepare("UPDATE events SET sale_open='2020-01-01T00:00:00Z', test=1 WHERE id=?").bind(ev).run();
      await p.goto(url); await p.waitForTimeout(500);
      assert.equal(p.url(), url, 'a test sale does not redirect');
      await db.prepare('UPDATE events SET test=0 WHERE id=?').bind(ev).run();
      await p.goto(url); await p.waitForURL(`${SITE}/${dir}/?src=qr-ny27`);
      assert.deepEqual(errs.filter(x => !/fbq|leaflet/i.test(x)), []);
      await p.close();
    }
  } finally { await b.close(); }
});
