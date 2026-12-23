// Manual end-to-end check: the real Fidelio sales page against the local Worker (mock Beam).
// Run: node test/page-e2e.mjs  (needs Playwright + Chromium). Screenshots go to /tmp.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
const { Miniflare } = req('miniflare');
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = new URL('..', import.meta.url).pathname;
const mf = new Miniflare({ modules: true, modulesRoot: ROOT, scriptPath: ROOT + 'src/index.js',
  modulesRules: [{ type: 'ESModule', include: ['**/*.js'] }], compatibilityDate: '2026-07-01', d1Databases: ['DB'], port: 8787,
  bindings: { BEAM_MODE: 'mock', STAFF_PIN: '2468', SEAT_CACHE: '0' } });
const db = await mf.getD1Database('DB');
const sql = (readFileSync(ROOT + 'schema.sql', 'utf8') + '\n' + readFileSync(ROOT + 'seed.sql', 'utf8')).split('\n').filter(l => !l.startsWith('--')).join('\n');
for (const s of sql.split(/;\s*\n/).map(s => s.trim()).filter(Boolean)) await db.prepare(s).run();
await db.prepare("UPDATE events SET sale_open='2020-01-01T00:00:00Z', site_url='http://127.0.0.1:8787/'").run();
await mf.ready;
// someone else already bought 1A20-1A22
const r0 = await (await fetch('http://127.0.0.1:8787/e/fidelio2027?api=hold&a=' + encodeURIComponent(JSON.stringify([['1A20','1A21','1A22'],{name:'X',email:'x@example.com',phone:'0811111111',pdpa:true}])))).json();
await (await fetch(r0.result.url, { method: 'POST', redirect: 'manual' })).text();
const html = readFileSync(ROOT + '../fidelio/index.html', 'utf8').replace("const API='';", "const API='http://127.0.0.1:8787/e/fidelio2027';");
writeFileSync('/tmp/fidelio.html', html);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 1400 } });
const errs = []; p.on('request', r => r.url().includes('8787') && errs.push('REQ ' + r.url().slice(0,80))); p.on('requestfailed', r => errs.push('FAIL ' + r.url().slice(0,90))); p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto('file:///tmp/fidelio.html#book'); await p.waitForTimeout(5000);

const clickSeat = id => p.evaluate(id => { const el = document.getElementById('s' + id); el.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 300, clientY: 300 })); return !!el; }, id);
// open the area holding 1A13
await p.evaluate(() => { const g = [...document.querySelectorAll('.za')].find(z => z.textContent.includes('Premium')); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
await p.waitForTimeout(800);
console.log('sold seat class', await p.evaluate(() => document.getElementById('s1A21').getAttribute('class')));
await clickSeat('1A13'); await clickSeat('1A14'); await clickSeat('1A21');
await p.waitForTimeout(300);
console.log('total', await p.evaluate(() => document.getElementById('tot')?.textContent));
await p.screenshot({ path: '/tmp/selected.png' });
await p.click('#go'); await p.waitForTimeout(600);
await p.fill('#fn', 'Test Buyer'); await p.fill('#fe', 'buyer@example.com'); if (await p.$('#fe2')) await p.fill('#fe2', 'buyer@example.com'); await p.fill('#fp', '0812345678');
for (const c of ['#pc']) { const el = await p.$(c); if (el && await el.getAttribute('type') === 'checkbox') await el.check(); }
await p.screenshot({ path: '/tmp/form.png', fullPage: false });
await p.click('#sb'); await p.waitForTimeout(1500);
const [pop] = await Promise.all([p.context().waitForEvent('page'), p.getByText('Open payment page').click()]);
await pop.waitForLoadState(); console.log('popup', pop.url().slice(0, 80), (await pop.textContent('body')).includes('TEST MODE'));
await pop.click('button'); await pop.waitForTimeout(500); await pop.close();
await p.waitForTimeout(9000);
const o = await db.prepare("SELECT no,status,amt,seats,mail_status FROM orders ORDER BY created DESC LIMIT 1").first(); console.log('order', JSON.stringify(o));
await p.screenshot({ path: '/tmp/done.png' });
console.log('page text', (await p.textContent('#bx').catch(() => '')).replace(/\s+/g, ' ').slice(0, 300));
console.log('errors', errs.filter(e => !/fbevents|qrcode|hero|TUNNEL|FILE_NOT|REQ/.test(e)));
await b.close(); await mf.dispose();
