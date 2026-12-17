/* BrewLedger demo – anti-theft: recipe deviations, free-item limits and suspicious-activity checks (loaded after books.js).
   Every case says what happened, when, who was involved, what it cost, why it was flagged, the evidence and what to do next.
   A case shows where to look; it never says that anyone stole. */
'use strict';

const DEV_REASONS = {asked:{en:'Customer asked for more',ar:'العميل طلب كمية أكبر'}, remake:{en:'Remade after a mistake',ar:'إعادة تحضير بعد خطأ'},
  dropped:{en:'Dropped or spilled',ar:'وقع أو انسكب'}, training:{en:'Training a new worker',ar:'تدريب عامل جديد'}};
const STATION_ING = {bar:['beans', 'milk', 'oat', 'caramel', 'vanilla', 'choc', 'hazel'], kitchen:['bun', 'chicken', 'cheese', 'fries']};
const DEV_STATUS = {pending:{en:'Waiting for approval',ar:'بانتظار الموافقة'}, ok:{en:'Approved',ar:'مقبول'}, no:{en:'Not accepted',ar:'غير مقبول'}};

/* Free items: a daily limit in pounds. Above it only the owner can give more. */
const freeToday = d => { const t0 = dayStart(Date.now()); return d.orders.filter(o => o.ts >= t0 && o.mdisc && o.mdisc.kind === 'free').reduce((a, o) => a + o.mdisc.amount, 0); };
const freeLeft = d => Math.max(0, ((d.limits || {}).free || 300) - freeToday(d));

function addDevRecord(s, user, id, qty, reason, ref, ts, time) {
  const v = qty * s.cost[id]; s.stock[id] -= qty; s.wasteCost += v;
  s.devs = s.devs || []; const dv = {id:'DV-' + (s.devs.length + 1), ts, time, user, ing:id, qty, val:v, reason, ref:ref || '', status:'pending'}; s.devs.unshift(dv);
  move(s, {time, type:'dev', id, qty:-qty, val:-v, src:{k:'dev', ref:ref || '', user}});
  return dv;
}

function seedRisk(s, t0, now) {
  s.limits = {free:300};
  /* This morning's count: 150 ml of vanilla syrup missing, which sales and waste do not explain. */
  const diff = -150, v = diff * s.cost.vanilla; s.stock.vanilla += diff; s.countDiff += v;
  move(s, {time:'07:30', type:'count', id:'vanilla', qty:diff, val:v, src:{k:'count', user:'Manager'}});
  s.audit.push({ts:t0 + 7.5 * 36e5, time:'07:30', user:'Manager', act:'count', p:{id:'vanilla', diff}});
  /* Extra ingredients used beyond the recipe, reported by the bar and the kitchen. */
  [['Barista', 'milk', 60, 'asked', '#1012', 10.25], ['Barista', 'beans', 18, 'remake', '#1019', 11.6], ['Chef', 'chicken', 150, 'dropped', '#1053', 13.9], ['Barista', 'milk', 200, 'remake', '#1031', 14.5]]
    .forEach(([u, id, q, r, ref, hr], i) => { const dv = addDevRecord(s, u, id, q, r, ref, t0 + hr * 36e5, pad(Math.floor(hr)) + ':' + pad(Math.round(hr % 1 * 60)));
      if (i === 1) Object.assign(dv, {status:'ok', by:'Manager'}); });
  s.audit.push({ts:t0 + 15.25 * 36e5, time:'15:15', user:'Cashier', act:'pinFail', p:{what:T('discount', 'خصم')}});
  s.reviews = {};
}

Object.assign(AUDIT, {
  dev:p => T('Used more than the recipe: ', 'استخدم أكثر من الوصفة: ') + qf(p.q, ing(p.id).unit) + ' ' + nm(ing(p.id).name) + (p.ref ? ' · ' + p.ref : '') + ' (' + nm(DEV_REASONS[p.r]) + ')',
  devOk:p => T('Approved deviation ', 'وافق على الانحراف ') + p.id, devNo:p => T('Did not accept deviation ', 'لم يقبل الانحراف ') + p.id,
  review:p => T('Reviewed case: ', 'راجع حالة: ') + p.title + ' · ' + (p.outcome === 'ok' ? T('explained', 'تم تفسيرها') : T('confirmed problem', 'مشكلة مؤكدة')),
  limit:p => T('Set the free-items limit to ', 'حدد سقف الأصناف المجانية بـ ') + money(p.v) + T(' a day', ' يوميًا')
});

/* ------------------------------------------------------------------ the checks */
function riskCases(d) {
  const now = Date.now(), t0 = dayStart(now), out = [], checks = [];
  const when = ts => fmtDate(ts, {weekday:'short', day:'numeric', month:'short'}) + ' · ' + new Date(ts).toTimeString().slice(0, 5);
  const check = (name, n) => checks.push({name, n});

  /* 1. Cash drawer differences. */
  const sh = (d.shifts || []).filter(x => x.diff);
  sh.forEach(x => out.push({id:'cash-' + x.id, level:x.diff < 0 ? 'red' : 'yellow', ts:x.to,
    title:(x.diff < 0 ? T('Cash drawer short by ', 'عجز في الدرج بقيمة ') : T('Extra cash in the drawer: ', 'نقد زائد في الدرج: ')) + money(Math.abs(x.diff)) + ' · ' + x.id,
    who:[userName(x.user)], when:when(x.to), impact:Math.abs(x.diff),
    why:x.diff < 0 ? T('The drawer held less cash than the till recorded for this shift.', 'الدرج احتوى على نقد أقل مما سجّله الكاشير في هذه الوردية.') : T('More cash than recorded can mean a sale was taken without being rung up.', 'النقد الزائد قد يعني أن بيعًا تم دون تسجيله.'),
    evidence:[T('Starting cash ', 'المبلغ الافتتاحي ') + money(x.float), T('Should hold ', 'المتوقع ') + money(x.expected) + T(' (starting cash + cash sales + cash tips − cash refunds)', ' (الافتتاحي + المبيعات النقدية + الإكراميات − المرتجعات النقدية)'),
      T('Counted ', 'المعدود ') + money(x.counted), T('Counted blind: the cashier could not see the expected amount.', 'العدّ تم دون رؤية المبلغ المتوقع.')],
    next:[T('Recount the drawer together with the manager.', 'أعد عدّ الدرج مع المدير.'), T('Check refunds and cancelled orders in this shift.', 'راجع المرتجعات والطلبات الملغاة في هذه الوردية.'), T('If it happens again, review the camera for that shift.', 'إذا تكرر، راجع الكاميرا لتلك الوردية.')]}));
  check(T('Cash drawer counts', 'عدّ الدرج'), sh.length);

  /* 2. Wrong manager PINs. */
  const pins = {}; d.audit.filter(a => a.act === 'pinFail' && a.ts >= t0).forEach(a => (pins[a.user] = pins[a.user] || []).push(a));
  Object.keys(pins).forEach(u => { const list = pins[u]; out.push({id:'pin-' + u + '-' + isoDay(now), level:list.length >= 3 ? 'red' : 'yellow', ts:list[0].ts,
    title:list.length + T(' wrong manager PIN attempt(s)', ' محاولة رمز مدير خاطئة'), who:[userName(u)], when:list.map(a => a.time).join(', '), impact:0,
    why:T('Someone tried to approve a discount or refund without the right PIN. It was blocked.', 'حاول أحدهم اعتماد خصم أو استرداد بدون الرمز الصحيح. تم المنع.'),
    evidence:list.map(a => a.time + ' · ' + (a.p.what || '')), next:[T('Ask what the discount or refund was for.', 'اسأل عن سبب الخصم أو الاسترداد.'), T('Change the manager PIN if it may have been seen.', 'غيّر رمز المدير إذا كان قد يكون رُئي.')]}); });
  check(T('Manager PIN attempts', 'محاولات رمز المدير'), Object.keys(pins).length);

  /* 3. Discounts and free items above 3% of a cashier's sales. */
  const today = d.orders.filter(o => o.ts >= t0), by = {};
  today.forEach(o => { const b = by[o.user] || (by[o.user] = {sales:0, given:0, list:[]}); b.sales += o.revenue + (o.mdisc ? o.mdisc.amount : 0); if (o.mdisc) { b.given += o.mdisc.amount; b.list.push(o); } });
  let nDisc = 0; Object.keys(by).forEach(u => { const b = by[u]; if (!b.sales || b.given / b.sales <= 0.03) return; nDisc++;
    out.push({id:'disc-' + u + '-' + isoDay(now), level:'yellow', ts:b.list[0].ts, title:T('Discounts and free items: ', 'الخصومات والمجاني: ') + pct(b.given / b.sales) + T(' of sales', ' من المبيعات'),
      who:[userName(u)].concat([...new Set(b.list.map(o => userName(o.mdisc.by)))].map(x => T('approved by ', 'وافق ') + x)), when:T('Today', 'اليوم'), impact:b.given,
      why:T('More than 3% of this person\'s sales today were given away as discounts, free items or staff meals.', 'أكثر من 3% من مبيعات هذا الشخص اليوم مُنحت كخصومات أو أصناف مجانية أو وجبات موظفين.'),
      evidence:b.list.map(o => o.no + ' ' + o.time + ' · ' + mdText(o.mdisc) + ' · ' + money(o.mdisc.amount)),
      next:[T('Check that each reason makes sense.', 'تأكد أن كل سبب منطقي.'), T('Compare with other days and other cashiers before deciding.', 'قارن بأيام وكاشيرات أخرى قبل الحكم.')]}); });
  check(T('Discounts and free items', 'الخصومات والمجاني'), nDisc);

  /* 4. Stock missing at a count. */
  const counts = d.audit.filter(a => a.act === 'count' && a.p.diff < 0);
  counts.forEach(a => { const i = ing(a.p.id), val = -a.p.diff * d.cost[i.id], st = STATION_ING.bar.includes(i.id) ? 'Barista' : STATION_ING.kitchen.includes(i.id) ? 'Chef' : null;
    out.push({id:'count-' + i.id + '-' + a.ts, level:val >= 50 ? 'red' : 'yellow', ts:a.ts, title:qf(-a.p.diff, i.unit) + ' ' + nm(i.name) + T(' missing at the count', ' ناقص في الجرد'),
      who:(st ? [userName(st) + T(' (works with it)', ' (يتعامل معه)')] : []).concat([T('counted by ', 'جرده ') + userName(a.user)]), when:when(a.ts), impact:val,
      why:T('The physical count found less than the system expected after every sale, waste record and delivery.', 'الجرد الفعلي وجد أقل مما توقعه النظام بعد كل بيع وهالك وتوريد.'),
      evidence:[T('Missing ', 'الناقص ') + qf(-a.p.diff, i.unit) + T(' worth ', ' بقيمة ') + money(val), T('Waste recorded for it today: ', 'الهالك المسجّل له اليوم: ') + qf(d.waste.filter(w => w.id === i.id).reduce((x, w) => x + w.qty, 0), i.unit),
        T('Extra use reported for it today: ', 'الاستخدام الزائد المُبلّغ عنه اليوم: ') + qf((d.devs || []).filter(x => x.ing === i.id).reduce((x, w) => x + w.qty, 0), i.unit)],
      next:[T('Count it again tomorrow morning.', 'أعد جرده صباح الغد.'), T('Ask the bar whether it was used without being recorded.', 'اسأل البار إن كان استُخدم دون تسجيل.'), T('Keep the syrup bottles on a shelf the camera can see.', 'ضع الزجاجات على رف تراه الكاميرا.')]}); });
  check(T('Stock counts', 'الجرد'), counts.length);

  /* 5. Invoices that charge for goods never received. */
  let nInv = 0; (d.poHist || []).forEach(p => p.lines.forEach(l => { if (l.invoiced <= l.received) return; nInv++; const i = ing(l.ing), extra = (l.invoiced - l.received) * l.packPrice;
    out.push({id:'inv-' + p.no + '-' + l.ing, level:'red', ts:p.ts, title:p.inv + T(' charges for goods never received', ' تحاسب على بضاعة لم تُستلم'), who:[p.sup, T('received by ', 'استلمها ') + userName('Manager')], when:fmtDate(p.ts, {weekday:'short', day:'numeric', month:'short'}), impact:extra,
      why:T('The invoice charges for more than was counted at delivery.', 'الفاتورة تحاسب على أكثر مما عُدّ عند الاستلام.'),
      evidence:[p.no + ': ' + T('ordered ', 'المطلوب ') + l.ordered + ' × ' + nm(i.codes[l.code].pack), T('received ', 'المستلم ') + l.received, T('invoiced ', 'المفوتر ') + l.invoiced + ' × ' + money(l.packPrice)],
      next:[T('Do not pay the full invoice yet.', 'لا تدفع الفاتورة كاملة الآن.'), T('Ask the supplier for a credit note of ', 'اطلب من المورد إشعارًا دائنًا بقيمة ') + money(extra) + '.']}); }));
  check(T('Deliveries vs invoices', 'التوريدات مقابل الفواتير'), nInv);

  /* 6. Extra ingredients used beyond the recipe. */
  const devs = (d.devs || []).filter(x => x.status !== 'ok'), dBy = {};
  devs.forEach(x => (dBy[x.user] = dBy[x.user] || []).push(x));
  Object.keys(dBy).forEach(u => { const list = dBy[u], val = list.reduce((a, x) => a + x.val, 0), no = list.some(x => x.status === 'no');
    out.push({id:'dev-' + u + '-' + list.map(x => x.id).join('.'), level:no ? 'red' : 'yellow', ts:list[0].ts, title:list.length + T(' recipe deviation(s) not yet accepted', ' انحراف عن الوصفة لم يُقبل بعد'), who:[userName(u)], when:list.map(x => x.time).join(', '), impact:val,
      why:no ? T('The manager did not accept the reason given for using extra ingredients.', 'المدير لم يقبل سبب استخدام مكونات إضافية.') : T('Extra ingredients were used beyond the approved recipe and are waiting for the manager.', 'استُخدمت مكونات أكثر من الوصفة المعتمدة وتنتظر المدير.'),
      evidence:list.map(x => x.time + ' · ' + qf(x.qty, ing(x.ing).unit) + ' ' + nm(ing(x.ing).name) + (x.ref ? ' · ' + x.ref : '') + ' · ' + nm(DEV_REASONS[x.reason]) + ' · ' + nm(DEV_STATUS[x.status])),
      next:[T('Approve or reject each one on the Kitchen & bar screen.', 'اقبل أو ارفض كل واحد من شاشة المطبخ والبار.'), T('If "remade" keeps coming back, more training may help.', 'إذا تكرر "إعادة التحضير"، قد يفيد مزيد من التدريب.')]}); });
  check(T('Use beyond the recipe', 'الاستخدام أكثر من الوصفة'), Object.keys(dBy).length);

  /* 7. Waste far above the usual day. */
  const avgW = d.history.reduce((a, x) => a + x.waste, 0) / Math.max(1, d.history.length), wToday = d.waste.reduce((a, w) => a + w.val, 0);
  const highW = wToday > avgW * 1.5;
  if (highW) out.push({id:'waste-' + isoDay(now), level:wToday > avgW * 2.5 ? 'red' : 'yellow', ts:now, title:T('Waste is high today: ', 'الهالك مرتفع اليوم: ') + money(wToday), who:[T('Staff who recorded the waste', 'العاملون الذين سجلوا الهالك')], when:T('Today', 'اليوم'), impact:wToday - avgW,
    why:T('Today\'s waste is well above the usual day (', 'هالك اليوم أعلى بكثير من اليوم المعتاد (') + money(avgW) + ').', evidence:d.waste.map(w => w.time + ' · ' + qf(w.qty, ing(w.id).unit) + ' ' + nm(ing(w.id).name) + ' · ' + nm(REASONS[w.reason])),
    next:[T('Check expiry dates and storage temperatures.', 'راجع تواريخ الصلاحية ودرجات حرارة التخزين.')]});
  check(T('Waste compared with usual', 'الهالك مقارنة بالمعتاد'), highW ? 1 : 0);

  /* 8. Refunds per person. */
  const rf = {}; today.filter(o => o.refund).forEach(o => (rf[o.refund.user] = rf[o.refund.user] || []).push(o));
  let nRf = 0; Object.keys(rf).forEach(u => { const list = rf[u]; if (list.length < 2) return; nRf++;
    out.push({id:'refund-' + u + '-' + isoDay(now), level:'yellow', ts:list[0].refund.ts, title:list.length + T(' refunds by one person today', ' مرتجعات من شخص واحد اليوم'), who:[userName(u)], when:T('Today', 'اليوم'), impact:list.reduce((a, o) => a + o.revenue, 0),
      why:T('Several refunds by the same person in one day is worth a look.', 'عدة مرتجعات من نفس الشخص في يوم واحد تستحق المراجعة.'), evidence:list.map(o => o.no + ' · ' + money(o.revenue) + ' · ' + nm(RFREASONS[o.refund.reason]) + ' · ' + T('approved by ', 'وافق ') + userName(o.refund.by)),
      next:[T('Ask the customers\' reasons, if they are regulars.', 'اسأل العملاء عن السبب إن كانوا معتادين.')]}); });
  check(T('Refunds', 'المرتجعات'), nRf);

  out.forEach(c => { c.review = (d.reviews || {})[c.id] || null; });
  out.sort((a, b) => !!a.review - !!b.review || (a.level === 'red' ? 0 : 1) - (b.level === 'red' ? 0 : 1) || b.impact - a.impact);
  return {cases:out, checks, open:out.filter(c => !c.review), red:out.filter(c => !c.review && c.level === 'red').length};
}

/* A fair view per person: totals side by side, to be read over weeks, not one day. */
function riskPeople(d) {
  const t0 = dayStart(Date.now());
  return ['Cashier', 'Manager', 'Barista', 'Chef'].map(r => ({name:userName(r),
    short:(d.shifts || []).filter(x => x.user === r && x.diff < 0).reduce((a, x) => a - x.diff, 0),
    given:d.orders.filter(o => o.ts >= t0 && o.user === r && o.mdisc).reduce((a, o) => a + o.mdisc.amount, 0),
    approved:d.orders.filter(o => o.ts >= t0 && o.mdisc && o.mdisc.by === r).length + d.orders.filter(o => o.refund && o.refund.by === r).length,
    refunds:d.orders.filter(o => o.refund && o.refund.user === r).length,
    pins:d.audit.filter(a => a.act === 'pinFail' && a.user === r && a.ts >= t0).length,
    dev:(d.devs || []).filter(x => x.user === r).reduce((a, x) => a + x.val, 0)}));
}

/* ------------------------------------------------------------------ actions */
Object.assign(Actions, {
  addDev(d, S, user) { const q = parseFloat(S.dvQty), id = S.dvIng; if (!['Owner', 'Manager', 'Barista', 'Chef'].includes(user) || !(q > 0) || !ing(id) || !DEV_REASONS[S.dvReason]) return null;
    const t = nowTime(), dv = addDevRecord(d, user, id, q, S.dvReason, S.dvRef, t.ts, t.time); if (['Owner', 'Manager'].includes(user)) Object.assign(dv, {status:'ok', by:user});
    log(d, user, 'dev', {id, q, r:S.dvReason, ref:S.dvRef || ''});
    return T('Recorded: ', 'تم التسجيل: ') + qf(q, ing(id).unit) + ' ' + nm(ing(id).name) + T(' more than the recipe. Stock was reduced', ' أكثر من الوصفة. خُفض المخزون') + (dv.status === 'pending' ? T(' and the manager will be asked to approve it.', ' وسيُطلب من المدير الموافقة.') : '.'); },
  decideDev(d, S, user, id, ok) { const dv = (d.devs || []).find(x => x.id === id); if (!dv || dv.status !== 'pending' || !['Owner', 'Manager'].includes(user)) return null;
    dv.status = ok ? 'ok' : 'no'; dv.by = user; log(d, user, ok ? 'devOk' : 'devNo', {id});
    return ok ? T('Accepted. The extra use stays recorded as a cost.', 'تم القبول. يبقى الاستخدام الزائد مسجلًا كتكلفة.') : T('Not accepted. It now shows as a case for the owner.', 'لم يُقبل. يظهر الآن كحالة للمالك.'); },
  reviewCase(d, S, user, id, outcome) { if (user !== 'Owner') return null; const c = riskCases(d).cases.find(x => x.id === id); if (!c) return null;
    d.reviews = d.reviews || {}; d.reviews[id] = {by:user, ts:Date.now(), note:(S.rvNote || '').trim(), outcome}; log(d, user, 'review', {title:c.title, outcome});
    return outcome === 'ok' ? T('Marked as explained. It stays in the history.', 'تم وضعها كمفسَّرة. تبقى في السجل.') : T('Marked as a confirmed problem. It stays in the history for follow-up.', 'تم وضعها كمشكلة مؤكدة. تبقى في السجل للمتابعة.'); },
  setLimit(d, S, user) { const v = parseFloat(S.limFree); if (user !== 'Owner' || !(v >= 0)) return null; d.limits = d.limits || {}; d.limits.free = v; log(d, user, 'limit', {v});
    return T('Free items are now limited to ', 'الأصناف المجانية محدودة الآن بـ ') + money(v) + T(' a day. Above that only the owner can approve.', ' يوميًا. فوق ذلك يوافق المالك فقط.'); }
});

if (typeof module !== 'undefined') module.exports = {riskCases, riskPeople, freeLeft};
