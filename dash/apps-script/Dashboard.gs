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
 *   SHEET_<event>  dashboard sheet of a Cloudflare event that has no booking sheet (made on first use)
 *
 * Deploy → New deployment → Web app · Execute as: Me · Who has access: Anyone
 */

var EVENTS = {
  nyc2027: {
    sheet: '1bgh55nRLi2LNhrOCbN6Q2X77kzOprfFTjtpq6Mk9eyY',
    earlyEnd: '2026-12-25T23:59:59.999+07:00',
    vipPrefix: 'NY27-VIP-',
    // starting prices for the Ticket prices page: [zone id on the seat map, name, regular, early bird or '']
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
      case 'hold': r = admin_(user, ev_(a[0]), 'hold', a[1]); break;
      case 'vip': r = admin_(user, ev_(a[0]), 'vip', a[1]); break;
      case 'release': r = admin_(user, ev_(a[0]), 'release', a[1]); break;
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
    .filter(function (s) { return /^\d[A-Z]{1,2}\d+$/.test(s); });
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
  var hideSrc = !!ev.record && user.tier !== 'owner'; // ad results of a finished event: owner only
  var seats = seatRows_(ss);
  // Orders: only what the dashboard needs. E-mail and phone go to admins only (Orders page).
  var orders = rows_(ss, 'Orders').filter(function (r) { return r[0]; }).map(function (r) {
    var o = {
      id: String(r[0]), t: iso_(r[1]), name: admin ? String(r[2]) : mask_(r[2]),
      seats: seatList_(r[6]), full: Number(r[7]) || 0, paid: Number(r[8]) || 0,
      st: String(r[9]), ok: r[12] === true || String(r[9]).indexOf('ยืนยัน') >= 0,
      at: iso_(r[14]), code: String(r[16] || ''), disc: Number(r[17]) || 0,
      pay: String(r[18] || ''), src: hideSrc ? '' : String(r[21] || ''),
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
  tix.scans.sort(function (x, y) { return x[0] < y[0] ? 1 : -1; });
  tix.scans = tix.scans.slice(0, 2000);
  var log = [];
  if (user.can.indexOf('audit') >= 0) {
    log = rows_(ss, LOG_TAB).slice(-40).reverse().map(function (r) {
      return [iso_(r[0]), String(r[1]), String(r[2]), String(r[3]), String(r[4])];
    });
  }
  return { now: new Date().toISOString(), earlyEnd: ev.earlyEnd, role: user.role, tier: user.tier, can: user.can, seats: seats,
    orders: orders, vip: vip, log: log, tix: tix, other: otherRev_()[ev.key] || null, rec: ev.record ? recRows_(ss, hideSrc) : null };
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
function recRows_(ss, hideSrc) {
  var o = {};
  rows_(ss, 'Record').forEach(function (r) { if (r[0]) { try { o[String(r[0])] = JSON.parse(String(r[1])); } catch (e) { o[String(r[0])] = String(r[1]); } } });
  if (hideSrc) delete o.channels;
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
        var n = 1;
        vipRows_(ss).forEach(function (v) { var m = v.o.id.match(/(\d+)$/); if (m) n = Math.max(n, Number(m[1]) + 1); });
        tag = ev.vipPrefix + ('000' + n).slice(-3);
      } else {
        tag = 'HOLD · ' + user.email.split('@')[0] + (p.note ? ' · ' + clean_(p.note, 80) : '');
      }
      var r = cf_(ev, 'hold', { seats: seats, tag: tag, who: user.email });
      if (!r.seats.length) throw new Error('busy:' + r.failed.join(','));
      if (op === 'vip') {
        vipSh.appendRow([tag, now, clean_(p.group, 80), guestName, r.seats.join(', '), r.seats.length, pr,
          pr * r.seats.length, stv, clean_(p.note, 500), user.email, now]);
        logRow_(logSh, ev.key, [now, user.email, 'VIP / บัตรเชิญ', r.seats.join(', '), tag + ' · ' + guestName + ' · ' + stv + (pr ? ' · ฿' + pr : '')]);
      } else {
        logRow_(logSh, ev.key, [now, user.email, 'กันที่ / Hold', r.seats.join(', '), clean_(p.note, 200)]);
      }
      if (r.failed.length) logRow_(logSh, ev.key, [now, user.email, 'ไม่ได้ / Not saved (taken)', r.failed.join(', '), tag]);
      return { tag: tag, seats: r.seats, failed: r.failed };
    }
    if (op === 'release') {
      cf_(ev, 'release', { seats: seats, who: user.email });
      vipRows_(ss).forEach(function (v) {
        if (v.o.st === 'ยกเลิก') return;
        var keep = v.o.seats.filter(function (s) { return seats.indexOf(s) < 0; });
        if (keep.length === v.o.seats.length) return;
        var gone = v.o.seats.filter(function (s) { return seats.indexOf(s) >= 0; });
        var note = (v.o.note ? v.o.note + ' · ' : '') + 'ปล่อย ' + gone.join(', ');
        if (keep.length) {
          vipSh.getRange(v.row, 5, 1, 4).setValues([[keep.join(', '), keep.length, v.o.price, v.o.price * keep.length]]);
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
      vipSh.getRange(vr.row, 3, 1, 10).setValues([[group, guest, vr.o.seats.join(', '), vr.o.seats.length,
        price, price * vr.o.seats.length, st, note, vr.o.by, now]]);
      logRow_(logSh, ev.key, [now, user.email, 'แก้ VIP / Edit VIP', vr.o.seats.join(', '),
        vr.o.id + ' · ' + guest + ' · ' + st + (price ? ' · ฿' + price : '')]);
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
        var n = 1;
        vipRows_(ss).forEach(function (v) {
          var m = v.o.id.match(/(\d+)$/);
          if (m) n = Math.max(n, Number(m[1]) + 1);
        });
        tag = ev.vipPrefix + ('000' + n).slice(-3);
        vipSh.appendRow([tag, now, clean_(p.group, 80), guestName, seats.join(', '), seats.length, pr,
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
      seats.forEach(function (s) {
        seatSh.getRange(idx[s] + 2, 5, 1, 2).setValues([[ST.AV, '']]);
      });
      // take the seats off any VIP row that had them
      vipRows_(ss).forEach(function (v) {
        if (v.o.st === 'ยกเลิก') return;
        var keep = v.o.seats.filter(function (s) { return seats.indexOf(s) < 0; });
        if (keep.length === v.o.seats.length) return;
        var gone = v.o.seats.filter(function (s) { return seats.indexOf(s) >= 0; });
        var note = (v.o.note ? v.o.note + ' · ' : '') + 'ปล่อย ' + gone.join(', ');
        if (keep.length) {
          vipSh.getRange(v.row, 5, 1, 4).setValues([[keep.join(', '), keep.length, v.o.price, v.o.price * keep.length]]);
          vipSh.getRange(v.row, 10, 1, 3).setValues([[note, v.o.by, now]]);
        } else {
          vipSh.getRange(v.row, 9, 1, 4).setValues([['ยกเลิก', note, v.o.by, now]]);
        }
      });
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

/** Run once from the editor to create the two tabs and test sheet access. */
function setupTabs() {
  Object.keys(EVENTS).forEach(function (k) {
    var ss = SpreadsheetApp.openById(ev_(k).sheet);
    vipSheet_(ss);
    logSheet_(ss);
  });
}
