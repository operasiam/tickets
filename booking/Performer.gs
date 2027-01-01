/**
 * Performer tickets (บัตรนักแสดง) · one extra file in the NYC2027 booking project, next to Code.gs; see booking/README.md.
 * The dashboard page "Performer tickets" gives each person on the list a seat, then this file makes the ticket
 * (a normal Tickets row, so it scans at the door) and e-mails the QR.
 *
 * New names on the public form: the Worker posts {perf: 'new'} and perfNew_ sends Nath a LINE alert (numbers only, no names).
 *
 * Post: {perf: 'send' | 'cancel' | 'test', token, a}. The token is the dashboard sign-in, checked with the dashboard itself.
 * A person's order number is PERF-<id>. They never get two valid tickets: sending again mails the same QR.
 * Seats: a free seat on the map (2C24), held as กันไว้ so it can't be sold, or an extra chair: row X, not on the map (2X1).
 */
const PERF = {
  DASH: 'https://script.google.com/macros/s/AKfycbwSObzNcreDV9Mj5humnfDqxCDrqDakcO67QftVZsAdIV7RddjEcHN_kf9wqjtNpLb5/exec',
  LIST: 'https://operasiam-tickets.maxproduction-co-ltd.workers.dev/g?e=nyc2027&since=',
  PAGE: 'https://tickets.maxproduction.co.th/dash/#/nyc2027/performers',
  RES: 'กันไว้', OK: 'ใช้ได้', OFF: 'ยกเลิก',
  EXTRA: /^[12]X[1-9]\d?$/,
  BATCH: 5,
  MAILED: 7 // Tickets column G: when the e-mail went out
};

/** Called first in doPost. Returns null when the post is not from the performer page. */
function perfPost_(raw) {
  let req;
  try { req = JSON.parse(raw); } catch (e) { return null; }
  if (!req || typeof req.perf !== 'string') return null;
  let out;
  try {
    if (req.perf === 'new') { // anyone can post this: it says nothing and only makes us look at the list
      perfNew_();
      return ContentService.createTextOutput('{"ok":true}').setMimeType(ContentService.MimeType.JSON);
    }
    const fns = { send: perfSend_, cancel: perfCancel_, test: perfTest_ };
    const fn = Object.prototype.hasOwnProperty.call(fns, req.perf) ? fns[req.perf] : null;
    if (!fn) throw new Error('unknown action');
    out = { ok: true, result: fn(req.a || {}, perfAuth_(req.token)) };
  } catch (err) {
    out = { ok: false, error: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/** Who is this? Asks the dashboard; needs the "VIP & comps" right. Remembered for 5 minutes. */
function perfAuth_(token) {
  token = String(token || '');
  if (!token || token.length > 4096) throw new Error('signin');
  const cache = CacheService.getScriptCache();
  const key = 'perf_u_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token));
  const hit = cache.get(key);
  if (hit) return hit;
  const r = UrlFetchApp.fetch(PERF.DASH, { method: 'post', contentType: 'text/plain', muteHttpExceptions: true,
    payload: JSON.stringify({ token: token, api: 'me', a: [] }) });
  const j = JSON.parse(r.getContentText());
  if (!j.ok) throw new Error(j.error || 'signin');
  if ((j.result.can || []).indexOf('vip') < 0) throw new Error('readonly');
  cache.put(key, j.result.email, 300);
  return j.result.email;
}

/**
 * LINE alert for names added since the last alert (Script Property PERF_SEEN = time of the newest name already told).
 * Goes to LINE_OWNER (Nath) only: the free LINE plan has 300 messages a month and sales alerts need them.
 * The first run tells about everyone already on the list. If LINE fails, the next run includes these names again.
 */
function perfNew_() {
  const props = PropertiesService.getScriptProperties(), owner = props.getProperty('LINE_OWNER');
  if (!owner) return 'no LINE_OWNER';
  for (let i = 0; i < 4; i++) {
    const seen = props.getProperty('PERF_SEEN') || '0';
    const d = JSON.parse(UrlFetchApp.fetch(PERF.LIST + seen, { muteHttpExceptions: true }).getContentText());
    if (!d.ok || !d.fresh) return 'nothing new';
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    let mine;
    try { // two people at the same moment: only one run tells about each name
      mine = (props.getProperty('PERF_SEEN') || '0') === seen;
      if (mine) props.setProperty('PERF_SEEN', String(d.last));
    } finally { lock.releaseLock(); }
    if (!mine) continue;
    let err;
    try { err = linePush_(perfAlertText_(d), owner); } catch (e) { err = String(e); }
    if (err) { console.error(err); if (props.getProperty('PERF_SEEN') === String(d.last)) props.setProperty('PERF_SEEN', seen); }
    return err || 'sent ' + d.fresh;
  }
  return 'busy';
}
function perfAlertText_(d) {
  return ['🎵 ' + CFG.EVENT, d.fresh + ' new performer ticket request' + (d.fresh === 1 ? '' : 's'), '',
    'On the list: ' + d.n + ' of ' + d.cap, '', 'See who: ' + PERF.PAGE].join('\n');
}

function perfNo_(id) {
  if (!Number.isInteger(id) || id < 1) throw new Error('bad person');
  return 'PERF-' + id;
}

/** a: {list: [{id, seat, name, to, email}], again}. name = who uses the ticket, to = who the e-mail greets. */
function perfSend_(a) {
  const list = Array.isArray(a.list) ? a.list : [];
  if (!list.length || list.length > PERF.BATCH) throw new Error('Send 1 to ' + PERF.BATCH + ' at a time');
  const out = [];
  const lock = LockService.getScriptLock(); // the same lock as the sales page: a buyer and a performer can't both get a seat
  lock.waitLock(20000);
  try {
    SpreadsheetApp.flush();
    const s = sheet_(SH.seats), sv = s.getDataRange().getValues(), idx = {};
    sv.forEach((r, i) => { if (i) idx[String(r[0])] = i; });
    const used = {}, mine = {};
    tixSheet_().getDataRange().getValues().forEach((r, i) => {
      if (!i || String(r[5]) !== PERF.OK) return;
      used[seatStr_(r[2])] = String(r[1]);
      mine[String(r[1])] = seatStr_(r[2]);
    });
    list.forEach(p => {
      const x = { id: p.id, ok: false };
      out.push(x);
      try {
        const no = perfNo_(p.id);
        x.seat = mine[no] || String(p.seat || '');
        if (!mine[no]) {
          const i = idx[x.seat];
          if (used[x.seat]) throw new Error(x.seat + ' already has a ticket');
          if (i !== undefined) {
            if (typeof REMOVED !== 'undefined' && REMOVED.indexOf(x.seat) >= 0) throw new Error(x.seat + ' is not in use');
            const free = sv[i][4] === SEAT.FREE;
            if (!free && !(sv[i][4] === PERF.RES && String(sv[i][5]) === no)) throw new Error(x.seat + ' is no longer free');
            s.getRange(i + 1, 5, 1, 2).setValues([[PERF.RES, no]]);
            sv[i][4] = PERF.RES; sv[i][5] = no;
          } else if (!PERF.EXTRA.test(x.seat)) throw new Error('No such seat: ' + x.seat);
          used[x.seat] = no; mine[no] = x.seat;
        }
        // names come from a public form: one starting with = must not become a formula
        x.token = ensureTokens_(no, [x.seat], String(p.name || '').replace(/^[=+\-@]/, "'$&"))[x.seat];
      } catch (e) { x.error = String(e.message || e); }
    });
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }

  // QR images and Gmail are slow, so they run outside the lock: buyers don't wait
  const cache = CacheService.getScriptCache();
  out.forEach((x, k) => {
    const token = x.token, busy = 'perf_m_' + x.id;
    delete x.token;
    if (!token) return;
    try {
      const f = findTicket_(token);
      if (!a.again && f.r[PERF.MAILED - 1]) { x.ok = true; return; }
      if (cache.get(busy)) throw new Error('Just being sent. Wait a minute, then look again');
      cache.put(busy, '1', 60);
      try {
        perfMail_(String(list[k].email || ''), String(list[k].to || list[k].name || ''), 'PERF-' + x.id, x.seat, CFG.APP_URL + '?t=' + token, '');
      } finally { cache.remove(busy); }
      tixSheet_().getRange(f.row, PERF.MAILED).setValue(new Date());
      x.ok = true;
    } catch (e) { x.error = 'Ticket made, e-mail not sent: ' + String(e.message || e); }
  });
  SpreadsheetApp.flush();
  return out;
}

/** The QR stops working; a seat from the map goes back on sale. */
function perfCancel_(a) {
  const no = perfNo_(a.id), lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    SpreadsheetApp.flush();
    const t = tixSheet_(), rows = [];
    t.getDataRange().getValues().forEach((r, i) => { if (i && String(r[1]) === no && String(r[5]) === PERF.OK) rows.push([i + 1, r[4]]); });
    if (rows.some(r => r[1])) throw new Error('Already checked in at the door');
    rows.forEach(r => t.getRange(r[0], 6).setValue(PERF.OFF));
    const s = sheet_(SH.seats);
    s.getDataRange().getValues().forEach((r, i) => {
      if (i && String(r[5]) === no && r[4] === PERF.RES) s.getRange(i + 1, 5, 1, 2).setValues([[SEAT.FREE, '']]);
    });
    SpreadsheetApp.flush();
    return { id: a.id, cancelled: rows.length };
  } finally { lock.releaseLock(); }
}

/** A sample to the person signed in. Writes nothing; the QR is not a real ticket. */
function perfTest_(a, user) {
  perfMail_(user, 'ชื่อนักแสดง / Performer', 'PERF-TEST', /^[12][A-Z]\d{1,2}$/.test(a.seat) ? a.seat : '2X1', CFG.APP_URL + '?t=TEST', '[TEST] ');
  return { to: user };
}

/** The normal ticket e-mail, worded for a complimentary ticket. The ticket itself carries no name. */
function perfMail_(to, name, no, seat, link, mark) {
  const qr = UrlFetchApp.fetch('https://quickchart.io/qr?size=300&margin=2&ecLevel=M&text=' + encodeURIComponent(link)).getBlob().setName('ticket-' + seat + '.png');
  const html = ticketEmailHtml_({ event: CFG.EVENT, date_th: 'เสาร์ที่ 9 มกราคม 2570', date_en: 'Saturday 9 January 2027', time_th: '19.00 น.', time_en: '7:00 PM',
    venue_th: CFG.VENUE_TH, venue_en: CFG.VENUE_EN, no: esc_(no), name: esc_(name), logo: '', banner: '', test: mark ? 'ตัวอย่าง ใช้เข้างานไม่ได้ / SAMPLE, not a ticket' : '', inv: null,
    tickets: [{ room: CFG.ROOMS[seat[0]], row: seat[1], seat: seat.slice(2), zone: 'บัตร / Ticket', color: '#348dcc', early: false, code: esc_(no + '-' + seat), qr: 'cid:q0' }] })
    .replace(/ขอบคุณที่ซื้อบัตร[^<]*<br>\s*Thank you for your purchase[^<]*/, 'บัตรเชิญสำหรับนักแสดง กรุณาแสดง QR นี้ที่ทางเข้างาน<br>Your complimentary performer ticket. Please show this QR at the entrance.');
  const opt = { htmlBody: html, inlineImages: { q0: qr }, name: CFG.FROM_NAME };
  if (CFG.FROM && GmailApp.getAliases().indexOf(CFG.FROM) >= 0) { opt.from = CFG.FROM; opt.replyTo = CFG.FROM; }
  GmailApp.sendEmail(to, mark + 'บัตร / Ticket · ' + CFG.EVENT + ' · ' + no,
    CFG.EVENT + '\n' + CFG.WHEN_TH + ' / ' + CFG.WHEN_EN + '\n' + CFG.VENUE_TH + ' / ' + CFG.VENUE_EN + '\n' + label_(seat) + '\nบัตรเชิญ / Complimentary\n' + link, opt);
}
