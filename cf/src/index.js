// Opera Siam ticketing Worker (Cloudflare Workers + D1).
// Speaks the same booking API as the Apps Script backends, so the existing sales pages work by setting
//   const API = 'https://<worker host>/e/<event id>'
// Calls: GET /e/<event>?api=<fn>&a=<JSON array>  ->  {ok:true,result} | {ok:false,error}
// Seat status: 0 free · 1 held while paying · 2 sold · 3 kept by staff
import { beamCreate, beamGet, beamVerify } from './beam.js';
import PAGE_FD from '../../fidelio/index.html';
import PAGE_JW from '../../johnwilliams/index.html';
import PAGE_LV from '../../love/index.html';
const PAGES = { fidelio: ['fidelio2027', PAGE_FD], johnwilliams: ['jw2027', PAGE_JW], love: ['love2027', PAGE_LV] };

const J = (o, s = 200, h = {}) => new Response(JSON.stringify(o), {
  status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', ...h },
});
class Err extends Error {}
const fail = m => { throw new Err(m); };
const now = () => Date.now();
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
const clean = (s, n = 120) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return J({}, 204, { 'access-control-allow-headers': 'content-type,x-admin-key' });
    try {
      const m = url.pathname.match(/^\/e\/([a-z0-9]+)\/?$/);
      if (m) {
        const fn = url.searchParams.get('api');
        let a = [];
        try { a = JSON.parse(url.searchParams.get('a') || '[]'); } catch { fail('bad args'); }
        if (!Array.isArray(a)) fail('bad args');
        const result = await api(env, ctx, m[1], fn, a, req);
        return J({ ok: true, result });
      }
      if (url.pathname === '/c' && req.method === 'POST') return await count(env, req);
      if (url.pathname === '/n') return await signup(env, req, url);
      if (url.pathname === '/g') return await performer(env, req, url, ctx);
      if (url.pathname === '/n/off') return await unsubscribe(env, req, url);
      if (url.pathname === '/beam/webhook' && req.method === 'POST') return await beamWebhook(env, req);
      // copies of the sales pages wired to this Worker, so the live site stays untouched while testing
      const pg = url.pathname.match(/^\/(fidelio|johnwilliams|love)\/?$/);
      if (pg && req.method === 'GET') {
        if (!url.pathname.endsWith('/')) return Response.redirect(url.origin + url.pathname + '/', 301);
        const [ev, html] = PAGES[pg[1]];
        return new Response(html.replace("const API='';", `const API='${url.origin}/e/${ev}';`)
          .replaceAll('../og/', 'https://tickets.maxproduction.co.th/og/'),
          { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
      }
      if (url.pathname === '/mock/pay') return await mockPay(env, url, req);
      if (url.pathname === '/admin' && req.method === 'POST') return J({ ok: true, result: await admin(env, req) });
      if (url.pathname === '/') return J({ ok: true, result: 'Opera Siam tickets' });
      return J({ ok: false, error: 'not found' }, 404);
    } catch (e) {
      if (e instanceof Err) return J({ ok: false, error: e.message });
      console.error(e && e.stack || e);
      return J({ ok: false, error: 'ระบบขัดข้อง ลองใหม่อีกครั้ง / System error, please try again' }, 500);
    }
  },
  async scheduled(ev, env, ctx) { ctx.waitUntil(sweep(env)); },
};

// ---------- visitor + booking-step counter ----------
// Totals only. The browser says which step it reached and whether that is its first time today / ever, so no visitor id
// is needed; IP address and user agent are never read or stored. Works for events that don't book here (nyc2027).
const STEPS = ['visit', 'stay', 'book', 'map', 'seat', 'form', 'hold', 'pay', 'paid', 'loadfail', 'holdfail', 'cancel', 'expired'];
const TRACKED = ['nyc2027'], SITE = 'https://tickets.maxproduction.co.th';
const day7 = t => new Date(t + 7 * 3600e3).toISOString().slice(0, 10); // Bangkok day
const srcs = { day: '', set: new Set() };
async function count(env, req) {
  const done = new Response(null, { status: 204, headers: { 'access-control-allow-origin': SITE } });
  if (req.headers.get('origin') !== SITE) return done;
  try {
    const raw = await req.text();
    const b = raw.length < 400 ? JSON.parse(raw) : {};
    if (!TRACKED.includes(b.e) || !STEPS.includes(b.k)) return done;
    const day = day7(now()), dev = ['m', 'd', 'a'].includes(b.d) ? b.d : 'd';
    let src = String(b.s || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 20);
    if (srcs.day !== day) { srcs.day = day; srcs.set.clear(); }
    if (srcs.set.size >= 100 && !srcs.set.has(src)) src = 'other'; // made-up tags can't grow the table without end
    srcs.set.add(src);
    await env.DB.prepare(`INSERT INTO steps (event_id,day,src,dev,step,views,people,new_people) VALUES (?,?,?,?,?,1,?,?)
      ON CONFLICT(event_id,day,src,dev,step) DO UPDATE SET views=views+1, people=people+excluded.people, new_people=new_people+excluded.new_people`)
      .bind(b.e, day, src, dev, b.k, b.t ? 1 : 0, b.f ? 1 : 0).run();
  } catch (x) { console.warn('count failed', String(x)); }
  return done;
}
async function funnel(env, ev) {
  const { results } = await env.DB.prepare('SELECT day,src,dev,step,views,people,new_people FROM steps WHERE event_id=? AND day>=? ORDER BY day')
    .bind(ev, day7(now() - 120 * 864e5)).all();
  return { today: day7(now()), rows: results.map(r => [r.day, r.src, r.dev, r.step, r.views, r.people, r.new_people]) };
}

// ---------- "tell me when tickets go on sale" list ----------
// GET /n?e=<event> -> {open}: once real sales open, the sign-up page sends people on to the sales page (same QR, same link).
// POST /n {e, email, other, news, s}. The answer is the same for a new and a known address, so nobody can look up who is listed.
const NOTIFY = { fidelio2027: 'jw2027', jw2027: 'fidelio2027' };
const tries = { min: 0, n: new Map() };
// per address and minute, in memory only (never stored); high because a whole audience can share one hotel Wi-Fi address
function flood(req) {
  const min = Math.floor(now() / 60e3), ip = req.headers.get('cf-connecting-ip') || '';
  if (tries.min !== min) { tries.min = min; tries.n.clear(); }
  const n = (tries.n.get(ip) || 0) + 1; tries.n.set(ip, n);
  return n > 120;
}
async function signup(env, req, url) {
  const h = { 'access-control-allow-origin': SITE, 'cache-control': 'no-store' };
  if (req.method === 'GET') {
    const id = url.searchParams.get('e');
    if (!NOTIFY[id]) return J({ ok: false }, 404, h);
    const e = await event(env, id);
    return J({ ok: true, open: isOpen(e) && !e.test }, 200, h);
  }
  if (req.method !== 'POST' || req.headers.get('origin') !== SITE) return J({ ok: false }, 403, h);
  if (flood(req)) return J({ ok: false, error: 'busy' }, 429, h);
  try {
    const raw = await req.text();
    let b = null;
    try { b = raw.length < 1000 ? JSON.parse(raw) : null; } catch {}
    if (!b || !NOTIFY[b.e]) return J({ ok: false, error: 'bad request' }, 400, h);
    const email = String(b.email ?? '').trim().toLowerCase();
    if (email.length > 120 || /[\u0000-\u001f<>"(),;:\\]/.test(email) || !EMAIL.test(email)) return J({ ok: false, error: 'email' }, 400, h);
    const src = String(b.s || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 20);
    // signing up again after unsubscribing puts the address back on the list; the first src stays
    await env.DB.batch([b.e, ...(b.other === true ? [NOTIFY[b.e]] : [])].map(id => env.DB.prepare(
      `INSERT INTO signups (email,event_id,news,src,created,token) VALUES (?,?,?,?,?,?)
       ON CONFLICT(email,event_id) DO UPDATE SET news=CASE WHEN off_at IS NULL THEN MAX(news,excluded.news) ELSE excluded.news END, off_at=NULL`,
    ).bind(email, id, b.news === true ? 1 : 0, src, now(), hex(16))));
    return J({ ok: true }, 200, h);
  } catch (x) {
    console.error('signup failed', String(x));
    return J({ ok: false, error: 'system' }, 500, h);
  }
}
// The link in every mail. GET only shows a button (mail scanners open links by themselves); POST takes the address off every list here.
async function unsubscribe(env, req, url) {
  const token = String(url.searchParams.get('t') || '').replace(/[^a-f0-9]/g, '').slice(0, 32);
  const page = (body, s = 200) => new Response(`<!DOCTYPE html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Opera Siam</title><body style="font:18px/1.6 sans-serif;max-width:520px;margin:12vh auto;padding:0 20px;color:#1a1a1a">${body}</body></html>`,
    { status: s, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });
  const row = token && await env.DB.prepare('SELECT email FROM signups WHERE token=?').bind(token).first();
  if (!row) return page('<p>This link does not work. Reply to the email and we will take you off the list.<br>ลิงก์นี้ใช้ไม่ได้ ตอบกลับอีเมลนั้นเพื่อให้เรานำชื่อออกได้</p>', 404);
  if (req.method === 'POST') {
    await env.DB.prepare('UPDATE signups SET off_at=? WHERE email=? AND off_at IS NULL').bind(now(), row.email).run();
    return page('<p>Done. You will get no more emails from this list.<br>เรียบร้อย คุณจะไม่ได้รับอีเมลจากรายชื่อนี้อีก</p>');
  }
  return page('<p>Stop emails about these concerts?<br>ยกเลิกรับอีเมลเกี่ยวกับคอนเสิร์ตเหล่านี้</p><form method="post"><button style="font:inherit;font-weight:700;padding:14px 24px;border:0;border-radius:8px;background:#1a1a1a;color:#fff">Unsubscribe · ยกเลิกรับอีเมล</button></form>');
}
async function signupList(env, ev) {
  const { results } = await env.DB.prepare('SELECT email,news,src,created,token,off_at FROM signups WHERE event_id=? ORDER BY created').bind(ev).all();
  const on = results.filter(r => !r.off_at), by = {};
  for (const r of on) by[r.src] = (by[r.src] || 0) + 1;
  return { total: on.length, off: results.length - on.length, by_src: by, rows: on.map(r => [r.email, r.news, r.src, r.created, r.token]) };
}

// ---------- one free ticket per performer ----------
const BOOKING = 'https://script.google.com/macros/s/AKfycbyDCotw8U-EZMCVla-GBZYyolYVSFY1vJu5Vk-IiRU1EJaCCA06buwAwy9vWaG_w6Eo/exec'; // NYC2027 booking script (booking/Performer.gs)
// A list of names only: it never holds or takes a seat. No sign-in, so nothing from the list is ever sent back to the page.
// GET /g?e=<event> -> {state: open|closed|full}; with &since=<ms> also {n, cap, fresh, last}: numbers only, for the LINE alert · POST /g {e, name, part, guest, phone, email}
async function performer(env, req, url, ctx) {
  const h = { 'access-control-allow-origin': SITE, 'cache-control': 'no-store' };
  if (req.method === 'GET') {
    const l = await performerState(env, String(url.searchParams.get('e') || ''));
    if (!l) return J({ ok: false }, 404, h);
    const out = { ok: true, state: !l.open ? 'closed' : l.n >= l.cap ? 'full' : 'open' };
    if (url.searchParams.has('since')) Object.assign(out, { n: l.n, cap: l.cap }, await env.DB.prepare(
      'SELECT COUNT(*) fresh, COALESCE(MAX(created),0) last FROM performer_tickets WHERE event_id=? AND off_at IS NULL AND created>?')
      .bind(url.searchParams.get('e'), Number(url.searchParams.get('since')) || 0).first());
    return J(out, 200, h);
  }
  if (req.method !== 'POST' || req.headers.get('origin') !== SITE) return J({ ok: false }, 403, h);
  if (flood(req)) return J({ ok: false, error: 'busy' }, 429, h);
  try {
    const raw = await req.text();
    let b = null;
    try { b = raw.length < 2000 ? JSON.parse(raw) : null; } catch {}
    const l = b && await performerState(env, String(b.e || ''));
    if (!l) return J({ ok: false, error: 'bad request' }, 400, h);
    const f = (v, n) => typeof v === 'string' ? clean(v, n).replace(/\s+/g, ' ') : '';
    const name = f(b.name, 80), part = f(b.part, 60), guest = f(b.guest, 80), phone = f(b.phone, 30), email = f(b.email, 120).toLowerCase();
    if (name.length < 2) return J({ ok: false, error: 'name' }, 400, h);
    if (!part) return J({ ok: false, error: 'part' }, 400, h);
    const digits = phone.replace(/\D/g, '').length;
    if (!/^[+\d\s().-]+$/.test(phone) || digits < 9 || digits > 15) return J({ ok: false, error: 'phone' }, 400, h);
    if (!EMAIL.test(email) || /["(),;:\\]/.test(email)) return J({ ok: false, error: 'email' }, 400, h);
    const key = name.toLowerCase() + '|' + email;
    const t = now();
    // one statement, so two people can't both take the last place
    const got = await env.DB.prepare(`INSERT INTO performer_tickets (event_id,key,name,part,guest,phone,email,created)
      SELECT ?1,?2,?3,?4,?5,?6,?7,?8 WHERE EXISTS (SELECT 1 FROM performer_lists WHERE event_id=?1 AND open=1)
        AND (EXISTS (SELECT 1 FROM performer_tickets WHERE event_id=?1 AND key=?2 AND off_at IS NULL)
          OR (SELECT COUNT(*) FROM performer_tickets WHERE event_id=?1 AND off_at IS NULL) < (SELECT cap FROM performer_lists WHERE event_id=?1))
      ON CONFLICT(event_id,key) DO UPDATE SET part=excluded.part, guest=excluded.guest, phone=excluded.phone, off_at=NULL,
        created=CASE WHEN off_at IS NULL THEN created ELSE excluded.created END RETURNING created`)
      .bind(b.e, key, name, part, guest, phone, email, t).first();
    // a new name (not a second press): tell the booking script, which asks for the numbers and sends the LINE alert. Nothing personal goes along
    if (got && got.created === t) ctx.waitUntil(fetch(BOOKING, { method: 'POST', body: '{"perf":"new"}', redirect: 'manual' }).catch(x => console.error('alert failed', String(x))));
    return got ? J({ ok: true }, 200, h) : J({ ok: false, error: (await performerState(env, b.e)).open ? 'full' : 'closed' }, 200, h);
  } catch (x) {
    console.error('performer failed', String(x));
    return J({ ok: false, error: 'system' }, 500, h);
  }
}
const performerState = (env, ev) => env.DB.prepare(
  'SELECT open, cap, (SELECT COUNT(*) FROM performer_tickets p WHERE p.event_id=l.event_id AND off_at IS NULL) n FROM performer_lists l WHERE event_id=?').bind(ev).first();
async function performerList(env, ev) {
  const l = await performerState(env, ev);
  if (!l) fail('no performer list for this event');
  const { results } = await env.DB.prepare('SELECT id,created,name,part,guest,phone,email,off_at FROM performer_tickets WHERE event_id=? ORDER BY created, id').bind(ev).all();
  return { open: !!l.open, cap: l.cap, rows: results.map(r => ({ id: r.id, t: new Date(r.created).toISOString(), name: r.name, part: r.part, guest: r.guest, phone: r.phone, email: r.email, off: !!r.off_at })) };
}
// staff: {open} · {cap} · {id, off}
async function performerSet(env, ev, b) {
  const p = b.set || {}, who = clean(b.who, 80) || 'dashboard';
  if (typeof p.open === 'boolean') await env.DB.prepare('UPDATE performer_lists SET open=? WHERE event_id=?').bind(p.open ? 1 : 0, ev).run();
  if (p.cap != null) {
    if (!Number.isInteger(p.cap) || p.cap < 0 || p.cap > 500) fail('Enter a number from 0 to 500');
    await env.DB.prepare('UPDATE performer_lists SET cap=? WHERE event_id=?').bind(p.cap, ev).run();
  }
  if (p.id != null) await env.DB.prepare('UPDATE performer_tickets SET off_at=? WHERE event_id=? AND id=?').bind(p.off ? now() : null, ev, Number(p.id)).run();
  await log(env, ev, who, 'performers', JSON.stringify({ open: p.open, cap: p.cap, id: p.id, off: p.off }));
  return await performerList(env, ev);
}

// ---------- event + prices ----------
async function event(env, id) {
  const e = await env.DB.prepare('SELECT * FROM events WHERE id=?').bind(id).first();
  if (!e) fail('ไม่พบงานนี้ / Unknown event');
  e.bulk = JSON.parse(e.bulk || '[]');
  return e;
}
const isOpen = (e, t = now()) => !!e.sale_open && t >= Date.parse(e.sale_open) && !(e.sale_close && t > Date.parse(e.sale_close));

// Prices: the dashboard's "Ticket prices" page is the source while the event is a draft (pubPrices).
// They are copied into D1 on every read until the first paid order locks them; after that D1 is final.
async function zones(env, e) {
  if (!e.price_lock && e.price_src && env.DASH_URL) {
    try {
      const r = await fetch(env.DASH_URL, {
        method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ api: 'pubPrices', a: [e.price_src] }), cf: { cacheTtl: 60 },
      });
      const j = await r.json();
      if (j.ok && j.result && Array.isArray(j.result.zones)) {
        const st = j.result.zones.filter(z => z.full > 0).map(z => env.DB.prepare(
          'UPDATE zones SET name=?, full=?, eb=?, eb_until=? WHERE event_id=? AND zone=?',
        ).bind(clean(z.name, 40), Math.round(z.full), z.eb > 0 && z.eb < z.full ? Math.round(z.eb) : null, j.result.ebUntil || null, e.id, String(z.id)));
        if (st.length) await env.DB.batch(st);
      }
    } catch (x) { console.warn('pubPrices failed, using stored prices', String(x)); }
  }
  const { results } = await env.DB.prepare('SELECT * FROM zones WHERE event_id=?').bind(e.id).all();
  const t = now(), out = {};
  let early = false, ebUntil = null;
  for (const z of results) {
    const eb = z.eb && (!z.eb_until || t <= Date.parse(z.eb_until));
    if (eb && z.eb < z.full) { // a real Early Bird discount right now (Love Zone sofas have none)
      early = true;
      if (z.eb_until && (!ebUntil || Date.parse(z.eb_until) < Date.parse(ebUntil))) ebUntil = z.eb_until;
    }
    out[z.zone] = { name: z.name, full: z.full, price: eb ? z.eb : z.full };
  }
  return { zones: out, early, ebUntil };
}

const NO_BULK_ZONES = new Set(['L']);
function quote(e, Z, seatRows, code) {
  const base = seatRows.reduce((s, r) => s + Z[r.zone].price, 0);
  // Family discount: counted and applied only on seats outside NO_BULK zones (Valentine Love Zone sofas, Nath 30 Dec 2026)
  const bulkRows = seatRows.filter(r => !NO_BULK_ZONES.has(r.zone));
  let bp = 0;
  for (const [n, p] of e.bulk) if (bulkRows.length >= n) { bp = p; break; }
  let disc = 0, used = '';
  if (code) {
    const ok = r => !code.zones || code.zones.includes(r.zone);
    const elig = seatRows.filter(ok).reduce((s, r) => s + Z[r.zone].price, 0);
    disc = Math.round(elig * code.pct / 100); used = code.code;
  }
  const bd = Math.round(bulkRows.reduce((s, r) => s + Z[r.zone].price, 0) * bp / 100);
  if (bd > disc) { disc = bd; used = ''; } // same rule as the page: Family discount unless the code is better
  return { base, disc, amt: base - disc, code: used };
}

async function findCode(env, e, raw, n) {
  const c = clean(raw, 40).toUpperCase();
  if (!c) return null;
  const r = await env.DB.prepare('SELECT * FROM codes WHERE event_id=? AND code=?').bind(e.id, c).first();
  if (!r || !r.active || (r.expires && now() > r.expires)) fail('โค้ดไม่ถูกต้องหรือหมดอายุ / Invalid or expired code');
  if (r.max_seats && n > r.max_seats) fail(`โค้ดนี้ใช้ได้สูงสุด ${r.max_seats} ที่ / This code covers up to ${r.max_seats} seats`);
  if (r.once) {
    // a once-only code is taken by a paid order, or for the 15 minutes someone is paying with it
    const u = await env.DB.prepare("SELECT no FROM orders WHERE event_id=? AND code=? AND (status='DONE' OR (status='WAIT' AND exp>?)) LIMIT 1").bind(e.id, c, now()).first();
    if (u) fail('โค้ดนี้ถูกใช้แล้ว / This code has already been used');
  }
  return { code: c, pct: r.pct, zones: r.zones ? JSON.parse(r.zones) : null };
}

// ---------- public API ----------
async function api(env, ctx, evId, fn, a, req) {
  const e = await event(env, evId);
  switch (fn) {
    case 'getConfig': {
      const { zones: Z, early, ebUntil } = await zones(env, e);
      return { zones: Z, early, ebUntil, bulk: e.bulk, max: e.max_seats, beam: true, test: !!e.test, closed: !isOpen(e), ended: !!(e.sale_close && now() > Date.parse(e.sale_close)), hold: e.hold_min };
    }
    case 'getSeats': {
      // whole map every time (the page only repaints seats it is told about); edge cache 2 s absorbs refresh storms
      const cache = caches.default, key = new Request(`https://cache.local/seats/${e.id}`);
      const useCache = env.SEAT_CACHE !== '0';
      const hit = useCache && await cache.match(key);
      if (hit) return await hit.json();
      const t = now();
      const { results } = await env.DB.prepare('SELECT id,status,hold_exp FROM seats WHERE event_id=?').bind(e.id).all();
      const list = results.map(r => [r.id, r.status === 1 && r.hold_exp < t ? 0 : r.status]);
      if (useCache) ctx.waitUntil(cache.put(key, new Response(JSON.stringify(list), { headers: { 'cache-control': 'max-age=2' } })));
      return list;
    }
    case 'checkCode': {
      const c = await findCode(env, e, a[0], Number(a[1]) || 1);
      if (!c) fail('ใส่โค้ด / Enter a code');
      return { code: c.code, pct: c.pct, zones: c.zones };
    }
    case 'hold': return await hold(env, e, a[0], a[1] || {}, new URL(req.url).origin);
    case 'orderStatus': {
      const o = await order(env, e, a[0], a[1]);
      const st = { WAIT: o.exp < now() ? 'expired' : 'wait', DONE: 'done', EXPIRED: 'expired', CANCELLED: 'cancelled', PAID_LATE: 'paidlate' }[o.status];
      if (st === 'wait' && o.beam_id) await checkBeam(env, e, o); // customer is waiting: ask Beam directly
      const o2 = await order(env, e, a[0], a[1]);
      return { st: o2.status === 'DONE' ? 'done' : st, no: o2.no, exp: o2.exp };
    }
    case 'myTickets': {
      const o = await order(env, e, a[0], a[1]);
      if (o.status !== 'DONE') fail('ยังไม่ได้ชำระเงิน / Not paid yet');
      const { results } = await env.DB.prepare("SELECT token,seat FROM tickets WHERE order_no=? AND status='ok' ORDER BY seat").bind(o.no).all();
      return { event: e.title, when: e.when_text, name: o.name, no: o.no, tickets: results.map(t => ({ id: t.seat, label: label(t.seat), qr: ticketUrl(env, t.token) })) };
    }
    case 'cancelByCustomer': {
      const no = clean(a[0], 20);
      const r = await env.DB.prepare("UPDATE orders SET status='CANCELLED' WHERE no=? AND event_id=? AND status='WAIT' RETURNING no").bind(no, e.id).first();
      if (r) { await releaseOrder(env, e.id, no); await log(env, e.id, 'customer', 'cancel', no); }
      return true;
    }
    case 'resendTo': {
      const o = await order(env, e, a[0], a[1]);
      const ne = clean(a[2], 120);
      if (!EMAIL.test(ne)) fail('อีเมลไม่ถูกต้อง / Invalid email');
      if (o.status !== 'DONE') fail('ยังไม่ได้ชำระเงิน / Not paid yet');
      await env.DB.prepare('UPDATE orders SET email=? WHERE no=?').bind(ne, o.no).run();
      await log(env, e.id, 'customer', 'email changed', `${o.no}: ${o.email} -> ${ne}`);
      await mail(env, e, { ...o, email: ne });
      return true;
    }
    case 'markPaid': fail('ใช้การชำระเงินออนไลน์เท่านั้น / Online payment only');
    case 'checkin': return await checkin(env, e, a[0], a[1]);
    case 'ticketInfo': {
      const t = await env.DB.prepare('SELECT * FROM tickets WHERE token=? AND event_id=?').bind(clean(a[0], 40), e.id).first();
      if (!t) return { s: 'invalid' };
      return { s: t.status === 'ok' ? (t.checked_at ? 'used' : 'ok') : 'invalid', seat: label(t.seat), name: t.name, no: t.order_no, time: t.checked_at ? bkk(t.checked_at) : '' };
    }
    case 'adminSeats': {
      pinOk(env, a[0]);
      const { results } = await env.DB.prepare('SELECT id,tag FROM seats WHERE event_id=? AND status=3').bind(e.id).all();
      return results.map(r => [r.id, r.tag || '']);
    }
    case 'adminSave': return await staffHold(env, e, a);
    case 'testPay': {
      // test events only: mark an order paid without Beam, to try the whole flow
      if (!e.test || env.BEAM_MODE !== 'mock') fail('not available');
      const o = await order(env, e, a[0], a[1]);
      return await confirm(env, e, o, 'mock-' + hex(4));
    }
    default: fail('unknown api');
  }
}

async function order(env, e, no, email) {
  const o = await env.DB.prepare('SELECT * FROM orders WHERE no=? AND event_id=?').bind(clean(no, 20), e.id).first();
  if (!o || String(o.email).toLowerCase() !== clean(email, 120).toLowerCase()) fail('ไม่พบคำสั่งซื้อ / Order not found');
  return o;
}

// Valentine Gala seats are zone+row+'-'+seat (G1-5): word zone names, rows restart at 1 in every zone (Nath, 30 Dec 2026)
const ZONE_NAMES = { L: 'Love Zone', G: 'Gold', R: 'Rose', P: 'Pearl' };
const label = id => {
  const v = String(id).match(/^([A-Z])(\d)-(\d+)$/);
  if (v && ZONE_NAMES[v[1]]) return `${ZONE_NAMES[v[1]]} · Row ${v[2]} · Seat ${v[3]}`;
  const m = String(id).match(/^(\d)([A-Z]+)(\d+)$/); return m ? `Level ${m[1]} · ${m[2]}${m[3]}` : id;
};
// Love Zone sofas are sold only as a whole sofa: seat n goes with n+1 (odd) or n-1 (even) in the same row
const sofaPartner = id => { const m = String(id).match(/^L(\d)-(\d+)$/); if (!m) return null; const n = +m[2]; return `L${m[1]}-${n % 2 ? n + 1 : n - 1}`; };
const ticketUrl = (env, token) => `${env.TICKET_URL || 'https://tickets.maxproduction.co.th/t/'}?t=${token}`;
const bkk = t => new Date(t + 7 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');

// ---------- hold: all requested seats or none ----------
async function hold(env, e, ids, f, origin) {
  if (!isOpen(e)) fail('ยังไม่เปิดขาย / Sales are not open');
  if (!Array.isArray(ids) || !ids.length) fail('เลือกที่นั่ง / Choose seats');
  ids = [...new Set(ids.map(x => clean(x, 8)))];
  if (ids.length > e.max_seats) fail(`จองได้สูงสุด ${e.max_seats} ที่ / Up to ${e.max_seats} seats`);
  const half = ids.filter(i => { const p = sofaPartner(i); return p && !ids.includes(p); });
  if (half.length) fail(`โซฟาขายเป็นคู่เท่านั้น กรุณาเลือกทั้งตัว (${half.map(i => `${i} + ${sofaPartner(i)}`).join(', ')}) / Sofas are sold as a pair only`);
  const name = clean(f.name, 80), email = clean(f.email, 120), phone = clean(f.phone, 30);
  if (!name || !EMAIL.test(email) || phone.replace(/\D/g, '').length < 9) fail('กรอกชื่อ อีเมล และเบอร์โทรให้ครบ / Please fill in name, email and phone');
  if (!f.pdpa) fail('กรุณายินยอมการใช้ข้อมูล / Please accept the privacy consent');
  const { zones: Z } = await zones(env, e);
  const code = await findCode(env, e, f.code, ids.length);

  const t = now(), exp = t + e.hold_min * 60e3;
  const no = await nextNo(env, e);
  const qs = ids.map(() => '?').join(',');
  // one statement = one atomic step in D1: takes only seats that are free (or whose hold ran out)
  const { results: got } = await env.DB.prepare(
    `UPDATE seats SET status=1, order_no=?, hold_exp=? WHERE event_id=? AND id IN (${qs}) AND (status=0 OR (status=1 AND hold_exp<?)) RETURNING id, zone`,
  ).bind(no, exp, e.id, ...ids, t).all();
  if (got.length !== ids.length) {
    if (got.length) await env.DB.prepare('UPDATE seats SET status=0, order_no=NULL, hold_exp=NULL WHERE event_id=? AND order_no=? AND status=1').bind(e.id, no).run();
    const lost = ids.filter(i => !got.some(g => g.id === i));
    fail(`ที่นั่ง ${lost.join(', ')} มีคนจองไปแล้ว กรุณาเลือกใหม่ / Seat ${lost.join(', ')} was just taken, please choose again`);
  }
  const q = quote(e, Z, got, code);
  await env.DB.prepare(
    `INSERT INTO orders (no,event_id,created,exp,status,seats,name,email,phone,base,disc,amt,code,method,src,pdpa,news)
     VALUES (?,?,?,?,'WAIT',?,?,?,?,?,?,?,?,'beam',?,?,?)`,
  ).bind(no, e.id, t, exp, JSON.stringify(ids), name, email, phone, q.base, q.disc, q.amt, q.code || null, clean(f.src, 40), 1, f.news ? 1 : 0).run();

  if (q.amt === 0) {
    // complimentary (100% code): no payment step, tickets are issued now
    if (!q.code) fail('ราคาไม่ถูกต้อง / Invalid price');
    const o = await env.DB.prepare('SELECT * FROM orders WHERE no=?').bind(no).first();
    await confirm(env, e, o, 'comp:' + q.code);
    await env.DB.prepare('UPDATE orders SET method=? WHERE no=?').bind('comp', no).run();
    return { no, amt: 0, base: q.base, disc: q.disc, code: q.code, exp, beam: true, url: e.site_url, free: true };
  }
  let pay;
  try {
    pay = await beamCreate(env, { no, amt: q.amt, exp, desc: `${e.title} · ${no} · ${ids.length} seats`, redirect: e.site_url, origin, ev: e.id });
  } catch (x) {
    console.error('beam create failed', String(x));
    await env.DB.prepare("UPDATE orders SET status='CANCELLED', note='beam create failed' WHERE no=?").bind(no).run();
    await releaseOrder(env, e.id, no);
    fail('เปิดหน้าชำระเงินไม่สำเร็จ ลองใหม่อีกครั้ง / Could not open the payment page, please try again');
  }
  await env.DB.prepare('UPDATE orders SET beam_id=?, beam_url=? WHERE no=?').bind(pay.id, pay.url, no).run();
  await log(env, e.id, 'customer', 'hold', `${no} ${ids.join(' ')} ฿${q.amt}`);
  return { no, amt: q.amt, base: q.base, disc: q.disc, code: q.code, exp, beam: true, url: pay.url };
}

async function nextNo(env, e) {
  const r = await env.DB.prepare('INSERT INTO counters (name,n) VALUES (?,1) ON CONFLICT(name) DO UPDATE SET n=n+1 RETURNING n').bind(e.id).first();
  return `${e.prefix}-${String(r.n).padStart(4, '0')}`;
}

async function releaseOrder(env, evId, no) {
  await env.DB.prepare('UPDATE seats SET status=0, order_no=NULL, hold_exp=NULL WHERE event_id=? AND order_no=? AND status=1').bind(evId, no).run();
}

// ---------- payment confirmed ----------
async function confirm(env, e, o, payRef) {
  const t = now();
  o = await env.DB.prepare('SELECT * FROM orders WHERE no=?').bind(o.no).first();
  if (o.status === 'DONE') return { st: 'done', no: o.no };
  if (o.status === 'PAID_LATE') return { st: 'paidlate', no: o.no };
  const ids = JSON.parse(o.seats);
  const qs = ids.map(() => '?').join(',');
  // seats must still be this order's (normal case), or free again (paid just after the hold ran out)
  const { results: got } = await env.DB.prepare(
    `UPDATE seats SET status=2, order_no=?, hold_exp=NULL WHERE event_id=? AND id IN (${qs}) AND ((status IN (1,2) AND order_no=?) OR status=0 OR (status=1 AND hold_exp<?)) RETURNING id`,
  ).bind(o.no, e.id, ...ids, o.no, t).all();
  if (got.length !== ids.length) {
    // money came in but some seats were sold to someone else meanwhile: keep what we got for staff to sort out
    await env.DB.batch([
      env.DB.prepare(`UPDATE seats SET status=0, order_no=NULL WHERE event_id=? AND order_no=? AND status=2`).bind(e.id, o.no),
      env.DB.prepare("UPDATE orders SET status='PAID_LATE', paid_at=?, pay_ref=?, note='paid after seats were taken: refund or reseat' WHERE no=?").bind(t, payRef, o.no),
    ]);
    await log(env, e.id, 'system', 'PAID_LATE', o.no);
    await alert(env, `${o.no} จ่ายแล้วแต่ที่นั่งถูกขายไปแล้ว / paid after seats were taken`);
    return { st: 'paidlate', no: o.no };
  }
  const tk = ids.map(s => env.DB.prepare('INSERT INTO tickets (token,event_id,order_no,seat,name) VALUES (?,?,?,?,?)').bind(hex(12), e.id, o.no, s, o.name));
  const r = await env.DB.batch([
    env.DB.prepare("UPDATE orders SET status='DONE', paid_at=?, pay_ref=? WHERE no=? AND status!='DONE' RETURNING no").bind(t, payRef, o.no),
    ...tk,
    // only a paid order freezes prices; complimentary tickets don't
    env.DB.prepare('UPDATE events SET price_lock=1 WHERE id=? AND price_lock=0 AND ?>0').bind(e.id, o.amt),
  ]).catch(async x => { // two confirmations at once: the second one's tickets collide or find DONE
    console.warn('confirm race', String(x)); return null;
  });
  if (r && r[0].results.length) {
    await log(env, e.id, 'system', 'paid', `${o.no} ฿${o.amt} ${payRef}`);
    await mail(env, e, o);
  }
  return { st: 'done', no: o.no };
}

async function checkBeam(env, e, o) {
  try {
    const p = await beamGet(env, o.beam_id);
    if (p && p.status === 'PAID') await confirm(env, e, o, o.beam_id);
  } catch (x) { console.warn('beam check failed', o.no, String(x)); }
}

async function beamWebhook(env, req) {
  const raw = await req.text();
  if (!(await beamVerify(env, raw, req.headers.get('x-beam-signature')))) return J({ ok: false }, 401);
  let b = {};
  try { b = JSON.parse(raw); } catch { return J({ ok: false }, 400); }
  const ref = b.order?.referenceId || b.referenceId || '';
  const linkId = b.paymentLinkId || b.sourceId || b.paymentLink?.id || '';
  const o = await env.DB.prepare('SELECT * FROM orders WHERE no=? OR (beam_id=? AND beam_id!=\'\')').bind(ref, linkId).first();
  if (!o) return J({ ok: true, note: 'unknown order' }); // 2xx so Beam stops retrying; logged below
  const e = await event(env, o.event_id);
  // never trust the body alone: ask Beam for the link's real status
  await checkBeam(env, e, o);
  await log(env, o.event_id, 'beam', 'webhook ' + (req.headers.get('x-beam-event') || ''), o.no);
  return J({ ok: true });
}

// every minute: confirm paid links we missed, then release holds that ran out
async function sweep(env) {
  const t = now();
  const { results } = await env.DB.prepare("SELECT * FROM orders WHERE status='WAIT' AND beam_id IS NOT NULL AND created > ?").bind(t - 6 * 3600e3).all();
  for (const o of results) {
    const e = await event(env, o.event_id);
    await checkBeam(env, e, o);
    const cur = await env.DB.prepare('SELECT status FROM orders WHERE no=?').bind(o.no).first();
    if (cur.status === 'WAIT' && o.exp + 2 * 60e3 < t) { // 2 min grace for a payment finishing at the last second
      await env.DB.prepare("UPDATE orders SET status='EXPIRED' WHERE no=? AND status='WAIT'").bind(o.no).run();
      await releaseOrder(env, o.event_id, o.no);
    }
  }
  await env.DB.batch([
    env.DB.prepare("UPDATE orders SET status='EXPIRED' WHERE status='WAIT' AND exp < ?").bind(t - 2 * 60e3),
    env.DB.prepare('UPDATE seats SET status=0, order_no=NULL, hold_exp=NULL WHERE status=1 AND hold_exp < ?').bind(t - 2 * 60e3),
  ]);
}

// ---------- door ----------
function pinOk(env, pin) { if (!env.STAFF_PIN || String(pin || '') !== String(env.STAFF_PIN)) fail('PIN ไม่ถูกต้อง / Wrong PIN'); }

async function checkin(env, e, token, pin) {
  if (!env.STAFF_PIN || String(pin || '') !== String(env.STAFF_PIN)) return { s: 'pin' };
  token = clean(token, 40);
  const t = now();
  const r = await env.DB.prepare("UPDATE tickets SET checked_at=? WHERE token=? AND event_id=? AND status='ok' AND checked_at IS NULL RETURNING seat,name,order_no").bind(t, token, e.id).first();
  if (r) return { s: 'ok', seat: label(r.seat), name: r.name, no: r.order_no, time: bkk(t) };
  const x = await env.DB.prepare('SELECT * FROM tickets WHERE token=? AND event_id=?').bind(token, e.id).first();
  if (x && x.status === 'ok') return { s: 'used', seat: label(x.seat), name: x.name, no: x.order_no, time: bkk(x.checked_at) };
  // a valid ticket for another show (e.g. Valentine Sat 13 scanned on Sun 14): refuse and say which day it is for
  const o = await env.DB.prepare("SELECT t.seat, t.name, t.order_no, ev.when_text FROM tickets t JOIN events ev ON ev.id=t.event_id WHERE t.token=? AND t.event_id<>? AND t.status='ok'").bind(token, e.id).first();
  if (o) return { s: 'other', seat: label(o.seat), name: o.name, no: o.order_no, when: o.when_text };
  return { s: 'invalid' };
}

// staff hold / release from the sales page (same as Apps Script adminSave): per seat, report the ones skipped
async function staffHold(env, e, a) {
  pinOk(env, a[0]);
  const add = (a[1] || []).map(x => clean(x, 8)), rem = (a[2] || []).map(x => clean(x, 8)), note = clean(a[3], 60) || 'HOLD';
  const st = [
    ...add.map(id => env.DB.prepare('UPDATE seats SET status=3, tag=? WHERE event_id=? AND id=? AND (status=0 OR (status=1 AND hold_exp<?)) RETURNING id').bind(note, e.id, id, now())),
    ...rem.map(id => env.DB.prepare('UPDATE seats SET status=0, tag=NULL WHERE event_id=? AND id=? AND status=3 RETURNING id').bind(e.id, id)),
  ];
  const res = st.length ? await env.DB.batch(st) : [];
  const ok = res.map(r => r.results.length > 0);
  const skipped = add.filter((_, i) => !ok[i]);
  await log(env, e.id, 'staff', 'hold/release', `+${add.join(' ')} -${rem.join(' ')} ${note}`);
  return { added: add.length - skipped.length, released: ok.slice(add.length).filter(Boolean).length, skipped };
}

// ---------- dashboard / admin (server-to-server, x-admin-key) ----------
async function admin(env, req) {
  if (!env.ADMIN_KEY || req.headers.get('x-admin-key') !== env.ADMIN_KEY) fail('forbidden');
  const b = await req.json().catch(() => ({}));
  if (b.api === 'funnel') return await funnel(env, clean(b.event, 30));
  if (b.api === 'signups') return await signupList(env, clean(b.event, 30));
  if (b.api === 'performers') return await performerList(env, clean(b.event, 30));
  if (b.api === 'performerSet') return await performerSet(env, clean(b.event, 30), b);
  const e = await event(env, clean(b.event, 30));
  // dashboard reads (data, seats) are cached 30 s per event so open dashboard tabs don't re-read every seat row
  // each minute (D1 free plan: 5M rows read per day); staff writes below clear the cache at once
  const cache = caches.default, ck = api => new Request(`https://cache.local/admin/${e.id}/${api}`);
  if ((b.api === 'data' || b.api === 'seats') && env.SEAT_CACHE !== '0') {
    const hit = await cache.match(ck(b.api));
    if (hit) return await hit.json();
    const out = await adminRead(env, e, b.api);
    await cache.put(ck(b.api), new Response(JSON.stringify(out), { headers: { 'cache-control': 'max-age=30' } }));
    return out;
  }
  if (['hold', 'release', 'setEvent'].includes(b.api)) await Promise.all(['data', 'seats'].map(a => cache.delete(ck(a))));
  if (b.api === 'data' || b.api === 'seats') return adminRead(env, e, b.api);
  return adminWrite(env, e, b);
}

async function adminRead(env, e, api) {
  switch (api) {
    case 'data': {
      // same shape as the Apps Script dashboard reads from a booking sheet (see dash/apps-script/Dashboard.gs data_)
      const t = now();
      const [s, o, tk] = await env.DB.batch([
        env.DB.prepare('SELECT id,status,hold_exp,tag FROM seats WHERE event_id=?').bind(e.id),
        env.DB.prepare('SELECT * FROM orders WHERE event_id=? ORDER BY created').bind(e.id),
        env.DB.prepare("SELECT seat,name,order_no,checked_at FROM tickets WHERE event_id=? AND status='ok'").bind(e.id),
      ]);
      const ST = { DONE: 'ยืนยันแล้ว / Paid', WAIT: 'รอชำระ / Waiting', EXPIRED: 'หมดเวลา / Expired', CANCELLED: 'ยกเลิก / Cancelled', PAID_LATE: 'จ่ายแล้วแต่ที่นั่งไม่ว่าง / Paid late' };
      const iso = v => v ? new Date(v).toISOString() : '';
      const orders = o.results.map(r => ({
        id: r.no, t: iso(r.created), name: r.name || '', seats: JSON.parse(r.seats || '[]'), full: r.base,
        paid: r.status === 'DONE' || r.status === 'PAID_LATE' ? r.amt : 0, st: ST[r.status] || r.status, ok: r.status === 'DONE',
        at: iso(r.paid_at), code: r.code || '', disc: r.disc, pay: r.method || 'beam', src: r.src || '',
        pm: r.method === 'comp' ? 'COMP' : '', fee: null, net: null, email: r.email || '', tel: r.phone || '', mail: r.mail_status || '',
      }));
      const scans = tk.results.filter(x => x.checked_at).map(x => [iso(x.checked_at), x.seat, x.name || '', x.order_no]).sort((a, b) => a[0] < b[0] ? 1 : -1);
      const first = o.results.filter(r => r.status === 'DONE' && r.amt > 0).sort((a, b) => a.paid_at - b.paid_at)[0];
      return {
        now: new Date(t).toISOString(), price_lock: e.price_lock, first_paid: first ? { id: first.no, t: iso(first.paid_at) } : null,
        seats: s.results.map(r => [r.id, r.status === 1 && r.hold_exp < t ? 0 : r.status, r.tag || '']),
        orders, tix: { valid: tk.results.length, inn: scans.length, last: scans[0] ? scans[0][0] : '', scans: scans.slice(0, 2000) },
      };
    }
    case 'seats': {
      const t = now();
      const { results } = await env.DB.prepare('SELECT id,status,hold_exp,tag FROM seats WHERE event_id=?').bind(e.id).all();
      return { now: new Date(t).toISOString(), seats: results.map(r => [r.id, r.status === 1 && r.hold_exp < t ? 0 : r.status, r.tag || '']) };
    }
  }
}

async function adminWrite(env, e, b) {
  switch (b.api) {
    case 'hold': { // staff hold / VIP from the dashboard: per seat, report seats someone else has
      const ids = (b.seats || []).map(x => clean(x, 8)).slice(0, 60), tag = clean(b.tag, 120) || 'HOLD';
      if (!ids.length) fail('noseats');
      const res = await env.DB.batch(ids.map(id => env.DB.prepare(
        'UPDATE seats SET status=3, tag=?, order_no=NULL, hold_exp=NULL WHERE event_id=? AND id=? AND (status=0 OR (status=1 AND hold_exp<?)) RETURNING id').bind(tag, e.id, id, now())));
      const done = ids.filter((_, i) => res[i].results.length), failed = ids.filter((_, i) => !res[i].results.length);
      await log(env, e.id, b.who || 'dashboard', 'hold', `+${done.join(' ')} ${tag}${failed.length ? ' · taken ' + failed.join(' ') : ''}`);
      return { tag, seats: done, failed };
    }
    case 'release': {
      const ids = (b.seats || []).map(x => clean(x, 8)).slice(0, 60);
      const { results } = await env.DB.prepare(`SELECT id FROM seats WHERE event_id=? AND status=3 AND id IN (${ids.map(() => '?').join(',') || "''"})`).bind(e.id, ...ids).all();
      const held = new Set(results.map(r => r.id)), bad = ids.filter(i => !held.has(i));
      if (bad.length) fail('notheld:' + bad.join(','));
      await env.DB.batch(ids.map(id => env.DB.prepare('UPDATE seats SET status=0, tag=NULL WHERE event_id=? AND id=? AND status=3').bind(e.id, id)));
      await log(env, e.id, b.who || 'dashboard', 'release', ids.join(' '));
      return { seats: ids };
    }
    case 'guestTickets': { // QR tickets of a guest the dashboard gave held seats to: one per seat, order = the VIP id
      const no = clean(b.order, 20), list = x => (x || []).map(s => clean(s, 8)).slice(0, 60), make = list(b.make), off = list(b.off);
      if (!no) fail('no order');
      const inList = l => l.map(() => '?').join(',');
      if (off.length) {
        const { results: inn } = await env.DB.prepare(`SELECT seat FROM tickets WHERE event_id=? AND order_no=? AND status='ok' AND checked_at IS NOT NULL AND seat IN (${inList(off)})`).bind(e.id, no, ...off).all();
        if (inn.length) fail('Already checked in at the door: ' + inn.map(r => label(r.seat)).join(', '));
        await env.DB.prepare(`UPDATE tickets SET status='void' WHERE event_id=? AND order_no=? AND status='ok' AND seat IN (${inList(off)})`).bind(e.id, no, ...off).run();
      }
      if (make.length) {
        const { results: held } = await env.DB.prepare(`SELECT id FROM seats WHERE event_id=? AND status=3 AND id IN (${inList(make)})`).bind(e.id, ...make).all();
        if (held.length !== new Set(make).size) fail('These seats are not held any more');
        const other = await env.DB.prepare(`SELECT seat, order_no FROM tickets WHERE event_id=? AND order_no<>? AND status='ok' AND seat IN (${inList(make)})`).bind(e.id, no, ...make).first();
        if (other) fail(`${label(other.seat)} already has a ticket (${other.order_no})`);
        await env.DB.batch(make.map(s => env.DB.prepare('INSERT OR IGNORE INTO tickets (token,event_id,order_no,seat,name) VALUES (?,?,?,?,?)').bind(hex(12), e.id, no, s, clean(b.name, 120))));
      }
      if (b.name) await env.DB.prepare("UPDATE tickets SET name=? WHERE event_id=? AND order_no=? AND status='ok'").bind(clean(b.name, 120), e.id, no).run();
      await log(env, e.id, b.who || 'dashboard', 'guestTickets', `${no} +${make.join(' ')} -${off.join(' ')}`);
      const { results } = await env.DB.prepare("SELECT token,seat FROM tickets WHERE event_id=? AND order_no=? AND status='ok'").bind(e.id, no).all();
      return results.filter(r => make.includes(r.seat)).map(r => ({ seat: r.seat, qr: ticketUrl(env, r.token) }));
    }
    case 'setEvent': { // open/close sales, test flag
      const f = b.set || {};
      await env.DB.prepare('UPDATE events SET sale_open=COALESCE(?,sale_open), sale_close=COALESCE(?,sale_close), test=COALESCE(?,test) WHERE id=?')
        .bind(f.sale_open ?? null, f.sale_close ?? null, f.test ?? null, e.id).run();
      await log(env, e.id, b.who || 'admin', 'setEvent', JSON.stringify(f));
      return true;
    }
    case 'codeSave': {
      const c = b.code || {};
      await env.DB.prepare('INSERT OR REPLACE INTO codes (event_id,code,pct,active,once,max_seats,zones,expires,note) VALUES (?,?,?,?,?,?,?,?,?)')
        .bind(e.id, clean(c.code, 40).toUpperCase(), Math.max(0, Math.min(100, c.pct | 0)), c.active === 0 ? 0 : 1, c.once ? 1 : 0, c.max_seats || null, c.zones ? JSON.stringify(c.zones) : null, c.expires || null, clean(c.note, 80)).run();
      await log(env, e.id, b.who || 'admin', 'codeSave', c.code);
      return true;
    }
    case 'resend': {
      const o = await env.DB.prepare('SELECT * FROM orders WHERE no=? AND event_id=?').bind(clean(b.no, 20), e.id).first();
      if (!o || o.status !== 'DONE') fail('not a paid order');
      await mail(env, e, o);
      return true;
    }
    default: fail('unknown admin api');
  }
}

// ---------- outside services ----------
// Ticket email: sent by a small Apps Script "mailer" (same template, invoice PDF and Drive archive as today).
async function mail(env, e, o) {
  if (!env.MAILER_URL) {
    await env.DB.prepare("UPDATE orders SET mail_status='pending: no mailer set' WHERE no=?").bind(o.no).run();
    return;
  }
  const { results } = await env.DB.prepare("SELECT token,seat FROM tickets WHERE order_no=? AND status='ok'").bind(o.no).all();
  let st = 'sent';
  try {
    const r = await fetch(env.MAILER_URL, {
      method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        key: env.MAILER_KEY, type: 'tickets', event: { id: e.id, title: e.title, when: e.when_text, venue: e.venue },
        order: { no: o.no, name: o.name, email: o.email, phone: o.phone, base: o.base, disc: o.disc, amt: o.amt, code: o.code, paid_at: o.paid_at || now() },
        tickets: results.map(t => ({ seat: t.seat, label: label(t.seat), qr: ticketUrl(env, t.token) })),
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (!j.ok) st = 'failed: ' + clean(j.error || r.status, 60);
  } catch (x) { st = 'failed: ' + clean(String(x), 60); }
  await env.DB.prepare('UPDATE orders SET mail_status=? WHERE no=?').bind(st + ' ' + bkk(now()), o.no).run();
}

async function alert(env, text) {
  if (!env.MAILER_URL) return;
  try { await fetch(env.MAILER_URL, { method: 'POST', body: JSON.stringify({ key: env.MAILER_KEY, type: 'alert', text }) }); } catch {}
}

async function log(env, evId, who, what, detail) {
  await env.DB.prepare('INSERT INTO log (at,event_id,who,what,detail) VALUES (?,?,?,?,?)').bind(now(), evId, who, what, clean(detail, 500)).run();
}

// Test-only stand-in for the Beam page (BEAM_MODE=mock and a test event): one button that marks the order paid.
async function mockPay(env, url, req) {
  if (env.BEAM_MODE !== 'mock') return J({ ok: false, error: 'not found' }, 404);
  const e = await event(env, clean(url.searchParams.get('ev'), 30));
  if (!e.test) return J({ ok: false, error: 'not a test event' }, 403);
  const o = await env.DB.prepare('SELECT * FROM orders WHERE no=? AND event_id=?').bind(clean(url.searchParams.get('no'), 20), e.id).first();
  if (!o) return J({ ok: false, error: 'order not found' }, 404);
  if (req.method === 'POST') {
    await confirm(env, e, o, 'mock-' + hex(4));
    return Response.redirect(e.site_url, 303);
  }
  const h = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  return new Response(`<!doctype html><meta name=viewport content="width=device-width"><title>TEST payment</title>
<body style="font:16px system-ui;max-width:420px;margin:40px auto;padding:0 16px">
<p style="background:#ffe9a8;padding:8px">TEST MODE: no money moves</p>
<h2>${h(e.title)}</h2><p>Order ${h(o.no)} · ${h(JSON.parse(o.seats).join(', '))}</p><p><b>฿${o.amt.toLocaleString()}</b></p>
<form method=post><button style="font-size:18px;padding:12px 24px">Pay (test)</button></form>
<p><a href="${h(e.site_url)}">Cancel and go back</a></p>`, { headers: { 'content-type': 'text/html; charset=utf-8' } });
}

export const _test = { quote, label, sofaPartner };
