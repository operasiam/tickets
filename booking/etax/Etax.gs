/**
 * Full tax invoice (มาตรา 86/4) as "e-Tax Invoice by Time Stamp".
 * Makes one PDF/A-3U with ETDA-invoice.xml inside and mails it on its own:
 *   From tickets@operasiam.com, To the buyer only, CC csemail@etax.teda.th.
 * Needs EtaxFont.gs (generated). See README.md in this folder for hooks and switches.
 * Everything down to "Apps Script part" is plain JavaScript and is tested in Node.
 */
var ETAX = {
  NAME: 'บริษัท แม็กซ์ โปรดักชั่น จำกัด', NAME_EN: 'Max Production Co., Ltd.', TAX: '0135567020243', BRANCH: '00000',
  ADDR: ['เลขที่ 73/420 หมู่บ้านเมืองเอก หมู่ที่ 5 ซอย 6 ถนนเอกบูรพา', 'ตำบลหลักหก อำเภอเมืองปทุมธานี จังหวัดปทุมธานี 12000'],
  XADDR: { post: '12000', village: 'เมืองเอก', moo: '5', soi: '6', street: 'เอกบูรพา', city: '1301', sub: '130114', prov: '13', no: '73/420' },
  FROM: 'tickets@operasiam.com', FROM_NAME: 'Opera Siam Tickets',
  CC: { live: 'csemail@etax.teda.th', uat: 'csemail@uat.etax.teda.th' },
  PREFIX: 'TIV-NY27-', DOC: 'ใบกำกับภาษี/ใบเสร็จรับเงิน', DOC_EN: 'Tax Invoice / Receipt', VERSION: '2.1'
};

// ---------- small helpers ----------
function etaxUtf8_(s) { return unescape(encodeURIComponent(String(s))); }
function etaxX_(s) { return String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function etaxR2_(n) { return Math.round((Number(n) + 1e-9) * 100) / 100; }
function etaxM_(n) { return Number(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function etaxP_(n, w) { return String(n).padStart(w || 2, '0'); }
/** Bangkok wall-clock parts of a Date (no DST in Thailand). */
function etaxD_(d) {
  var b = new Date(new Date(d).getTime() + 7 * 3600e3);
  var y = b.getUTCFullYear(), m = etaxP_(b.getUTCMonth() + 1), dd = etaxP_(b.getUTCDate());
  var t = etaxP_(b.getUTCHours()) + ':' + etaxP_(b.getUTCMinutes()) + ':' + etaxP_(b.getUTCSeconds());
  return { iso: y + '-' + m + '-' + dd + 'T' + t, xmlDt: y + '-' + m + '-' + dd + 'T' + t + '.0', th: dd + '/' + m + '/' + (y + 543), en: dd + '/' + m + '/' + y, subj: dd + m + (y + 543), pdf: 'D:' + y + m + dd + t.replace(/:/g, '') + "+07'00'" };
}
function etaxIdOk_(s) {
  if (!/^\d{13}$/.test(s)) return false;
  for (var i = 0, t = 0; i < 12; i++) t += Number(s[i]) * (13 - i);
  return (11 - t % 11) % 10 === Number(s[12]);
}
function etaxBahtText_(amt) {
  var N = ['', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'], U = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน'];
  function six(s, more) {
    var o = '';
    for (var i = 0; i < s.length; i++) {
      var d = Number(s[i]), p = s.length - 1 - i;
      if (!d) continue;
      o += (p === 1 && d === 1 ? '' : p === 1 && d === 2 ? 'ยี่' : p === 0 && d === 1 && (s.length > 1 && Number(s) > 1 || more) ? 'เอ็ด' : N[d]) + U[p];
    }
    return o;
  }
  function num(n) { return n >= 1e6 ? num(Math.floor(n / 1e6)) + 'ล้าน' + six(String(n % 1e6), true) : six(String(n), false); }
  var c = Math.round(amt * 100), b = Math.floor(c / 100), s = c % 100;
  return (b ? num(b) + 'บาท' : '') + (s ? num(s) + 'สตางค์' : b ? 'ถ้วน' : 'ศูนย์บาทถ้วน');
}

// ---------- buyer details (Orders column F, written by the sales page) ----------
/** null = no full invoice asked. {error} = asked, but the details can't be used as they are. */
function etaxBuyer_(text) {
  text = String(text || '').trim();
  if (!text) return null;
  function g(k) { var m = text.match(new RegExp('^' + k + '\\s*:\\s*(.*)$', 'm')); return m ? m[1].trim() : ''; }
  var b = { name: g('ชื่อ'), tax: g('เลขผู้เสียภาษี').replace(/[\s-]/g, ''), branch: g('สาขา').replace(/\s/g, ''), passport: g('พาสปอร์ต').replace(/\s/g, ''), addr: g('ที่อยู่'), post: g('รหัสไปรษณีย์'), country: (g('ประเทศ') || 'TH').toUpperCase() };
  if (!b.name || !b.addr) return { error: 'ไม่มีชื่อหรือที่อยู่ในช่องใบกำกับเต็มรูป' };
  if (!/^[A-Z]{2}$/.test(b.country)) return { error: 'รหัสประเทศไม่ถูกต้อง: ' + b.country };
  if (b.country === 'TH' && !/^\d{5}$/.test(b.post)) return { error: 'รหัสไปรษณีย์ไม่ถูกต้อง: ' + b.post };
  if (b.tax) {
    if (!etaxIdOk_(b.tax)) return { error: 'เลขผู้เสียภาษีไม่ถูกต้อง: ' + b.tax };
    if (b.tax[0] === '0') {
      if (!b.branch) b.branch = '00000';
      if (!/^\d{5}$/.test(b.branch)) return { error: 'รหัสสาขาต้องเป็นเลข 5 หลัก: ' + b.branch };
      b.scheme = 'TXID'; b.id = b.tax + b.branch;
    } else { b.scheme = 'NIDN'; b.id = b.tax; b.branch = ''; }
  } else if (b.passport) { b.scheme = 'CCPT'; b.id = b.passport; } else { b.scheme = 'OTHR'; b.id = 'N/A'; }
  return b;
}

// ---------- amounts ----------
/**
 * inv: { no, date, order, buyer, items:[{name, qty, unit}], discounts:[{reason, amount}], total, ref?:{no, date} }
 * Prices include VAT, as sold. Adds net/vat/gross/off and refuses numbers that don't add up.
 */
function etaxTotals_(inv) {
  var gross = etaxR2_(inv.items.reduce(function (a, i) { return a + i.qty * i.unit; }, 0));
  var off = etaxR2_((inv.discounts || []).reduce(function (a, d) { return a + d.amount; }, 0));
  if (!(inv.total > 0) || Math.abs(gross - off - inv.total) > 0.004) throw new Error('e-Tax: ยอดไม่ตรง ' + gross + ' - ' + off + ' ≠ ' + inv.total);
  inv.gross = gross; inv.off = off; inv.net = etaxR2_(inv.total / 1.07); inv.vat = etaxR2_(inv.total - inv.net);
  return inv;
}

// ---------- ETDA XML (ขมธอ.3-2569, version 2.1, type T03) ----------
function etaxXml_(inv) {
  var d = etaxD_(inv.date), b = inv.buyer, a = ETAX.XADDR;
  function e(t, v, at) { return '<ram:' + t + (at || '') + '>' + v + '</ram:' + t + '>'; }
  function x(t, v, at) { return v === '' || v == null ? '' : e(t, etaxX_(v), at); }
  var C = ' currencyID="THB"', TH = ' schemeID="3166-1 alpha-2"';
  function m(t, v, p) { return e(t, Number(v).toFixed(p || 2), C); }
  function tax(net, vat, p) { return e('ApplicableTradeTax', e('TypeCode', 'VAT') + e('CalculatedRate', '7') + m('BasisAmount', net, p) + m('CalculatedAmount', vat, p)); }
  var why = inv.ref ? x('Purpose', etaxRefNote_(inv)) + e('PurposeCode', 'TIVC99') : '';
  return '<?xml version="1.0" encoding="UTF-8"?>\n<rsm:TaxInvoice_CrossIndustryInvoice xmlns:ram="urn:etda:uncefact:data:standard:TaxInvoice_ReusableAggregateBusinessInformationEntity:2" xmlns:rsm="urn:etda:uncefact:data:standard:TaxInvoice_CrossIndustryInvoice:2">'
    + '<rsm:ExchangedDocumentContext>' + e('GuidelineSpecifiedDocumentContextParameter', e('ID', 'ER3', ' schemeAgencyID="ETDA" schemeVersionID="2.1"')) + '</rsm:ExchangedDocumentContext>'
    + '<rsm:ExchangedDocument>' + x('ID', inv.no) + x('Name', ETAX.DOC) + e('TypeCode', 'T03') + e('IssueDateTime', d.xmlDt) + why + e('CreationDateTime', d.xmlDt) + '</rsm:ExchangedDocument>'
    + '<rsm:SupplyChainTradeTransaction>'
    + e('ApplicableHeaderTradeAgreement',
      e('SellerTradeParty', x('Name', ETAX.NAME) + e('SpecifiedTaxRegistration', e('ID', ETAX.TAX + ETAX.BRANCH, ' schemeID="TXID"'))
        + e('PostalTradeAddress', e('PostcodeCode', a.post) + x('LineThree', 'ซอย ' + a.soi) + x('LineFour', 'หมู่บ้าน' + a.village) + x('LineFive', 'หมู่ที่ ' + a.moo) + x('StreetName', a.street) + e('CityName', a.city) + e('CitySubDivisionName', a.sub) + e('CountryID', 'TH', TH) + e('CountrySubDivisionID', a.prov) + x('BuildingNumber', a.no)))
      + e('BuyerTradeParty', x('Name', b.name) + e('SpecifiedTaxRegistration', x('ID', b.id, ' schemeID="' + b.scheme + '"'))
        + e('PostalTradeAddress', x('PostcodeCode', b.post) + x('LineOne', b.addr) + e('CountryID', b.country, TH)))
      + (inv.ref ? e('AdditionalReferencedDocument', x('IssuerAssignedID', inv.ref.no) + e('IssueDateTime', etaxD_(inv.ref.date).xmlDt) + e('ReferenceTypeCode', 'T05') + e('CategoryCode', '01')) : ''))
    + e('ApplicableHeaderTradeDelivery', e('ShipFromTradeParty', x('Name', ETAX.NAME)))
    + e('ApplicableHeaderTradeSettlement', e('InvoiceCurrencyCode', 'THB', ' listID="ISO 4217 3A"') + tax(inv.net, inv.vat)
      + (inv.discounts || []).map(function (q) { return e('SpecifiedTradeAllowanceCharge', e('ChargeIndicator', 'false') + m('ActualAmount', q.amount) + x('Reason', q.reason) + e('TypeCode', '95')); }).join('')
      + e('SpecifiedTradeSettlementHeaderMonetarySummation', m('LineTotalAmount', inv.gross) + (inv.off ? m('AllowanceTotalAmount', inv.off) : '') + m('TaxBasisTotalAmount', inv.net) + m('TaxTotalAmount', inv.vat) + m('GrandTotalAmount', inv.total)))
    + inv.items.map(function (i, k) {
      var g = i.qty * i.unit, n = g / 1.07;
      return e('IncludedSupplyChainTradeLineItem', e('AssociatedDocumentLineDocument', e('LineID', k + 1)) + e('SpecifiedTradeProduct', x('Name', i.name))
        + e('SpecifiedLineTradeAgreement', e('GrossPriceProductTradePrice', m('ChargeAmount', i.unit / 1.07, 4)))
        + e('SpecifiedLineTradeDelivery', e('BilledQuantity', i.qty, ' unitCode="EA"'))
        + e('SpecifiedLineTradeSettlement', tax(n, g - n, 4) + e('SpecifiedTradeSettlementLineMonetarySummation', m('TaxTotalAmount', g - n, 4) + m('NetLineTotalAmount', n, 4) + m('NetIncludingTaxesLineTotalAmount', g, 4))));
    }).join('')
    + '</rsm:SupplyChainTradeTransaction></rsm:TaxInvoice_CrossIndustryInvoice>';
}
function etaxRefNote_(inv) { return 'เป็นการยกเลิกใบกำกับภาษีอย่างย่อเลขที่ ' + inv.ref.no + ' วันที่ ' + etaxD_(inv.ref.date).th + ' และออกใบกำกับภาษีฉบับใหม่แทน'; }

// ---------- text → glyphs ----------
/** [{f:'RT', g:[[glyph, advance, dx, dy]...]}...] for one line. */
function etaxShape_(s, bold) {
  var W = bold ? 'B' : 'R', T = ETAX_FONT[W + 'T'], L = ETAX_FONT[W + 'L'], runs = [], i = 0;
  s = String(s).normalize('NFC').replace(/\u0e4d\u0e32/g, '\u0e33').replace(/[\u200b\ufeff]/g, '').replace(/\s/g, ' ');
  function put(f, list) { var r = runs[runs.length - 1]; if (!r || r.f !== f) runs.push(r = { f: f, g: [] }); list.forEach(function (q) { r.g.push(q); }); }
  while (i < s.length) {
    var hit = null;
    for (var n = 3; n > 1; n--) if (T.cl[s.substr(i, n)]) { hit = T.cl[s.substr(i, n)]; break; }
    if (hit) { put(W + 'T', hit.split('|').map(function (q) { return q.split(',').map(Number); })); i += n; continue; }
    var c = s[i++], fk = L.gid[c] !== undefined ? 'L' : T.gid[c] !== undefined ? 'T' : '';
    if (!fk) { c = '?'; fk = 'L'; if (/[\udc00-\udfff]/.test(s[i] || '')) i++; }
    var F = ETAX_FONT[W + fk], q = F.gid[c];
    put(W + fk, [[q, F.w[q], 0, 0]]);
  }
  return runs;
}
function etaxW_(s, size, bold) { return etaxShape_(s, bold).reduce(function (a, r) { return a + r.g.reduce(function (z, q) { return z + q[1]; }, 0); }, 0) * size / 1000; }
/** Break to width: at spaces first; a word too long is cut before a base character, never before a Thai mark. */
function etaxWrap_(s, size, width, bold) {
  var out = [], line = '';
  String(s).split(/\s+/).forEach(function (w) {
    var t = line ? line + ' ' + w : w;
    if (etaxW_(t, size, bold) <= width) { line = t; return; }
    if (line) out.push(line);
    while (etaxW_(w, size, bold) > width) {
      var n = w.length; while (n > 1 && (etaxW_(w.slice(0, n), size, bold) > width || /[\u0e30-\u0e3a\u0e45-\u0e4e]/.test(w[n]) || /[\u0e40-\u0e44]/.test(w[n - 1]))) n--;
      out.push(w.slice(0, n)); w = w.slice(n);
    }
    line = w;
  });
  if (line) out.push(line);
  return out;
}

// ---------- page ----------
function etaxPage_(inv, sample) {
  var o = [], d = etaxD_(inv.date), b = inv.buyer, Lf = 48, Rt = 547, INK = '0.10 0.12 0.16', MUT = '0.40 0.43 0.48', y;
  function hex(n) { return ('000' + n.toString(16)).slice(-4); }
  function text(x, yy, s, size, op) {
    op = op || {}; var w = etaxW_(s, size, op.b); if (op.r) x -= w; if (op.c) x -= w / 2;
    o.push('BT ' + (op.col || INK) + ' rg');
    etaxShape_(s, op.b).forEach(function (r) {
      var F = ETAX_FONT[r.f], tj = '', rise = 0; o.push('/' + r.f + ' ' + size + ' Tf 1 0 0 1 ' + x.toFixed(3) + ' ' + yy.toFixed(3) + ' Tm');
      r.g.forEach(function (q) {
        if (q[3] !== rise) { if (tj) o.push('[' + tj + '] TJ'); tj = ''; rise = q[3]; o.push((rise * size / 1000).toFixed(3) + ' Ts'); }
        tj += (q[2] ? ' ' + -q[2] + ' ' : '') + '<' + hex(q[0]) + '>' + (F.w[q[0]] + q[2] - q[1] || ''); x += q[1] * size / 1000;
      });
      if (tj) o.push('[' + tj + '] TJ'); if (rise) o.push('0 Ts');
    });
    o.push('ET');
  }
  function line(yy, col, w) { o.push((col || '0.80 0.82 0.86') + ' RG ' + (w || 0.6) + ' w ' + Lf + ' ' + yy + ' m ' + Rt + ' ' + yy + ' l S'); }
  // seller and title
  y = 790;
  text(Lf, y, ETAX.NAME + ' (สำนักงานใหญ่)', 13, { b: 1 }); text(Rt, y, 'ใบกำกับภาษี / ใบเสร็จรับเงิน', 15, { b: 1, r: 1 });
  text(Lf, y - 16, ETAX.NAME_EN + ' (Head Office)', 9.5, { col: MUT }); text(Rt, y - 17, ETAX.DOC_EN, 11, { r: 1 });
  text(Lf, y - 31, ETAX.ADDR[0], 9.5); text(Rt, y - 33, 'ต้นฉบับ / Original', 9.5, { r: 1, col: MUT });
  text(Lf, y - 45, ETAX.ADDR[1], 9.5);
  text(Lf, y - 59, 'เลขประจำตัวผู้เสียภาษี / Tax ID: ' + ETAX.TAX, 9.5);
  y = 714; line(y, INK, 1);
  // buyer | document
  var by = y - 20, X2 = 370, bw = X2 - Lf - 24;
  text(Lf, by, 'ผู้ซื้อ / Customer', 9, { col: MUT }); by -= 16;
  etaxWrap_(b.name, 11, bw, 1).forEach(function (s) { text(Lf, by, s, 11, { b: 1 }); by -= 15; });
  etaxWrap_(b.addr + (b.post && b.addr.indexOf(b.post) < 0 ? ' ' + b.post : '') + (b.country !== 'TH' ? ' ' + b.country : ''), 9.5, bw).forEach(function (s) { text(Lf, by, s, 9.5); by -= 14; });
  if (b.scheme === 'CCPT') text(Lf, by, 'เลขที่หนังสือเดินทาง / Passport No.: ' + b.id, 9.5);
  else if (b.tax) text(Lf, by, 'เลขประจำตัวผู้เสียภาษี / Tax ID: ' + b.tax, 9.5); else by += 14;
  if (b.scheme === 'TXID') { by -= 14; text(Lf, by, b.branch === '00000' ? 'สำนักงานใหญ่ / Head Office' : 'สาขาที่ / Branch: ' + b.branch, 9.5); }
  var dy = y - 20;
  [['เลขที่ / No.', inv.no], ['วันที่ / Date', d.th + ' (' + d.en + ')'], ['คำสั่งซื้อ / Order', inv.order || '-']].forEach(function (r) { text(X2, dy, r[0], 9, { col: MUT }); text(Rt, dy, r[1], 9.5, { r: 1, b: r[1] === inv.no }); dy -= 17; });
  y = Math.min(by, dy) - 28;
  // items
  var cQ = 362, cU = 452;
  o.push('0.94 0.95 0.97 rg ' + Lf + ' ' + (y - 9) + ' ' + (Rt - Lf) + ' 24 re f');
  text(Lf + 6, y, 'รายการ / Description', 9, { b: 1 }); text(cQ, y, 'จำนวน / Qty', 9, { b: 1, r: 1 }); text(cU, y, 'ราคาต่อหน่วย / Unit', 9, { b: 1, r: 1 }); text(Rt - 6, y, 'จำนวนเงิน / Amount', 9, { b: 1, r: 1 });
  y -= 27;
  inv.items.forEach(function (i) {
    text(cQ, y, String(i.qty), 9.5, { r: 1 }); text(cU, y, etaxM_(i.unit), 9.5, { r: 1 }); text(Rt - 6, y, etaxM_(i.qty * i.unit), 9.5, { r: 1 });
    etaxWrap_(i.name, 9.5, cQ - Lf - 60).forEach(function (s) { text(Lf + 6, y, s, 9.5); y -= 14; });
    y -= 4; line(y + 6); y -= 8;
  });
  text(Lf + 6, y, 'ราคาต่อหน่วยรวมภาษีมูลค่าเพิ่มแล้ว / Unit prices include VAT', 8.5, { col: MUT });
  y -= 18;
  [['รวมเงิน / Subtotal', inv.gross]].concat((inv.discounts || []).map(function (q) { return [q.reason, -q.amount]; }), [['มูลค่าก่อนภาษี / Before VAT', inv.net], ['ภาษีมูลค่าเพิ่ม 7% / VAT 7%', inv.vat]])
    .forEach(function (r) { text(cU, y, r[0], 9.5, { r: 1 }); text(Rt - 6, y, etaxM_(r[1]), 9.5, { r: 1 }); y -= 16; });
  y -= 10; o.push('0.94 0.95 0.97 rg ' + Lf + ' ' + (y - 10) + ' ' + (Rt - Lf) + ' 28 re f');
  text(Lf + 6, y, '(' + etaxBahtText_(inv.total) + ')', 9.5); text(cU, y, 'รวมทั้งสิ้น / Total', 11, { b: 1, r: 1 }); text(Rt - 6, y, etaxM_(inv.total), 11, { b: 1, r: 1 });
  y -= 34;
  if (inv.ref) etaxWrap_('หมายเหตุ: ' + etaxRefNote_(inv), 9, Rt - Lf).forEach(function (s) { text(Lf, y, s, 9); y -= 13; });
  if (y < 80) throw new Error('e-Tax: รายการยาวเกินหนึ่งหน้า');
  line(64); text(Lf, 50, 'ใบกำกับภาษีอิเล็กทรอนิกส์ e-Tax Invoice by Time Stamp', 8.5, { col: MUT }); text(Rt, 50, 'หน้า / Page 1/1', 8.5, { r: 1, col: MUT });
  if (sample) { text(297.5, 92, 'ตัวอย่าง ไม่ใช่ใบกำกับภาษีจริง / SAMPLE, NOT A TAX INVOICE', 14, { b: 1, c: 1, col: '0.80 0.10 0.10' }); }
  return o.join('\n');
}

// ---------- PDF/A-3U writer (uncompressed) ----------
var ETAX_SRGB = 'AAACTGxjbXMEQAAAbW50clJHQiBYWVogB+oADAAfAAIANAAyYWNzcEFQUEwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPbWAAEAAAAA0y1sY21zAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALZGVzYwAAAQgAAAA2Y3BydAAAAUAAAABMd3RwdAAAAYwAAAAUY2hhZAAAAaAAAAAsclhZWgAAAcwAAAAUYlhZWgAAAeAAAAAUZ1hZWgAAAfQAAAAUclRSQwAAAggAAAAgZ1RSQwAAAggAAAAgYlRSQwAAAggAAAAgY2hybQAAAigAAAAkbWx1YwAAAAAAAAABAAAADGVuVVMAAAAaAAAAHABzAFIARwBCACAAYgB1AGkAbAB0AC0AaQBuAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAADAAAAAcAE4AbwAgAGMAbwBwAHkAcgBpAGcAaAB0ACwAIAB1AHMAZQAgAGYAcgBlAGUAbAB5WFlaIAAAAAAAAPbWAAEAAAAA0y1zZjMyAAAAAAABDEIAAAXe///zJQAAB5MAAP2Q///7of///aIAAAPcAADAblhZWiAAAAAAAABvoAAAOPUAAAOQWFlaIAAAAAAAACSfAAAPhAAAtsNYWVogAAAAAAAAYpcAALeHAAAY2XBhcmEAAAAAAAMAAAACZmYAAPKnAAANWQAAE9AAAApbY2hybQAAAAAAAwAAAACj1wAAVHsAAEzNAACZmgAAJmYAAA9c';
function etaxB64_(s) {
  var A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', M = {}, o = [], b = 0, n = 0;
  for (var i = 0; i < 64; i++) M[A[i]] = i;
  for (i = 0; i < s.length && s[i] !== '='; i++) { b = (b << 6 | M[s[i]]) & 0xffffff; n += 6; if (n >= 8) { n -= 8; o.push(String.fromCharCode(b >> n & 255)); } }
  return o.join('');
}
/** Whole file as a binary string (one char = one byte). */
function etaxPdf_(inv, xml, sample) {
  var d = etaxD_(inv.date), objs = [], keys = ['RT', 'RL', 'BT', 'BL'];
  function add(s) { objs.push(s); return objs.length; }
  function stream(dict, s) { return add('<<' + dict + '/Length ' + s.length + '>>\nstream\n' + s + '\nendstream'); }
  function h16(s) { var o = ''; for (var i = 0; i < s.length; i++) o += ('000' + s.charCodeAt(i).toString(16)).slice(-4); return o; }
  var title = ETAX.DOC_EN + ' ' + inv.no;
  add(''); add(''); // 1 catalog, 2 pages
  var fonts = keys.map(function (k, n) {
    var F = ETAX_FONT[k], nm = 'ETAXA' + 'ABCD'[n] + '+' + F.name, ttf = etaxB64_(F.ttf);
    var file = stream('/Length1 ' + ttf.length, ttf);
    var desc = add('<</Type/FontDescriptor/FontName/' + nm + '/Flags 4/FontBBox[' + F.bbox.join(' ') + ']/ItalicAngle 0/Ascent ' + F.asc + '/Descent ' + F.desc + '/CapHeight ' + F.cap + '/StemV ' + (k[0] === 'B' ? 140 : 80) + '/FontFile2 ' + file + ' 0 R>>');
    var cid = add('<</Type/Font/Subtype/CIDFontType2/BaseFont/' + nm + '/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ' + desc + ' 0 R/CIDToGIDMap/Identity/DW 0/W[0[' + F.w.join(' ') + ']]>>');
    var u = Object.keys(F.uni), cm = '/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CIDSystemInfo <</Registry(Adobe)/Ordering(UCS)/Supplement 0>> def /CMapName /Adobe-Identity-UCS def /CMapType 2 def\n1 begincodespacerange <0000> <ffff> endcodespacerange\n';
    for (var i = 0; i < u.length; i += 100) { var part = u.slice(i, i + 100); cm += part.length + ' beginbfchar\n' + part.map(function (g) { return '<' + ('000' + Number(g).toString(16)).slice(-4) + '> <' + h16(F.uni[g]) + '>'; }).join('\n') + '\nendbfchar\n'; }
    cm += 'endcmap CMapName currentdict /CMap defineresource pop end end';
    return '/' + k + ' ' + add('<</Type/Font/Subtype/Type0/BaseFont/' + nm + '/Encoding/Identity-H/DescendantFonts[' + cid + ' 0 R]/ToUnicode ' + stream('', cm) + ' 0 R>>') + ' 0 R';
  }).join('');
  var body = stream('', etaxPage_(inv, sample));
  var page = add('<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<<' + fonts + '>>>>/Contents ' + body + ' 0 R>>');
  var ux = etaxUtf8_(xml);
  var ef = stream('/Type/EmbeddedFile/Subtype/text#2Fxml/Params<</Size ' + ux.length + '/ModDate(' + d.pdf + ')>>', ux);
  var spec = add('<</Type/Filespec/F(ETDA-invoice.xml)/UF(ETDA-invoice.xml)/Desc(ETDA tax invoice data)/AFRelationship/Alternative/EF<</F ' + ef + ' 0 R/UF ' + ef + ' 0 R>>>>');
  var icc = stream('/N 3', etaxB64_(ETAX_SRGB));
  function prop(n, t) { return '<rdf:li rdf:parseType="Resource"><pdfaProperty:name>' + n + '</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>' + t + '</pdfaProperty:description></rdf:li>'; }
  // The rsm namespace and property names follow ETDA's PDFA-3 Workshop, slide "Sample of PDF XMP".
  var NS = 'urn:etda:uncefact:data:standard:Invoice_CrossIndustryInvoice:2#', iso = d.iso + '+07:00';
  var xmp = '<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:pdf="http://ns.adobe.com/pdf/1.3/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/" xmlns:pdfaExtension="http://www.aiim.org/pdfa/ns/extension/" xmlns:pdfaSchema="http://www.aiim.org/pdfa/ns/schema#" xmlns:pdfaProperty="http://www.aiim.org/pdfa/ns/property#" xmlns:rsm="' + NS + '">'
    + '<pdfaid:part>3</pdfaid:part><pdfaid:conformance>U</pdfaid:conformance><dc:format>application/pdf</dc:format><dc:title><rdf:Alt><rdf:li xml:lang="x-default">' + etaxX_(title) + '</rdf:li></rdf:Alt></dc:title><pdf:Producer>Opera Siam ticketing</pdf:Producer><xmp:CreateDate>' + iso + '</xmp:CreateDate><xmp:ModifyDate>' + iso + '</xmp:ModifyDate>'
    + '<rsm:DocumentFileName>ETDA-invoice.xml</rsm:DocumentFileName><rsm:DocumentType>Tax Invoice</rsm:DocumentType><rsm:Version>' + ETAX.VERSION + '</rsm:Version>'
    + '<pdfaExtension:schemas><rdf:Bag><rdf:li rdf:parseType="Resource"><pdfaSchema:schema>ETDA PDFA Extension Schema</pdfaSchema:schema><pdfaSchema:namespaceURI>' + NS + '</pdfaSchema:namespaceURI><pdfaSchema:prefix>rsm</pdfaSchema:prefix><pdfaSchema:property><rdf:Seq>'
    + prop('DocumentFileName', 'Name of the embedded XML invoice file') + prop('DocumentType', 'Type of the document') + prop('Version', 'Version of the XML invoice standard')
    + '</rdf:Seq></pdfaSchema:property></rdf:li></rdf:Bag></pdfaExtension:schemas></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>';
  var meta = stream('/Type/Metadata/Subtype/XML', etaxUtf8_(xmp));
  objs[0] = '<</Type/Catalog/Pages 2 0 R/Lang(th-TH)/Metadata ' + meta + ' 0 R/AF[' + spec + ' 0 R]/Names<</EmbeddedFiles<</Names[(ETDA-invoice.xml)' + spec + ' 0 R]>>>>/OutputIntents[<</Type/OutputIntent/S/GTS_PDFA1/OutputConditionIdentifier(sRGB)/Info(sRGB)/DestOutputProfile ' + icc + ' 0 R>>]>>';
  objs[1] = '<</Type/Pages/Count 1/Kids[' + page + ' 0 R]>>';
  var info = add('<</Title(' + title.replace(/[()\\]/g, '\\$&') + ')/Producer(Opera Siam ticketing)/CreationDate(' + d.pdf + ')/ModDate(' + d.pdf + ')>>');
  var out = '%PDF-1.7\n%\xe2\xe3\xcf\xd3\n', off = [];
  objs.forEach(function (s, i) { off.push(out.length); out += (i + 1) + ' 0 obj\n' + s + '\nendobj\n'; });
  var id = ''; for (var i = 0, h = 7; i < 32; i++) { h = (h * 31 + (inv.no + d.iso + ux.length).charCodeAt(i % (inv.no.length + 19))) % 65521; id += (h % 16).toString(16); }
  var sx = out.length;
  return out + 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + off.map(function (n) { return etaxP_(n, 10) + ' 00000 n \n'; }).join('') + 'trailer\n<</Size ' + (objs.length + 1) + '/Root 1 0 R/Info ' + info + ' 0 R/ID[<' + id + '><' + id + '>]>>\nstartxref\n' + sx + '\n%%EOF\n';
}

// ---------- the mail ----------
function etaxMail_(inv, mode) {
  var d = etaxD_(inv.date), name = inv.buyer.name;
  return {
    to: inv.email, cc: ETAX.CC[mode], subject: '[' + d.subj + '][INV][' + inv.no + ']', file: inv.no + '.pdf',
    body: 'เรียน ' + name + '\n\nแนบใบกำกับภาษีเต็มรูป / ใบเสร็จรับเงิน เลขที่ ' + inv.no + ' สำหรับคำสั่งซื้อ ' + inv.order + ' ยอดรวม ' + etaxM_(inv.total) + ' บาท\nท่านจะได้รับไฟล์ฉบับประทับรับรองเวลาจาก ETDA (csemail@etax.teda.th) อีกหนึ่งฉบับ กรุณาเก็บฉบับนั้นไว้เป็นหลักฐาน\n\n'
      + 'Dear ' + name + ',\n\nYour full tax invoice / receipt no. ' + inv.no + ' for order ' + inv.order + ' (THB ' + etaxM_(inv.total) + ') is attached.\nA time-stamped copy will follow from ETDA (csemail@etax.teda.th). Please keep that copy for your records.\n\n' + ETAX.NAME + '\n' + ETAX.NAME_EN + '\n'
  };
}

// ==================== Apps Script part ====================
/** Script Property ETAX_MODE: empty = off (nothing changes), 'uat' = ETDA's test system, 'live' = real. */
function etaxMode_() { var m = PropertiesService.getScriptProperties().getProperty('ETAX_MODE') || ''; return m === 'live' || m === 'uat' ? m : ''; }
function etaxOn_() { return !!etaxMode_(); }
function etaxIsFull_(no) { return String(no).indexOf(ETAX.PREFIX) === 0; }
/** Call only while holding the script lock (confirmRow_ already does). */
function etaxNextNo_() {
  var p = PropertiesService.getScriptProperties(), n = Number(p.getProperty('ETAX_SEQ') || 0) + 1;
  p.setProperty('ETAX_SEQ', String(n)); return ETAX.PREFIX + etaxP_(n, 4);
}
/** For confirmRow_: the full-invoice number, or '' to carry on with an abbreviated one. */
function etaxNoFor_(v) { var b = etaxOn_() && etaxBuyer_(v[C.FULL]); return b && !b.error ? etaxNextNo_() : ''; }
function etaxFromRow_(v, no, date, ref) {
  var ids = seatStr_(v[C.SEATS]).split(' '), pe = ids.map(function (id) { return priceOf_(tier_(id), v[C.T]); }), by = {}, order = [];
  var base = Number(v[C.BASE]), disc = Number(v[C.DISC] || 0), total = Number(v[C.AMT]), pg = etaxR2_(base - disc - total);
  if (Math.abs(pe.reduce(function (a, b) { return a + b; }, 0) - base) > 0.004) throw new Error('e-Tax: ราคาที่นั่งรวมไม่ตรงกับคำสั่งซื้อ');
  ids.forEach(function (id, k) { if (!by[pe[k]]) { by[pe[k]] = []; order.push(pe[k]); } by[pe[k]].push(label_(id)); });
  var ds = [];
  if (disc > 0) ds.push({ reason: 'ส่วนลด / Discount' + (v[C.CODE] ? ' ' + v[C.CODE] : ''), amount: disc });
  if (pg > 0) ds.push({ reason: 'Payment Gateway Discount', amount: pg });
  return etaxTotals_({ no: no, date: date, order: String(v[C.NO]), email: String(v[C.EMAIL]).trim(), buyer: etaxBuyer_(v[C.FULL]), ref: ref, total: total, discounts: ds,
    items: order.map(function (p) { return { name: 'บัตรเข้าชมคอนเสิร์ต / Concert ticket: ' + CFG.EVENT + ' (ที่นั่ง / Seat ' + by[p].join(', ') + ')', qty: by[p].length, unit: p }; }) });
}
function etaxLog_() {
  var ss = SpreadsheetApp.getActive(), s = ss.getSheetByName('eTax');
  if (!s) { s = ss.insertSheet('eTax'); s.appendRow(['เลขที่ใบกำกับ', 'คำสั่งซื้อ', 'วันที่ออก', 'ผู้ซื้อ', 'อีเมล', 'ยอดรวม', 'VAT', 'สถานะ', 'ไฟล์', 'ยกเลิกใบย่อ', 'ระบบ']); s.setFrozenRows(1); s.getRange('A:B').setNumberFormat('@'); }
  return s;
}
/** Sends once per invoice number. The log row is written BEFORE the mail, so a crash can never cause a second copy. */
function etaxSend_(inv) {
  var mode = etaxMode_(), s = etaxLog_(); if (!mode) throw new Error('e-Tax: ยังไม่ได้เปิดใช้');
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(inv.email)) throw new Error('e-Tax: อีเมลผู้ซื้อต้องมีที่อยู่เดียว');
  if (GmailApp.getAliases().indexOf(ETAX.FROM) < 0 && Session.getEffectiveUser().getEmail() !== ETAX.FROM) throw new Error('e-Tax: บัญชีนี้ส่งจาก ' + ETAX.FROM + ' ไม่ได้');
  if (s.getDataRange().getValues().some(function (r) { return String(r[0]) === inv.no; })) throw new Error('e-Tax: เคยส่ง ' + inv.no + ' แล้ว');
  var bin = etaxPdf_(inv, etaxXml_(inv)), bytes = []; for (var i = 0; i < bin.length; i++) { var c = bin.charCodeAt(i); bytes.push(c > 127 ? c - 256 : c); }
  if (bytes.length > 3e6) throw new Error('e-Tax: ไฟล์เกิน 3 MB');
  var m = etaxMail_(inv, mode), blob = Utilities.newBlob(bytes, 'application/pdf', m.file);
  var row = s.getLastRow() + 1; s.getRange(row, 1, 1, 2).setNumberFormat('@');
  s.getRange(row, 1, 1, 11).setValues([[inv.no, inv.order, inv.date, "'" + inv.buyer.name, inv.email, inv.total, inv.vat, 'กำลังส่ง', '', inv.ref ? inv.ref.no : '', mode]]); SpreadsheetApp.flush();
  try { s.getRange(row, 9).setValue(etaxFolder_().createFile(blob).getUrl()); } catch (e) { s.getRange(row, 9).setValue('เก็บไฟล์ไม่สำเร็จ: ' + e.message); }
  try { GmailApp.sendEmail(m.to, m.subject, m.body, { from: ETAX.FROM, replyTo: ETAX.FROM, name: ETAX.FROM_NAME, cc: m.cc, attachments: [blob] }); s.getRange(row, 8).setValue('ส่งแล้ว รอ ETDA ประทับเวลา'); }
  catch (e) { s.getRange(row, 8).setValue('ส่งไม่สำเร็จ: ' + e.message); throw e; }
}
function etaxFolder_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('ETAX_FOLDER'); if (id) return DriveApp.getFolderById(id);
  var f = DriveApp.createFolder('ใบกำกับภาษีเต็มรูป e-Tax NYC2027'); p.setProperty('ETAX_FOLDER', f.getId()); return f;
}
/** For confirmRow_, after sendTicket_: never stops a sale; a problem lands in the eTax tab. */
function etaxAfterConfirm_(row) {
  if (!etaxOn_()) return;
  var v = orderAt_(row).v, b = etaxBuyer_(v[C.FULL]); if (!b) return;
  try { if (b.error) throw new Error(b.error); if (etaxIsFull_(v[C.INV])) etaxSend_(etaxFromRow_(v, String(v[C.INV]), new Date(v[C.OKT]))); }
  catch (e) { try { etaxLog_().appendRow(['', String(v[C.NO]), new Date(), '', '', '', '', 'ต้องแก้: ' + e.message]); } catch (x) {} console.log('e-Tax ' + v[C.NO] + ': ' + e.message); }
}
/**
 * A customer asks AFTER getting an abbreviated invoice: fill Orders column F in the same format as the sales page, type the order number here, Run.
 * The full invoice cancels the abbreviated one and says so.
 */
function etaxIssueLater() {
  var want = ''; // e.g. 'NY27-0154'
  if (!want || !etaxOn_()) throw new Error('ใส่เลขคำสั่งซื้อ และเปิด ETAX_MODE ก่อน');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var o = sheet_(SH.orders).getDataRange().getValues(), i = o.findIndex(function (r) { return String(r[C.NO]) === want; }); if (i < 1) throw new Error('ไม่พบ ' + want);
    var f = orderAt_(i + 1), b = etaxBuyer_(f.v[C.FULL]), old = String(f.v[C.INV]);
    if (f.v[C.ST] !== ST.DONE || !(Number(f.v[C.AMT]) > 0)) throw new Error('คำสั่งซื้อนี้ยังไม่ได้ชำระเงิน');
    if (!b || b.error) throw new Error(b ? b.error : 'ช่องใบกำกับเต็มรูปว่างอยู่');
    if (etaxIsFull_(old)) throw new Error('ออกใบเต็มรูปแล้ว: ' + old);
    var now = new Date(), ref = { no: old, date: new Date(f.v[C.OKT]) };
    etaxFromRow_(f.v, 'CHECK', now, ref); // check everything before using up a number
    var no = etaxNextNo_(); f.set(C.INV, no); etaxSend_(etaxFromRow_(f.v, no, now, ref));
  } finally { lock.releaseLock(); }
}
