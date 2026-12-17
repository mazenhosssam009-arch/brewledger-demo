/* BrewLedger demo – stock, purchasing and HR (loaded after risk.js): expiry batches, slow-moving stock, sold-out items,
   stock requests, deliveries with differences, supplier performance, attendance, payroll and fair performance per hour. */
'use strict';

/* ------------------------------------------------------------------ expiry batches
   Each delivery of a perishable item is a batch with its own expiry date. The oldest batch is used first,
   so what is left in stock belongs to the newest batches. */
function lotsOf(d, id) { let left = Math.max(0, d.stock[id]);
  return ((d.lots || {})[id] || []).filter(l => !l.done).slice().sort((a, b) => b.exp - a.exp)
    .map(l => { const q = Math.min(l.qty, left); left -= q; return Object.assign({}, l, {left:q}); }).filter(l => l.left > 0).reverse(); }
function addLot(d, id, qty, ts) { const i = ing(id); if (!i.shelf || !(qty > 0)) return; d.lots = d.lots || {}; d.lotSeq = (d.lotSeq || 0) + 1;
  (d.lots[id] = d.lots[id] || []).push({lot:'L-' + (300 + d.lotSeq), qty, recv:ts, exp:dayStart(ts) + (i.shelf + 1) * DAY - 1}); }
function expiry(d) { const now = Date.now(), out = [];
  ING.filter(i => i.shelf).forEach(i => lotsOf(d, i.id).forEach(l => { const days = Math.floor((l.exp - now) / DAY);
    if (l.exp < now) out.push({id:i.id, lot:l.lot, left:l.left, exp:l.exp, state:'expired', days}); else if (days <= 1) out.push({id:i.id, lot:l.lot, left:l.left, exp:l.exp, state:'soon', days}); }));
  return out; }
/* Slow-moving: more than 45 days of stock at the usual rate, or not used at all. */
function slowMoving(d) { return ING.filter(i => d.stock[i.id] > 0 && (i.daily < 0.01 || d.stock[i.id] / i.daily > 45)).map(i => ({id:i.id, qty:d.stock[i.id], val:d.stock[i.id] * d.cost[i.id], days:i.daily < 0.01 ? null : d.stock[i.id] / i.daily})); }

/* Sold out ("86"): a finished ingredient hides every product that needs it until stock arrives. */
const soldOut = (d, pid) => { const f = d.finished || {}; return latest(d, pid).lines.some(([id]) => f[id]); };

/* Every delivery: new batches for perishables, and the item is available again. */
['receive', 'scanReceive', 'receivePartial'].forEach(name => { const orig = Actions[name]; if (!orig && name !== 'receivePartial') return;
  Actions[name] = function (d, ...rest) { const before = clone(d.stock), msg = (orig || receivePartialCore)(d, ...rest); if (msg == null) return msg;
    ING.forEach(i => { const inc = d.stock[i.id] - before[i.id]; if (inc > 0) { addLot(d, i.id, inc, Date.now()); if (d.finished) delete d.finished[i.id]; } });
    if (name === 'receive') (d.deliveries = d.deliveries || []).unshift({sup:'nile', ts:Date.now(), late:0, complete:true}); return msg; }; });

/* A delivery that does not match the order: count what arrived; the invoice still charges what was ordered. */
function receivePartialCore(d, S, user) { if (d.poReceived || perm(d, user, 'receive') === 'no') return null; const t = nowTime(); let tot = 0, inv = 0; const lines = [];
  for (const l of PO) { const got = parseFloat((S.rcv || {})[l.ing]); if (!(got >= 0) || got > l.packs) return null; }
  PO.forEach(l => { const i = ing(l.ing), c = i.codes[l.code], got = parseFloat((S.rcv || {})[l.ing]), qty = got * c.size, uc = l.packPrice / c.size;
    if (qty > 0) { addStock(d, l.ing, qty, uc); d.priceHist[l.ing].push({ts:t.ts, price:uc, sup:i.sup}); move(d, {time:t.time, type:'receipt', id:l.ing, qty, val:qty * uc, src:{k:'po', ref:'PO-0007', user}}); }
    tot += got * l.packPrice; inv += l.packs * l.packPrice; lines.push({ing:l.ing, code:l.code, ordered:l.packs, received:got, invoiced:l.packs, packPrice:l.packPrice}); });
  d.purchases += tot; d.poReceived = true; d.poHist = d.poHist || []; d.poHist.unshift({no:'PO-0007', sup:'Nile Fresh Supplies', ts:t.ts, inv:'INV-58213', lines});
  d.invoices.push({no:'INV-58213', supplier:'Nile Fresh Supplies', total:inv, paid:false, ts:t.ts, due:dayStart(t.ts) + 15 * DAY});
  (d.deliveries = d.deliveries || []).unshift({sup:'nile', ts:t.ts, late:0, complete:lines.every(x => x.received === x.ordered)});
  log(d, user, 'receive', {total:tot});
  const short = lines.filter(x => x.received < x.ordered);
  return T('Received what arrived: ', 'تم استلام ما وصل: ') + money(tot) + T(' added to stock.', ' أُضيف للمخزون.') + (short.length ? '\n⚠ ' + T('Short: ', 'ناقص: ') + short.map(x => (x.ordered - x.received) + ' × ' + nm(ing(x.ing).codes[x.code].pack) + ' ' + nm(ing(x.ing).name)).join(', ') +
    T('. The invoice charges ', '. الفاتورة تحاسب على ') + money(inv) + T(', so ', '، أي ') + money(inv - tot) + T(' more than what arrived. Ask the supplier for a credit note before paying.', ' أكثر مما وصل. اطلب إشعارًا دائنًا قبل الدفع.') : ''); }

/* ------------------------------------------------------------------ suppliers */
function supplierPerf(d) {
  return SUPPLIERS.map(s => { const del = (d.deliveries || []).filter(x => x.sup === s.id), n = del.length;
    const onTime = n ? del.filter(x => x.late <= 0).length / n : null, full = n ? del.filter(x => x.complete).length / n : null;
    const items = ING.filter(i => i.sup === s.id), ch = items.length ? items.reduce((a, i) => { const h = d.priceHist[i.id]; return a + (h[h.length - 1].price - h[0].price) / h[0].price; }, 0) / items.length : 0;
    const score = n ? Math.max(1, Math.round((onTime * 2 + full * 2 + (ch <= 0.05 ? 1 : 0)))) : null;
    return {name:s.name, n, onTime, full, change:ch, score}; }); }

/* ------------------------------------------------------------------ people */
const ON_PAYROLL = d => (d.staff || []).filter(w => !w.left);
function attToday(d) { const now = Date.now(), t0 = dayStart(now), h = new Date(now).getHours() + new Date(now).getMinutes() / 60;
  return ON_PAYROLL(d).map(w => { const sc = (d.sched || {})[w.id], a = (d.att || []).filter(x => x.user === w.id && x.in >= t0).pop();
    const lateMin = a && sc ? Math.max(0, Math.round((a.in - (t0 + sc[0] * 36e5)) / 6e4)) : 0;
    const state = !sc ? 'off' : a ? (a.out ? 'done' : 'in') : h < sc[0] + 0.25 ? 'due' : h > sc[1] ? 'absent' : 'missing';
    const hours = a ? ((a.out || now) - a.in) / 36e5 : 0;
    return {id:w.id, name:staffName(w), role:w.role, sched:sc, a, lateMin, state, hours}; }); }
function payroll(d) { const tips = (finance(d).tips + 640) / Math.max(1, ON_PAYROLL(d).length);
  return ON_PAYROLL(d).map(w => { const m = (d.attMonth || {})[w.id] || {days:0, late:0, ot:0, absent:0}, day = w.salary / 26, hour = day / 8;
    const ot = m.ot * hour * 1.5, absent = m.absent * day, late = Math.max(0, m.late - 60) / 60 * hour, adj = (d.payAdj || []).filter(x => x.user === w.id), bonus = adj.reduce((a, x) => a + x.amt, 0);
    return {id:w.id, name:staffName(w), base:w.salary, m, ot, absent, late, bonus, adj, tips, net:w.salary + ot - absent - late + bonus + tips}; }); }
/* Fair comparison: everything per hour worked, so a short shift is not compared with a long one. */
function perfToday(d) { const t0 = dayStart(Date.now()), orders = d.orders.filter(o => o.ts >= t0 && o.status === 'done');
  const items = st => orders.reduce((a, o) => a + o.lines.filter(l => (l.st || prod(l.pid).st) === st).reduce((b, l) => b + l.count, 0), 0);
  return attToday(d).filter(x => x.hours > 0.1).map(x => { const r = x.role, mine = orders.filter(o => o.user === r);
    const work = r === 'Cashier' ? {n:mine.length, what:T('orders rung up', 'طلب مسجّل'), sales:mine.reduce((a, o) => a + o.revenue, 0)} : r === 'Barista' ? {n:items('bar'), what:T('drinks made', 'مشروب محضّر')} : r === 'Chef' ? {n:items('kitchen'), what:T('dishes made', 'طبق محضّر')} : null;
    const remakes = (d.devs || []).filter(v => v.user === r && v.ts >= t0 && v.reason === 'remake').length;
    return {name:x.name, hours:x.hours, work, perHour:work ? work.n / x.hours : null, salesPerHour:work && work.sales != null ? work.sales / x.hours : null, remakes, late:x.lateMin}; }); }

/* ------------------------------------------------------------------ sample data */
function seedOps(s, t0, now) {
  /* Batches: milk from last week (3 L left) expires tomorrow; 1.2 kg of chicken expired yesterday; buns run out of date tomorrow. */
  s.lots = {}; s.lotSeq = 0; const lot = (id, qty, recvDays, expDays) => { s.lotSeq++; (s.lots[id] = s.lots[id] || []).push({lot:'L-' + (300 + s.lotSeq), qty, recv:t0 - recvDays * DAY, exp:t0 + expDays * DAY - 1}); };
  lot('milk', 3000, 6, 2); lot('milk', Math.max(0, s.stock.milk - 3000), 1, 7);
  lot('chicken', 1200, 3, 0); lot('chicken', Math.max(0, s.stock.chicken - 1200), 1, 3);
  lot('bun', 10, 3, 2); lot('bun', Math.max(0, s.stock.bun - 10), 1, 4);
  lot('cheese', s.stock.cheese, 4, 16); lot('oat', s.stock.oat, 10, 50);
  s.finished = {choc:true};
  /* Stock counted during the week (no difference found), so the records check knows what was counted when. */
  [['beans', 1], ['milk', 1], ['oat', 2], ['caramel', 3], ['bun', 2], ['chicken', 1], ['cheese', 4], ['fries', 3], ['lid', 5], ['cup12', 6], ['cup16', 6]]
    .forEach(([id, ago]) => { if (ING.find(i => i.id === id)) s.audit.push({ts:t0 - ago * DAY + 22 * 36e5, time:'22:00', user:'Manager', act:'count', p:{id, diff:0}}); });
  s.reqs = [{id:'RQ-1', ts:t0 + 11.2 * 36e5, user:'Chef', ing:'chicken', qty:3000, note:{en:'For the weekend rush', ar:'لزحمة نهاية الأسبوع'}, status:'open'},
    {id:'RQ-2', ts:t0 + 9.4 * 36e5, user:'Barista', ing:'oat', qty:6000, note:{en:'Oat milk is running low', ar:'حليب الشوفان قارب على النفاد'}, status:'ordered', by:'Manager'}];
  s.deliveries = [['nile', 12, 0, 1], ['nile', 9, 1, 1], ['nile', 3, 0, 0], ['delta', 10, 0, 1], ['delta', 24, 0, 1], ['pack', 20, 2, 1], ['pack', 45, 3, 0], ['farm', 6, 0, 1], ['farm', 2, 0, 1]]
    .map(([sup, ago, late, ok]) => ({sup, ts:t0 - ago * DAY, late, complete:!!ok}));
  s.sched = {Manager:[9, 18], Cashier:[8, 16], Barista:[8, 16], Chef:[11, 20], Accountant:[10, 14], W1:[12, 21]};
  s.att = [['Cashier', 7.87], ['Barista', 8.23], ['Manager', 9.08], ['Chef', 10.97], ['Accountant', 10.02]].map(([user, h]) => ({user, in:t0 + h * 36e5, out:null})).filter(a => a.in < now);
  s.attMonth = {Manager:{days:14, late:10, ot:6, absent:0}, Cashier:{days:13, late:35, ot:2, absent:1}, Barista:{days:14, late:95, ot:0, absent:0},
    Chef:{days:14, late:0, ot:9, absent:0}, Accountant:{days:7, late:0, ot:0, absent:0}, W1:{days:12, late:15, ot:4, absent:2}};
  s.payAdj = [{user:'Chef', amt:500, note:{en:'Covered the Friday rush alone', ar:'غطّى زحمة الجمعة وحده'}, ts:t0 - 3 * DAY, by:'Owner'}];
}

Object.assign(AUDIT, {
  finished:p => (p.on ? T('Marked as finished: ', 'أعلن نفاد: ') : T('Available again: ', 'متاح مجددًا: ')) + nm(ing(p.id).name),
  req:p => T('Asked for stock: ', 'طلب مخزونًا: ') + qf(p.q, ing(p.id).unit) + ' ' + nm(ing(p.id).name), reqOk:p => T('Approved stock request ', 'وافق على طلب المخزون ') + p.id, reqNo:p => T('Declined stock request ', 'رفض طلب المخزون ') + p.id,
  clockIn:p => T('Clocked in', 'سجّل الحضور'), clockOut:p => T('Clocked out', 'سجّل الانصراف'),
  payAdj:p => (p.amt >= 0 ? T('Bonus for ', 'مكافأة لـ ') : T('Deduction for ', 'خصم من ')) + p.name + ' · ' + money(Math.abs(p.amt))
});

Object.assign(Actions, {
  receivePartial:Actions.receivePartial,
  wasteLot(d, S, user, id) { const ex = expiry(d).filter(x => x.id === id && x.state === 'expired'); if (!ex.length) return null; const q = ex.reduce((a, x) => a + x.left, 0);
    const msg = Actions.addWaste(d, Object.assign({}, S, {wIng:id, wQty:String(q), wReason:'expired'}), user); if (msg == null) return null;
    ex.forEach(x => { const l = d.lots[id].find(y => y.lot === x.lot); if (l) l.done = true; }); return msg; },
  setFinished(d, S, user, id) { if (!['Owner', 'Manager', 'Barista', 'Chef', 'Cashier'].includes(user) || !ing(id)) return null; d.finished = d.finished || {};
    const on = !d.finished[id]; if (on) d.finished[id] = true; else delete d.finished[id]; log(d, user, 'finished', {id, on});
    const hit = PRODUCTS.filter(p => latest(d, p.id).lines.some(([x]) => x === id)).map(pname);
    return on ? nm(ing(id).name) + T(' marked as finished. Hidden from the till and the QR menu: ', ' أُعلن نفاده. أُخفي من الكاشير وقائمة QR: ') + (hit.join(', ') || '—') + '.' : nm(ing(id).name) + T(' is available again.', ' متاح مجددًا.'); },
  addReq(d, S, user) { const q = parseFloat(S.rqQty), id = S.rqIng; if (['Accountant', 'Auditor'].includes(user) || !(q > 0) || !ing(id)) return null;
    d.reqs = d.reqs || []; const r = {id:'RQ-' + (d.reqs.length + 1), ts:Date.now(), user, ing:id, qty:q, note:(S.rqNote || '').trim(), status:'open'}; d.reqs.unshift(r); log(d, user, 'req', {id, q});
    return T('Request sent: ', 'تم إرسال الطلب: ') + qf(q, ing(id).unit) + ' ' + nm(ing(id).name) + T('. The manager will see it on the Inventory screen.', '. سيراه المدير في شاشة المخزون.'); },
  decideReq(d, S, user, id, ok) { const r = (d.reqs || []).find(x => x.id === id); if (!r || r.status !== 'open' || !['Owner', 'Manager'].includes(user)) return null;
    r.status = ok ? 'ordered' : 'no'; r.by = user; log(d, user, ok ? 'reqOk' : 'reqNo', {id});
    return ok ? T('Approved. Added to the next order from ', 'تمت الموافقة. أُضيف لطلب الشراء القادم من ') + sup(ing(r.ing).sup).name + '.' : T('Declined. The person who asked can see it.', 'تم الرفض. يراه من طلب.'); },
  clockIn(d, S, user) { const w = ON_PAYROLL(d).find(x => x.id === user); if (!w || attToday(d).find(x => x.id === user).a) return null; (d.att = d.att || []).push({user, in:Date.now(), out:null}); log(d, user, 'clockIn', {});
    return T('Clocked in at ', 'سُجّل الحضور ') + nowTime().time + '.'; },
  clockOut(d, S, user) { const a = (d.att || []).filter(x => x.user === user && !x.out).pop(); if (!a) return null; a.out = Date.now(); log(d, user, 'clockOut', {});
    return T('Clocked out at ', 'سُجّل الانصراف ') + nowTime().time + T('. Hours today: ', '. ساعات اليوم: ') + ((a.out - a.in) / 36e5).toFixed(1) + '.'; },
  addPayAdj(d, S, user) { const amt = parseFloat(S.paAmt) * (S.paKind === 'ded' ? -1 : 1), w = ON_PAYROLL(d).find(x => x.id === S.paWho); if (user !== 'Owner' || !w || !(Math.abs(amt) > 0)) return null;
    (d.payAdj = d.payAdj || []).push({user:w.id, amt, note:(S.paNote || '').trim(), ts:Date.now(), by:user}); log(d, user, 'payAdj', {name:staffName(w), amt});
    return (amt >= 0 ? T('Bonus of ', 'مكافأة ') : T('Deduction of ', 'خصم ')) + money(Math.abs(amt)) + T(' added for ', ' أُضيف لـ ') + staffName(w) + T('. It shows in this month\'s payroll.', '. يظهر في مرتبات هذا الشهر.'); }
});
if (!Actions.receivePartial) delete Actions.receivePartial;

if (typeof module !== 'undefined') module.exports = {lotsOf, expiry, slowMoving, soldOut, supplierPerf, attToday, payroll, perfToday};
