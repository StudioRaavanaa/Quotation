function doPost(e) {
  var body;
  try { body = JSON.parse((e.postData && e.postData.contents) || '{}'); } catch (x) { return json({ ok: false, error: 'bad request' }); }
  try {
    if (body.update_id !== undefined) return txt('ok');
    if (/^inv/.test(String(body.action || ''))) return json(handleInvoiceAction(body));
    if (body.action === 'auth') {
      var st = pinState(body.pin);
      if (st === 'locked') return json({ ok: false, locked: true });
      if (st !== 'ok') return json({ ok: false });
      var r = getRates(), costs = {};
      Object.keys(r).forEach(function (k) { if (typeof r[k] === 'number' || !isNaN(Number(r[k]))) costs[k] = Number(r[k]); });
      return json({ ok: true, costs: costs });
    }
    if (body.action === 'pdf') return json(handlePdf(body));
    return json(handleSave(body));
  } catch (err) { dbg('ERR ' + err); return json({ ok: false, error: 'Server error' }); }
}
