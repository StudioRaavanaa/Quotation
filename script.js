
(function () {
  'use strict';

  var SHEET_URL = '';
  var WA = '94774200613';
  var PHONE_TEXT = '+94 77 4200 613';

  // Prices (Rs.). margin = 50% profit. Extra sheets are added AFTER the margin (no profit).
  var R = {
    photo: 15000, video: 20000, edit: 30000, xPhoto: 10000, xVideo: 10000,
    albumBase: { '12x18': 30000, '12x30': 40000, '16x24': 40000 },
    includedSheets: 30, sheetEdit: 350, extraSheet: 2500, margin: 1.5
  };
  var MIN = { mainPhoto: 1, mainVideo: 0, days: 0, outPhoto: 1, outVideo: 0, mehPhoto: 1, mehVideo: 0, recPhoto: 1, recVideo: 0, sheets: 30 };
  var TERMS = [
    ['Hospitality & Outstation Travel:', 'Client provides food and stay for the crew during outstation events. Travel expenses must be cleared within 7 days.'],
    ['Payment Milestones:', '40% advance on booking to lock the date; 50% on the event day (total 90%); final 10% on delivery of master video and album.'],
    ['Cancellation & Postponement:', 'The advance is non-refundable if the client cancels or postpones. Rescheduling is by mutual discussion and slot availability.'],
    ['Media Rights:', 'The studio may display curated images and films on its portfolio and social media channels.']
  ];

  var S = {
    event: '', cov: 'both',
    n: { mainPhoto: 2, mainVideo: 2, days: 1, outPhoto: 1, outVideo: 1, mehPhoto: 1, mehVideo: 1, recPhoto: 2, recVideo: 2, sheets: 30 },
    meh: false, rec: false, album: true, size: '12x30'
  };
  var busy = false, shownTotal = 0;

  var $ = function (id) { return document.getElementById(id); };
  var $$ = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };
  function money(n) { return 'Rs. ' + Number(n).toLocaleString('en-US'); }

  if (/FBAN|FBAV|Instagram|WhatsApp|Line\/|MicroMessenger|Messenger/i.test(navigator.userAgent)) $('inapp').style.display = 'block';

  var today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  $('fDate').min = today.toISOString().slice(0, 10);

  // ---------- pricing ----------
  function crewTxt(p, v) { return p + ' Photo' + (S.cov === 'both' && v > 0 ? ' + ' + v + ' Video' : ''); }
  function items() {
    var n = S.n, both = S.cov === 'both', list = [];
    var main = n.mainPhoto * R.photo + (both && n.mainVideo > 0 ? n.mainVideo * R.video + R.edit : 0);
    list.push({ label: 'Main event day', detail: crewTxt(n.mainPhoto, n.mainVideo), cost: main, flat: 0 });
    if (n.days > 0) {
      var c = n.days * (n.outPhoto * R.xPhoto + (both && n.outVideo > 0 ? n.outVideo * R.xVideo : 0));
      list.push({ label: 'Outdoor shoot', detail: n.days + ' day(s) · ' + crewTxt(n.outPhoto, n.outVideo), cost: c, flat: 0 });
    }
    if (S.event === 'Wedding' && S.meh) list.push({ label: 'Mehandi / Sangeet', detail: crewTxt(n.mehPhoto, n.mehVideo), cost: n.mehPhoto * R.photo + (both && n.mehVideo > 0 ? n.mehVideo * R.video : 0), flat: 0 });
    if (S.event === 'Wedding' && S.rec) list.push({ label: 'Other day reception', detail: crewTxt(n.recPhoto, n.recVideo), cost: n.recPhoto * R.photo + (both && n.recVideo > 0 ? n.recVideo * R.video : 0), flat: 0 });
    if (S.album) {
      var extra = Math.max(0, n.sheets - R.includedSheets);
      list.push({
        label: 'Handcrafted album',
        detail: S.size.replace('x', ' × ') + ' · ' + n.sheets + ' sheets' + (extra > 0 ? ' (' + extra + ' extra)' : ''),
        cost: R.albumBase[S.size] + R.includedSheets * R.sheetEdit,
        flat: extra * R.extraSheet
      });
    }
    list.forEach(function (i) { i.price = Math.round(i.cost * R.margin) + i.flat; });
    return list;
  }

  function tween(el, from, to) {
    var start = null, dur = 350;
    function f(t) {
      if (start === null) start = t;
      var p = Math.min(1, (t - start) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = money(Math.round(from + (to - from) * e));
      if (p < 1) requestAnimationFrame(f);
    }
    requestAnimationFrame(f);
  }

  // ---------- UI update ----------
  function update() {
    var n = S.n, both = S.cov === 'both', wed = S.event === 'Wedding';
    Object.keys(n).forEach(function (k) {
      $$('[data-v="' + k + '"]').forEach(function (el) { el.textContent = n[k]; });
    });
    $$('.vid').forEach(function (el) { el.hidden = !both; });
    $('subOut').hidden = n.days === 0;
    $('wedBlock').hidden = !wed;
    $('subMeh').hidden = !(wed && S.meh);
    $('subRec').hidden = !(wed && S.rec);
    $('albumBody').hidden = !S.album;
    $('size1218').hidden = S.event !== 'Birthday';
    $$('#optEvent button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-event') === S.event); });
    $$('#optCov button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-cov') === S.cov); });
    $$('#optSize button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-size') === S.size); });

    var list = items(), total = list.reduce(function (a, i) { return a + i.price; }, 0);
    $('brk').innerHTML = list.map(function (i) {
      return '<li>' + i.label + '<small>' + i.detail + '</small></li>';
    }).join('');
    if (total !== shownTotal) {
      tween($('totalMain'), shownTotal, total);
      tween($('totalBar'), shownTotal, total);
      shownTotal = total;
    }
    return total;
  }

  // ---------- events ----------
  $('optEvent').addEventListener('click', function (e) {
    var b = e.target.closest('[data-event]'); if (!b) return;
    var first = !S.event;
    S.event = b.getAttribute('data-event');
    if (S.event !== 'Birthday' && S.size === '12x18') S.size = '12x30';
    if (S.event !== 'Wedding') { S.meh = false; S.rec = false; $('chkMeh').checked = false; $('chkRec').checked = false; }
    $('errEvent').parentNode.classList.remove('bad');
    $('flow').hidden = false; $('bar').hidden = false;
    update();
    if (first) setTimeout(function () { $('optCov').scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 120);
  });
  $('optCov').addEventListener('click', function (e) {
    var b = e.target.closest('[data-cov]'); if (!b) return;
    S.cov = b.getAttribute('data-cov'); update();
  });
  $('optSize').addEventListener('click', function (e) {
    var b = e.target.closest('[data-size]'); if (!b) return;
    S.size = b.getAttribute('data-size'); update();
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-step]'); if (!b) return;
    var k = b.getAttribute('data-step'), d = parseInt(b.getAttribute('data-d'), 10);
    S.n[k] = Math.max(MIN[k], S.n[k] + d); update();
  });
  $('chkMeh').addEventListener('change', function () { S.meh = this.checked; update(); });
  $('chkRec').addEventListener('change', function () { S.rec = this.checked; update(); });
  $('chkAlbum').addEventListener('change', function () { S.album = this.checked; update(); });
  $('fPhone').addEventListener('input', function () { this.value = this.value.replace(/[^0-9]/g, ''); });
  ['fName', 'fPhone', 'fDate'].forEach(function (id) {
    $(id).addEventListener('input', function () { this.parentNode.classList.remove('bad'); });
  });

  // ---------- data ----------
  function getData(action) {
    var n = S.n, both = S.cov === 'both', wed = S.event === 'Wedding';
    var out = n.days > 0, meh = wed && S.meh, rec = wed && S.rec;
    return {
      action: action, name: $('fName').value.trim(), phone: $('fPhone').value.trim(),
      eventType: S.event, eventDate: $('fDate').value, coverage: both ? 'Photo + Video' : 'Photo Only',
      mainPhoto: n.mainPhoto, mainVideo: both ? n.mainVideo : 0,
      outdoorDays: n.days, outPhoto: out ? n.outPhoto : 0, outVideo: out && both ? n.outVideo : 0,
      mehandi: meh ? 'Yes' : 'No', mehPhoto: meh ? n.mehPhoto : 0, mehVideo: meh && both ? n.mehVideo : 0,
      reception: rec ? 'Yes' : 'No', recPhoto: rec ? n.recPhoto : 0, recVideo: rec && both ? n.recVideo : 0,
      album: S.album ? 'Yes' : 'No', albumSize: S.album ? S.size : '-', sheets: S.album ? n.sheets : 0,
      total: money(update())
    };
  }
  function logToSheet(d) {
    if (!SHEET_URL) return;
    try { fetch(SHEET_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d), keepalive: true }).catch(function () {}); } catch (e) {}
  }
  function validate() {
    var ok = true, first = null;
    function bad(node) { node.classList.add('bad'); ok = false; if (!first) first = node; }
    ['fName', 'fPhone', 'fDate'].forEach(function (id) { $(id).parentNode.classList.remove('bad'); });
    $('errEvent').parentNode.classList.remove('bad');
    if (!S.event) bad($('errEvent').parentNode);
    if (S.event) {
      if (!$('fName').value.trim()) bad($('fName').parentNode);
      if ($('fPhone').value.replace(/\D/g, '').length < 10) bad($('fPhone').parentNode);
      if (!$('fDate').value) bad($('fDate').parentNode);
    }
    if (!ok && first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return ok;
  }

  // ---------- WhatsApp ----------
  function sendWhatsApp() {
    if (!validate()) return;
    var d = getData('WhatsApp Inquiry'), both = d.coverage === 'Photo + Video';
    var specs = [
      '*Client:* ' + d.name, '*Mobile Contact:* ' + d.phone, '*Event Type:* ' + d.eventType,
      '*Event Date:* ' + d.eventDate, '*Coverage:* ' + d.coverage,
      '*Main Event Crew:* ' + d.mainPhoto + ' Photo | ' + (both ? d.mainVideo + ' Video' : 'No Video'),
      '*Outdoor:* ' + (d.outdoorDays > 0 ? d.outdoorDays + ' Day(s) (' + d.outPhoto + ' Photo | ' + (both ? d.outVideo + ' Video' : '0 Video') + ')' : 'Not opted')
    ];
    if (d.mehandi === 'Yes') specs.push('*Mehandi Crew:* ' + d.mehPhoto + ' Photo | ' + (both ? d.mehVideo + ' Video' : '0 Video'));
    if (d.reception === 'Yes') specs.push('*Reception Crew:* ' + d.recPhoto + ' Photo | ' + (both ? d.recVideo + ' Video' : '0 Video'));
    specs.push('*Album:* ' + (d.album === 'Yes' ? d.albumSize + ' Size (' + d.sheets + ' Sheets)' : 'No Album'));
    var text = encodeURIComponent('*STUDIO RAAVANA - BESPOKE QUOTATION REQUEST*\n\n' + specs.join('\n') + '\n\n*Estimated Investment:* ' + d.total + '\n\n_Note: Inquiring directly regarding seasonal discount offers._');
    logToSheet(d);
    window.location.href = 'https://wa.me/' + WA + '?text=' + text;
  }

  // ---------- PDF (total only, no per-item prices) ----------
  function textToImage(text) {
    var scale = 4, fontPx = 15, c = document.createElement('canvas'), ctx = c.getContext('2d');
    ctx.font = (fontPx * scale) + 'px sans-serif';
    var w = Math.ceil(ctx.measureText(text).width) + 8, h = Math.ceil(fontPx * scale * 1.5);
    c.width = w; c.height = h;
    ctx.font = (fontPx * scale) + 'px sans-serif'; ctx.fillStyle = '#222'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 4, h / 2);
    var mm = 0.2646 / scale;
    return { url: c.toDataURL('image/png'), wMm: w * mm, hMm: h * mm };
  }
  function buildPdf(d) {
    var jsPDF = window.jspdf.jsPDF, doc = new jsPDF({ unit: 'mm', format: 'a4' });
    var L = 15, Rr = 195, y = 18, both = d.coverage === 'Photo + Video';
    function ensure(h) { if (y + h > 282) { doc.addPage(); y = 18; } }
    function isAscii(s) { return /^[\x20-\x7E]*$/.test(s); }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.setTextColor(20);
    doc.text('STUDIO RAAVANA', 105, y, { align: 'center' }); y += 6;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(110);
    doc.text('VISUAL STORYTELLER, BEYOND THE LENS | JAFFNA, SRI LANKA', 105, y, { align: 'center' }); y += 4;
    doc.text('WhatsApp / Call: ' + PHONE_TEXT, 105, y, { align: 'center' }); y += 5;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(20);
    doc.text('OFFICIAL BESPOKE QUOTATION', 105, y, { align: 'center' }); y += 3;
    doc.setDrawColor(176, 141, 87); doc.setLineWidth(0.8); doc.line(L, y, Rr, y); y += 8;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold'); doc.text('Customer Name:', L, y);
    doc.setFont('helvetica', 'normal');
    if (isAscii(d.name)) doc.text(d.name, L + 32, y);
    else { var img = textToImage(d.name); doc.addImage(img.url, 'PNG', L + 32, y - img.hMm / 2 - 1, img.wMm, img.hMm); }
    doc.setFont('helvetica', 'bold'); doc.text('Event Date:', 120, y);
    doc.setFont('helvetica', 'normal'); doc.text(d.eventDate, 142, y); y += 6;
    doc.setFont('helvetica', 'bold'); doc.text('Mobile:', L, y);
    doc.setFont('helvetica', 'normal'); doc.text(d.phone, L + 32, y);
    doc.setFont('helvetica', 'bold'); doc.text('Quotation Date:', 120, y);
    doc.setFont('helvetica', 'normal'); doc.text(new Date().toLocaleDateString('en-GB'), 151, y); y += 6;
    doc.setFont('helvetica', 'bold'); doc.text('Event:', L, y);
    doc.setFont('helvetica', 'normal'); doc.text(d.eventType, L + 32, y);
    doc.setFont('helvetica', 'bold'); doc.text('Status:', 120, y);
    doc.setFont('helvetica', 'normal'); doc.text('Provisional Estimate', 134, y); y += 8;
    doc.setFillColor(244, 240, 232); doc.rect(L, y - 5, Rr - L, 8, 'F');
    doc.setFont('helvetica', 'bold'); doc.text('Service', L + 2, y); doc.text('Details', Rr - 2, y, { align: 'right' }); y += 7;
    var rows = [
      ['Coverage Format', both ? 'Photography & Cinematic Video' : 'Photography Only'],
      ['Main Event Day Crew', d.mainPhoto + ' Photographer(s)' + (both ? ' + ' + d.mainVideo + ' Cinematographer(s)' : '')],
      ['Outdoor Portrait Sessions', d.outdoorDays > 0 ? d.outdoorDays + ' Day(s) [' + d.outPhoto + ' Photo' + (both ? ' + ' + d.outVideo + ' Video' : '') + ']' : 'Not Opted']
    ];
    if (d.eventType === 'Wedding') {
      rows.push(['Mehandi / Sangeet', d.mehandi === 'Yes' ? d.mehPhoto + ' Photo' + (both ? ' + ' + d.mehVideo + ' Video' : '') : 'Not Opted']);
      rows.push(['Other Day Reception', d.reception === 'Yes' ? d.recPhoto + ' Photo' + (both ? ' + ' + d.recVideo + ' Video' : '') : 'Not Opted']);
    }
    rows.push(['Handcrafted Album', d.album === 'Yes' ? d.albumSize.replace('x', ' x ') + ' Size | ' + d.sheets + ' Sheets' : 'No Album']);
    doc.setFontSize(10);
    rows.forEach(function (r) {
      var lines = doc.splitTextToSize(r[1], 100), h = Math.max(1, lines.length) * 5 + 3;
      ensure(h);
      doc.setFont('helvetica', 'bold'); doc.text(r[0], L + 2, y);
      doc.setFont('helvetica', 'normal'); doc.text(lines, Rr - 2, y, { align: 'right' });
      y += h - 1; doc.setDrawColor(220); doc.setLineWidth(0.2); doc.line(L, y, Rr, y); y += 4;
    });
    ensure(22); y += 2;
    doc.setDrawColor(20); doc.setLineWidth(0.6); doc.line(L, y, Rr, y); y += 6;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(110);
    doc.text('TOTAL INVESTMENT', Rr, y, { align: 'right' }); y += 8;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor(20);
    doc.text(d.total, Rr, y, { align: 'right' }); y += 10;
    var terms = [['TERMS & CONDITIONS', null]];
    TERMS.forEach(function (t, i) { terms.push([(i + 1) + '. ' + t[0], t[1]]); });
    terms.push(['DELIVERABLES TIMELINE', null], ['-', 'Colour-corrected soft copies: within 1-2 weeks'], ['-', 'Teaser and 2-3 Instagram Reels: within 3-4 weeks'], ['-', 'Full film and handcrafted album: within 6-8 weeks']);
    ensure(14);
    doc.setDrawColor(170); doc.setLineWidth(0.2);
    if (doc.setLineDashPattern) doc.setLineDashPattern([1.5, 1.5], 0);
    doc.line(L, y, Rr, y);
    if (doc.setLineDashPattern) doc.setLineDashPattern([], 0);
    y += 6; doc.setFontSize(8.5); doc.setTextColor(50);
    terms.forEach(function (t) {
      if (t[1] === null) { ensure(10); y += 1; doc.setFont('helvetica', 'bold'); doc.text(t[0], L, y); y += 5; }
      else { var lines = doc.splitTextToSize(t[0] + ' ' + t[1], Rr - L); ensure(lines.length * 4 + 2); doc.setFont('helvetica', 'normal'); doc.text(lines, L, y); y += lines.length * 4 + 1.5; }
    });
    return doc;
  }

  function downloadPdf() {
    if (busy) return;
    if (!validate()) return;
    if (!window.jspdf) { alert('PDF library ஏற்றப்படவில்லை. இணைய இணைப்பைச் சரிபார்த்து page-ஐ refresh செய்யவும்.'); return; }
    var btns = [$('pdfBtn'), $('barBtn')], labels = ['Download Quotation PDF', 'Download PDF'];
    busy = true; btns.forEach(function (b) { b.disabled = true; b.textContent = 'Preparing...'; });
    setTimeout(function () {
      try {
        var d = getData('PDF Download'), doc = buildPdf(d);
        var safe = d.name.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'Client';
        var fn = 'Quotation_' + safe + '_' + d.eventDate + '.pdf';
        logToSheet(d);
        try { doc.save(fn); } catch (e) { window.open(doc.output('bloburl'), '_blank'); }
      } catch (err) { alert('PDF உருவாக்க முடியவில்லை: ' + err.message); }
      busy = false; btns.forEach(function (b, i) { b.disabled = false; b.textContent = labels[i]; });
    }, 50);
  }
  $('pdfBtn').addEventListener('click', downloadPdf);
  $('barBtn').addEventListener('click', downloadPdf);
  $('waBtn').addEventListener('click', sendWhatsApp);

  update();

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
