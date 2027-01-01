// Manual check: after paying (mock Beam), the buyer comes back to the sales page and sees "Payment received".
// Tries Valentine (both days), Fidelio and John Williams, paying in a new tab and in the same tab.
// Run: node test/return-e2e.mjs  (needs Playwright + Chromium). Every line should say "sheet true | ชำระเงินเรียบร้อย".
import { readFileSync } from 'node:fs'; import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
const { Miniflare } = req('miniflare'); const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = new URL('..', import.meta.url).pathname; const PORT=8790, O='http://127.0.0.1:'+PORT;
const mf = new Miniflare({ modules: true, modulesRoot: ROOT + '..', scriptPath: ROOT + 'src/index.js',
  modulesRules: [{ type: 'ESModule', include: ['**/*.js'] }, { type: 'Text', include: ['**/*.html'] }], compatibilityDate: '2026-07-01', d1Databases: ['DB'], port: PORT, bindings: { BEAM_MODE: 'mock', SEAT_CACHE: '0' } });
const db = await mf.getD1Database('DB');
const sql = (readFileSync(ROOT + 'schema.sql', 'utf8') + '\n' + readFileSync(ROOT + 'seed.sql', 'utf8')).split('\n').filter(l => !l.startsWith('--')).join('\n');
for (const s of sql.split(/;\s*\n/).map(s => s.trim()).filter(Boolean)) await db.prepare(s).run();
await db.prepare("UPDATE events SET sale_open='2020-01-01T00:00:00Z'").run();
await db.prepare(`UPDATE events SET site_url=replace(site_url,'https://tickets.maxproduction.co.th','${O}')`).run();
await mf.ready;
const b = await chromium.launch();
async function flow(page, mode, seatIds, zone) {
  const errs=[]; page.on('pageerror', e => errs.push(String(e))); page.context().on('page',pg=>pg.on('pageerror',e=>errs.push('POP '+e)));page.context().on('page',pg=>pg.on('console',m=>m.type()==='error'&&errs.push('C '+m.text())));
  await page.goto(O + page.__path); await page.waitForTimeout(2500);
  await page.evaluate(({zone,seatIds}) => { const z=document.querySelector(`#pr [data-z="${zone}"]`)||[...document.querySelectorAll('.za')].find(z=>z.textContent.includes(zone)); z&&z.dispatchEvent(new MouseEvent('click',{bubbles:true})); }, {zone,seatIds});
  await page.waitForTimeout(800);
  for (const id of seatIds) { await page.evaluate(id => document.getElementById('s'+id).dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:300,clientY:300})), id); await page.waitForTimeout(250); }
  await page.click('#go'); await page.waitForTimeout(600);
  await page.fill('#fn','Test Buyer'); await page.fill('#fe','buyer@example.com'); if (await page.$('#fe2')) await page.fill('#fe2','buyer@example.com'); await page.fill('#fp','0812345678');
  await page.check('#pc'); await page.click('#sb'); await page.waitForTimeout(1500);
  const url = await page.getAttribute('#bo','href'); console.log('LS0', await page.evaluate(()=>JSON.stringify(localStorage.getItem('pend_love')||localStorage.getItem('pend'))).then(x=>x.slice(0,300)));
  let back;
  if (mode==='newtab') { const pop = await page.context().newPage(); await pop.goto(url); await pop.click('button'); await pop.waitForTimeout(3500); back=pop; }
  else { await page.goto(url); await page.click('button'); await page.waitForTimeout(3500); back=page; }
  await back.waitForTimeout(500); console.log('LS', await back.evaluate(()=>JSON.stringify(Object.fromEntries(Object.entries(localStorage)))).then(x=>x.slice(0,400)));
  const txt = (await back.textContent('#bx').catch(()=>'')||'').replace(/\s+/g,' ').slice(0,160);
  const shown = await back.evaluate(()=>document.getElementById('sh').classList.contains('on'));
  console.log(page.__path, mode, '| back at', back.url(), '| sheet', shown, '|', txt, errs.length?errs:'');
}
for (const [path, seats, zone, mode] of [['/love/?d=13#book',['G1-5','G1-6'],'G','newtab'],['/love/?d=14#book',['G1-7','G1-8'],'G','sametab'],['/fidelio/#book',['1A13'],'Premium','newtab'],['/fidelio/#book',['1A15'],'Premium','sametab'],['/johnwilliams/#book',['1A13'],'Premium','newtab'],['/johnwilliams/#book',['1A15'],'Premium','sametab']]) {
  const ctx = await b.newContext(); const p = await ctx.newPage(); p.__path=path;
  try { await flow(p, mode, seats, zone); } catch(e){ console.log(path, mode, 'ERR', String(e).slice(0,200)); }
  await ctx.close();
}
await b.close(); await mf.dispose();
