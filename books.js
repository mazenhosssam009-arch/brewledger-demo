/* BrewLedger demo – accounting, audit, staff, suppliers and permissions (loaded after logic.js). */
'use strict';

const VAT = 0.14; // Egypt's standard VAT rate; menu prices include it

/* What each role may do: yes, only with the manager's PIN, or no. The owner can change any cell. */
const PERM_ACTS = {
  disc:{en:'Give a discount or free item',ar:'منح خصم أو صنف مجاني'}, staffMeal:{en:'Give a staff meal',ar:'منح وجبة موظف'},
  refund:{en:'Refund an order',ar:'استرداد طلب'}, waste:{en:'Record waste',ar:'تسجيل هالك'}, count:{en:'Post a stock count',ar:'ترحيل جرد'},
  receive:{en:'Receive deliveries',ar:'استلام التوريدات'}, payInv:{en:'Pay supplier invoices',ar:'دفع فواتير الموردين'}
};
const PERM_ROLES = ['Manager', 'Cashier', 'Barista', 'Chef', 'Accountant'];
const DEFAULT_PERMS = {
  disc:{Manager:'yes', Cashier:'pin', Barista:'no', Chef:'no', Accountant:'no'},
  staffMeal:{Manager:'yes', Cashier:'pin', Barista:'no', Chef:'no', Accountant:'no'},
  refund:{Manager:'yes', Cashier:'pin', Barista:'no', Chef:'no', Accountant:'no'},
  waste:{Manager:'yes', Cashier:'yes', Barista:'yes', Chef:'yes', Accountant:'no'},
  count:{Manager:'yes', Cashier:'no', Barista:'no', Chef:'no', Accountant:'yes'},
  receive:{Manager:'yes', Cashier:'no', Barista:'no', Chef:'yes', Accountant:'no'},
  payInv:{Manager:'no', Cashier:'no', Barista:'no', Chef:'no', Accountant:'yes'}
};
const PERM_L = {yes:{en:'Yes',ar:'نعم'}, pin:{en:'With PIN',ar:'برمز المدير'}, no:{en:'No',ar:'لا'}};
function perm(d, role, act) { if (role === 'Owner') return 'yes'; if (role === 'Auditor') return 'no'; const p = (d.perms || DEFAULT_PERMS)[act]; return (p && p[role]) || 'no'; }

const JOB_ROLES = {Manager:{en:'Manager',ar:'مدير'}, Cashier:{en:'Cashier',ar:'كاشير'}, Barista:{en:'Barista',ar:'باريستا'}, Chef:{en:'Chef',ar:'شيف'},
  Waiter:{en:'Waiter',ar:'نادل'}, Cleaner:{en:'Cleaner',ar:'عامل نظافة'}, Accountant:{en:'Accountant (part-time)',ar:'محاسب (دوام جزئي)'}};
const staffName = w => typeof w.name === 'string' ? w.name : nm(w.name);
const salaryTotal = d => (d.staff || []).filter(w => !w.left).reduce((a, w) => a + w.salary, 0);

/* Sample records for the new screens (called from seed()). */
function seedBooks(s, t0, now) {
  s.perms = clone(DEFAULT_PERMS);
  s.staff = [
    {id:'Manager', name:USERS.Manager.name, role:'Manager', phone:'+20 10 1111 0001', salary:9000, since:'2024-03-01'},
    {id:'Cashier', name:USERS.Cashier.name, role:'Cashier', phone:'+20 10 1111 0002', salary:5500, since:'2025-01-15'},
    {id:'Barista', name:USERS.Barista.name, role:'Barista', phone:'+20 10 1111 0003', salary:6000, since:'2024-09-01'},
    {id:'Chef', name:USERS.Chef.name, role:'Chef', phone:'+20 10 1111 0004', salary:8000, since:'2025-06-01'},
    {id:'Accountant', name:USERS.Accountant.name, role:'Accountant', phone:'+20 10 1111 0005', salary:4000, since:'2024-03-01'},
    {id:'W1', name:{en:'Ali (waiter)', ar:'علي (النادل)'}, role:'Waiter', phone:'+20 10 1111 0006', salary:3500, since:'2026-02-10'}];
  s.expenses.find(e => e.id === 2).amount = salaryTotal(s);
  s.suppliers = [];
  /* Supplier invoices of the last weeks: one is more than 30 days late, one a few days late. */
  s.invoices = [
    {no:'INV-56870', supplier:'PackPro Packaging', total:3200, paid:false, ts:t0 - 70 * DAY, due:t0 - 40 * DAY},
    {no:'INV-57120', supplier:'Delta Coffee Roasters', total:8000, paid:true, ts:t0 - 10 * DAY, due:t0 - 10 * DAY, paidTs:t0 - 10 * DAY},
    {no:'INV-57290', supplier:'Green Valley Foods', total:2740, paid:false, ts:t0 - 12 * DAY, due:t0 - 5 * DAY},
    {no:'INV-57440', supplier:'PackPro Packaging', total:2100, paid:false, ts:t0 - 20 * DAY, due:t0 + 10 * DAY},
    {no:'INV-57611', supplier:'Nile Fresh Supplies', total:2016, paid:false, ts:t0 - 3 * DAY, due:t0 + 12 * DAY}];
  /* An earlier delivery that arrived one box short while the invoice charged for all four. */
  s.poHist = [{no:'PO-0006', sup:'Nile Fresh Supplies', ts:t0 - 3 * DAY, inv:'INV-57611', lines:[{ing:'milk', code:1, ordered:4, received:3, invoiced:4, packPrice:504}]},
    {no:'PO-0005', sup:'Delta Coffee Roasters', ts:t0 - 10 * DAY, inv:'INV-57120', lines:[{ing:'beans', code:0, ordered:10, received:10, invoiced:10, packPrice:800}]}];
  s.closings = {};
  [['shiftOpen', 'Cashier', {id:'SH-12', float:500}, 7.9], ['pinFail', 'Cashier', {what:T('discount', 'خصم')}, 15.2], ['staffNew', 'Owner', {name:'Ali (waiter)', role:'Waiter'}, 7.5]]
    .forEach(([act, user, p, hr]) => s.audit.push({ts:t0 + hr * 36e5, time:pad(Math.floor(hr)) + ':' + pad(Math.round(hr % 1 * 60)), user, act, p}));
}

Object.assign(AUDIT, {
  staffNew:p => T('Added worker ', 'أضاف عاملًا ') + p.name + ' · ' + nm(JOB_ROLES[p.role] || {en:p.role}),
  supplierNew:p => T('Added supplier ', 'أضاف موردًا ') + p.name,
  perm:p => T('Changed permission: ', 'غيّر صلاحية: ') + nm(PERM_ACTS[p.act]) + ' · ' + nm(USERS[p.role].role) + ' → ' + nm(PERM_L[p.to]),
  dayClose:p => T('Closed the books for ', 'أقفل حسابات يوم ') + p.day + ' · ' + money(p.net)
});

/* Check the sealed log from the oldest entry to the newest. */
function verifyLog(list) {
  for (let i = list.length - 1; i >= 0; i--) { const e = list[i];
    if (!e.h || hash(e.ph + sealBody(e)) !== e.h || (i < list.length - 1 && e.ph !== list[i + 1].h)) return {ok:false, at:i, entry:e}; }
  return {ok:true};
}

/* Double-entry journal for today, built from the same records as every other screen. */
const ACC = {cash:{en:'Cash in drawer',ar:'النقدية بالدرج'}, card:{en:'Card settlements due',ar:'مستحقات البطاقات'}, wallet:{en:'Wallet settlements due',ar:'مستحقات المحافظ'},
  app:{en:'Delivery apps receivable',ar:'مستحقات تطبيقات التوصيل'}, sales:{en:'Sales revenue',ar:'إيرادات المبيعات'}, vat:{en:'VAT payable',ar:'ضريبة القيمة المضافة المستحقة'},
  tips:{en:'Tips owed to staff',ar:'إكراميات مستحقة للعاملين'}, cogs:{en:'Cost of goods sold',ar:'تكلفة البضاعة المباعة'}, inv:{en:'Inventory',ar:'المخزون'},
  fees:{en:'Card and app fees',ar:'رسوم البطاقات والتطبيقات'}, returns:{en:'Sales returns',ar:'مردودات المبيعات'}, waste:{en:'Waste expense',ar:'مصروف الهالك'},
  ap:{en:'Supplier payables',ar:'الموردون (دائنون)'}, loss:{en:'Stock count differences',ar:'فروقات الجرد'}};
const PAY_ACC = {Cash:'cash', Card:'card', Wallet:'wallet', App:'app'};
function journal(d) {
  const rows = [], add = (ref, memo, dr, cr, amt) => { if (Math.abs(amt) > 0.004) rows.push({ref, memo, dr, cr, amt:Math.round(amt * 100) / 100}); };
  d.orders.slice().reverse().forEach(o => { const pa = PAY_ACC[o.pay], net = o.revenue / (1 + VAT);
    if (pa) { add(o.no, T('Sale', 'بيع'), pa, 'sales', net); add(o.no, T('VAT on the sale', 'ضريبة البيع'), pa, 'vat', o.revenue - net); }
    if (o.tip) add(o.no, T('Tip for the staff', 'إكرامية للعاملين'), pa || 'cash', 'tips', o.tip);
    add(o.no, o.mdisc && o.mdisc.kind !== 'pct' ? T('Ingredients given free', 'مكونات مقدمة مجانًا') : T('Ingredients used', 'مكونات مستخدمة'), 'cogs', 'inv', o.cogs);
    if (o.fee && pa && pa !== 'cash') add(o.no, T('Processing fee', 'رسوم التحصيل'), 'fees', pa, o.fee);
    if (o.status !== 'done' && pa) { add(o.no, T('Refund', 'استرداد'), 'returns', pa, net); add(o.no, T('VAT returned', 'رد الضريبة'), 'vat', pa, o.revenue - net);
      if (o.status === 'wasted') add(o.no, T('Made, so cost moved to waste', 'تم تحضيره فانتقلت التكلفة للهالك'), 'waste', 'cogs', o.cogs);
      else add(o.no, T('Ingredients back to stock', 'عودة المكونات للمخزون'), 'inv', 'cogs', o.cogs); } });
  d.waste.forEach(w => add(T('Waste', 'هالك'), nm(ing(w.id).name) + ' · ' + nm(REASONS[w.reason]), 'waste', 'inv', w.val));
  if (d.purchases) add(T('Purchases', 'مشتريات'), T('Deliveries received today', 'توريدات اليوم'), 'inv', 'ap', d.purchases);
  if (d.paidOut) add(T('Payments', 'مدفوعات'), T('Supplier invoices paid', 'فواتير موردين مدفوعة'), 'ap', 'cash', d.paidOut);
  if (d.countDiff < 0) add(T('Count', 'جرد'), T('Stock missing at the count', 'نقص في الجرد'), 'loss', 'inv', -d.countDiff);
  if (d.countDiff > 0) add(T('Count', 'جرد'), T('Stock found at the count', 'زيادة في الجرد'), 'inv', 'loss', d.countDiff);
  return rows;
}

function computeBooks(S) {
  const d = S.d, f = finance(d), now = Date.now(), t0 = dayStart(now), role = S.role;
  /* Daily closing: where today's money is, and whether the day's books are closed. */
  const feesOf = p => f.done.filter(o => o.pay === p).reduce((a, o) => a + (o.fee || 0), 0);
  const shiftsToday = (d.shifts || []).filter(x => x.from >= t0), cashDiff = shiftsToday.reduce((a, x) => a + x.diff, 0);
  const closed = (d.closings || {})[isoDay(now)];
  const day = {key:isoDay(now), closed:closed ? {by:userName(closed.by), time:new Date(closed.ts).toTimeString().slice(0, 5)} : null, shiftOpen:d.shift ? d.shift.id + ' · ' + userName(d.shift.user) : '',
    rows:[
      {k:'net', label:T('Sales after discounts and refunds', 'المبيعات بعد الخصومات والمرتجعات'), pro:T('Net revenue (VAT included)', 'صافي الإيرادات شامل الضريبة'), value:f.net},
      {k:'cash', label:T('Cash taken at the till', 'النقد المحصّل في الدرج'), pro:T('Cash sales', 'مبيعات نقدية'), value:d.pays.Cash || 0},
      {k:'card', label:T('The bank will pay for card sales', 'سيدفعها البنك عن مبيعات البطاقات'), pro:T('Card receivable, after 1.5% fee', 'مستحق البطاقات بعد رسوم 1.5%'), value:(d.pays.Card || 0) - feesOf('Card')},
      {k:'wallet', label:T('Wallet companies will pay', 'ستدفعها شركات المحافظ'), pro:T('Wallet receivable, after 1% fee', 'مستحق المحافظ بعد رسوم 1%'), value:(d.pays.Wallet || 0) - feesOf('Wallet')},
      {k:'app', label:T('Delivery apps will pay', 'ستدفعها تطبيقات التوصيل'), pro:T('App receivable, after commission', 'مستحق التطبيقات بعد العمولة'), value:(d.pays.App || 0) - feesOf('App')},
      {k:'tips', label:T('Tips to hand to the staff', 'إكراميات تُسلَّم للعاملين'), pro:T('Tips payable (not income)', 'إكراميات مستحقة (ليست دخلًا)'), value:f.tips},
      {k:'diff', label:T('Cash drawer differences in closed shifts', 'فروقات الدرج في الورديات المغلقة'), pro:T('Cash over / short', 'زيادة / عجز نقدي'), value:cashDiff, tone:cashDiff < 0 ? 'bad' : ''}]};
  /* Supplier balances by how late they are. */
  const unpaid = d.invoices.filter(v => !v.paid).map(v => ({no:v.no, supplier:v.supplier, total:v.total, due:v.due || now, late:Math.floor((now - (v.due || now)) / DAY)}));
  const buckets = [['ok', T('Not due yet', 'لم يحن موعدها'), x => x.late < 0], ['late', T('1–30 days late', 'متأخرة 1–30 يومًا'), x => x.late >= 0 && x.late <= 30], ['old', T('More than 30 days late', 'متأخرة أكثر من 30 يومًا'), x => x.late > 30]]
    .map(([k, l, fn]) => { const list = unpaid.filter(fn); return {k, label:l, n:list.length, total:list.reduce((a, x) => a + x.total, 0)}; });
  const bySup = {}; unpaid.forEach(x => { const b = bySup[x.supplier] || (bySup[x.supplier] = {name:x.supplier, total:0, late:0, n:0}); b.total += x.total; b.n++; if (x.late >= 0) b.late += x.total; });
  const aging = {buckets, owed:unpaid.reduce((a, x) => a + x.total, 0), suppliers:Object.values(bySup).sort((a, b) => b.late - a.late || b.total - a.total),
    list:unpaid.sort((a, b) => b.late - a.late).map(x => ({no:x.no, supplier:x.supplier, total:money(x.total), due:fmtDate(x.due, {day:'numeric', month:'short'}), late:x.late}))};
  /* Payroll summary (salaries come from the staff list; the monthly expense follows it). */
  const tipsMonth = f.tips + 640, onPayroll = (d.staff || []).filter(w => !w.left);
  const payroll = {rows:onPayroll.map(w => ({name:staffName(w), role:nm(JOB_ROLES[w.role] || {en:w.role}), salary:w.salary, tips:Math.round(tipsMonth / onPayroll.length)})), total:salaryTotal(d), tipsMonth};
  /* VAT this month so far: prices include 14%, so VAT = price × 14 / 114. Purchases carry VAT the cafe can deduct. */
  const m0 = new Date(now); m0.setDate(1); m0.setHours(0, 0, 0, 0);
  const salesMonth = d.history.filter(x => x.ts >= m0.getTime()).reduce((a, x) => a + x.gross - (x.disc || 0) - (x.mdisc || 0) - x.refunds, 0) + f.net;
  const buyMonth = d.invoices.filter(v => (v.ts || now) >= m0.getTime()).reduce((a, v) => a + v.total, 0) + d.purchases;
  const vat = {sales:salesMonth, out:salesMonth * VAT / (1 + VAT), buy:buyMonth, in:buyMonth * VAT / (1 + VAT), month:fmtDate(now, {month:'long', year:'numeric'})}; vat.due = vat.out - vat.in;
  const jr = journal(d), dr = jr.reduce((a, r) => a + r.amt, 0), tb = {};
  jr.forEach(r => { (tb[r.dr] = tb[r.dr] || {dr:0, cr:0}).dr += r.amt; (tb[r.cr] = tb[r.cr] || {dr:0, cr:0}).cr += r.amt; });
  return {f, day, aging, payroll, vat, journal:jr, jTotal:dr, trial:Object.keys(ACC).filter(k => tb[k]).map(k => ({k, name:nm(ACC[k]), dr:tb[k].dr, cr:tb[k].cr})), canClose:perm(d, role, 'payInv') === 'yes' || role === 'Owner'};
}

function computeAudit(S, tamper) {
  const d = S.d, now = Date.now(), t0 = dayStart(now);
  let list = d.audit; if (tamper) { list = clone(d.audit); const e = list.find(x => x.act === 'waste') || list[list.length - 1]; e.p = Object.assign({}, e.p, {q:(e.p.q || 0) / 4}); }
  const chk = verifyLog(list);
  const chain = {ok:chk.ok, n:list.length, first:list.length ? fmtDate(list[list.length - 1].ts) + ' ' + list[list.length - 1].time : '', badAt:chk.ok ? null : {time:chk.entry.time, who:userName(chk.entry.user), what:(AUDIT[chk.entry.act] || (() => chk.entry.act))(chk.entry.p), after:chk.at}};
  /* Stock reconciliation: opening + received − sold − waste ± transfers ± count corrections = stock in the system. */
  const recon = ING.map(i => { const r = (d.recon || {})[i.id] || {}, g = k => r[k] || 0;
    return {name:nm(i.name), unit:i.unit, open:g('open'), recv:g('receipt'), sold:g('sale') + g('refund'), waste:g('waste') + g('dev'), transfer:g('transfer'), count:g('count'), stock:d.stock[i.id],
      check:Math.abs(g('open') + g('receipt') + g('sale') + g('refund') + g('waste') + g('dev') + g('transfer') + g('count') - d.stock[i.id]) < 0.01, val:g('count') * d.cost[i.id]}; });
  /* Purchases: what was ordered, received and invoiced. */
  const po = (d.poHist || []).map(p => ({no:p.no, sup:p.sup, date:fmtDate(p.ts, {day:'numeric', month:'short'}), inv:p.inv, lines:p.lines.map(l => { const i = ing(l.ing), c = i.codes[l.code];
    return {name:nm(i.name), pack:nm(c.pack), ordered:l.ordered, received:l.received, invoiced:l.invoiced, extra:(l.invoiced - l.received) * l.packPrice}; })}));
  if (d.poReceived) po.unshift({no:'PO-0007', sup:'Nile Fresh Supplies', date:T('Today', 'اليوم'), inv:'INV-58213', lines:PO.map(l => { const i = ing(l.ing), c = i.codes[l.code]; return {name:nm(i.name), pack:nm(c.pack), ordered:l.packs, received:l.packs, invoiced:l.packs, extra:0}; })});
  /* Exceptions: anything that lowers what the till should hold. */
  const ex = [];
  d.orders.filter(o => o.ts >= t0).forEach(o => {
    if (o.mdisc) ex.push({time:o.time, ts:o.ts, kind:o.mdisc.kind === 'pct' ? T('Discount', 'خصم') : o.mdisc.kind === 'free' ? T('Free item', 'صنف مجاني') : T('Staff meal', 'وجبة موظف'), ref:o.no, who:userName(o.user), ok:userName(o.mdisc.by), amt:o.mdisc.amount, why:nm(DREASONS[o.mdisc.reason] || {en:o.mdisc.reason}) + (o.mdisc.staff ? ' · ' + userName(o.mdisc.staff) : '')});
    if (o.status !== 'done') ex.push({time:new Date(o.refund ? o.refund.ts : o.ts).toTimeString().slice(0, 5), ts:o.refund ? o.refund.ts : o.ts, kind:T('Refund', 'استرداد'), ref:o.no, who:userName(o.refund ? o.refund.user : 'Owner'), ok:userName(o.refund ? o.refund.by : 'Owner'), amt:o.revenue, why:o.refund ? nm(RFREASONS[o.refund.reason]) : ''}); });
  d.qorders.filter(q => q.status === 'cancelled').forEach(q => ex.push({time:new Date(q.ts).toTimeString().slice(0, 5), ts:q.ts, kind:T('Cancelled order', 'طلب ملغي'), ref:q.id, who:'—', ok:'—', amt:q.total, why:T('Not paid, nothing deducted', 'لم يُدفع ولم يُخصم شيء')}));
  d.audit.filter(a => a.act === 'pinFail' && a.ts >= t0).forEach(a => ex.push({time:a.time, ts:a.ts, kind:T('Wrong manager PIN', 'رمز مدير خاطئ'), ref:a.p.what || '', who:userName(a.user), ok:'—', amt:0, why:T('Blocked', 'تم المنع')}));
  ex.sort((a, b) => b.ts - a.ts);
  const shifts = (d.shift ? [{id:d.shift.id, who:userName(d.shift.user), when:T('Open since ', 'مفتوحة منذ ') + new Date(d.shift.from).toTimeString().slice(0, 5), expected:money(d.shift.float + d.shift.cash + d.shift.tips), counted:'—', diff:null}] : [])
    .concat((d.shifts || []).map(x => ({id:x.id, who:userName(x.user), when:fmtDate(x.from, {weekday:'short', day:'numeric', month:'short'}), expected:money(x.expected), counted:money(x.counted), diff:x.diff})));
  return {chain, recon, po, ex, exTotal:ex.reduce((a, x) => a + x.amt, 0), shifts};
}

/* ------------------------------------------------------------------ actions */
Object.assign(Actions, {
  addStaff(d, S, user) { const n = (S.wName || '').trim(), sal = parseFloat(S.wSalary); if (user !== 'Owner' || !n || !(sal >= 0) || !JOB_ROLES[S.wRole]) return null;
    d.staff = d.staff || []; d.staff.push({id:'W' + (d.staff.length + 1), name:n, role:S.wRole, phone:(S.wPhone || '').trim(), salary:sal, since:isoDay(Date.now())});
    const e = d.expenses.find(x => x.id === 2); if (e) e.amount = salaryTotal(d); log(d, user, 'staffNew', {name:n, role:S.wRole});
    return n + T(' added as ', ' أُضيف بوظيفة ') + nm(JOB_ROLES[S.wRole]) + T(' with a salary of ', ' براتب ') + money(sal) + T(' a month. The monthly salaries expense is now ', ' شهريًا. أصبح مصروف المرتبات الشهري ') + money(salaryTotal(d)) + T(', so daily profit already counts it.', '، ويُحسب في الربح اليومي من الآن.'); },
  addSupplier(d, S, user) { const n = (S.sName || '').trim(), days = parseInt(S.sDays, 10), lead = parseInt(S.sLead, 10); if (!['Owner', 'Manager'].includes(user) || !n || !(days >= 0) || !(lead > 0)) return null;
    d.suppliers = d.suppliers || []; d.suppliers.push({id:'S' + (d.suppliers.length + 1), added:true, name:n, phone:(S.sPhone || '').trim(), items:(S.sItems || '').trim() || '—', lead,
      terms:days ? {en:'Pay within ' + days + ' days', ar:'الدفع خلال ' + days + ' يومًا'} : {en:'Cash on delivery', ar:'الدفع عند الاستلام'}});
    log(d, user, 'supplierNew', {name:n}); return n + T(' added to your suppliers. Link items to it so reorder suggestions use its delivery time.', ' أُضيف للموردين. اربط الأصناف به لتستخدم الطلبات المقترحة مدة توريده.'); },
  setPerm(d, S, user, act, role) { if (user !== 'Owner' || !PERM_ACTS[act] || !PERM_ROLES.includes(role)) return null; d.perms = d.perms || clone(DEFAULT_PERMS);
    const order = ['yes', 'pin', 'no'], to = order[(order.indexOf(d.perms[act][role]) + 1) % 3]; d.perms[act][role] = to; log(d, user, 'perm', {act, role, to});
    return nm(USERS[role].role) + ': ' + nm(PERM_ACTS[act]) + ' → ' + nm(PERM_L[to]) + '.'; },
  closeDay(d, S, user) { if (!['Owner', 'Accountant'].includes(user) || d.shift) return null; const k = isoDay(Date.now()); d.closings = d.closings || {}; if (d.closings[k]) return null;
    const f = finance(d); d.closings[k] = {ts:Date.now(), by:user, net:f.net, cash:d.pays.Cash || 0, card:d.pays.Card || 0}; log(d, user, 'dayClose', {day:k, net:f.net});
    return T('Books closed for today. The totals are saved as they are now; any later change shows as a correction, not a silent edit.', 'تم إقفال حسابات اليوم. حُفظت الإجماليات كما هي الآن؛ وأي تغيير لاحق يظهر كتصحيح وليس تعديلًا صامتًا.'); }
});

if (typeof module !== 'undefined') module.exports = {computeBooks, computeAudit, verifyLog, perm, journal};
