/**
 * STUDIO RAAVANA - Invoice module (add as a NEW file: Invoice.gs)
 * Needs: existing Code.gs (findRow, HEAD, clean, money, pinState, prop, setProp, tgDocument, tgText, dbg)
 */
var INV_HEAD = ['Timestamp', 'Invoice No', 'Quotation No', 'Name', 'Mobile', 'Event', 'Event Date', 'Invoice Date', 'Lines', 'Subtotal',
  'Discount', 'Total', 'Paid', 'Balance', 'Status', 'Payments', 'Drive File ID', 'Telegram File ID', 'PDF At'];
var I_NO = 2, I_QNO = 3, I_NAME = 4, I_DRIVE = 17, I_TG = 18, I_PDFAT = 19;
var INV_SET = [
  ['address', 'No. 00, Main Street, Your Town, Sri Lanka'],
  ['phone', '07X XXX XXXX'],
  ['bank_name', 'Sample Bank'],
  ['bank_acc_name', 'STUDIO RAAVANA'],
  ['bank_acc_no', '0000 0000 0000']
];

function setupInvoice() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Invoices');
  if (!sh) {
    sh = ss.insertSheet('Invoices'); sh.appendRow(INV_HEAD);
    sh.getRange(1, 1, 1, INV_HEAD.length).setFontWeight('bold').setBackground('#b08d57').setFontColor('#ffffff');
    sh.setFrozenRows(1); sh.getRange('E:H').setNumberFormat('@');
  }
  var st = ss.getSheetByName('InvoiceSettings');
  if (!st) {
    st = ss.insertSheet('InvoiceSettings'); st.appendRow(['Key (do not change)', 'Value (edit this)']);
    st.getRange('A1:B1').setFontWeight('bold').setBackground('#b08d57').setFontColor('#ffffff');
    INV_SET.forEach(function (r) { st.appendRow(r); });
    st.setColumnWidth(1, 170); st.setColumnWidth(2, 380); st.getRange('B:B').setNumberFormat('@');
  }
  invFolder();
}
function invFolder() {
  var it = DriveApp.getFoldersByName('Invoice PDFs');
  return it.hasNext() ? it.next() : DriveApp.createFolder('Invoice PDFs');
}
function invSheet() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Invoices');
  if (!sh) { setupInvoice(); sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Invoices'); }
  return sh;
}
function invSettings() {
  var o = {}; INV_SET.forEach(function (r) { o[r[0]] = r[1]; });
  var st = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('InvoiceSettings');
  if (st && st.getLastRow() > 1) st.getRange(2, 1, st.getLastRow() - 1, 2).getValues().forEach(function (r) { if (r[0] !== '') o[String(r[0]).trim()] = String(r[1]); });
  return o;
}
function fmtDate(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'dd/MM/yyyy');
  var s = String(v || ''), m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? m[3] + '/' + m[2] + '/' + m[1] : s;
}
function normQno(s) {
  var m = String(s || '').trim().toUpperCase().match(/^(?:QR-?)?(T-[A-Z0-9]+|\d{1,6})$/);
  if (!m) return '';
  return /^T-/.test(m[1]) ? 'QR-' + m[1] : 'QR-' + ('0000' + m[1]).slice(-4);
}
function invLines(a) {
  var out = [];
  (Array.isArray(a) ? a : []).slice(0, 8).forEach(function (l) {
    var t = clean(l.t, 60), qty = Math.max(0, Number(l.qty) || 0), rate = Math.max(0, Math.round((Number(l.rate) || 0) * 100) / 100);
    if (t && qty > 0) out.push({ t: t, sub: clean(l.sub, 90), qty: qty, rate: rate });
  });
  return out;
}
function invPays(a) {
  var out = [];
  (Array.isArray(a) ? a : []).slice(0, 6).forEach(function (p) {
    var amt = Math.round((Number(p.amount) || 0) * 100) / 100;
    if (amt > 0) out.push({ date: clean(p.date, 12), stage: clean(p.stage, 20), method: clean(p.method, 20), amount: amt });
  });
  return out;
}
function invCalc(lines, disc, pays) {
  var sub = 0, paid = 0;
  lines.forEach(function (l) { sub += l.qty * l.rate; });
  disc = Math.max(0, Math.min(Number(disc) || 0, sub));
  pays.forEach(function (p) { paid += p.amount; });
  var total = sub - disc;
  return { sub: sub, disc: disc, total: total, paid: paid, bal: Math.max(0, total - paid),
    status: (total > 0 && paid >= total) ? 'FULLY PAID' : (paid > 0 ? 'PARTIALLY PAID' : 'UNPAID') };
}
function findInvRow(invNo) {
  var sh = invSheet(), last = sh.getLastRow(); if (last < 2) return 0;
  var v = sh.getRange(2, I_NO, last - 1, 1).getValues();
  for (var i = v.length - 1; i >= 0; i--) if (String(v[i][0]) === invNo) return i + 2;
  return 0;
}
function findInvByQno(qno) {
  var sh = invSheet(), last = sh.getLastRow(); if (last < 2) return 0;
  var v = sh.getRange(2, I_QNO, last - 1, 1).getValues();
  for (var i = v.length - 1; i >= 0; i--) if (String(v[i][0]) === qno) return i + 2;
  return 0;
}
function invFromRow(row) {
  var v = invSheet().getRange(row, 1, 1, INV_HEAD.length).getValues()[0], lines = [], pays = [];
  try { lines = JSON.parse(v[8]); } catch (e) {}
  try { pays = JSON.parse(v[15]); } catch (e) {}
  return { invNo: String(v[1]), qno: String(v[2]), name: String(v[3]), phone: String(v[4]).replace(/\D/g, ''), event: String(v[5]),
    eventDate: fmtDate(v[6]), invDate: fmtDate(v[7]), lines: lines, discount: Number(v[10]) || 0, payments: pays };
}

function handleInvoiceAction(d) {
  var st = pinState(d.pin);
  if (st === 'locked') return { ok: false, locked: true, error: 'Too many attempts. Try again in 15 minutes.' };
  if (st !== 'ok') return { ok: false, error: 'Wrong PIN' };
  if (d.action === 'invauth') return { ok: true };
  if (d.action === 'invlookup') return invLookup(d);
  if (d.action === 'invsave') return invSave(d);
  if (d.action === 'invpdf') return invPdf(d);
  return { ok: false, error: 'unknown action' };
}

function invLookup(d) {
  var qno = normQno(d.qno);
  if (!qno) return { ok: false, error: 'Invalid quotation number' };
  var row = findRow(qno); if (!row) return { ok: false, error: 'Quotation not found: ' + qno };
  var v = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Quotes').getRange(row, 1, 1, HEAD.length).getValues()[0];
  var snap = {}; try { snap = JSON.parse(v[18]); } catch (e) {}
  var q = { qno: qno, name: String(v[4]), phone: String(v[5]).replace(/\D/g, ''), event: String(v[6]), eventDate: fmtDate(v[7]),
    coverage: String(v[8]), total: Number(v[10]) || 0, album: snap.album !== false, sheets: (snap.n && snap.n.sheets) || 30 };
  var ir = findInvByQno(qno);
  return { ok: true, quote: q, invoice: ir ? invFromRow(ir) : null, settings: invSettings() };
}

function invSave(d) {
  var lines = invLines(d.lines), pays = invPays(d.payments);
  if (!lines.length) return { ok: false, error: 'Add at least one item' };
  var name = clean(d.name, 80), phone = String(d.phone || '').replace(/\D/g, '');
  if (!name) return { ok: false, error: 'Customer name is required' };
  if (phone && (phone.length < 9 || phone.length > 12)) return { ok: false, error: 'Invalid mobile number' };
  var qno = d.qno ? normQno(d.qno) : '';
  if (qno && !findRow(qno)) return { ok: false, error: 'Quotation not found: ' + qno };
  var c = invCalc(lines, d.discount, pays);
  var invNo = String(d.invNo || '');
  if (!/^INV-(\d{4,}|T-[A-Z0-9]{4,12}|S-\d{4,})$/.test(invNo)) invNo = '';
  var lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    var sh = invSheet();
    if (!invNo) {
      if (qno) invNo = 'INV-' + qno.slice(3);
      else { var n = Number(prop('INO') || 0) + 1; setProp('INO', String(n)); invNo = 'INV-S-' + ('0000' + n).slice(-4); }
    }
    var cells = [invNo, qno, name, "'" + phone, clean(d.event, 30), clean(d.eventDate, 12), clean(d.invDate, 12),
      JSON.stringify(lines), c.sub, c.disc, c.total, c.paid, c.bal, c.status, JSON.stringify(pays)];
    var row = findInvRow(invNo);
    if (row) sh.getRange(row, 2, 1, cells.length).setValues([cells]);
    else sh.appendRow([new Date()].concat(cells, ['', '', '']));
  } finally { lock.releaseLock(); }
  return { ok: true, invNo: invNo, qno: qno, lines: lines, payments: pays, calc: c };
}

function invPdf(d) {
  var invNo = String(d.invNo || ''), row = findInvRow(invNo);
  if (!row) return { ok: false, error: 'invoice not found' };
  var b64 = String(d.pdf || '');
  if (b64.length < 100 || b64.length > 3000000) return { ok: false, error: 'bad size' };
  var bytes = Utilities.base64Decode(b64);
  if (String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) !== '%PDF') return { ok: false, error: 'not a pdf' };
  var sh = invSheet(), v = sh.getRange(row, 1, 1, INV_HEAD.length).getValues()[0];
  var fname = (invNo + ' - ' + v[3]).replace(/[\\\/:*?"<>|]/g, ' ').slice(0, 80) + '.pdf';
  var blob = Utilities.newBlob(bytes, 'application/pdf', fname);
  var file = invFolder().createFile(blob);
  var cap = invNo + ' | ' + v[3] + ' | Total ' + money(v[11]) + ' | Balance ' + money(v[13]) + ' | ' + v[14];
  var tgId = tgDocument(blob, cap);
  sh.getRange(row, I_DRIVE).setValue(file.getId());
  sh.getRange(row, I_TG).setValue(tgId || '');
  sh.getRange(row, I_PDFAT).setValue(new Date());
  return { ok: true };
}
