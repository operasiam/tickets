/**
 * Opera Siam · Executive Dashboard backend (standalone Apps Script project)
 *
 * - Separate from the booking projects: it never touches Beam, payments,
 *   holds made by customers, invoices or ticket e-mails.
 * - Sign-in: Google ID token from the dashboard page, checked with Google,
 *   then a 30-day remembered session so people don't sign in every day.
 *   Only e-mails listed in Script Properties ADMINS / VIEWERS get in.
 * - Viewers: read only. Admins: can also hold / release seats and record
 *   VIP & complimentary seats. Every admin action is written to AdminLog.
 *
 * Script Properties (Project Settings → Script Properties):
 *   CLIENT_ID  OAuth Web client ID (….apps.googleusercontent.com)
 *   OWNERS     comma separated owner e-mails (optional; default OWNERS_DEFAULT below).
 *              Owners get every right and are the only ones who can change people's rights.
 *              Owners can only be changed here, never from the dashboard.
 *   USERS      written by the Team page: {email: {role: 'admin'|'viewer', rights: [...], name}}
 *   ADMINS / VIEWERS  old comma lists, only used until the Team page saves USERS for the first time
 *   AUDIT_SHEET id of the audit-log spreadsheet (created automatically on first use)
 *   CF_URL     Cloudflare Worker base URL (optional; default operasiam-tickets.maxproduction-co-ltd.workers.dev)
 *   CF_ADMIN_KEY  the Worker's ADMIN_KEY secret
 *   META_SHEET spreadsheet with the Meta Ads record (tabs Ads and Daily; made on first use)
 *   META_TOKEN Meta system-user token with ads_read only (optional). With it the Meta Ads page refreshes itself;
 *              without it the page shows what was last written in META_SHEET. Never put it in this file or the repo.
 *   SHEET_<event>  dashboard sheet of a Cloudflare event that has no booking sheet (made on first use)
 *
 * Deploy → New deployment → Web app · Execute as: Me · Who has access: Anyone
 */

var EVENTS = {
  nyc2027: {
    sheet: '1bgh55nRLi2LNhrOCbN6Q2X77kzOprfFTjtpq6Mk9eyY',
    earlyEnd: '2026-12-25T23:59:59.999+07:00',
    vipPrefix: 'NY27-VIP-',
    booking: 'https://script.google.com/macros/s/AKfycbyDCotw8U-EZMCVla-GBZYyolYVSFY1vJu5Vk-IiRU1EJaCCA06buwAwy9vWaG_w6Eo/exec', // web app with Performer.gs
    // starting prices for the Ticket prices page: [zone id on the seat map, name, regular, early bird or '']
    extra: 48,   // places for extra chairs, 2X1…: fixed on the dashboard map (XCH), not in the Seats tab until staff add them
    zones: [['3', 'Zone A', 1500, 1250], ['1', 'Zone B', 1200, 1000], ['2', 'Zone C', 900, 750]]
  },
  carols2026: {
    sheet: '1iSammf3GDjtK6bNcAMGPRBl2z-VnBO7OktPy_oN3l9c',
    earlyEnd: null,
    vipPrefix: 'CK26-VIP-',
    zones: [['1', 'Seat', 1200, '']]
  },
  fidelio2027: {
    sheet: '1_0WIpckN-pQesCuOxTfCfrFR0kPmraOqF13wygbV9Dw',
    earlyEnd: null,
    vipPrefix: 'FD27-VIP-',
    cf: 'fidelio2027',   // booking runs on the Cloudflare Worker; this sheet keeps prices, VIP tab and AdminLog only
    zones: [['V', 'VIP', 4000, ''], ['P', 'Premium', 2000, ''], ['G', 'Gold', 1500, ''], ['S', 'Silver', 1000, ''], ['T', 'Standard', 600, '']]
  },
  jw2027: {
    sheet: '1pZTGaItxxtV0FFym3Nn6DvQ2sAQBUCz0q1Us2zVwuc8',
    earlyEnd: null,
    vipPrefix: 'JW27-VIP-',
    cf: 'jw2027',
    zones: [['V', 'Super VIP', 4900, ''], ['P', 'Premium', 2900, ''], ['G', 'Gold', 1900, ''], ['S', 'Silver', 1500, ''], ['T', 'Standard', 900, '']]
  },
  // Valentine Gala, two shows (Nath 30 Dec 2026), each its own Cloudflare event; Love Zone price is per seat (7,000 a sofa)
  love2027sat: {
    sheet: null,          // dashboard sheet made on first use (Script Property SHEET_love2027sat)
    sheetName: 'Dashboard · Valentine Gala Sat 13 Feb 2027',
    earlyEnd: null,
    vipPrefix: 'LV13-VIP-',
    cf: 'love2027sat',
    zones: [['L', 'Love Zone', 3500, 3500], ['G', 'Gold', 2500, 2000], ['R', 'Rose', 1500, 1250], ['P', 'Pearl', 1200, 1000]]
  },
  love2027: {
    sheet: null,          // no booking sheet: a dashboard sheet is made on first use (Script Property SHEET_love2027)
    sheetName: 'Dashboard · Love Concert 14 Feb 2027',
    earlyEnd: null,
    vipPrefix: 'LV14-VIP-',
    cf: 'love2027',
    zones: [['L', 'Love Zone', 3500, 3500], ['G', 'Gold', 2500, 2000], ['R', 'Rose', 1500, 1250], ['P', 'Pearl', 1200, 1000]]
  },
  // Daiku 2026 (21 Nov 2026), sold on Ticketmelon: finished event kept as a record. Read only for everyone;
  // the private sheet (Script Property SHEET_daiku2026) has the usual tabs plus Record (A key, B value as JSON).
  daiku2026: {
    sheet: null,
    record: true,
    earlyEnd: null,
    vipPrefix: 'DK26-COMP-',
    zones: [['A1', 'A1', 2000, ''], ['A2', 'A2', 2000, ''], ['B1', 'B1', 1000, ''], ['B2', 'B2', 1000, ''], ['B3', 'B3', 1000, ''],
      ['C1', 'C1', 600, ''], ['C2', 'C2', 600, ''], ['C3', 'C3', 600, ''], ['C4', 'C4', 600, ''], ['C5', 'C5', 600, ''], ['C6', 'C6', 600, '']]
  }
};

var ST = { AV: 'ว่าง', HELD: 'ล็อก', SOLD: 'ขายแล้ว', RES: 'กันไว้' };
var VIP_TAB = 'VIP & บัตรเชิญ';
var VIP_HEAD = ['VIP ID', 'วันที่ / Date', 'กลุ่ม / Group', 'ชื่อแขก / Guest', 'ที่นั่ง / Seats', 'จำนวน / Qty',
  'ราคาต่อที่ / Price', 'ยอดรวม / Total', 'สถานะ / Status', 'หมายเหตุ / Note', 'ทำโดย / By', 'แก้ล่าสุด / Updated'];
var VIP_STATUS = ['บัตรเชิญ (ฟรี)', 'จ่ายหน้างาน', 'จ่ายแล้ว', 'ยกเลิก'];
var LOG_TAB = 'AdminLog';
var LOG_HEAD = ['เวลา / Time', 'อีเมล / Email', 'การกระทำ / Action', 'ที่นั่ง / Seats', 'รายละเอียด / Details'];

function doGet() {
  return out_({ ok: true, result: 'Opera Siam dashboard API' });
}

// The page sends POST with a text/plain JSON body: {token, api, a:[...]}
function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    // the only call without sign-in: a draft sales page reads its prices (names and baht only)
    if (req.api === 'pubPrices') return out_({ ok: true, result: pubPrices_(ev_((req.a || [])[0])) });
    var user = auth_(req.token);
    var a = req.a || [];
    var r;
    switch (req.api) {
      case 'me': r = { email: user.email, role: user.role, tier: user.tier, can: user.can }; break;
      case 'login': r = { session: newSession_(user.email), email: user.email, role: user.role, tier: user.tier, can: user.can };
        audit_(user.email, 'เข้าสู่ระบบ / Sign in', '', '', ''); break;
      case 'users': r = usersList_(user); break;
      case 'userSave': r = userSave_(user, a[0]); break;
      case 'userDel': r = userDel_(user, a[0]); break;
      case 'audit': r = auditList_(user, a[0]); break;
      case 'prices': r = prices_(user, ev_(a[0])); break;
      case 'priceSave': r = priceSave_(user, ev_(a[0]), a[1]); break;
      case 'priceLock': r = priceLock_(user, ev_(a[0]), a[1]); break;
      case 'otherRev': r = otherRevSave_(user, ev_(a[0]), a[1]); break;
      case 'logout': offline_(user.email); dropSession_(req.token); r = true; break;
      case 'ping': r = ping_(user, a[0]); break;
      case 'data': r = data_(ev_(a[0]), user); break;
      case 'seats': r = seats_(ev_(a[0])); break;
      case 'funnel': ev_(a[0]); r = cf_({ cf: a[0] }, 'funnel'); break;   // visitor + booking-step totals, all events
      case 'performers': r = performers_(user, ev_(a[0])); break;   // one free ticket per performer: names from /performers/
      case 'performerSet': r = performerSet_(user, ev_(a[0]), a[1]); break;
      case 'performerSend': r = performerSend_(user, ev_(a[0]), a[1], req.token); break;   // tickets by e-mail, a few people per call
      case 'performerCancel': r = performerCancel_(user, ev_(a[0]), a[1], req.token); break;
      case 'performerTest': r = perfBook_(user, ev_(a[0]), 'test', a[1], req.token); break;
      case 'metaAds': r = metaAds_(user, ev_(a[0])); break;   // Meta Ads record: owner only (Nath, Dec 30), read only
      case 'hold': r = admin_(user, ev_(a[0]), 'hold', a[1]); break;
      case 'addChairs': r = addChairs_(user, ev_(a[0]), a[1]); break;   // extra chairs onto the map, held
      case 'vip': r = admin_(user, ev_(a[0]), 'vip', a[1]); break;
      case 'release': r = admin_(user, ev_(a[0]), 'release', a[1]); break;
      case 'assign': r = assign_(user, ev_(a[0]), a[1]); break;   // held seats → a named guest
      case 'guestTickets': r = guestTickets_(user, ev_(a[0]), a[1]); break;   // the QR tickets of one guest's order
      case 'vipUpdate': r = admin_(user, ev_(a[0]), 'vipUpdate', a[1]); break;
      default: throw new Error('unknown api');
    }
    return out_({ ok: true, result: r });
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err) });
  }
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function ev_(key) {
  var ev = EVENTS[key];
  if (!ev) throw new Error('unknown event');
  ev.key = key;
  if (!ev.sheet) {
    var props = PropertiesService.getScriptProperties(), pk = 'SHEET_' + key;
    ev.sheet = props.getProperty(pk);
    if (!ev.sheet && ev.record) throw new Error('Record sheet not connected (Script Property ' + pk + ')');
    if (!ev.sheet) {
      var lock = LockService.getScriptLock(); lock.waitLock(20000);
      try {
        ev.sheet = props.getProperty(pk);
        if (!ev.sheet) { ev.sheet = SpreadsheetApp.create(ev.sheetName || key).getId(); props.setProperty(pk, ev.sheet); }
      } finally { lock.releaseLock(); }
    }
  }
  return ev;
}

// ---------- Cloudflare events ----------
// Seats, orders and tickets of an event with `cf` live in the Worker's database. The dashboard sheet keeps the
// prices tab, the VIP & comps tab and AdminLog, exactly like the Sheets events.
function cf_(ev, api, body) {
  var props = PropertiesService.getScriptProperties();
  var url = props.getProperty('CF_URL') || 'https://operasiam-tickets.maxproduction-co-ltd.workers.dev', key = props.getProperty('CF_ADMIN_KEY');
  if (!key) throw new Error('Cloudflare not connected (Script Property CF_ADMIN_KEY)');
  var payload = body || {}; payload.api = api; payload.event = ev.cf;
  var res = UrlFetchApp.fetch(url.replace(/\/$/, '') + '/admin', {
    method: 'post', contentType: 'application/json', headers: { 'x-admin-key': key },
    payload: JSON.stringify(payload), muteHttpExceptions: true
  });
  var j = JSON.parse(res.getContentText() || '{}');
  if (!j.ok) throw new Error(j.error || ('Cloudflare ' + res.getResponseCode()));
  return j.result;
}

// ---------- performer tickets ----------
// Names from the public form /performers/, kept in the Worker's database. Many are minors: people without the Admin role
// see shortened names, and phone / e-mail only go to people with the Contacts right. Changes need the VIP & comps right.
// The tickets themselves are rows PERF-<id> in the booking sheet (made by booking/Performer.gs), read from there each time.
function performers_(user, ev) { return perfView_(user, ev, cf_({ cf: ev.key }, 'performers')); }
function perfTix_(ev) {
  var t = {};
  if (ev.booking) rows_(SpreadsheetApp.openById(ev.sheet), 'Tickets').forEach(function (r) {
    var m = String(r[1]).match(/^PERF-(\d+)$/);
    if (m && String(r[5]) === 'ใช้ได้') t[m[1]] = { seat: String(r[2]), mailed: iso_(r[6]), inn: iso_(r[4]) };
  });
  return t;
}
function perfView_(user, ev, d) {
  var admin = user.role === 'admin', contacts = user.can.indexOf('contacts') >= 0, tix = perfTix_(ev);
  d.send = !!ev.booking;
  d.rows.forEach(function (r) {
    if (tix[r.id]) r.tix = tix[r.id];
    if (!admin) { r.name = mask_(r.name); r.guest = mask_(r.guest); }
    if (!contacts) { delete r.phone; delete r.email; }
  });
  return d;
}
function performerSet_(user, ev, p) {
  noRecord_(ev);
  need_(user, 'vip');
  p = p || {};
  var set = {};
  if (typeof p.open === 'boolean') set.open = p.open;
  if (p.cap != null) set.cap = Number(p.cap);
  if (p.id != null) { set.id = Number(p.id); set.off = p.off === true; }
  if (set.off && perfTix_(ev)[set.id]) throw new Error('This person has a ticket. Cancel the ticket first');
  var d = cf_({ cf: ev.key }, 'performerSet', { set: set, who: user.email });
  audit_(user.email, 'บัตรนักแสดง / Performer tickets', ev.key, set.id ? '#' + set.id : '', JSON.stringify(set));
  return perfView_(user, ev, d);
}
function perfBook_(user, ev, act, a, token) {
  noRecord_(ev);
  need_(user, 'vip');
  if (!ev.booking) throw new Error('Tickets cannot be sent for this event');
  var res = UrlFetchApp.fetch(ev.booking, { method: 'post', contentType: 'text/plain', muteHttpExceptions: true,
    payload: JSON.stringify({ perf: act, token: token, a: a || {} }) });
  var j;
  try { j = JSON.parse(res.getContentText()); } catch (e) { throw new Error('No answer from the booking system. Look at the list, then try again'); }
  if (!j.ok) throw new Error(j.error);
  return j.result;
}
// p: {list: [{id, seat}], again}. Names and e-mails are looked up here, so they never come from the browser.
function performerSend_(user, ev, p, token) {
  need_(user, 'vip');
  p = p || {};
  var by = {}, d = cf_({ cf: ev.key }, 'performers');
  d.rows.forEach(function (r) { if (!r.off) by[r.id] = r; });
  var list = (p.list || []).map(function (x) {
    var r = by[Number(x.id)];
    if (!r) throw new Error('Someone is no longer on the list. Please reload the page');
    return { id: r.id, seat: String(x.seat || ''), name: r.guest || r.name, to: r.name, email: r.email };
  });
  var done = perfBook_(user, ev, 'send', { list: list, again: p.again === true }, token);
  audit_(user.email, p.again ? 'ส่งบัตรนักแสดงซ้ำ / Performer ticket sent again' : 'ส่งบัตรนักแสดง / Performer tickets sent', ev.key,
    done.map(function (x) { return '#' + x.id + ' ' + (x.seat || ''); }).join(', '),
    done.filter(function (x) { return !x.ok; }).map(function (x) { return '#' + x.id + ': ' + x.error; }).join(' · '));
  var v = perfView_(user, ev, d);
  v.done = done;
  return v;
}
function performerCancel_(user, ev, p, token) {
  var id = Number(p && p.id);
  perfBook_(user, ev, 'cancel', { id: id }, token);
  audit_(user.email, 'ยกเลิกบัตรนักแสดง / Performer ticket cancelled', ev.key, '#' + id, '');
  return performers_(user, ev);
}

// ---------- sign-in ----------
function list_(name) {
  return String(PropertiesService.getScriptProperties().getProperty(name) || '')
    .split(/[\s,;]+/).map(function (s) { return s.trim().toLowerCase(); }).filter(String);
}

// Remembered sign-in: after one Google sign-in the page gets a random session
// key valid for SESSION_DAYS. Only a hash of it is stored. The role is checked
// against ADMINS / VIEWERS on every call, so removing an e-mail locks it out at once.
var SESSION_DAYS = 30;

function hash_(s) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s)).slice(0, 40);
}

function newSession_(email) {
  var key = 's_' + Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  var props = PropertiesService.getScriptProperties();
  var all = props.getProperties(), now = Date.now();
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('sess_') === 0) {
      try { if (JSON.parse(all[k]).exp < now) props.deleteProperty(k); } catch (e) { props.deleteProperty(k); }
    }
  });
  props.setProperty('sess_' + hash_(key), JSON.stringify({ email: email, exp: now + SESSION_DAYS * 864e5 }));
  return key;
}

function dropSession_(key) {
  if (key && String(key).indexOf('s_') === 0) PropertiesService.getScriptProperties().deleteProperty('sess_' + hash_(key));
}

// ---------- people & rights ----------
// seats: hold / release seats · vip: record VIP & comps · contacts: see buyers' e-mail and phone
// export: download order lists · audit: read the audit log
// prices / promo / refunds / page: for part-2 pages (set now, used when those pages arrive)
// layout: theme, page layout, poster size and position: owners only
var RIGHTS = ['seats', 'vip', 'contacts', 'export', 'audit', 'prices', 'promo', 'refunds', 'page', 'layout'];
var ADMIN_DEFAULT = ['seats', 'vip', 'contacts', 'export', 'audit'];
var OWNERS_DEFAULT = ['nath@operasiam.com', 'nath.tbn@gmail.com'];

function owners_() {
  var o = list_('OWNERS');
  return o.length ? o : OWNERS_DEFAULT;
}

function users_() {
  var raw = PropertiesService.getScriptProperties().getProperty('USERS'), u = {};
  if (raw) {
    try { u = JSON.parse(raw) || {}; } catch (e) { u = {}; }
  } else {
    list_('ADMINS').forEach(function (e) { u[e] = { role: 'admin', rights: ADMIN_DEFAULT.slice() }; });
    list_('VIEWERS').forEach(function (e) { if (!u[e]) u[e] = { role: 'viewer', rights: [] }; });
  }
  owners_().forEach(function (e) { u[e] = { role: 'owner', rights: RIGHTS.slice(), name: (u[e] && u[e].name) || '' }; });
  return u;
}

function role_(email) {
  var u = users_()[email];
  if (!u) throw new Error('notallowed:' + email);
  var tier = u.role === 'owner' ? 'owner' : u.role === 'admin' ? 'admin' : 'viewer';
  var can = tier === 'owner' ? RIGHTS.slice() : (u.rights || []).filter(function (r) { return RIGHTS.indexOf(r) >= 0 && r !== 'layout'; });
  return { email: email, role: tier === 'viewer' ? 'viewer' : 'admin', tier: tier, can: can };
}

function need_(user, right) {
  if (user.can.indexOf(right) < 0) throw new Error('readonly');
}

function usersList_(user) {
  if (user.tier !== 'owner') throw new Error('readonly');
  var u = users_();
  return { rights: RIGHTS, users: Object.keys(u).sort().map(function (e) {
    return { email: e, role: u[e].role, rights: u[e].rights || [], name: u[e].name || '' }; }) };
}

function saveUsers_(u) {
  var keep = {};
  Object.keys(u).forEach(function (e) { if (u[e].role !== 'owner') keep[e] = { role: u[e].role, rights: u[e].rights, name: u[e].name || '' }; });
  PropertiesService.getScriptProperties().setProperty('USERS', JSON.stringify(keep));
}

function userSave_(user, p) {
  if (user.tier !== 'owner') throw new Error('readonly');
  p = p || {};
  var email = String(p.email || '').trim().toLowerCase();
  if (!/^[^\s@,;]+@[^\s@,;]+\.[a-z]{2,}$/.test(email) || email.length > 120) throw new Error('bademail');
  if (owners_().indexOf(email) >= 0) throw new Error('owner');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var u = users_(), before = u[email] ? JSON.stringify({ role: u[email].role, rights: u[email].rights }) : 'new';
    var role = p.role === 'admin' ? 'admin' : 'viewer';
    var rights = (p.rights || []).map(String).filter(function (r) { return RIGHTS.indexOf(r) >= 0 && r !== 'layout'; });
    u[email] = { role: role, rights: rights, name: clean_(p.name, 60) };
    saveUsers_(u);
    audit_(user.email, 'สิทธิ์ / Rights', '', email, before + ' → ' + JSON.stringify({ role: role, rights: rights }));
  } finally { lock.releaseLock(); }
  return usersList_(user);
}

function userDel_(user, p) {
  if (user.tier !== 'owner') throw new Error('readonly');
  var email = String((p && p.email) || '').trim().toLowerCase();
  if (owners_().indexOf(email) >= 0) throw new Error('owner');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var u = users_();
    if (!u[email]) throw new Error('notfound');
    delete u[email];
    saveUsers_(u);
    audit_(user.email, 'ลบผู้ใช้ / Remove user', '', email, '');
  } finally { lock.releaseLock(); }
  return usersList_(user);
}

// ---------- who is online now ----------
// Every open dashboard tab pings once a minute while it is visible. Someone counts as online
// if their last ping was under ONLINE_SEC ago. Kept in the script cache only (nothing written
// to Sheets). Admins and owners see the list; view-only people only send pings.
var ONLINE_SEC = 150;
function online_() {
  try { return JSON.parse(CacheService.getScriptCache().get('online') || '{}') || {}; } catch (e) { return {}; }
}
function onlineSave_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) return online_();
  try {
    var map = online_(), now = Date.now();
    Object.keys(map).forEach(function (e) { if (now - map[e].at > ONLINE_SEC * 1000) delete map[e]; });
    fn(map, now);
    CacheService.getScriptCache().put('online', JSON.stringify(map), 21600);
    return map;
  } finally { lock.releaseLock(); }
}
function ping_(user, p) {
  p = p || {};
  var map = onlineSave_(function (m, now) {
    var old = m[user.email] || {};
    m[user.email] = { at: now, since: old.since || now, tier: user.tier, ev: clean_(p.ev, 20), pg: clean_(p.pg, 20) };
  });
  if (user.role !== 'admin') return null;
  var u = users_(), now = Date.now();
  return Object.keys(map).filter(function (e) { return now - map[e].at <= ONLINE_SEC * 1000; }).sort().map(function (e) {
    var m = map[e];
    return { email: e, name: (u[e] && u[e].name) || '', tier: m.tier, ev: m.ev, pg: m.pg,
      ago: Math.max(0, Math.round((now - m.at) / 1000)), mins: Math.round((now - (m.since || m.at)) / 60000) };
  });
}
function offline_(email) {
  onlineSave_(function (m) { delete m[email]; });
}

// ---------- audit log: one spreadsheet for every change, sign-in and rights edit ----------
var AUDIT_HEAD = ['เวลา / Time', 'อีเมล / Email', 'การกระทำ / Action', 'งาน / Event', 'ที่นั่ง หรือ ผู้ใช้ / Seats or user', 'รายละเอียด / Details'];
function auditSheet_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('AUDIT_SHEET'), ss;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create('Opera Siam Dashboard · Audit log');
    props.setProperty('AUDIT_SHEET', ss.getId());
    var sh0 = ss.getSheets()[0];
    sh0.setName('Audit');
    sh0.getRange(1, 1, 1, AUDIT_HEAD.length).setValues([AUDIT_HEAD]).setFontWeight('bold');
    sh0.setFrozenRows(1);
  }
  return ss.getSheetByName('Audit') || ss.getSheets()[0];
}
function audit_(email, action, ev, target, details) {
  try { auditSheet_().appendRow([new Date(), email, action, ev || '', clean_(target, 300), clean_(details, 500)]); }
  catch (e) { console.warn('audit failed: ' + e); }
}
function auditList_(user, p) {
  need_(user, 'audit');
  var sh = auditSheet_(), last = sh.getLastRow();
  if (last < 2) return [];
  var n = Math.min(1500, last - 1);
  return sh.getRange(last - n + 1, 1, n, AUDIT_HEAD.length).getValues().reverse().map(function (r) {
    return [iso_(r[0]), String(r[1]), String(r[2]), String(r[3]), String(r[4]), String(r[5])];
  });
}

function auth_(token) {
  if (!token || typeof token !== 'string' || token.length > 4096) throw new Error('signin');
  if (token.indexOf('s_') === 0) {
    var raw = PropertiesService.getScriptProperties().getProperty('sess_' + hash_(token));
    if (!raw) throw new Error('signin');
    var ses = JSON.parse(raw);
    if (!(ses.exp > Date.now())) { dropSession_(token); throw new Error('signin'); }
    return role_(ses.email);
  }
  var cache = CacheService.getScriptCache();
  var key = 'tk_' + Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token));
  var email = cache.get(key);
  if (!email) {
    var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token),
      { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) throw new Error('signin');
    var t = JSON.parse(res.getContentText());
    var cid = PropertiesService.getScriptProperties().getProperty('CLIENT_ID');
    if (!cid || t.aud !== cid) throw new Error('signin');
    if (String(t.email_verified) !== 'true') throw new Error('signin');
    var left = Number(t.exp) - Date.now() / 1000;
    if (!(left > 30)) throw new Error('signin');
    email = String(t.email).toLowerCase();
    cache.put(key, email, Math.min(Math.floor(left) - 30, 21600));
  }
  return role_(email);
}

// ---------- reading ----------
function rows_(ss, name) {
  var sh = ss.getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues();
}

function iso_(v) {
  return v instanceof Date ? v.toISOString() : (v ? String(v) : '');
}

function seatList_(v) {
  return String(v || '').split(/[\s,\/·]+/).map(function (s) { return s.trim(); })
    .filter(function (s) { return /^(\d[A-Z]{1,2}\d+|[A-Z]\d+-\d+)$/.test(s); });   // 1A6, or L1-3 (Valentine)
}

function mask_(name) {
  name = String(name || '').trim();
  if (!name) return '';
  return name.split(/\s+/).map(function (w, i) { return i === 0 ? w : w.charAt(0) + '***'; }).join(' ');
}

function data_(ev, user) {
  if (ev.cf) return cfData_(ev, user);
  var ss = SpreadsheetApp.openById(ev.sheet);
  var admin = user.role === 'admin', contacts = user.can.indexOf('contacts') >= 0;
  var seats = seatRows_(ss);
  // Orders: only what the dashboard needs. E-mail and phone go to admins only (Orders page).
  var orders = rows_(ss, 'Orders').filter(function (r) { return r[0]; }).map(function (r) {
    var o = {
      id: String(r[0]), t: iso_(r[1]), name: admin ? String(r[2]) : mask_(r[2]),
      seats: seatList_(r[6]), full: Number(r[7]) || 0, paid: Number(r[8]) || 0,
      st: String(r[9]), ok: r[12] === true || String(r[9]).indexOf('ยืนยัน') >= 0,
      at: iso_(r[14]), code: String(r[16] || ''), disc: Number(r[17]) || 0,
      pay: String(r[18] || ''), src: String(r[21] || ''),
      // filled by the booking script from Beam at confirm time: W method (CARD · VISA / QR_PROMPT_PAY), X fee incl. VAT, Y net
      pm: String(r[22] || ''), fee: r[23] === '' || r[23] == null ? null : Number(r[23]), net: r[24] === '' || r[24] == null ? null : Number(r[24])
    };
    if (admin) o.inv = String(r[13] || '');
    if (contacts) { o.email = String(r[3] || ''); o.tel = String(r[4] || ''); }
    return o;
  });
  var vip = vipRows_(ss).map(function (v) { return v.o; });
  // Tickets: [token, order, seat, name, checked-in time, status]. Counts only; tokens never leave here.
  // scans: [time, seat, name, order] for the Check-in page (names masked for viewers)
  var tix = { valid: 0, inn: 0, last: '', scans: [] };
  rows_(ss, 'Tickets').forEach(function (r) {
    if (!r[0] || String(r[5]) !== 'ใช้ได้') return;
    tix.valid++;
    if (r[4]) {
      tix.inn++; var a = iso_(r[4]); if (a > tix.last) tix.last = a;
      tix.scans.push([a, String(r[2]), admin ? String(r[3]) : mask_(r[3]), String(r[1])]);
    }
  });
  var xused = ev.extra ? tixRows_(ss).map(function (t) { return t.seat; }).filter(isExtra_) : []; // extra chairs a performer already has
  tix.scans.sort(function (x, y) { return x[0] < y[0] ? 1 : -1; });
  tix.scans = tix.scans.slice(0, 2000);
  var log = [];
  if (user.can.indexOf('audit') >= 0) {
    log = rows_(ss, LOG_TAB).slice(-40).reverse().map(function (r) {
      return [iso_(r[0]), String(r[1]), String(r[2]), String(r[3]), String(r[4])];
    });
  }
  return { now: new Date().toISOString(), earlyEnd: ev.earlyEnd, role: user.role, tier: user.tier, can: user.can, seats: seats,
    orders: orders, vip: vip, log: log, tix: tix, xused: xused, other: otherRev_()[ev.key] || null, rec: ev.record ? recRows_(ss) : null };
}

function cfData_(ev, user) {
  var admin = user.role === 'admin', contacts = user.can.indexOf('contacts') >= 0;
  var d = cf_(ev, 'data');
  var orders = d.orders.map(function (o) {
    if (!admin) o.name = mask_(o.name);
    if (!contacts) { delete o.email; delete o.tel; }
    return o;
  });
  d.tix.scans = d.tix.scans.map(function (x) { return [x[0], x[1], admin ? x[2] : mask_(x[2]), x[3]]; });
  var ss = SpreadsheetApp.openById(ev.sheet);
  var vip = vipRows_(ss).map(function (v) { return v.o; });
  var log = [];
  if (user.can.indexOf('audit') >= 0) {
    log = rows_(ss, LOG_TAB).slice(-40).reverse().map(function (r) {
      return [iso_(r[0]), String(r[1]), String(r[2]), String(r[3]), String(r[4])];
    });
  }
  return { now: d.now, earlyEnd: ev.earlyEnd, role: user.role, tier: user.tier, can: user.can, seats: d.seats,
    orders: orders, vip: vip, log: log, tix: d.tix, other: otherRev_()[ev.key] || null, backend: 'cloudflare' };
}

// Record tab of a finished event: totals only, no buyer data
function recRows_(ss) {
  var o = {};
  rows_(ss, 'Record').forEach(function (r) { if (r[0]) { try { o[String(r[0])] = JSON.parse(String(r[1])); } catch (e) { o[String(r[0])] = String(r[1]); } } });
  return o;
}

// Seats: [id, status 0 free / 1 checking out / 2 sold / 3 held, tag]
function seatRows_(ss) {
  return rows_(ss, 'Seats').filter(function (r) { return r[0]; }).map(function (r) {
    var s = String(r[4]);
    return [String(r[0]), s === ST.SOLD ? 2 : s === ST.HELD ? 1 : s === ST.RES ? 3 : 0, String(r[5] || '')];
  });
}

// Light call for the Seat Map page: seat states only, polled every few seconds while someone is selecting.
function seats_(ev) {
  if (ev.cf) return cf_(ev, 'seats');
  return { now: new Date().toISOString(), seats: seatRows_(SpreadsheetApp.openById(ev.sheet)) };
}

// hold / VIP / release for a Cloudflare event: the Worker takes each seat in one database step and lists the
// seats a customer got first; the VIP tab and AdminLog stay in the dashboard sheet.
function cfAdmin_(user, ev, op, p) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.openById(ev.sheet), vipSh = vipSheet_(ss), logSh = logSheet_(ss), now = new Date();
    var seats = (p.seats || []).map(String).filter(function (s) { return /^[0-9A-Z]{2,8}$/.test(s); });
    if (!seats.length || seats.length > 60) throw new Error('noseats');
    if (op === 'hold' || op === 'vip') {
      var tag, guestName, stv, pr;
      if (op === 'vip') {
        guestName = clean_(p.guest, 120);
        if (!guestName) throw new Error('noguest');
        stv = VIP_STATUS.indexOf(p.st) >= 0 && p.st !== 'ยกเลิก' ? p.st : VIP_STATUS[0];
        pr = stv === VIP_STATUS[0] ? 0 : Math.max(0, Number(p.price) || 0);
        tag = vipNext_(ss, ev);
      } else {
        tag = 'HOLD · ' + user.email.split('@')[0] + (p.note ? ' · ' + clean_(p.note, 80) : '');
      }
      var r = cf_(ev, 'hold', { seats: seats, tag: tag, who: user.email });
      if (!r.seats.length) throw new Error('busy:' + r.failed.join(','));
      if (op === 'vip') {
        vipSh.appendRow([tag, now, clean_(p.group, 80), guestName, seatCell_(r.seats), r.seats.length, pr,
          pr * r.seats.length, stv, clean_(p.note, 500), user.email, now]);
        logRow_(logSh, ev.key, [now, user.email, 'VIP / บัตรเชิญ', r.seats.join(', '), tag + ' · ' + guestName + ' · ' + stv + (pr ? ' · ฿' + pr : '')]);
      } else {
        logRow_(logSh, ev.key, [now, user.email, 'กันที่ / Hold', r.seats.join(', '), clean_(p.note, 200)]);
      }
      if (r.failed.length) logRow_(logSh, ev.key, [now, user.email, 'ไม่ได้ / Not saved (taken)', r.failed.join(', '), tag]);
      return { tag: tag, seats: r.seats, failed: r.failed };
    }
    if (op === 'release') {
      tixVoidFor_(ev, ss, seats, user.email);
      cf_(ev, 'release', { seats: seats, who: user.email });
      vipRows_(ss).forEach(function (v) {
        if (v.o.st === 'ยกเลิก') return;
        var keep = v.o.seats.filter(function (s) { return seats.indexOf(s) < 0; });
        if (keep.length === v.o.seats.length) return;
        var gone = v.o.seats.filter(function (s) { return seats.indexOf(s) >= 0; });
        var note = (v.o.note ? v.o.note + ' · ' : '') + 'ปล่อย ' + gone.join(', ');
        if (keep.length) {
          vipSh.getRange(v.row, 5, 1, 4).setValues([[seatCell_(keep), keep.length, v.o.price, v.o.price * keep.length]]);
          vipSh.getRange(v.row, 10, 1, 3).setValues([[note, v.o.by, now]]);
        } else {
          vipSh.getRange(v.row, 9, 1, 4).setValues([['ยกเลิก', note, v.o.by, now]]);
        }
      });
      logRow_(logSh, ev.key, [now, user.email, 'ปล่อยที่ / Release', seats.join(', '), clean_(p.note, 200)]);
      return { seats: seats };
    }
    throw new Error('unknown op');
  } finally {
    lock.releaseLock();
  }
}

function vipSheet_(ss) {
  var sh = ss.getSheetByName(VIP_TAB);
  if (!sh) {
    sh = ss.insertSheet(VIP_TAB);
    sh.getRange(1, 1, 1, VIP_HEAD.length).setValues([VIP_HEAD]).setFontWeight('bold').setBackground('#f3e9ff');
    sh.setFrozenRows(1);
    sh.setColumnWidth(4, 220); sh.setColumnWidth(5, 220); sh.setColumnWidth(10, 260);
    sh.getRange(2, 9, 999, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(VIP_STATUS, true).setAllowInvalid(true).build());
  }
  return sh;
}

function vipRows_(ss) {
  var sh = ss.getSheetByName(VIP_TAB);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, VIP_HEAD.length).getValues().map(function (r, i) {
    return { row: i + 2, o: {
      id: String(r[0]), t: iso_(r[1]), group: String(r[2]), guest: String(r[3]), seats: seatList_(r[4]),
      qty: Number(r[5]) || 0, price: Number(r[6]) || 0, total: Number(r[7]) || 0,
      st: String(r[8]), note: String(r[9]), by: String(r[10]), upd: iso_(r[11]) } };
  }).filter(function (v) { return v.o.id || v.o.guest; });
}

function vipNext_(ss, ev) {
  var n = 1;
  vipRows_(ss).forEach(function (v) { var m = v.o.id.match(/(\d+)$/); if (m) n = Math.max(n, Number(m[1]) + 1); });
  return ev.vipPrefix + ('000' + n).slice(-3);
}

// as text: a lone seat like 1E12 would otherwise be stored as the number 1e+12
function seatCell_(ids) { return "'" + ids.join(', '); }

// ---------- QR tickets of guests (VIP tab orders) ----------
// A normal ticket, one per seat, order = the VIP id: a row in the booking sheet's Tickets tab, or in the Worker's database.
// It scans at the door like a bought one. Nothing is e-mailed: staff open it from the Orders page.
function tixOn_(ev) { return !!(ev.booking || ev.cf); }
function tixRows_(ss) {
  var sh = ss.getSheetByName('Tickets'), n = sh.getLastRow();
  return n < 2 ? [] : sh.getRange(2, 1, n - 1, 6).getValues().map(function (r, i) {
    return { row: i + 2, token: String(r[0]), order: String(r[1]), seat: String(r[2]), name: String(r[3]), inn: r[4], ok: String(r[5]) === 'ใช้ได้' };
  }).filter(function (t) { return t.token && t.ok; });
}
/** Makes what is missing and returns all: [{seat, qr}]. Calling it again never makes a second ticket for a seat. */
function tixMake_(ev, ss, id, seats, name, who) {
  if (!tixOn_(ev)) return [];
  if (ev.cf) return cf_(ev, 'guestTickets', { order: id, make: seats, name: name, who: who });
  var sh = ss.getSheetByName('Tickets'), have = {};
  var look = function () {
    have = {};
    tixRows_(ss).forEach(function (t) {
      if (seats.indexOf(t.seat) < 0) return;
      if (t.order !== id) throw new Error(t.seat.slice(1) + ' already has a ticket (' + t.order + ')');
      have[t.seat] = t.token;
    });
    return seats.filter(function (s) { return !have[s]; });
  };
  // the booking project adds rows here too, with its own lock: look again after writing, and add once more if a row got lost
  for (var i = 0, miss = look(); miss.length; i++, miss = look()) {
    if (i === 3) throw new Error('Could not save the ticket. Please try again');
    miss.forEach(function (s) { sh.appendRow([token_(), id, "'" + s, name, '', 'ใช้ได้']); });
    SpreadsheetApp.flush();
  }
  return seats.map(function (s) { return { seat: s, qr: ev.booking + '?t=' + have[s] }; });
}
// 24 hex characters; starts with a letter, so the sheet never reads it as a number
function token_() { return 'abcdef'.charAt(Math.floor(Math.random() * 6)) + Utilities.getUuid().replace(/-/g, '').slice(9, 32); }
/** The QR codes of these seats stop working. Called before the seats go back on sale; refuses a guest who is already inside. */
function tixVoid_(ev, ss, id, seats, who) {
  if (!tixOn_(ev)) return;
  if (ev.cf) return cf_(ev, 'guestTickets', { order: id, off: seats, who: who });
  var t = tixRows_(ss).filter(function (x) { return x.order === id && seats.indexOf(x.seat) >= 0; });
  var inn = t.filter(function (x) { return x.inn; });
  if (inn.length) throw new Error('Already checked in at the door: ' + inn.map(function (x) { return x.seat.slice(1); }).join(', '));
  t.forEach(function (x) { ss.getSheetByName('Tickets').getRange(x.row, 6).setValue('ยกเลิก'); });
}
function tixVoidFor_(ev, ss, seats, who) {
  vipRows_(ss).forEach(function (v) {
    var gone = v.o.st === 'ยกเลิก' ? [] : v.o.seats.filter(function (s) { return seats.indexOf(s) >= 0; });
    if (gone.length) tixVoid_(ev, ss, v.o.id, gone, who);
  });
}
/** p: {id}. The QR is a way in, so only people with the VIP & comps right get it. */
function guestTickets_(user, ev, p) {
  noRecord_(ev);
  need_(user, 'vip');
  if (!tixOn_(ev)) throw new Error('No QR tickets for this event');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.openById(ev.sheet);
    var v = vipRows_(ss).filter(function (x) { return x.o.id === String(p && p.id) && x.o.st !== 'ยกเลิก'; })[0];
    if (!v || !v.o.seats.length) throw new Error('This order was cancelled');
    return tixMake_(ev, ss, v.o.id, v.o.seats, v.o.guest, user.email);
  } finally { lock.releaseLock(); }
}

function logSheet_(ss) {
  var sh = ss.getSheetByName(LOG_TAB);
  if (!sh) {
    sh = ss.insertSheet(LOG_TAB);
    sh.getRange(1, 1, 1, LOG_HEAD.length).setValues([LOG_HEAD]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

// ---------- admin actions ----------
// every row in the event's AdminLog tab is also copied to the audit log
function logRow_(logSh, evKey, row) {
  logSh.appendRow(row);
  audit_(row[1], row[2], evKey, row[3], row[4]);
}

// Money sold outside this system (e.g. Ticketmelon phase 1 of Carols), typed in by an owner.
// Script Property OTHER_REV = {event: {gross, fee, gw, label, note, by, at}} · all amounts incl. VAT
function otherRev_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('OTHER_REV') || '{}') || {}; } catch (e) { return {}; }
}
function otherRevSave_(user, ev, p) {
  noRecord_(ev);
  if (user.tier !== 'owner') throw new Error('readonly');
  p = p || {};
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var all = otherRev_(), before = JSON.stringify(all[ev.key] || null);
    var gross = Math.max(0, Number(p.gross) || 0), fee = Math.max(0, Number(p.fee) || 0), gw = Math.max(0, Number(p.gw) || 0);
    if (!gross && !fee && !gw) delete all[ev.key];
    else all[ev.key] = { gross: gross, fee: fee, gw: gw, label: clean_(p.label || 'Other channel', 60), note: clean_(p.note, 200), by: user.email, at: new Date().toISOString() };
    PropertiesService.getScriptProperties().setProperty('OTHER_REV', JSON.stringify(all));
    audit_(user.email, 'รายได้ช่องทางอื่น / Other revenue', ev.key, '', before + ' → ' + JSON.stringify(all[ev.key] || null));
    return all[ev.key] || null;
  } finally { lock.releaseLock(); }
}
// ---------- Meta Ads record (Marketing tools) ----------
// Read only towards Meta: this file never creates, changes, pauses or publishes an ad.
// The numbers live in a private sheet (META_SHEET), because everything in the repo is public.
//   Ads   = one row per ad, lifetime totals.   Daily = one row per ad per Bangkok day.
// Meta closes its day at 15:00 Bangkok time (the ad account runs on US Pacific time), so Daily is built from
// Meta's hourly figures moved to Bangkok time; start and end dates on the page come from Daily.
var META_ACT = 'act_67099465', META_API = 'https://graph.facebook.com/v26.0/', META_MIN = 60;   // minutes between refreshes
var META_AD_HEAD = ['Event', 'Campaign', 'Ad set', 'Ad ID', 'Ad', 'Status', 'Spend (THB)', 'Impressions', 'Reach', 'Link clicks', 'Website visits', 'Purchases (Meta)', 'Purchase value (Meta)', 'Orders (tickets system)', 'Sales THB (tickets system)', 'Updated'];
var META_DAY_HEAD = ['Date (Bangkok)', 'Ad ID', 'Spend (THB)', 'Impressions'];
// campaign name -> event(s). A new event needs one line here; a campaign that matches nothing is reported on the page.
var META_CAMPAIGNS = [
  [/^NY27/i, 'nyc2027'], [/^Carol26/i, 'carols2026'], [/^(B9|Daiku)/i, 'daiku2026'],
  [/^(FD27|Fidelio)/i, 'fidelio2027'], [/^(JW27|Infinite|John ?Williams)/i, 'jw2027'],
  [/^(LV27|Love|Valentine)/i, 'love2027 love2027sat']   // one campaign sells both Valentine days
];
function metaEvent_(campaign) {
  for (var i = 0; i < META_CAMPAIGNS.length; i++) if (META_CAMPAIGNS[i][0].test(campaign)) return META_CAMPAIGNS[i][1];
  return '';
}
function metaBook_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('META_SHEET'), ss;
  if (id) return SpreadsheetApp.openById(id);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    id = props.getProperty('META_SHEET');
    if (id) return SpreadsheetApp.openById(id);
    ss = SpreadsheetApp.create('Opera Siam Dashboard · Meta Ads');
    var ads = ss.getSheets()[0].setName('Ads'), day = ss.insertSheet('Daily');
    ads.getRange('D:D').setNumberFormat('@'); day.getRange('A:B').setNumberFormat('@');   // ids and dates stay text
    ads.getRange(1, 1, 1, META_AD_HEAD.length).setValues([META_AD_HEAD]).setFontWeight('bold'); ads.setFrozenRows(1);
    day.getRange(1, 1, 1, META_DAY_HEAD.length).setValues([META_DAY_HEAD]).setFontWeight('bold'); day.setFrozenRows(1);
    props.setProperty('META_SHEET', ss.getId());
    return ss;
  } finally { lock.releaseLock(); }
}
function metaRows_(sh, w) {
  var n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2, 1, n, w).getValues() : [];
}
function metaDay_(v) { return v instanceof Date ? Utilities.formatDate(v, 'Asia/Bangkok', 'yyyy-MM-dd') : String(v); }
function metaAds_(user, ev) {
  if (user.tier !== 'owner') throw new Error('readonly');
  var props = PropertiesService.getScriptProperties(), auto = !!props.getProperty('META_TOKEN'), err = '';
  if (auto) { try { metaRefresh_(props); } catch (e) { err = 'Meta did not answer'; console.warn('meta refresh: ' + metaSafe_(e)); } }
  var ss = metaBook_(), num = function (v) { return v === '' || v == null ? null : Number(v); }, ids = {}, lost = {}, at = '';
  var ads = [];
  metaRows_(ss.getSheetByName('Ads'), META_AD_HEAD.length).forEach(function (r) {
    if (!r[3]) return;
    if (!r[0]) lost[r[1]] = 1;
    if (String(r[0]).split(' ').indexOf(ev.key) < 0) return;
    ids[String(r[3])] = 1;
    ads.push({ campaign: String(r[1]), set: String(r[2]), id: String(r[3]), name: String(r[4]), status: String(r[5]),
      spend: num(r[6]), impr: num(r[7]), reach: num(r[8]), clicks: num(r[9]), lpv: num(r[10]), pur: num(r[11]), val: num(r[12]),
      orders: num(r[13]), sales: num(r[14]) });
    var u = iso_(r[15]); if (u > at) at = u;
  });
  var daily = metaRows_(ss.getSheetByName('Daily'), META_DAY_HEAD.length).filter(function (r) { return ids[String(r[1])]; })
    .map(function (r) { return [metaDay_(r[0]), String(r[1]), Number(r[2]) || 0, Number(r[3]) || 0]; });
  return { ads: ads, daily: daily, at: at, auto: auto, err: err, lost: Object.keys(lost) };
}
function metaSafe_(e) { return String(e && e.message || e).replace(/access_token=[^&\s]+/g, 'access_token=…').slice(0, 300); }
function metaGet_(token, path, q) {
  var url = META_API + path + '?' + Object.keys(q).map(function (k) { return k + '=' + encodeURIComponent(q[k]); }).join('&'), out = [];
  for (var i = 0; url && i < 40; i++) {
    var res = UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
    var j = JSON.parse(res.getContentText() || '{}');
    if (j.error || !j.data) throw new Error('Meta ' + res.getResponseCode() + ' ' + (j.error && j.error.message || ''));
    out = out.concat(j.data);
    url = j.paging && j.paging.next || '';
  }
  if (url) throw new Error('Meta: too many pages');   // never save a half-read report
  return out;
}
// Meta hour (US Pacific) -> Bangkok date. Reads the real offset, so summer time is handled too.
function metaBkk_(day, hour) {
  var p = day.split('-').map(Number), h = Number(hour), guess = Date.UTC(p[0], p[1] - 1, p[2], h + 8);
  var off = Number(Utilities.formatDate(new Date(guess), 'America/Los_Angeles', 'Z')) / 100;   // -8 or -7
  return Utilities.formatDate(new Date(Date.UTC(p[0], p[1] - 1, p[2], h - off)), 'Asia/Bangkok', 'yyyy-MM-dd');
}
function metaRefresh_(props) {
  var last = Number(props.getProperty('META_AT')) || 0;
  if (Date.now() - last < META_MIN * 60000) return;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(500)) return;   // someone else is refreshing (or selling): show what we have
  try { props.setProperty('META_AT', String(Date.now())); } finally { lock.releaseLock(); }   // next try in an hour, also after an error
  var token = props.getProperty('META_TOKEN'), ss = metaBook_(), shA = ss.getSheetByName('Ads'), shD = ss.getSheetByName('Daily');
  var act = function (list, type) { var x = (list || []).filter(function (a) { return a.action_type === type; })[0]; return x ? Number(x.value) : ''; };
  var ins = metaGet_(token, META_ACT + '/insights', { level: 'ad', date_preset: 'maximum', limit: 200,
    fields: 'campaign_name,adset_name,ad_id,ad_name,spend,impressions,reach,inline_link_clicks,actions,action_values' });
  var st = {};
  metaGet_(token, META_ACT + '/ads', { fields: 'id,effective_status', limit: 200 }).forEach(function (a) { st[a.id] = a.effective_status; });
  // Daily: keep closed days, re-read the last 3 (Meta corrects recent days). First Meta day is only half a Bangkok day, so keep the old row for it.
  var old = metaRows_(shD, META_DAY_HEAD.length).map(function (r) { return [metaDay_(r[0]), String(r[1]), r[2], r[3]]; });
  var newest = old.reduce(function (m, r) { return r[0] > m ? r[0] : m; }, ''), q = { level: 'ad', time_increment: 1, limit: 500,
    fields: 'ad_id,spend,impressions', breakdowns: 'hourly_stats_aggregated_by_advertiser_time_zone' }, from = '';
  if (newest) {
    from = Utilities.formatDate(new Date(Date.parse(newest + 'T12:00:00Z') - 3 * 864e5), 'UTC', 'yyyy-MM-dd');
    q.time_range = JSON.stringify({ since: from, until: Utilities.formatDate(new Date(), 'America/Los_Angeles', 'yyyy-MM-dd') });
  } else q.date_preset = 'maximum';
  var by = {};
  metaGet_(token, META_ACT + '/insights', q).forEach(function (r) {
    var d = metaBkk_(r.date_start, r.hourly_stats_aggregated_by_advertiser_time_zone.slice(0, 2)), k = d + '|' + r.ad_id;
    if (d <= from) return;
    by[k] = by[k] || [d, r.ad_id, 0, 0]; by[k][2] += Number(r.spend) || 0; by[k][3] += Number(r.impressions) || 0;
  });
  var day = old.filter(function (r) { return !from ? false : r[0] <= from; }).concat(Object.keys(by).sort().map(function (k) {
    var r = by[k]; r[2] = Math.round(r[2] * 100) / 100; return r; }));
  var keep = {}, now = new Date();
  metaRows_(shA, META_AD_HEAD.length).forEach(function (r) { if (r[3]) keep[String(r[3])] = r; });
  ins.forEach(function (a) {
    var o = keep[a.ad_id] || [], s = st[a.ad_id] || '';
    keep[a.ad_id] = [metaEvent_(a.campaign_name), a.campaign_name, a.adset_name, a.ad_id, a.ad_name, s === 'ACTIVE' ? 'active' : 'off',
      Number(a.spend) || 0, Number(a.impressions) || 0, Number(a.reach) || 0, a.inline_link_clicks == null ? '' : Number(a.inline_link_clicks),
      act(a.actions, 'landing_page_view'), act(a.actions, 'omni_purchase'), act(a.action_values, 'omni_purchase'),
      o[13] == null ? '' : o[13], o[14] == null ? '' : o[14], now];
  });
  metaPut_(shA, Object.keys(keep).map(function (k) { return keep[k]; }), META_AD_HEAD.length);
  metaPut_(shD, day, META_DAY_HEAD.length);
}
function metaPut_(sh, rows, w) {
  var had = sh.getLastRow() - 1;
  if (!rows.length) return;
  sh.getRange(2, 1, rows.length, w).setValues(rows);
  if (had > rows.length) sh.getRange(rows.length + 2, 1, had - rows.length, w).clearContent();
}

// ---------- ticket prices: editable while the event is a draft, locked for good once it sells ----------
// Prices live in the event sheet, tab PRICE_TAB: A zone id · B name · C regular · D early bird ('' = none) · E early bird until (row 2).
// The booking backend reads the same tab, so what is saved here is what customers pay.
// Lock (Script Property PRICELOCK = {event: {at, by, why}}) is one way: set automatically by the first paid
// order, or by a person with the prices right pressing "Published" or "Ads are out". Nobody can unlock from the dashboard.
var PRICE_TAB = 'ราคาบัตร / Prices';
var PRICE_HEAD = ['โซน / Zone', 'ชื่อ / Name', 'ราคาปกติ / Regular', 'Early Bird', 'Early Bird ถึง / until'];
var LOCK_WHY = { sale: 'First ticket sold', published: 'Published / on sale', ads: 'Ads or promotion already out' };

function priceLocks_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('PRICELOCK') || '{}') || {}; } catch (e) { return {}; }
}
function setPriceLock_(ev, by, why, extra) {
  var all = priceLocks_();
  if (all[ev.key]) return all[ev.key];
  all[ev.key] = { at: new Date().toISOString(), by: by, why: why, extra: clean_(extra, 80) };
  PropertiesService.getScriptProperties().setProperty('PRICELOCK', JSON.stringify(all));
  audit_(by, 'ล็อกราคา / Prices locked', ev.key, '', (LOCK_WHY[why] || why) + (extra ? ' · ' + extra : ''));
  return all[ev.key];
}
// first paid order (money received, any later status) locks the prices
function firstSale_(ss) {
  var first = null;
  rows_(ss, 'Orders').forEach(function (r) {
    if (!r[0] || !(Number(r[8]) > 0)) return;
    var t = iso_(r[1]);
    if (!first || t < first.t) first = { id: String(r[0]), t: t };
  });
  return first;
}
function priceLock_(user, ev, why) {
  noRecord_(ev);
  need_(user, 'prices');
  if (why !== 'published' && why !== 'ads') throw new Error('bad');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { setPriceLock_(ev, user.email, why, ''); } finally { lock.releaseLock(); }
  return prices_(user, ev);
}
function lockState_(ev, ss) {
  if (ev.record) return { at: '2026-11-21T11:00:00.000Z', by: 'system', why: 'Event finished' };
  var l = priceLocks_()[ev.key];
  if (l) return l;
  var f = ev.cf ? cf_(ev, 'data').first_paid : firstSale_(ss);
  if (!f) return null;
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { return setPriceLock_(ev, 'system', 'sale', f.id); } finally { lock.releaseLock(); }
}
function priceSheet_(ss, ev) {
  var sh = ss.getSheetByName(PRICE_TAB);
  if (!sh) {
    sh = ss.insertSheet(PRICE_TAB);
    sh.getRange(1, 1, 1, PRICE_HEAD.length).setValues([PRICE_HEAD]).setFontWeight('bold').setBackground('#fff3c4');
    sh.setFrozenRows(1);
    var z = (ev.zones || []).map(function (r, i) { return [r[0], r[1], r[2], r[3], i === 0 ? (ev.earlyEnd || '') : '']; });
    sh.getRange(2, 5, 50, 1).setNumberFormat('@');
    if (z.length) sh.getRange(2, 1, z.length, 5).setValues(z);
  }
  return sh;
}
function readPrices_(ss, ev) {
  var sh = priceSheet_(ss, ev), until = '';
  var zones = rows_(ss, PRICE_TAB).filter(function (r) { return String(r[0]).trim(); }).map(function (r, i) {
    if (i === 0) until = iso_(r[4]);
    return { id: String(r[0]).trim(), name: String(r[1]), full: Number(r[2]) || 0, eb: r[3] === '' || r[3] == null ? null : Number(r[3]) || null };
  });
  return { zones: zones, ebUntil: until };
}
function prices_(user, ev) {
  var ss = SpreadsheetApp.openById(ev.sheet), p = readPrices_(ss, ev), l = lockState_(ev, ss);
  return { zones: p.zones, ebUntil: p.ebUntil, lock: l ? { at: l.at, by: l.by, why: LOCK_WHY[l.why] || l.why, extra: l.extra || '' } : null,
    canEdit: !l && user.can.indexOf('prices') >= 0 };
}
function pubPrices_(ev) {
  var ss = SpreadsheetApp.openById(ev.sheet), p = readPrices_(ss, ev);
  return { zones: p.zones.map(function (z) { return { id: z.id, name: z.name, full: z.full, eb: z.eb }; }), ebUntil: p.ebUntil };
}
function priceSave_(user, ev, p) {
  noRecord_(ev);
  need_(user, 'prices');
  p = p || {};
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.openById(ev.sheet);
    // checked again inside the lock: a sale that came in a second ago wins
    if (priceLocks_()[ev.key]) throw new Error('pricelocked');
    var f = firstSale_(ss);
    if (f) { setPriceLock_(ev, 'system', 'sale', f.id); throw new Error('pricelocked'); }
    var old = readPrices_(ss, ev), byId = {};
    old.zones.forEach(function (z) { byId[z.id] = z; });
    var inp = p.zones || [], seen = {};
    if (!inp.length || inp.length !== old.zones.length) throw new Error('badprice');
    var rows = inp.map(function (z) {
      var id = String(z.id || ''), o = byId[id];
      if (!o || seen[id]) throw new Error('badprice');
      seen[id] = 1;
      var full = Math.round(Number(z.full)), eb = z.eb === '' || z.eb == null ? '' : Math.round(Number(z.eb));
      if (!(full > 0 && full <= 100000)) throw new Error('badprice');
      if (eb !== '' && !(eb > 0 && eb < full)) throw new Error('badeb');
      return [id, clean_(z.name, 40) || o.name, full, eb, ''];
    });
    var until = String(p.ebUntil || '').trim();
    if (until && isNaN(Date.parse(until))) throw new Error('baddate');
    rows[0][4] = until;
    var sh = priceSheet_(ss, ev);
    sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, rows.length), 5).clearContent();
    sh.getRange(2, 5, rows.length, 1).setNumberFormat('@');
    sh.getRange(2, 1, rows.length, 5).setValues(rows);
    var diff = rows.map(function (r) {
      var o = byId[r[0]], d = [];
      if (o.full !== r[2]) d.push(o.full + '→' + r[2]);
      if ((o.eb || '') !== r[3]) d.push('EB ' + (o.eb || '-') + '→' + (r[3] || '-'));
      if (o.name !== r[1]) d.push('"' + o.name + '"→"' + r[1] + '"');
      return d.length ? r[1] + ' ' + d.join(' ') : '';
    }).filter(String);
    if (old.ebUntil !== until) diff.push('EB until ' + (old.ebUntil || '-') + '→' + (until || '-'));
    audit_(user.email, 'แก้ราคา / Prices', ev.key, '', diff.join(' · ') || 'no change');
  } finally { lock.releaseLock(); }
  return prices_(user, ev);
}

function clean_(s, n) {
  return String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').replace(/^[=+\-@]+/, '').trim().slice(0, n || 200);
}

function noRecord_(ev) { if (ev.record) throw new Error('readonly'); }

function admin_(user, ev, op, p) {
  noRecord_(ev);
  need_(user, op === 'vip' || op === 'vipUpdate' ? 'vip' : 'seats');
  p = p || {};
  if (ev.cf && op !== 'vipUpdate') return cfAdmin_(user, ev, op, p);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.openById(ev.sheet);
    var seatSh = ss.getSheetByName('Seats');
    var vals = seatSh.getRange(2, 1, seatSh.getLastRow() - 1, 6).getValues();
    var idx = {};
    vals.forEach(function (r, i) { if (r[0]) idx[String(r[0])] = i; });
    var now = new Date();
    var vipSh = vipSheet_(ss);
    var logSh = logSheet_(ss);
    var result = {};

    if (op === 'vipUpdate') {
      var vr = vipRows_(ss).filter(function (v) { return v.o.id === String(p.id); })[0];
      if (!vr) throw new Error('notfound');
      var st = VIP_STATUS.indexOf(p.st) >= 0 ? p.st : vr.o.st;
      if (st === 'ยกเลิก') throw new Error('use release');
      var price = p.price != null ? Math.max(0, Number(p.price) || 0) : vr.o.price;
      if (st === 'บัตรเชิญ (ฟรี)') price = 0;
      var guest = p.guest != null ? clean_(p.guest, 120) : vr.o.guest;
      var group = p.group != null ? clean_(p.group, 80) : vr.o.group;
      var note = p.note != null ? clean_(p.note, 500) : vr.o.note;
      vipSh.getRange(vr.row, 3, 1, 10).setValues([[group, guest, seatCell_(vr.o.seats), vr.o.seats.length,
        price, price * vr.o.seats.length, st, note, vr.o.by, now]]);
      logRow_(logSh, ev.key, [now, user.email, 'แก้ VIP / Edit VIP', vr.o.seats.join(', '),
        vr.o.id + ' · ' + guest + ' · ' + st + (price ? ' · ฿' + price : '')]);
      if (guest !== vr.o.guest) try { // the name the door staff see after a scan
        if (ev.cf) cf_(ev, 'guestTickets', { order: vr.o.id, name: guest, who: user.email });
        else if (ev.booking) tixRows_(ss).forEach(function (t) { if (t.order === vr.o.id) ss.getSheetByName('Tickets').getRange(t.row, 4).setValue(guest); });
      } catch (e) { console.warn('ticket name ' + vr.o.id + ': ' + e); }
      return { id: vr.o.id };
    }

    var seats = (p.seats || []).map(String).filter(function (s) { return idx[s] != null; });
    if (!seats.length || seats.length > 60) throw new Error('noseats');

    if (op === 'hold' || op === 'vip') {
      // The booking site runs in another project with its own lock, so a customer can take a seat
      // between our read above and our write. Re-read each seat right before writing it, keep the
      // ones that are still free and report the others instead of failing the whole batch.
      var failed = [];
      seats = seats.filter(function (s) {
        var now1 = String(seatSh.getRange(idx[s] + 2, 5).getValue());
        if (now1 !== ST.AV) { failed.push(s); return false; }
        return true;
      });
      if (!seats.length) throw new Error('busy:' + failed.join(','));
      var tag;
      if (op === 'vip') {
        var guestName = clean_(p.guest, 120);
        if (!guestName) throw new Error('noguest');
        var stv = VIP_STATUS.indexOf(p.st) >= 0 && p.st !== 'ยกเลิก' ? p.st : VIP_STATUS[0];
        var pr = stv === VIP_STATUS[0] ? 0 : Math.max(0, Number(p.price) || 0);
        tag = vipNext_(ss, ev);
        vipSh.appendRow([tag, now, clean_(p.group, 80), guestName, seatCell_(seats), seats.length, pr,
          pr * seats.length, stv, clean_(p.note, 500), user.email, now]);
        logRow_(logSh, ev.key, [now, user.email, 'VIP / บัตรเชิญ', seats.join(', '),
          tag + ' · ' + guestName + ' · ' + stv + (pr ? ' · ฿' + pr : '')]);
      } else {
        tag = 'HOLD · ' + user.email.split('@')[0] + (p.note ? ' · ' + clean_(p.note, 80) : '');
        logRow_(logSh, ev.key, [now, user.email, 'กันที่ / Hold', seats.join(', '), clean_(p.note, 200)]);
      }
      var done = [];
      seats.forEach(function (s) {
        var cell = seatSh.getRange(idx[s] + 2, 5, 1, 2);
        if (String(cell.getValues()[0][0]) !== ST.AV) { failed.push(s); return; }
        cell.setValues([[ST.RES, tag]]);
        done.push(s);
      });
      SpreadsheetApp.flush();
      if (failed.length) logRow_(logSh, ev.key, [now, user.email, 'ไม่ได้ / Not saved (taken)', failed.join(', '), tag]);
      result = { tag: tag, seats: done, failed: failed };
    } else if (op === 'release') {
      var bad = seats.filter(function (s) { return String(vals[idx[s]][4]) !== ST.RES; });
      if (bad.length) throw new Error('notheld:' + bad.join(','));
      var perf = seats.filter(function (s) { return /^PERF-/.test(String(vals[idx[s]][5])); });
      if (perf.length) throw new Error(perf.join(', ') + ' has a performer ticket. Cancel it on the Performer tickets page');
      if (ev.extra && seats.some(isExtra_)) {
        var first = Math.min.apply(null, seats.filter(isExtra_).map(function (s) { return idx[s]; }));
        if (vals.slice(first).some(function (r) { return r[0] && !isExtra_(String(r[0])); })) throw new Error('New seats were added below the extra chairs in the Seats sheet. Ask Claude to remove the chair');
      }
      tixVoidFor_(ev, ss, seats, user.email);
      var chairs = ev.extra ? seats.filter(isExtra_) : [];
      seats.forEach(function (s) {
        if (chairs.indexOf(s) < 0) seatSh.getRange(idx[s] + 2, 5, 1, 2).setValues([[ST.AV, '']]);
      });
      // take the seats off any VIP row that had them
      vipRows_(ss).forEach(function (v) {
        if (v.o.st === 'ยกเลิก') return;
        var keep = v.o.seats.filter(function (s) { return seats.indexOf(s) < 0; });
        if (keep.length === v.o.seats.length) return;
        var gone = v.o.seats.filter(function (s) { return seats.indexOf(s) >= 0; });
        var note = (v.o.note ? v.o.note + ' · ' : '') + 'ปล่อย ' + gone.join(', ');
        if (keep.length) {
          vipSh.getRange(v.row, 5, 1, 4).setValues([[seatCell_(keep), keep.length, v.o.price, v.o.price * keep.length]]);
          vipSh.getRange(v.row, 10, 1, 3).setValues([[note, v.o.by, now]]);
        } else {
          vipSh.getRange(v.row, 9, 1, 4).setValues([['ยกเลิก', note, v.o.by, now]]);
        }
      });
      // An extra chair never goes on sale: it leaves the map. Its row goes last, from the bottom up, and only if nothing but
      // extra chairs is below it, so no other seat ever changes row while the booking project is writing.
      chairs.map(function (s) { return idx[s]; }).sort(function (x, y) { return y - x; }).forEach(function (i) { seatSh.deleteRow(i + 2); });
      logRow_(logSh, ev.key, [now, user.email, 'ปล่อยที่ / Release', seats.join(', '), clean_(p.note, 200)]);
      SpreadsheetApp.flush();
      result = { seats: seats };
    } else {
      throw new Error('unknown op');
    }
    return result;
  } finally {
    lock.releaseLock();
  }
}

function isExtra_(id) { return /^[12]X[1-9]\d?$/.test(id); }
/**
 * Extra chairs (Nath, 1 Jan 2027). Every place where one fits is fixed on the dashboard map and hidden; adding one writes its row in
 * the Seats tab as held, so it waits in the lobby and is given to a guest like any held seat. It is never free, so never sold online.
 */
function addChairs_(user, ev, p) {
  noRecord_(ev);
  need_(user, 'seats');
  if (!ev.extra) throw new Error('This event has no places for extra chairs');
  p = p || {};
  var seats = (p.seats || []).map(String).filter(function (s, i, l) { return l.indexOf(s) === i; });
  if (!seats.length || seats.length > ev.extra) throw new Error('noseats');
  if (seats.some(function (s) { return !/^2X[1-9]\d?$/.test(s) || Number(s.slice(2)) > ev.extra; })) throw new Error('No such place for a chair');
  seats.sort(function (x, y) { return x.slice(2) - y.slice(2); });
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.openById(ev.sheet), sh = ss.getSheetByName('Seats'), have = {}, now = new Date();
    sh.getRange(1, 1, sh.getLastRow(), 1).getValues().forEach(function (r) { have[String(r[0])] = 1; });
    tixRows_(ss).forEach(function (t) { have[t.seat] = 1; }); // a performer can have an extra chair that is not in the Seats tab
    var bad = seats.filter(function (s) { return have[s]; });
    if (bad.length) throw new Error('chair:' + bad.join(','));
    var note = clean_(p.note, 80), tag = 'HOLD · ' + user.email.split('@')[0] + ' · ' + (note || 'เก้าอี้เสริม / Extra chair');
    sh.getRange(sh.getLastRow() + 1, 1, seats.length, 6).setValues(seats.map(function (s) { return [s, 2, 'X', Number(s.slice(2)), ST.RES, tag]; }));
    SpreadsheetApp.flush();
    logRow_(logSheet_(ss), ev.key, [now, user.email, 'เพิ่มเก้าอี้เสริม / Add extra chairs', seats.join(', '), note]);
    return { tag: tag, seats: seats };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Held seats → one named guest (Edit on the dashboard's guest list), all of them or none. They never go back on sale in between.
 * The VIP tab row is the guest's order: the Orders page shows it under this number. Its QR tickets are made at once. p: {seats, guest, group, st, price, note}
 */
function assign_(user, ev, p) {
  noRecord_(ev);
  need_(user, 'vip');
  p = p || {};
  var seats = (p.seats || []).map(String).filter(function (s, i, l) { return l.indexOf(s) === i; }), guest = clean_(p.guest, 120);
  if (!seats.length || seats.length > 60) throw new Error('noseats');
  if (!guest) throw new Error('noguest');
  if (VIP_STATUS.indexOf(p.st) < 0 || p.st === 'ยกเลิก') throw new Error('Choose how the guest pays');
  var price = p.st === VIP_STATUS[0] ? 0 : Number(p.price);
  if (p.st !== VIP_STATUS[0] && !(price > 0)) throw new Error('noprice');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.openById(ev.sheet), vipSh = vipSheet_(ss), logSh = logSheet_(ss), now = new Date();
    var seatSh, at = {}; // seat → {held, was: its hold note, row}
    if (ev.cf) {
      // the Worker keeps its own "held" mark and tag; the VIP row below is what names the guest
      cf_(ev, 'seats').seats.forEach(function (x) { at[x[0]] = { held: x[1] === 3, was: String(x[2] || '') }; });
    } else {
      seatSh = ss.getSheetByName('Seats');
      seatSh.getRange(1, 1, seatSh.getLastRow(), 6).getValues().forEach(function (r, i) {
        if (i) at[String(r[0])] = { held: String(r[4]) === ST.RES, was: String(r[5]), row: i + 1 };
      });
    }
    var given = {};
    vipRows_(ss).forEach(function (v) { if (v.o.st !== 'ยกเลิก') v.o.seats.forEach(function (s) { given[s] = 1; }); });
    var bad = seats.filter(function (s) { return !at[s] || !at[s].held || given[s] || /^PERF-/.test(at[s].was); });
    if (bad.length) throw new Error('given:' + bad.join(','));
    var id = vipNext_(ss, ev), was = [];
    seats.forEach(function (s) { if (at[s].was && was.indexOf(at[s].was) < 0) was.push(at[s].was); });
    vipSh.getRange(vipSh.getLastRow() + 1, 1, 1, VIP_HEAD.length).setValues([[id, now, clean_(p.group, 80), guest,
      seatCell_(seats), seats.length, price, price * seats.length, p.st, clean_(p.note, 500), user.email, now]]);
    if (seatSh) seats.forEach(function (s) { seatSh.getRange(at[s].row, 6).setValue(id); });
    SpreadsheetApp.flush();
    logRow_(logSh, ev.key, [now, user.email, 'ให้ที่นั่งที่กันไว้ / Give held seat', seats.join(', '),
      id + ' · ' + guest + ' · ' + p.st + (price ? ' · ฿' + price : '') + (was.length ? ' · was: ' + was.join(' / ') : '')]);
    // the guest is saved either way: a ticket that could not be made now is made when staff open it
    var tickets = 0, tixError = '';
    try { tickets = tixMake_(ev, ss, id, seats, guest, user.email).length; } catch (e) { tixError = String(e.message || e); }
    return { id: id, seats: seats, tickets: tickets, tixError: tixError };
  } finally {
    lock.releaseLock();
  }
}

/** Run once from the editor to create the two tabs and test sheet access. */
function setupTabs() {
  Object.keys(EVENTS).forEach(function (k) {
    var ss = SpreadsheetApp.openById(ev_(k).sheet);
    vipSheet_(ss);
    logSheet_(ss);
  });
}
