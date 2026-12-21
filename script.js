
(function () {
  'use strict';

  var STUDIO = !!window.STUDIO_MODE;
  var SHEET_URL = 'https://script.googleusercontent.com/macros/echo?user_content_key=AYwcFuq0BABYSqutRvb13_G66B6gN5TuHKL2-6p3Q0W6dD6t5BnyYy0Lca5Dqtn91UOXz3-yjeM5aAjtEr6Q7Qw74AKUaNT_K3nMbqdbXqfoslVuGsQHNgil3mUwIXAVSqoVlwDxIRkYRYK9onyBng1qLAHkUVJGdpT5i03ZJZe6SJWrSBPQSB5xcXavZMt8YlVqOTz1GQolAt_q5DMPdjtQgVXKeVn8JMNUbT5LOTVHv9mGtaDk44hB0JPAh9E37-0yrdKcmGhTDtSQK5Q6YNfPw0WNjtqejA&lib=MHkOqKfMUxwCrAAy-bxIkdxyQnFHozkuY';            // Apps Script Web App URL (deployment A, Anyone). Leave empty to test offline.
  var WA = '94774200613';
  var PHONE_TEXT = '+94 77 4200 613';

  // SELLING prices only (cost and profit never appear in this public file).
  // When SHEET_URL is set, these are overwritten by the Pricing tab of your Google Sheet.
  var P = {
    photo_morning: 18000, photo_full: 22500, video_morning: 22500, video_full: 30000,
    day_photo: 15000, day_video: 15000, video_edit: 45000,
    album_12x18: 45000, album_12x30: 60000, album_16x24: 60000,
    included_sheets: 30, sheet_edit: 525, extra_sheet: 2500, frame_price: 5000,
    advance_percent: 40, eventday_percent: 50,
    addon_drone: 15000, addon_live: 37500
  };
  var ALL = ['Wedding', 'Birthday', 'Puberty', 'Registration'];
  var ADDONS = [
    { id: 'drone', name: 'Drone coverage', unit: 'per day', ev: ALL },
    { id: 'live', name: 'Live stream', unit: 'each', ev: ['Wedding'] }
  ];
  var FREE_LABEL = {
    pen: 'Pen drive', box: 'Album box', pre: 'Event-day pre-shoot',
    screen: 'Video screening of function / outdoor shoots'
  };
  var COSTT = null, MINP = 20, PIN = '';

  function applyRates(o) {
    if (!o) return;
    Object.keys(P).forEach(function (k) {
      var v = Number(o[k]);
      if (o[k] !== undefined && o[k] !== '' && isFinite(v)) P[k] = v;
    });
    if (o.whatsapp_number) WA = String(o.whatsapp_number).replace(/\D/g, '');
    if (o.phone_display) PHONE_TEXT = String(o.phone_display);
  }

  var MIN = { mainPhoto: 1, mainVideo: 0, days: 0, outPhoto: 1, outVideo: 0, fnPhoto: 1, fnVideo: 0, sheets: 30 };
  var S = {
    event: '', cov: 'both', time: 'm',
    tv: 'same', pmeh: false, pboth: 'same',
    wmeh: false, wbride: false, wboth: 'same', pon: false, rec: false,
    album: true, size: '12x30', frame: true,
    n: { mainPhoto: 2, mainVideo: 2, days: 0, outPhoto: 1, outVideo: 1, fnPhoto: 1, fnVideo: 1, sheets: 30 },
    add: {}, ov: {}, custom: [], discType: 'amt', discVal: 0, discWhy: '', basis: 'cost', advPct: null, evPct: null
  };
  var busy = false, shownTotal = 0;

  var $ = function (id) { return document.getElementById(id); };
  var $$ = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };
  function money(n) { return 'Rs. ' + Math.round(Number(n)).toLocaleString('en-US'); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  if (/FBAN|FBAV|Instagram|WhatsApp|Line\/|MicroMessenger|Messenger/i.test(navigator.userAgent)) $('inapp').style.display = 'block';
  var today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  if (!STUDIO) $('fDate').min = today.toISOString().slice(0, 10);

  // ---------- structure helpers ----------
  function isBday() { return S.event === 'Birthday' || S.event === 'Registration'; }
  function hasFn() { return S.event === 'Puberty' || S.event === 'Wedding'; }
  function sepDays() {
    var d = [];
    if (S.event === 'Puberty') {
      if (S.tv === 'sep' && S.pmeh) { if (S.pboth === 'same') d.push('Thanni Varpu + Mehendi'); else { d.push('Thanni Varpu'); d.push('Mehendi'); } }
      else if (S.tv === 'sep') d.push('Thanni Varpu');
      else if (S.pmeh) d.push('Mehendi');
    }
    if (S.event === 'Wedding') {
      if (S.wmeh && S.wbride) { if (S.wboth === 'same') d.push('Mehandi / Sangeet + Bride-to-be'); else { d.push('Mehandi / Sangeet'); d.push('Bride-to-be'); } }
      else if (S.wmeh) d.push('Mehandi / Sangeet');
      else if (S.wbride) d.push('Bride-to-be');
      if (S.pon) d.push('Pon Urukku');
      if (S.rec) d.push('Reception (other day)');
    }
    return d;
  }
  function hasVideo() {
    if (S.cov !== 'both') return false;
    var n = S.n;
    return n.mainVideo > 0 || (n.days > 0 && n.outVideo > 0) || (sepDays().length > 0 && n.fnVideo > 0);
  }
  function autoFree() {
    var v = hasVideo();
    return { pen: v, box: S.album, pre: S.event === 'Wedding', screen: S.event === 'Puberty' && v && (sepDays().length > 0 || S.n.days > 0) };
  }
  function freeOn(k) {
    var a = autoFree()[k];
    return (STUDIO && S.ov[k] !== undefined) ? S.ov[k] : a;
  }
  function freeList() {
    var out = [];
    ['pen', 'box', 'pre', 'screen'].forEach(function (k) { if (freeOn(k)) out.push(FREE_LABEL[k]); });
    if (S.frame) out.push('Signature frame (worth ' + money(P.frame_price) + ')');
    return out;
  }
  function crewText(p, v) {
    return p + ' Photographer' + (p > 1 ? 's' : '') + (S.cov === 'both' ? ' + ' + v + ' Cinematographer' + (v !== 1 ? 's' : '') : '');
  }
  function evName() { return { Wedding: 'Wedding', Birthday: 'Birthday', Registration: 'Registration', Puberty: 'Puberty ceremony' }[S.event] || ''; }
  function plan() {
    var n = S.n, out = [], f = [evName()];
    if (S.event === 'Puberty' && S.tv === 'same') f.push('Thanni Varpu');
    if (hasFn() && S.time === 'full') f.push('Evening reception');
    if (S.event === 'Wedding' && freeOn('pre')) f.push('Pre-shoot (complimentary)');
    var dt = $('fDate').value;
    out.push({ t: 'Main event day' + (dt ? ' (' + dt + ')' : ''), w: f.join(' + '), c: crewText(n.mainPhoto, n.mainVideo) });
    sepDays().forEach(function (nm, i) { out.push({ t: 'Function day ' + (i + 1), w: nm, c: crewText(n.fnPhoto, n.fnVideo) }); });
    if (n.days > 0) out.push({ t: 'Outdoor shoot', w: n.days + ' day' + (n.days > 1 ? 's' : ''), c: crewText(n.outPhoto, n.outVideo) + ' per day' });
    return out;
  }
  function addonLines() {
    var out = [];
    ADDONS.forEach(function (a) { var q = S.add[a.id] || 0; if (q > 0 && a.ev.indexOf(S.event) > -1 && P['addon_' + a.id] > 0) out.push(a.name + ' x ' + q); });
    return out;
  }

  // ---------- pricing ----------
  function calc(T, isCost) {
    var n = S.n, both = S.cov === 'both', L = [], sum = 0;
    function add(l, a) { if (a > 0) { L.push([l, a]); sum += a; } }
    var full = isBday() || S.time === 'full';
    var pk = full ? 'photo_full' : 'photo_morning', vk = full ? 'video_full' : 'video_morning';
    var sepN = hasFn() ? sepDays().length : 0, vid = false;
    add('Main day photographers', n.mainPhoto * T[pk]);
    if (both && n.mainVideo > 0) { add('Main day cinematographers', n.mainVideo * T[vk]); vid = true; }
    if (n.days > 0) {
      add('Outdoor photographers', n.days * n.outPhoto * T.day_photo);
      if (both && n.outVideo > 0) { add('Outdoor cinematographers', n.days * n.outVideo * T.day_video); vid = true; }
    }
    if (sepN > 0) {
      add('Function-day photographers', sepN * n.fnPhoto * T.day_photo);
      if (both && n.fnVideo > 0) { add('Function-day cinematographers', sepN * n.fnVideo * T.day_video); vid = true; }
    }
    if (vid) add('Video editing', T.video_edit);
    if (S.album) {
      add('Album ' + S.size, T['album_' + S.size]);
      add('Album editing', T.included_sheets * T.sheet_edit);
      add('Extra sheets', Math.max(0, n.sheets - T.included_sheets) * T.extra_sheet);
    }
    ADDONS.forEach(function (a) {
      var q = S.add[a.id] || 0, u = T['addon_' + a.id];
      if (q > 0 && a.ev.indexOf(S.event) > -1 && u > 0) add(a.name + ' x ' + q, q * u);
    });
    if (S.frame) add('Signature frame', isCost ? T.frame_cost : T.frame_price);
    return { sum: sum, lines: L };
  }
  function totals() {
    var sell = calc(P, false), cust = 0;
    S.custom.forEach(function (c) { cust += Math.max(0, Number(c.a) || 0); });
    var base = sell.sum + cust, disc = 0;
    if (STUDIO) {
      var v = Math.max(0, Number(S.discVal) || 0);
      disc = S.discType === 'pct' ? Math.round(base * Math.min(100, v) / 100) : Math.min(v, base);
    }
    var r = { sell: sell, cust: cust, base: base, disc: disc, total: Math.max(0, base - disc) };
    if (STUDIO && COSTT) {
      var c = calc(COSTT, true);
      r.cost = c.sum; r.costLines = c.lines; r.profit = r.total - c.sum;
      r.pct = S.basis === 'final' ? (r.total > 0 ? r.profit / r.total * 100 : 0) : (c.sum > 0 ? r.profit / c.sum * 100 : 0);
      r.floor = S.basis === 'final' ? Math.ceil(c.sum / (1 - MINP / 100)) : Math.ceil(c.sum * (1 + MINP / 100));
      r.maxDisc = Math.max(0, base - r.floor);
    }
    return r;
  }
  function payment(total) {
    var a = S.advPct !== null ? S.advPct : P.advance_percent, e = S.evPct !== null ? S.evPct : P.eventday_percent;
    var adv = Math.round(total * a / 100), evd = Math.round(total * e / 100);
    return { advP: a, evP: e, delP: Math.max(0, 100 - a - e), adv: adv, evd: evd, del: Math.max(0, total - adv - evd) };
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

  // ---------- render ----------
  function renderAddons() {
    var rows = ADDONS.filter(function (a) { return a.ev.indexOf(S.event) > -1 && P['addon_' + a.id] > 0; });
    $('addStep').hidden = rows.length === 0;
    $('addList').innerHTML = rows.map(function (a) {
      return '<div class="line"><div class="lb">' + a.name + ' <small>' + money(P['addon_' + a.id]) + ' ' + a.unit + '</small></div>' +
        '<div class="stepper"><button type="button" data-add="' + a.id + '" data-d="-1" aria-label="Less">−</button><span class="v" data-av="' + a.id + '">' + (S.add[a.id] || 0) + '</span><button type="button" data-add="' + a.id + '" data-d="1" aria-label="More">+</button></div></div>';
    }).join('');
  }
  function renderCustom() {
    if (!STUDIO) return;
    $('custList').innerHTML = S.custom.map(function (c, i) {
      return '<div class="crow"><input type="text" data-cn="' + i + '" placeholder="Item name" value="' + esc(c.n) + '"><input type="number" data-ca="' + i + '" placeholder="Rs." min="0" value="' + (c.a || '') + '"><button type="button" data-cd="' + i + '" aria-label="Remove">×</button></div>';
    }).join('');
  }
  function renderFreeToggles() {
    if (!STUDIO) return;
    $('freeToggles').innerHTML = ['pen', 'box', 'pre', 'screen'].map(function (k) {
      return '<div class="line"><div class="lb">' + FREE_LABEL[k] + '</div><label class="sw"><input type="checkbox" data-fk="' + k + '"' + (freeOn(k) ? ' checked' : '') + '><i></i></label></div>';
    }).join('');
  }

  function update() {
    RID = null;
    var n = S.n, both = S.cov === 'both', ev = S.event, fn = hasFn();
    Object.keys(n).forEach(function (k) { $$('[data-v="' + k + '"]').forEach(function (el) { el.textContent = n[k]; }); });
    $$('.vid').forEach(function (el) { el.hidden = !both; });
    $('subOut').hidden = n.days === 0;
    $('timeBlock').hidden = !fn;
    $('fnBlock').hidden = !fn;
    $('pubBlock').hidden = ev !== 'Puberty';
    $('wedBlock').hidden = ev !== 'Wedding';
    $('pBothBox').hidden = !(ev === 'Puberty' && S.tv === 'sep' && S.pmeh);
    $('wBothBox').hidden = !(ev === 'Wedding' && S.wmeh && S.wbride);
    var sd = fn ? sepDays() : [];
    $('subFn').hidden = sd.length === 0;
    $('fnNote').textContent = sd.length + ' separate function day' + (sd.length > 1 ? 's' : '') + ' (' + sd.join(' | ') + '). Charged at the day rate; dates are confirmed later.';
    $('albumBody').hidden = !S.album;
    $('size1218').hidden = !isBday();
    $('frameWorth').textContent = 'Worth ' + money(P.frame_price) + '. Included with every quotation. Switch off if you do not need it.';
    $$('#optEvent button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-event') === ev); });
    $$('#optCov button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-cov') === S.cov); });
    $$('#optSize button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-size') === S.size); });
    $$('#optTime button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-time') === S.time); });
    $$('#optTv button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tv') === S.tv); });
    $$('#optPBoth button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-pboth') === S.pboth); });
    $$('#optWBoth button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-wboth') === S.wboth); });
    $$('[data-av]').forEach(function (el) { el.textContent = S.add[el.getAttribute('data-av')] || 0; });

    var cond = [['pen', 'Pen drive', 'with videography'], ['box', 'Album box', 'with an album'], ['pre', 'Event-day pre-shoot', ''], ['screen', 'Video screening of function / outdoor shoots', 'when video is selected with function or outdoor days']];
    $('freeInfo').innerHTML = cond.filter(function (c) { return !(c[0] === 'pre' && ev !== 'Wedding') && !(c[0] === 'screen' && ev !== 'Puberty'); }).map(function (c) {
      return '<div class="line"><div class="lb">' + c[1] + (c[2] ? ' <small>' + c[2] + '</small>' : '') + '</div>' + (freeOn(c[0]) ? '<span class="pill">Included</span>' : '<small>Not included yet</small>') + '</div>';
    }).join('');
    var t = totals(), pay = payment(t.total);
    if (t.total !== shownTotal) { tween($('totalMain'), shownTotal, t.total); tween($('totalBar'), shownTotal, t.total); shownTotal = t.total; }
    $('discLine').textContent = t.disc > 0 ? 'Includes discount of ' + money(t.disc) + (S.discWhy ? ' (' + S.discWhy + ')' : '') : '';
    $('plan').innerHTML = plan().map(function (d) { return '<div class="d"><b>' + esc(d.t) + '</b><span>' + esc(d.w) + '</span><span>' + esc(d.c) + '</span></div>'; }).join('');
    $('free').innerHTML = freeList().map(function (f) { return '<span class="pill">' + esc(f) + '</span>'; }).join('');
    $('pay').innerHTML = [['Advance on booking', pay.advP, pay.adv], ['On the event day', pay.evP, pay.evd], ['On delivery', pay.delP, pay.del]].map(function (r) {
      return '<div class="r"><span>' + r[0] + ' (' + r[1] + '%)</span><b>' + money(r[2]) + '</b></div>';
    }).join('');
    $('tPay').textContent = pay.advP + '% advance on booking to lock the date; ' + pay.evP + '% on the event day; final ' + pay.delP + '% on delivery of master video and album.';

    if (STUDIO) {
      if (S.advPct === null) { $('advPct').value = P.advance_percent; $('evPct').value = P.eventday_percent; }
      renderFreeToggles();
      var h = '';
      if (COSTT) {
        h += '<div class="kv"><span>Cost</span><b>' + money(t.cost) + '</b></div>' +
          '<div class="kv"><span>Selling price (before discount)</span><b>' + money(t.base) + '</b></div>' +
          '<div class="kv"><span>Final price</span><b>' + money(t.total) + '</b></div>' +
          '<div class="kv"><span>Profit</span><b>' + money(t.profit) + ' (' + t.pct.toFixed(1) + '%)</b></div>' +
          '<div class="kv"><span>Minimum price at ' + MINP + '%</span><b>' + money(t.floor) + '</b></div>' +
          '<div class="kv"><span>Maximum discount allowed</span><b>' + money(t.maxDisc) + '</b></div>';
        h += t.pct < MINP ? '<div class="warnb">Warning: profit is ' + t.pct.toFixed(1) + '%, below the ' + MINP + '% minimum.</div>' : '<div class="okb">Profit ' + t.pct.toFixed(1) + '% is within the limit.</div>';
      }
      $('internal').innerHTML = h;
    }
    return t;
  }

  // ---------- events ----------
  $('optEvent').addEventListener('click', function (e) {
    var b = e.target.closest('[data-event]'); if (!b) return;
    var first = !S.event;
    S.event = b.getAttribute('data-event');
    if (!isBday() && S.size === '12x18') S.size = '12x30';
    S.add = {}; S.ov = {};
    $('errEvent').parentNode.classList.remove('bad');
    $('flow').hidden = false; $('bar').hidden = false;
    renderAddons(); update();
    if (first) setTimeout(function () { $('optCov').scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 120);
  });
  function bindOpts(id, attr, key) {
    $(id).addEventListener('click', function (e) {
      var b = e.target.closest('[' + attr + ']'); if (!b) return;
      S[key] = b.getAttribute(attr); update();
    });
  }
  bindOpts('optCov', 'data-cov', 'cov'); bindOpts('optSize', 'data-size', 'size'); bindOpts('optTime', 'data-time', 'time');
  bindOpts('optTv', 'data-tv', 'tv'); bindOpts('optPBoth', 'data-pboth', 'pboth'); bindOpts('optWBoth', 'data-wboth', 'wboth');
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-step]');
    if (b) { var k = b.getAttribute('data-step'), d = parseInt(b.getAttribute('data-d'), 10); S.n[k] = Math.max(MIN[k], S.n[k] + d); update(); return; }
    b = e.target.closest('[data-add]');
    if (b) { var id = b.getAttribute('data-add'), dd = parseInt(b.getAttribute('data-d'), 10); S.add[id] = Math.max(0, Math.min(20, (S.add[id] || 0) + dd)); update(); }
  });
  function bindChk(id, key) { $(id).addEventListener('change', function () { S[key] = this.checked; update(); }); }
  bindChk('chkPMeh', 'pmeh'); bindChk('chkMeh', 'wmeh'); bindChk('chkBride', 'wbride'); bindChk('chkPon', 'pon'); bindChk('chkRec', 'rec');
  bindChk('chkAlbum', 'album'); bindChk('chkFrame', 'frame');
  $('fDate').addEventListener('input', function () { update(); });
  $('fPhone').addEventListener('input', function () { this.value = this.value.replace(/[^0-9]/g, ''); });
  ['fName', 'fPhone', 'fDate'].forEach(function (id) { $(id).addEventListener('input', function () { this.parentNode.classList.remove('bad'); }); });

  if (STUDIO) {
    $('discType').addEventListener('change', function () { S.discType = this.value; update(); });
    $('discVal').addEventListener('input', function () { S.discVal = this.value; update(); });
    $('discWhy').addEventListener('input', function () { S.discWhy = this.value.slice(0, 80); update(); });
    $('basis').addEventListener('change', function () { S.basis = this.value; update(); });
    $('advPct').addEventListener('input', function () { S.advPct = Math.max(0, Math.min(100, Number(this.value) || 0)); if (S.evPct === null) S.evPct = P.eventday_percent; update(); });
    $('evPct').addEventListener('input', function () { S.evPct = Math.max(0, Math.min(100, Number(this.value) || 0)); if (S.advPct === null) S.advPct = P.advance_percent; update(); });
    $('custAdd').addEventListener('click', function () { S.custom.push({ n: '', a: 0 }); renderCustom(); update(); });
    $('custList').addEventListener('input', function (e) {
      var t = e.target, i;
      if ((i = t.getAttribute('data-cn')) !== null) S.custom[i].n = t.value.slice(0, 60);
      if ((i = t.getAttribute('data-ca')) !== null) S.custom[i].a = Number(t.value) || 0;
      update();
    });
    $('custList').addEventListener('click', function (e) {
      var b = e.target.closest('[data-cd]'); if (!b) return;
      S.custom.splice(parseInt(b.getAttribute('data-cd'), 10), 1); renderCustom(); update();
    });
    $('freeToggles').addEventListener('change', function (e) {
      var k = e.target.getAttribute('data-fk'); if (!k) return;
      S.ov[k] = e.target.checked; update();
    });
  }

  // ---------- data ----------
  function getData(action) {
    var n = S.n, t = totals(), pl = plan(), pay = payment(t.total), both = S.cov === 'both';
    var custom = S.custom.filter(function (c) { return c.n && c.a > 0; });
    var d = {
      action: action, source: STUDIO ? 'Studio' : 'Website',
      name: $('fName').value.trim(), phone: $('fPhone').value.trim(),
      eventType: S.event, eventDate: $('fDate').value, coverage: both ? 'Photo + Video' : 'Photo Only',
      timing: hasFn() ? (S.time === 'full' ? 'Morning + evening reception' : 'Morning function only') : '',
      plan: pl, album: S.album ? S.size.replace('x', ' x ') + ' | ' + n.sheets + ' sheets' : 'No album',
      addons: addonLines(), free: freeList(), custom: custom,
      discount: t.disc, discountWhy: S.discWhy, total: t.total, pay: pay
    };
    d.summary = pl.map(function (p) { return p.t + ': ' + p.w + ' (' + p.c + ')'; }).concat(['Album: ' + d.album], d.addons.length ? ['Add-ons: ' + d.addons.join(', ')] : [], ['Complimentary: ' + (d.free.join(', ') || '-')]).join('\n');
    d.snapshot = JSON.stringify({ event: S.event, cov: S.cov, time: S.time, tv: S.tv, pmeh: S.pmeh, pboth: S.pboth, wmeh: S.wmeh, wbride: S.wbride, wboth: S.wboth, pon: S.pon, rec: S.rec, album: S.album, size: S.size, frame: S.frame, n: S.n, add: S.add }).slice(0, 4000);
    if (STUDIO) { d.pin = PIN; d.costSum = t.cost || 0; d.profit = t.profit || 0; }
    return d;
  }
  function validate() {
    var ok = true, first = null;
    function bad(node) { node.classList.add('bad'); ok = false; if (!first) first = node; }
    ['fName', 'fPhone', 'fDate'].forEach(function (id) { $(id).parentNode.classList.remove('bad'); });
    $('errEvent').parentNode.classList.remove('bad');
    if (!S.event) bad($('errEvent').parentNode);
    else {
      if (!$('fName').value.trim()) bad($('fName').parentNode);
      if ($('fPhone').value.replace(/\D/g, '').length < 10) bad($('fPhone').parentNode);
      if (!$('fDate').value) bad($('fDate').parentNode);
    }
    if (!ok && first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return ok;
  }

  // ---------- server ----------
  function post(d, timeout) {
    if (!SHEET_URL) return Promise.resolve(null);
    var ctl = ('AbortController' in window) ? new AbortController() : null;
    var tm = setTimeout(function () { if (ctl) ctl.abort(); }, timeout || 15000);
    return fetch(SHEET_URL, { method: 'POST', body: JSON.stringify(d), redirect: 'follow', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (j) { clearTimeout(tm); return j; })
      .catch(function () { clearTimeout(tm); return null; });
  }
  var RID = null;
  function newRid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function issue(action) {
    var d = getData(action);
    if (!RID) RID = newRid();
    d.rid = RID;
    function offline() {
      d.qno = 'QR-T-' + Date.now().toString(36).toUpperCase();
      d.offline = true;
      if (SHEET_URL) { try { fetch(SHEET_URL, { method: 'POST', mode: 'no-cors', body: JSON.stringify(d), keepalive: true }).catch(function () {}); } catch (e) {} }
      return d;
    }
    function attempt(n) {
      return post(d, 25000).then(function (r) {
        if (r && r.ok && r.qno) { d.qno = r.qno; return d; }
        if (r && r.error) { alert(r.error); return offline(); }
        if (n < 2) return attempt(n + 1);
        return offline();
      });
    }
    return attempt(0);
  }

  // ---------- WhatsApp ----------
  function sendWhatsApp() {
    if (!validate()) return;
    if (busy) return; busy = true;
    issue('WhatsApp').then(function (d) {
      busy = false;
      var lines = ['*STUDIO RAAVANA - QUOTATION REQUEST*', '*Quotation No:* ' + d.qno, '', '*Client:* ' + d.name, '*Mobile:* ' + d.phone, '*Event:* ' + d.eventType, '*Main event date:* ' + d.eventDate, '*Coverage:* ' + d.coverage, ''].concat(d.summary.split('\n'), ['', '*Estimated Total:* ' + money(d.total), '', '_Inquiring about seasonal discount offers._']);
      window.location.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(lines.join('\n'));
    });
  }

  // ---------- PDF ----------
  function isAscii(s) { return /^[\x20-\x7E]*$/.test(s); }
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
    var L = 15, Rr = 195, y = 18;
    function ensure(h) { if (y + h > 282) { doc.addPage(); y = 18; } }
    function put(s, x, yy) {
      if (isAscii(s)) doc.text(s, x, yy);
      else { var img = textToImage(s); doc.addImage(img.url, 'PNG', x, yy - img.hMm / 2 - 1, img.wMm, img.hMm); }
    }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.setTextColor(20);
    doc.text('STUDIO RAAVANA', 105, y, { align: 'center' }); y += 6;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(110);
    doc.text('VISUAL STORYTELLER, BEYOND THE LENS | JAFFNA, SRI LANKA', 105, y, { align: 'center' }); y += 4;
    doc.text('WhatsApp / Call: ' + PHONE_TEXT, 105, y, { align: 'center' }); y += 5;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(20);
    doc.text('OFFICIAL BESPOKE QUOTATION', 105, y, { align: 'center' }); y += 3;
    doc.setDrawColor(176, 141, 87); doc.setLineWidth(0.8); doc.line(L, y, Rr, y); y += 8;
    doc.setFontSize(10);
    function pair(l1, v1, l2, v2) {
      doc.setFont('helvetica', 'bold'); doc.text(l1, L, y);
      doc.setFont('helvetica', 'normal'); put(v1, L + 32, y);
      doc.setFont('helvetica', 'bold'); doc.text(l2, 120, y);
      doc.setFont('helvetica', 'normal'); doc.text(v2, 120 + 28, y); y += 6;
    }
    pair('Customer Name:', d.name, 'Quotation No:', d.qno);
    pair('Mobile:', d.phone, 'Quotation Date:', new Date().toLocaleDateString('en-GB'));
    pair('Event:', d.eventType, 'Main Event Date:', d.eventDate);
    y += 2;
    doc.setFillColor(244, 240, 232); doc.rect(L, y - 5, Rr - L, 8, 'F');
    doc.setFont('helvetica', 'bold'); doc.text('Service', L + 2, y); doc.text('Details', Rr - 2, y, { align: 'right' }); y += 7;
    var rows = [['Coverage Format', d.coverage === 'Photo + Video' ? 'Photography & Cinematic Video' : 'Photography Only']];
    if (d.timing) rows.push(['Event Day Timing', d.timing]);
    d.plan.forEach(function (p) { rows.push([p.t.replace(/ \(.*\)$/, ''), p.w + ' - ' + p.c]); });
    rows.push(['Handcrafted Album', d.album]);
    if (d.addons.length) rows.push(['Add-ons', d.addons.join(', ')]);
    doc.setFontSize(10);
    rows.forEach(function (r) {
      var lines = doc.splitTextToSize(r[1], 105), h = Math.max(1, lines.length) * 5 + 3;
      ensure(h);
      doc.setFont('helvetica', 'bold'); doc.text(r[0], L + 2, y);
      doc.setFont('helvetica', 'normal'); doc.text(lines, Rr - 2, y, { align: 'right' });
      y += h - 1; doc.setDrawColor(220); doc.setLineWidth(0.2); doc.line(L, y, Rr, y); y += 4;
    });
    ensure(16);
    doc.setFont('helvetica', 'bold'); doc.text('Complimentary', L + 2, y);
    var fl = doc.splitTextToSize(d.free.join(', ') || '-', 105);
    doc.setFont('helvetica', 'normal'); doc.text(fl, Rr - 2, y, { align: 'right' }); y += fl.length * 5 + 2;
    doc.setDrawColor(220); doc.line(L, y, Rr, y); y += 5;
    if (d.custom.length) {
      d.custom.forEach(function (c) { ensure(8); doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); put(c.n, L + 2, y); doc.text(money(c.a), Rr - 2, y, { align: 'right' }); y += 6; });
    }
    if (d.discount > 0) {
      ensure(10); doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
      doc.text('Discount', L + 2, y);
      if (d.discountWhy) { if (isAscii(d.discountWhy)) doc.text('(' + d.discountWhy + ')', L + 24, y); else put(d.discountWhy, L + 24, y); }
      doc.text('- ' + money(d.discount), Rr - 2, y, { align: 'right' }); y += 7;
    }
    ensure(40); y += 2;
    doc.setDrawColor(20); doc.setLineWidth(0.6); doc.line(L, y, Rr, y); y += 6;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(110);
    doc.text('TOTAL', Rr, y, { align: 'right' }); y += 8;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor(20);
    doc.text(money(d.total), Rr, y, { align: 'right' }); y += 9;
    doc.setFontSize(9.5); doc.setFont('helvetica', 'bold'); doc.text('PAYMENT SCHEDULE', L, y); y += 5;
    [['Advance on booking (' + d.pay.advP + '%)', d.pay.adv], ['On the event day (' + d.pay.evP + '%)', d.pay.evd], ['On delivery (' + d.pay.delP + '%)', d.pay.del]].forEach(function (r) {
      doc.setFont('helvetica', 'normal'); doc.text(r[0], L, y); doc.setFont('helvetica', 'bold'); doc.text(money(r[1]), Rr - 2, y, { align: 'right' }); y += 5.5;
    });
    y += 4;
    var terms = [['TERMS & CONDITIONS', null],
      ['1. Hospitality & Outstation Travel:', 'Client provides food and stay for the crew during outstation events. Travel expenses must be cleared within 7 days.'],
      ['2. Payment Milestones:', d.pay.advP + '% advance on booking to lock the date; ' + d.pay.evP + '% on the event day; final ' + d.pay.delP + '% on delivery of master video and album.'],
      ['3. Cancellation & Postponement:', 'The advance is non-refundable if the client cancels or postpones. Rescheduling is by mutual discussion and slot availability.'],
      ['4. Media Rights:', 'The studio may display curated images and films on its portfolio and social media channels.'],
      ['5. Function Days:', 'Function dates and timings are confirmed with the studio later. Crew charges are per day.'],
      ['DELIVERABLES TIMELINE', null], ['-', 'Colour-corrected soft copies: within 1-2 weeks'], ['-', 'Teaser and 2-3 Instagram Reels: within 3-4 weeks'], ['-', 'Full film and handcrafted album: within 6-8 weeks']];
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
    if (!window.jspdf) { alert('PDF library did not load. Check your connection and refresh the page.'); return; }
    var btns = [$('pdfBtn'), $('barBtn')], labels = ['Download Quotation PDF', 'Download PDF'];
    busy = true; btns.forEach(function (b) { b.disabled = true; b.textContent = 'Preparing...'; });
    issue('PDF').then(function (d) {
      try {
        var doc = buildPdf(d);
        var fn = d.qno + '.pdf';
        try { doc.save(fn); } catch (e) { window.open(doc.output('bloburl'), '_blank'); }
        if (SHEET_URL && !d.offline) {
          var b64 = doc.output('datauristring').split(',')[1];
          post({ action: 'pdf', qno: d.qno, pdf: b64, pin: STUDIO ? PIN : '' }, 30000);
        }
      } catch (err) { alert('Could not create the PDF: ' + err.message); }
      busy = false; btns.forEach(function (b, i) { b.disabled = false; b.textContent = labels[i]; });
    });
  }
  $('pdfBtn').addEventListener('click', downloadPdf);
  $('barBtn').addEventListener('click', downloadPdf);
  if (STUDIO) $('waBtn').hidden = true; else $('waBtn').addEventListener('click', sendWhatsApp);
  if (STUDIO) $('fineText').hidden = true;

  // ---------- studio gate ----------
  function gateMsg(m) { $('gateMsg').textContent = m; }
  function unlock() {
    var pin = $('pin').value.trim(); if (!pin) return;
    $('pinBtn').disabled = true; gateMsg('');
    var done = function (ok) { $('pinBtn').disabled = false; if (ok) { $('gate').hidden = true; $('gate').style.display = 'none'; update(); } };
    if (SHEET_URL) {
      post({ action: 'auth', pin: pin }, 15000).then(function (r) {
        if (r && r.ok && r.costs) { COSTT = r.costs; MINP = Number(r.costs.min_profit_percent || 20); PIN = pin; done(true); }
        else { gateMsg(r && r.locked ? 'Too many attempts. Try again in 15 minutes.' : (r ? 'Wrong PIN.' : 'Could not reach the server.')); done(false); }
      });
    } else if (window.DEMO_COSTS && pin === '1234') {
      COSTT = window.DEMO_COSTS; MINP = Number(COSTT.min_profit_percent || 20); PIN = pin; done(true);
    } else { gateMsg('Demo mode: use PIN 1234.'); done(false); }
  }
  if (STUDIO) {
    $('pinBtn').addEventListener('click', unlock);
    $('pin').addEventListener('keydown', function (e) { if (e.key === 'Enter') unlock(); });
  }

  // ---------- load prices ----------
  function loadRates() {
    try { var cached = localStorage.getItem('sr_rates4'); if (cached) applyRates(JSON.parse(cached)); } catch (e) {}
    $('callLink').textContent = PHONE_TEXT; update();
    if (!SHEET_URL) return;
    fetch(SHEET_URL + (SHEET_URL.indexOf('?') > -1 ? '&' : '?') + 'action=pricing&t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (o) {
        if (!o || o.error) return;
        applyRates(o);
        try { localStorage.setItem('sr_rates4', JSON.stringify(o)); } catch (e) {}
        $('callLink').textContent = PHONE_TEXT; renderAddons(); update();
      }).catch(function () {});
  }
  renderCustom(); renderAddons(); loadRates();

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
