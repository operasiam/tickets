/**
 * Door sales (ขายหน้างาน) · one extra file in EACH booking project (Carols, NYC2027), next to Code.gs.
 * It uses Code.gs' own helpers and constants (sheet_, C, ST, SEAT, beamFetch_ …); see booking/README.md for the
 * three lines that hook it in.
 *
 * The dashboard's "Door sales" box posts {door: action, token, a: {...}}. The token is the dashboard sign-in,
 * checked with the dashboard itself, so there is no second password to keep.
 *
 * An order made here is a normal Orders row: src = door, buyer = DOOR_NAME, e-mail = the event's door e-mail.
 * PromptPay: Beam charge → QR on screen and in the door e-mail → confirmed when Beam says SUCCEEDED.
 * Card (Beam terminal), cash and free: recorded as confirmed at once.
 *
 * Script Properties (both optional)
 *   DOOR_EMAIL    where QR codes and tickets go for this event · empty = the person signed in to the dashboard
 *   DOOR_INVOICE  1 = issue the abbreviated tax invoice at the sale · anything else = no invoice yet
 */
const DOOR = {
  DASH: 'https://script.google.com/macros/s/AKfycbwSObzNcreDV9Mj5humnfDqxCDrqDakcO67QftVZsAdIV7RddjEcHN_kf9wqjtNpLb5/exec',
  NAME: 'บัตรขายหน้างาน',
  SRC: 'door',
  HOLD_MIN: 10,
  NO_INV: 'หน้างาน · ยังไม่ออกใบกำกับ',
  // Orders column S / column W (the dashboard reads W as the payment method)
  PAY: { qr: 'door-qr', link: 'door-link', card: 'door-card', cash: 'door-cash', free: 'door-free' },
  METHOD: { 'door-qr': 'QR_PROMPT_PAY', 'door-card': 'CARD · Beam terminal', 'door-cash': 'CASH' }
};

/** Called first in doPost. Returns null when the post is not from the door box. */
function doorPost_(raw) {
  let req;
  try { req = JSON.parse(raw); } catch (e) { return null; }
  if (!req || typeof req.door !== 'string') return null;
  let out;
  try {
    const fns = { info: doorInfo_, sale: doorSale_, status: doorStatus_, cancel: doorCancel_ };
    const fn = Object.prototype.hasOwnProperty.call(fns, req.door) ? fns[req.door] : null;
    if (!fn) throw new Error('unknown door action');
    out = { ok: true, result: fn(req.a || {}, doorAuth_(req.token)) };
  } catch (err) {
    out = { ok: false, error: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/** Who is this? Asks the dashboard; needs the "VIP & comps" right. Remembered for 5 minutes. */
function doorAuth_(token) {
  token = String(token || '');
  if (!token || token.length > 4096) throw new Error('signin');
  const cache = CacheService.getScriptCache();
  const key = 'door_u_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token));
  const hit = cache.get(key);
  if (hit) return hit;
  const r = UrlFetchApp.fetch(DOOR.DASH, { method: 'post', contentType: 'text/plain', muteHttpExceptions: true,
    payload: JSON.stringify({ token: token, api: 'me', a: [] }) });
  const j = JSON.parse(r.getContentText());
  if (!j.ok) throw new Error(j.error || 'signin');
  if ((j.result.can || []).indexOf('vip') < 0) throw new Error('readonly');
  cache.put(key, j.result.email, 300);
  return j.result.email;
}

function doorProp_(k) { return String(PropertiesService.getScriptProperties().getProperty(k) || '').trim(); }
function doorMail_(user) { return doorProp_('DOOR_EMAIL') || user; }

/** Prices, discount list and unpaid door orders for the box. */
function doorInfo_(a, user) {
  const zones = {};
  Object.keys(CFG.ZONES).forEach(k => { zones[k] = priceOf_(k); });
  const codes = codesSheet_().getDataRange().getValues().slice(1)
    .map(r => ({ on: r[2] === true, c: codeInfo_(r[0]) }))
    .filter(x => x.on && x.c && x.c.pct < 100 && !x.c.once) // free tickets have their own button; once-only codes are personal
    .map(x => ({ code: x.c.code, pct: x.c.pct, min: x.c.min, max: x.c.max }));
  const o = sheet_(SH.orders), now = Date.now();
  const wait = o.getLastRow() < 2 ? [] : o.getRange(2, 1, o.getLastRow() - 1, OH.length).getValues()
    .filter(r => doorOnline_(r[C.PAY]) && r[C.ST] === ST.WAIT && r[C.EXP] instanceof Date && r[C.EXP].getTime() > now)
    .map(r => ({ no: r[C.NO], seats: seatStr_(r[C.SEATS]).split(' '), amt: Number(r[C.AMT]), exp: r[C.EXP].getTime() }));
  return { zones: zones, codes: codes, bulk: BULK, max: CFG.MAX_SEATS, mail: doorMail_(user), wait: wait };
}

function doorOnline_(pay) { return pay === DOOR.PAY.qr || pay === DOOR.PAY.link; }

/** p: {seats, free, code, pay: 'qr' | 'card' | 'cash', expect: total shown on screen, rid: id of this click} */
function doorSale_(p, user) {
  if (typeof SALES_CLOSED !== 'undefined' && SALES_CLOSED) throw new Error('Ticket sales are closed for this event');
  const ids = (Array.isArray(p.seats) ? p.seats : []).map(String).filter((x, i, l) => l.indexOf(x) === i);
  if (!ids.length || ids.length > CFG.MAX_SEATS) throw new Error('Choose 1 to ' + CFG.MAX_SEATS + ' seats');
  const free = !!p.free, how = free ? 'free' : String(p.pay || '');
  if (['free', 'qr', 'card', 'cash'].indexOf(how) < 0) throw new Error('Choose how the customer pays');
  if (how === 'qr' && !beamAuth_()) throw new Error('Beam is not set up for this event');
  const rid = String(p.rid || '').replace(/[^\w-]/g, '').slice(0, 40), cache = CacheService.getScriptCache();
  const mail = doorMail_(user);
  let no, row, amt, exp;

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    // the same click sent twice (slow network) must not sell twice
    const again = rid && cache.get('door_r_' + rid);
    if (again) return doorView_(again, true);
    releaseExpired_();
    SpreadsheetApp.flush();
    const s = sheet_(SH.seats), sv = s.getDataRange().getValues(), idx = {}, shut = closedRooms_();
    sv.forEach((r, i) => { if (i) idx[String(r[0])] = i; });
    let base = 0;
    ids.forEach(id => {
      const i = idx[id];
      if (i === undefined || REMOVED.indexOf(id) >= 0 || shut.indexOf(id[0]) >= 0) throw new Error('Seat not found: ' + label_(id));
      if (sv[i][4] !== SEAT.FREE) throw new Error(label_(id) + ' is no longer free');
      base += priceOf_(tier_(id));
    });
    let cd = null;
    if (!free) {
      if (p.code) {
        cd = codeInfo_(p.code);
        if (!cd || cd.once || cd.pct >= 100) throw new Error('This discount is not available');
        if (cd.min && ids.length < cd.min) throw new Error(minMsg_(cd.min));
        if (cd.max && ids.length > cd.max) throw new Error(maxMsg_(cd.max));
      }
      const bp = bulkPct_(ids.length); // same automatic Family discount as the sales page
      if (bp && !(cd && cd.pct >= bp)) cd = { code: 'FAMILY ' + bp + '%', pct: bp };
    }
    const disc = free ? base : cd ? Math.round(base * cd.pct / 100) : 0;
    amt = base - disc;
    if (p.expect != null && Math.abs(Number(p.expect) - amt) > 0.001) throw new Error('The price is now ' + money_(amt) + ' THB. Please check and press again');

    const o = sheet_(SH.orders), now = new Date();
    row = o.getLastRow() + 1;
    no = CFG.ORDER_PREFIX + String(row - 1).padStart(4, '0');
    exp = new Date(now.getTime() + DOOR.HOLD_MIN * 60000);
    o.getRange(row, 1, 1, OH.length).setValues([[no, now, DOOR.NAME, mail, '', '', "'" + ids.join(' '), base, amt,
      ST.WAIT, exp, '', false, '', '', '', cd ? cd.code : '', disc, DOOR.PAY[how], '']]);
    o.getRange(row, C.OK + 1).insertCheckboxes();
    // V source, W payment method (the Carols sheet may end before W)
    if (o.getMaxColumns() < 23) o.insertColumnsAfter(o.getMaxColumns(), 23 - o.getMaxColumns());
    if (!o.getRange(1, 23).getValue()) o.getRange(1, 23).setValue('วิธีจ่าย / Method');
    o.getRange(row, 22, 1, 2).setValues([[DOOR.SRC, DOOR.METHOD[DOOR.PAY[how]] || '']]);
    ids.forEach(id => s.getRange(idx[id] + 1, 5, 1, 2).setValues([[SEAT.HOLD, no]]));
    SpreadsheetApp.flush();
    if (rid) cache.put('door_r_' + rid, no, 1800);
    if (how !== 'qr') {
      const bad = doorConfirm_(row);
      if (bad) throw new Error(bad);
    }
  } finally {
    SpreadsheetApp.flush();
    lock.releaseLock();
  }
  if (how !== 'qr') { doorAfter_(row); return doorView_(no); }

  // Beam and Gmail are slow, so they run outside the lock: online buyers and the other counter don't wait
  const qr = doorQr_(no, row, amt, ids, exp);
  cache.put('door_q_' + no, JSON.stringify(qr), 1200);
  let sent = true;
  try { doorQrMail_(mail, no, ids, amt, exp, qr); } catch (e) { sent = false; console.warn('door QR mail ' + no + ': ' + e); }
  return Object.assign(doorView_(no, true), { sent: sent });
}

/** PromptPay QR from Beam. If the QR can't be made, a Beam payment page link is used instead. */
function doorQr_(no, row, amt, ids, exp) {
  const o = sheet_(SH.orders);
  try {
    const j = beamFetch_('post', '/api/v1/charges', {
      amount: Math.round(amt * 100), currency: 'THB', referenceId: no, returnUrl: CFG.SITE_URL,
      paymentMethod: { paymentMethodType: 'QR_PROMPT_PAY', qrPromptPay: { expiryTime: exp.toISOString() } }
    }, 'DOOR-' + no);
    const img = j.encodedImage && String(j.encodedImage.imageBase64Encoded || '').replace(/^data:[^,]*,/, '');
    if (!j.chargeId || !img) throw new Error('no QR in the answer');
    o.getRange(row, C.BEAM + 1).setValue(j.chargeId);
    SpreadsheetApp.flush();
    return { img: img };
  } catch (e) { console.warn('door charge ' + no + ': ' + e); }
  try {
    const link = beamCreate_(no, amt, ids, exp);
    o.getRange(row, C.PAY + 1, 1, 2).setValues([[DOOR.PAY.link, link.id]]);
    o.getRange(row, 23).setValue('');
    SpreadsheetApp.flush();
    return { url: link.url };
  } catch (e) {
    console.warn('door link ' + no + ': ' + e);
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try { o.getRange(row, C.ST + 1).setValue(ST.CANCEL); releaseSeats_(no); SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
    throw new Error('Beam did not answer, nothing was sold. Please try again');
  }
}

/** Has Beam received the money for this order? v = Orders row values. */
function doorPaid_(v) {
  const id = String(v[C.BEAM] || '');
  if (!id) return false;
  if (v[C.PAY] === DOOR.PAY.link) return beamFetch_('get', '/api/v1/payment-links/' + encodeURIComponent(id)).status === 'PAID';
  const j = beamFetch_('get', '/api/v1/charges/' + encodeURIComponent(id));
  return j.status === 'SUCCEEDED' && (j.amount == null || Number(j.amount) === Math.round(Number(v[C.AMT]) * 100));
}

/** Seats → sold, order → confirmed, ticket codes made. Needs the lock. Returns '' or what is wrong. */
function doorConfirm_(row) {
  const f = orderAt_(row), v = f.v;
  if (v[C.ST] === ST.DONE) return '';
  if (v[C.ST] === ST.CANCEL) return 'This order was cancelled';
  const no = v[C.NO], ids = seatStr_(v[C.SEATS]).split(' ');
  const s = sheet_(SH.seats), sv = s.getDataRange().getValues(), idx = {};
  sv.forEach((r, i) => { if (i) idx[String(r[0])] = i; });
  for (const id of ids) {
    const r = sv[idx[id]];
    if (!r) return 'Seat not found: ' + label_(id);
    if (!(r[4] === SEAT.FREE || (r[5] === no && (r[4] === SEAT.HOLD || r[4] === SEAT.SOLD)))) return label_(id) + ' was sold to someone else';
  }
  ids.forEach(id => s.getRange(idx[id] + 1, 5, 1, 2).setValues([[SEAT.SOLD, no]]));
  if (!(Number(v[C.AMT]) > 0)) f.set(C.INV, 'บัตรเชิญ');
  else if (doorProp_('DOOR_INVOICE') === '1') {
    const p = PropertiesService.getScriptProperties(), n = Number(p.getProperty('INV_SEQ') || 0) + 1;
    p.setProperty('INV_SEQ', String(n));
    f.set(C.INV, CFG.INV_PREFIX + String(n).padStart(4, '0'));
  } else f.set(C.INV, DOOR.NO_INV);
  f.set(C.ST, ST.DONE);
  f.set(C.OKT, new Date());
  f.set(C.OK, true);
  ensureTokens_(no, ids, v[C.NAME]);
  SpreadsheetApp.flush();
  return '';
}

/** Once per confirmed order: ticket e-mail, guest list (Carols) and the LINE alert. Never undoes a sale. */
function doorAfter_(row) {
  const f = orderAt_(row);
  try {
    if (String(f.v[C.INV]).indexOf(CFG.INV_PREFIX) === 0) sendTicket_(f); // the normal ticket e-mail, with the tax invoice
    else {
      try { if (typeof logAssign_ === 'function') logAssign_(f.v); } catch (e) { console.warn('door logAssign ' + e); }
      doorTicketMail_(f);
    }
  } catch (e) { f.set(C.MAIL, 'ส่งไม่สำเร็จ: ' + e.message); }
  saleAlert_(row);
}

/** Asks Beam about one order and confirms it if paid. Takes the lock only when there is money. */
function doorCheck_(row, locked) {
  const v = orderAt_(row).v;
  if (!doorOnline_(v[C.PAY]) || v[C.ST] === ST.DONE || v[C.ST] === ST.CANCEL || !doorPaid_(v)) return;
  const lock = LockService.getScriptLock();
  if (!locked) lock.waitLock(20000);
  let done = false;
  try {
    SpreadsheetApp.flush();
    const f = orderAt_(row);
    if (f.v[C.ST] === ST.DONE) return;
    const bad = doorConfirm_(row);
    if (!bad) done = true;
    else {
      const note = 'จ่ายแล้วแต่ยืนยันไม่ได้: ' + bad;
      if (String(f.v[C.MAIL]) !== note) { f.set(C.MAIL, note); alertAdmin_(Number(f.v[C.AMT]), f.v[C.NO] + ' (door) · ' + bad); }
    }
  } finally {
    SpreadsheetApp.flush();
    if (!locked) lock.releaseLock();
  }
  if (done) doorAfter_(row);
}

/** Called from beamPoll every minute (lock already held), so a payment is caught even with the dashboard closed. */
function doorPoll_() {
  const o = sheet_(SH.orders), last = o.getLastRow(), since = Date.now() - 2 * 3600e3;
  if (last < 2) return;
  o.getRange(2, 1, last - 1, OH.length).getValues().forEach((r, i) => {
    if (!doorOnline_(r[C.PAY]) || !(r[C.T] instanceof Date) || r[C.T].getTime() < since) return;
    if (r[C.ST] === ST.WAIT || r[C.ST] === ST.EXP) try { doorCheck_(i + 2, true); } catch (e) { console.warn('door poll ' + r[C.NO] + ': ' + e); }
  });
}

function doorRow_(no) {
  const f = findOrder_(String(no || ''));
  if (!f || String(f.v[C.PAY]).indexOf('door-') !== 0) throw new Error('Order not found');
  return f;
}

function doorStatus_(p) {
  const f = doorRow_(p.no);
  try { doorCheck_(f.row, false); } catch (e) { console.warn('door status ' + p.no + ': ' + e); }
  return doorView_(p.no, !!p.qr);
}

/** Staff press Cancel: seats go back on sale. Kept as "expired", so money that still arrives is noticed by doorPoll_. */
function doorCancel_(p) {
  const f = doorRow_(p.no);
  doorCheck_(f.row, false); // if Beam can't be asked, don't let the seat go
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    SpreadsheetApp.flush();
    const g = doorRow_(p.no);
    if (g.v[C.ST] === ST.WAIT) { g.set(C.ST, ST.EXP); releaseSeats_(g.v[C.NO]); }
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  return doorView_(p.no);
}

/** What the box shows for an order. */
function doorView_(no, withQr) {
  const f = doorRow_(no), v = f.v, ids = seatStr_(v[C.SEATS]).split(' ');
  const st = v[C.ST] === ST.DONE ? 'done' : v[C.ST] === ST.WAIT ? 'wait' : v[C.ST] === ST.CANCEL ? 'cancel' : 'exp';
  const out = { no: v[C.NO], name: v[C.NAME], seats: ids, amt: Number(v[C.AMT]), base: Number(v[C.BASE]), disc: Number(v[C.DISC]) || 0,
    code: String(v[C.CODE] || ''), pay: v[C.PAY], st: st, exp: v[C.EXP] instanceof Date ? v[C.EXP].getTime() : 0, mail: v[C.EMAIL],
    note: st === 'exp' && String(v[C.MAIL]).indexOf('จ่ายแล้วแต่') === 0 ? String(v[C.MAIL]) : '' };
  if (st === 'wait' && withQr) {
    const q = CacheService.getScriptCache().get('door_q_' + no);
    if (q) Object.assign(out, JSON.parse(q));
  }
  if (st === 'done') {
    const t = ensureTokens_(v[C.NO], ids, v[C.NAME]);
    out.tickets = ids.map(id => ({ id: id, qr: CFG.APP_URL + '?t=' + t[id] }));
  }
  return out;
}

// ---------- e-mails to the door phone ----------
function doorSend_(to, subject, plain, html, imgs) {
  const opt = { htmlBody: html, inlineImages: imgs, name: CFG.FROM_NAME };
  if (CFG.FROM && GmailApp.getAliases().indexOf(CFG.FROM) >= 0) { opt.from = CFG.FROM; opt.replyTo = CFG.FROM; }
  GmailApp.sendEmail(to, subject, plain, opt);
}
function doorSeats_(ids) { return ids.map(label_).join(', '); }
function doorBaht_(n) { return '฿' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
function doorHtml_(body) {
  return '<div style="font-family:Arial,sans-serif;max-width:420px;margin:0 auto;text-align:center;color:#29231d;background:#ffffff;padding:16px">' + body + '</div>';
}
function doorQrBody_(no, ids, amt, exp, qr) {
  const till = Utilities.formatDate(exp, 'Asia/Bangkok', 'HH:mm');
  return doorHtml_('<div style="font-size:15px">' + esc_(CFG.EVENT) + ' · ' + esc_(doorSeats_(ids)) + '</div>' +
    '<div style="font-size:40px;font-weight:bold;margin:4px 0 10px">' + doorBaht_(amt) + '</div>' +
    (qr.img ? '<img src="cid:qr" width="320" alt="PromptPay QR" style="width:320px;max-width:100%;height:auto"><div style="font-size:16px;margin-top:10px">สแกนด้วยแอปธนาคาร / Scan with your banking app</div>'
      : '<a href="' + esc_(qr.url) + '" style="display:inline-block;background:#d97757;color:#ffffff;font-size:20px;font-weight:bold;text-decoration:none;border-radius:12px;padding:16px 28px">เปิดหน้าจ่ายเงิน Beam / Open payment page</a><div style="font-size:16px;margin-top:10px">เปิดแล้วเลือก PromptPay ให้ลูกค้าสแกน / then choose PromptPay</div>') +
    '<div style="font-size:14px;color:#625a50;margin-top:8px">ใช้ได้ถึง / Valid until ' + till + ' · ' + esc_(no) + '</div>');
}
function doorQrMail_(to, no, ids, amt, exp, qr) {
  const imgs = qr.img ? { qr: Utilities.newBlob(Utilities.base64Decode(qr.img), 'image/png', 'promptpay-' + no + '.png') } : {};
  doorSend_(to, 'QR ' + doorBaht_(amt) + ' · ' + ids.map(x => x.slice(1)).join(' ') + ' · ' + no,
    CFG.EVENT + '\n' + doorSeats_(ids) + '\n' + doorBaht_(amt) + (qr.url ? '\n' + qr.url : ''), doorQrBody_(no, ids, amt, exp, qr), imgs);
}
function doorTicketMail_(f) {
  const v = f.v, ids = seatStr_(v[C.SEATS]).split(' '), t = ensureTokens_(v[C.NO], ids, v[C.NAME]), imgs = {}, amt = Number(v[C.AMT]);
  const cards = ids.map((id, k) => {
    try { // same QR service as the normal ticket e-mail
      imgs['t' + k] = UrlFetchApp.fetch('https://quickchart.io/qr?size=300&margin=2&ecLevel=M&text=' + encodeURIComponent(CFG.APP_URL + '?t=' + t[id])).getBlob().setName('ticket-' + id + '.png');
    } catch (e) { return '<p>' + esc_(label_(id)) + '</p>'; }
    return '<div style="border:1px solid #ebe5dc;border-radius:12px;padding:12px;margin-top:12px"><div style="font-size:24px;font-weight:bold">' + esc_(label_(id)) +
      '</div><img src="cid:t' + k + '" width="240" alt="Ticket QR" style="width:240px;max-width:100%;height:auto"></div>';
  }).join('');
  doorSend_(String(v[C.EMAIL]), (amt > 0 ? 'จ่ายแล้ว / PAID ' + doorBaht_(amt) : 'บัตรฟรี / FREE') + ' · ' + ids.map(x => x.slice(1)).join(' ') + ' · ' + v[C.NO],
    CFG.EVENT + '\n' + doorSeats_(ids) + '\n' + (amt > 0 ? doorBaht_(amt) : 'Complimentary'),
    doorHtml_('<div style="font-size:26px;font-weight:bold;color:#1d7a43">' + (amt > 0 ? '✓ จ่ายแล้ว / Paid ' + doorBaht_(amt) : '✓ บัตรฟรี / Free ticket') + '</div><div style="font-size:15px">' +
      esc_(CFG.EVENT) + ' · ' + esc_(v[C.NO]) + '</div>' + cards + '<div style="font-size:14px;color:#625a50;margin-top:10px">แสดง QR นี้ที่ทางเข้า / Show this QR at the entrance</div>'), imgs);
  f.set(C.MAIL, 'ส่งแล้ว (หน้างาน) ' + Utilities.formatDate(new Date(), 'Asia/Bangkok', 'dd/MM HH:mm'));
}
