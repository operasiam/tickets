/**
 * Ticket mailer for the Cloudflare Worker (Valentine Gala and later Cloudflare events).
 *
 * Its own Apps Script project ("Opera Siam ticket mailer"), owned by nath@operasiam.com so it can send as the
 * tickets@operasiam.com alias, deployed as a web app (Execute as: me, Who has access: anyone).
 * The Worker posts one JSON body per paid order (Worker var MAILER_URL, secret MAILER_KEY):
 *   {key, type:'tickets', event:{id,title,when,venue}, order:{no,name,email,phone,base,disc,amt,code,paid_at},
 *    tickets:[{seat,label,qr}]}
 * and gets {ok:true, inv:'<invoice no>'} or {ok:false, error}.
 *
 * What it does: one e-mail to the buyer with a QR per seat, and the abbreviated tax invoice (ใบกำกับภาษีอย่างย่อ)
 * as a PDF in the seller's name; the PDF is kept in a Drive folder. Sending the same order again (Worker "resend",
 * or the buyer changing their e-mail) mails the same invoice number, never a new one.
 *
 * Script Properties:
 *   MAILER_KEY     same value as the Worker secret (required)
 *   FROM           tickets@operasiam.com (used only if it is an alias of the account that runs the script)
 *   FROM_NAME      Opera Siam Tickets
 *   SELLER         JSON {name, name_en, tax_id, branch, address} of the company that sells the tickets (required for the invoice)
 *   INV_PREFIX     invoice number prefix, e.g. MN27-  (numbers run MN27-00001, MN27-00002 ...)
 *   INV_FOLDER     Drive folder id for the invoice PDFs (made on first use if empty)
 *   TEST_TO        when set, every mail goes to this address instead of the buyer (for the live test)
 *
 * Kept in the script (not secret): invoice numbers already given, as property INV_<order no> = number.
 */

var MAILER = {
  EVENTS: {
    // per-event wording for the e-mail; unknown events fall back to the Worker's own title/when/venue
    love2027sat: { th: 'วาเลนไทน์ กาลา: เวสต์ ไซด์ สตอรี่ อิน คอนเสิร์ต', date_th: 'วันเสาร์ที่ 13 กุมภาพันธ์ 2570', date_en: 'Saturday 13 February 2027',
      time: '19.00 น. · 7:00 PM', venue_th: 'บันยันบอลรูม ชั้น 10 โรงแรมบันยันทรี กรุงเทพ', venue_en: 'Banyan Ballroom, 10th Floor, Banyan Tree Bangkok', color: '#e0506f' },
    love2027: { th: 'วาเลนไทน์ กาลา: เวสต์ ไซด์ สตอรี่ อิน คอนเสิร์ต', date_th: 'วันอาทิตย์ที่ 14 กุมภาพันธ์ 2570', date_en: 'Sunday 14 February 2027',
      time: '19.00 น. · 7:00 PM', venue_th: 'บันยันบอลรูม ชั้น 10 โรงแรมบันยันทรี กรุงเทพ', venue_en: 'Banyan Ballroom, 10th Floor, Banyan Tree Bangkok', color: '#e0506f' }
  },
  ITEM_TH: 'บัตรเข้าชมการแสดง', ITEM_EN: 'Concert ticket'
};

function doGet() { return mOut_({ ok: true, result: 'Opera Siam ticket mailer' }); }

function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    var P = PropertiesService.getScriptProperties();
    var key = P.getProperty('MAILER_KEY');
    if (!key || req.key !== key) return mOut_({ ok: false, error: 'forbidden' });
    if (req.type !== 'tickets') return mOut_({ ok: false, error: 'unknown type' });
    return mOut_({ ok: true, inv: sendTickets_(req, P) });
  } catch (err) {
    return mOut_({ ok: false, error: String(err && err.message || err).slice(0, 200) });
  }
}

function mOut_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function sendTickets_(req, P) {
  var o = req.order || {}, ev = req.event || {}, tix = req.tickets || [];
  if (!o.no || !/^[A-Z0-9-]{4,30}$/.test(String(o.no))) throw new Error('order no');
  if (!o.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(o.email))) throw new Error('email');
  if (!tix.length) throw new Error('no tickets');
  var seller = JSON.parse(P.getProperty('SELLER') || 'null');
  if (!seller || !seller.name || !seller.tax_id) throw new Error('SELLER not set');

  var inv = invoiceNo_(P, String(o.no));
  var paid = o.paid_at ? new Date(o.paid_at) : new Date();
  var E = MAILER.EVENTS[ev.id] || { th: ev.title, date_th: ev.when, date_en: ev.when, time: '', venue_th: ev.venue, venue_en: ev.venue, color: '#348dcc' };

  var qrs = {}, list = [];
  tix.forEach(function (t, i) {
    var link = String(t.qr || '');
    if (!/^https:\/\//.test(link)) throw new Error('ticket link');
    qrs['q' + i] = UrlFetchApp.fetch('https://quickchart.io/qr?size=300&margin=2&ecLevel=M&text=' + encodeURIComponent(link)).getBlob().setName('ticket-' + t.seat + '.png');
    list.push({ cid: 'q' + i, label: String(t.label || t.seat), seat: String(t.seat) });
  });

  var invHtml = invoiceHtml_({ seller: seller, no: inv, date: paid, order: o, event: ev, E: E, n: tix.length });
  var pdf = Utilities.newBlob(invHtml, 'text/html', inv + '.html').getAs('application/pdf').setName('ใบกำกับภาษี-' + inv + '.pdf');
  keepPdf_(P, pdf);

  var html = mailHtml_({ o: o, ev: ev, E: E, list: list, inv: inv, seller: seller });
  var to = P.getProperty('TEST_TO') || String(o.email);
  var opt = { htmlBody: html, inlineImages: qrs, attachments: [pdf], name: P.getProperty('FROM_NAME') || 'Opera Siam Tickets' };
  var from = P.getProperty('FROM');
  if (from && GmailApp.getAliases().indexOf(from) >= 0) { opt.from = from; opt.replyTo = from; }
  var subject = (P.getProperty('TEST_TO') ? '[TEST] ' : '') + 'บัตร / Tickets · ' + (ev.title || '') + ' · ' + o.no;
  GmailApp.sendEmail(to, subject, plain_(o, ev, E, list), opt);
  return inv;
}

/** Same order, same number. Numbers run without gaps per prefix; a lock keeps two payments apart. */
function invoiceNo_(P, orderNo) {
  var k = 'INV_' + orderNo, have = P.getProperty(k);
  if (have) return have;
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    have = P.getProperty(k);
    if (have) return have;
    var prefix = P.getProperty('INV_PREFIX') || 'MN27-';
    var n = Number(P.getProperty('INV_SEQ_' + prefix) || 0) + 1;
    var no = prefix + ('00000' + n).slice(-5);
    P.setProperty('INV_SEQ_' + prefix, String(n));
    P.setProperty(k, no);
    return no;
  } finally { lock.releaseLock(); }
}

function keepPdf_(P, pdf) {
  var id = P.getProperty('INV_FOLDER'), folder = null;
  if (id) { try { folder = DriveApp.getFolderById(id); } catch (x) { folder = null; } }
  if (!folder) { folder = DriveApp.createFolder('ใบกำกับภาษี Cloudflare events (ticket mailer)'); P.setProperty('INV_FOLDER', folder.getId()); }
  var name = pdf.getName();
  var old = folder.getFilesByName(name);
  if (!old.hasNext()) folder.createFile(pdf);
}

function h_(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function baht_(n) { return Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function dTh_(d) {
  var m = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  var b = new Date(d.getTime() + 7 * 3600e3); // Bangkok
  return b.getUTCDate() + ' ' + m[b.getUTCMonth()] + ' ' + (b.getUTCFullYear() + 543) + ' ' + ('0' + b.getUTCHours()).slice(-2) + ':' + ('0' + b.getUTCMinutes()).slice(-2) + ' น.';
}

function mailHtml_(x) {
  var o = x.o, E = x.E, c = E.color;
  var cards = x.list.map(function (t) {
    return '<tr><td style="padding:10px 0"><table role="presentation" width="100%" style="border:2px solid ' + c + ';border-radius:14px;border-collapse:separate"><tr>' +
      '<td style="padding:14px 16px;vertical-align:middle"><div style="font-size:12px;color:#8a5a68">ที่นั่ง · Seat</div><div style="font-size:20px;font-weight:700;color:#5c1428">' + h_(t.label) + '</div>' +
      '<div style="font-size:12px;color:#8a5a68;margin-top:6px">' + h_(o.no) + ' · ' + h_(t.seat) + '</div></td>' +
      '<td width="150" style="padding:10px;text-align:center"><img src="cid:' + t.cid + '" width="140" height="140" alt="QR" style="display:block;margin:auto"></td></tr></table></td></tr>';
  }).join('');
  return '<div style="font-family:Helvetica,Arial,sans-serif;background:#fff5f7;padding:20px 10px"><table role="presentation" width="100%" style="max-width:560px;margin:auto;background:#fff;border-radius:18px;border-collapse:separate;padding:22px">' +
    '<tr><td><div style="font-size:12px;letter-spacing:2px;color:' + c + ';font-weight:700">OPERA SIAM · TICKETS</div>' +
    '<h1 style="margin:6px 0 2px;font-size:22px;color:#5c1428">' + h_(x.ev.title) + '</h1><div style="font-size:14px;color:#5c1428">' + h_(E.th) + '</div>' +
    '<p style="font-size:14px;color:#333;margin:14px 0 4px">' + h_(E.date_th) + ' · ' + h_(E.time) + '<br>' + h_(E.date_en) + '</p>' +
    '<p style="font-size:14px;color:#333;margin:0 0 12px">' + h_(E.venue_th) + '<br>' + h_(E.venue_en) + '</p>' +
    '<p style="font-size:14px;color:#333">เรียนคุณ ' + h_(o.name) + '<br>ขอบคุณที่ซื้อบัตร กรุณาแสดง QR ของแต่ละที่นั่งที่ทางเข้างาน<br><span style="color:#777">Thank you for your purchase. Please show the QR for each seat at the entrance.</span></p></td></tr>' +
    cards +
    '<tr><td style="font-size:13px;color:#555;padding-top:10px">คำสั่งซื้อ · Order <b>' + h_(o.no) + '</b> · ชำระแล้ว · Paid <b>฿' + baht_(o.amt) + '</b>' +
    (o.disc ? ' (ส่วนลด · discount ฿' + baht_(o.disc) + ')' : '') + '<br>ใบกำกับภาษีอย่างย่อ · Tax invoice <b>' + h_(x.inv) + '</b> แนบมากับอีเมลนี้ · attached (PDF)<br>' +
    'ออกโดย · Issued by ' + h_(x.seller.name) + '</td></tr>' +
    '<tr><td style="font-size:12px;color:#888;padding-top:14px;border-top:1px solid #f4c3cf">ตอบกลับอีเมลนี้หากมีคำถาม · Reply to this e-mail with any question.</td></tr></table></div>';
}

function plain_(o, ev, E, list) {
  return (ev.title || '') + '\n' + E.date_th + ' · ' + E.time + ' / ' + E.date_en + '\n' + E.venue_th + ' / ' + E.venue_en + '\n\n' +
    'Order ' + o.no + '\n' + list.map(function (t) { return t.label; }).join('\n') + '\n\nPaid ฿' + baht_(o.amt);
}

/** Abbreviated tax invoice (ม.86/6): seller name + tax ID, the words ใบกำกับภาษีอย่างย่อ, number, item, price incl. VAT, date. */
function invoiceHtml_(x) {
  var s = x.seller, o = x.order, amt = Number(o.amt || 0), pre = Math.round(amt * 100 / 107 * 100) / 100, vat = Math.round((amt - pre) * 100) / 100;
  var row = function (a, b, bold) { return '<tr><td style="padding:4px 0">' + a + '</td><td style="padding:4px 0;text-align:right' + (bold ? ';font-weight:700' : '') + '">' + b + '</td></tr>'; };
  return '<html><head><meta charset="utf-8"><style>body{font-family:"Sarabun","Helvetica",sans-serif;font-size:12pt;color:#222;margin:28px}h1{font-size:16pt;margin:0}td{vertical-align:top}</style></head><body>' +
    '<div style="text-align:center"><b style="font-size:14pt">' + h_(s.name) + '</b>' + (s.name_en ? '<br>' + h_(s.name_en) : '') + '<br>' + h_(s.address || '') +
    '<br>เลขประจำตัวผู้เสียภาษี · Tax ID ' + h_(s.tax_id) + ' · ' + h_(s.branch || 'สำนักงานใหญ่') + '</div>' +
    '<h1 style="text-align:center;margin-top:16px">ใบกำกับภาษีอย่างย่อ</h1><div style="text-align:center">Abbreviated Tax Invoice</div>' +
    '<table style="width:100%;margin-top:14px">' + row('เลขที่ · No.', h_(x.no), true) + row('วันที่ · Date', dTh_(x.date)) + row('คำสั่งซื้อ · Order', h_(o.no)) + '</table>' +
    '<hr><table style="width:100%">' +
    row(MAILER.ITEM_TH + ' · ' + MAILER.ITEM_EN + '<br><span style="font-size:10pt">' + h_(x.event.title || '') + ' · ' + h_(x.E.date_en) + '</span><br><span style="font-size:10pt">' + x.n + ' ที่นั่ง · seats</span>', baht_(Number(o.base || amt))) +
    (o.disc ? row('ส่วนลด · Discount' + (o.code ? ' (' + h_(o.code) + ')' : ''), '-' + baht_(o.disc)) : '') +
    '</table><hr><table style="width:100%">' +
    row('ราคาสินค้า (ไม่รวม VAT) · Before VAT', baht_(pre)) + row('ภาษีมูลค่าเพิ่ม 7% · VAT 7%', baht_(vat)) +
    row('รวมทั้งสิ้น (รวมภาษีมูลค่าเพิ่มแล้ว) · Total incl. VAT', baht_(amt), true) + '</table>' +
    '<p style="font-size:10pt;margin-top:18px">ชำระเงินออนไลน์แล้ว · Paid online</p></body></html>';
}
