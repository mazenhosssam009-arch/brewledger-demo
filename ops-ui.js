/* BrewLedger demo – screens for stock, purchasing and staff (loaded after books-ui.js).
   SCREEN_EXTRA adds a section at the end of an existing screen without changing it. */
'use strict';

const SCREEN_EXTRA = {};
const addExtra = (k, f) => { const prev = SCREEN_EXTRA[k]; SCREEN_EXTRA[k] = v => (prev ? prev(v) : '') + f(v); };
const Lx = (en, ar) => esc(T(en, ar));
const boss = () => S.role === 'Owner' || S.role === 'Manager';

/* My attendance: one tap to clock in and out (cashier, bar, kitchen, manager, accountant). */
function clockCard() { const me = attToday(S.d).find(x => x.id === S.role); if (!me) return '';
  const st = me.a ? (me.a.out ? Lx('Finished today', 'انتهى اليوم') : Lx('Clocked in at ', 'حضرت الساعة ') + esc(new Date(me.a.in).toTimeString().slice(0, 5))) : Lx('Not clocked in yet', 'لم تسجّل الحضور بعد');
  return `<section class="card" style="display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center"><span style="display:flex;gap:8px;align-items:center">${icon('clock', 18)} <b>${Lx('My shift', 'ورديتي')}</b></span>
    <span class="tiny">${me.sched ? Lx('Scheduled ', 'المقرر ') + pad(me.sched[0]) + ':00–' + pad(me.sched[1]) + ':00' : ''} · ${st}${me.lateMin > 5 ? ' · <span class="tone-bad">' + me.lateMin + Lx(' min late', ' دقيقة تأخير') + '</span>' : ''}</span>
    <span style="margin-inline-start:auto">${!me.a ? `<button class="btn btn-sm btn-primary" data-act="clockIn">${Lx('Clock in', 'تسجيل الحضور')}</button>` : !me.a.out ? `<button class="btn btn-sm btn-outline" data-act="clockOut">${Lx('Clock out', 'تسجيل الانصراف')}</button>` : ''}</span></section>`; }
['pos', 'bar', 'staff'].forEach(k => addExtra(k, clockCard));

/* ------------------------------------------------------------------ Inventory: expiry, sold out, slow-moving, requests */
addExtra('inv', v => { const d = S.d, ex = expiry(d), slow = slowMoving(d), cost = seesCost(S.role), fin = d.finished || {}, reqs = d.reqs || [];
  const canWaste = perm(d, S.role, 'waste') !== 'no';
  const exRows = ex.map(x => { const i = ing(x.id); return `<tr><td class="lead"><span class="cell-main">${esc(nm(i.name))}</span><div class="cell-sub">${esc(x.lot)} · ${Lx('expires', 'ينتهي')} ${esc(fmtDate(x.exp, {weekday:'short', day:'numeric', month:'short'}))}</div></td>
    <td class="num">${esc(qf(x.left, i.unit))}${cost ? `<div class="cell-sub">${esc(money(x.left * d.cost[x.id]))}</div>` : ''}</td>
    <td style="text-align:end">${x.state === 'expired' ? `<span class="status out">${Lx('Expired', 'منتهي')}</span>${canWaste ? ` <button class="btn btn-sm btn-outline" data-act="wasteLot" data-arg="${x.id}">${Lx('Throw away', 'تخلّص منه')}</button>` : ''}`
      : `<span class="status low">${x.days <= 0 ? Lx('Use today', 'استخدمه اليوم') : Lx('Use by tomorrow', 'استخدمه قبل الغد')}</span>`}</td></tr>`; }).join('');
  const reqIng = ING.filter(i => i.daily >= 0.01);
  return `
  <div class="row">
    <section class="card flush" style="flex:1 1 360px"><div class="card-h"><h2>${icon('clock', 18)} ${Lx('Expiring soon', 'قارب على الانتهاء')}</h2><span class="tiny">${Lx('Oldest batch is used first', 'الأقدم يُستخدم أولًا')}</span></div>
      ${ex.length ? `<div class="table-wrap"><table class="t rt"><tbody>${exRows}</tbody></table></div>` : `<div class="empty">${Lx('Nothing expires in the next two days.', 'لا شيء ينتهي خلال يومين.')}</div>`}</section>
    <section class="card stack" style="flex:1 1 360px"><h2 style="font-size:16px;display:flex;gap:8px;align-items:center">${icon('warn', 18)} ${Lx('Ran out of something?', 'نفد شيء؟')}</h2>
      <p class="tiny" style="margin:0">${Lx('Tap an ingredient that is finished. Every dish or drink that needs it disappears from the till and the QR menu until the next delivery.', 'اضغط على المكوّن الذي نفد. كل طبق أو مشروب يحتاجه يختفي من الكاشير وقائمة QR حتى التوريد القادم.')}</p>
      <div class="chips">${ING.filter(i => i.daily >= 0.01).map(i => `<button class="chip" data-act="setFinished" data-arg="${i.id}" aria-pressed="${!!fin[i.id]}">${fin[i.id] ? '⛔ ' : ''}${esc(nm(i.name))}</button>`).join('')}</div>
      ${Object.keys(fin).length ? `<p class="tiny tone-bad" style="margin:0">${Lx('Hidden now: ', 'مخفي الآن: ')}${esc(PRODUCTS.filter(p => soldOut(d, p.id)).map(pname).join(', '))}</p>` : ''}</section></div>
  <div class="row">
    <section class="card stack" style="flex:1 1 360px"><h2 style="font-size:16px;display:flex;gap:8px;align-items:center">${icon('cart', 18)} ${Lx('Ask for stock', 'اطلب مخزونًا')}</h2>
      ${['Accountant', 'Auditor'].includes(S.role) ? `<p class="tiny" style="margin:0">${Lx('The kitchen, bar and manager send requests here.', 'المطبخ والبار والمدير يرسلون الطلبات من هنا.')}</p>` : `
      <div class="row" style="gap:10px;align-items:flex-end"><label class="field" style="flex:1 1 160px">${Lx('Item', 'الصنف')}<select class="select" data-bind="rqIng">${reqIng.map(i => `<option value="${i.id}" ${S.rqIng === i.id ? 'selected' : ''}>${esc(nm(i.name))}</option>`).join('')}</select></label>
        <label class="field" style="flex:0 1 120px">${Lx('Amount', 'الكمية')} (${esc(unitLabel(S.rqIng))})<input class="input" type="number" min="0" inputmode="decimal" data-bind="rqQty" value="${esc(S.rqQty)}"></label></div>
      <label class="field">${Lx('Why (optional)', 'السبب (اختياري)')}<input class="input" data-bind="rqNote" value="${esc(S.rqNote)}"></label>
      <div><button class="btn btn-outline" data-act="addReq">${Lx('Send request', 'أرسل الطلب')}</button></div>`}
      ${reqs.length ? `<div class="table-wrap"><table class="t rt"><tbody>${reqs.map(r => `<tr><td class="lead"><span class="cell-main">${esc(qf(r.qty, ing(r.ing).unit) + ' ' + nm(ing(r.ing).name))}</span><div class="cell-sub">${esc(userName(r.user))} · ${esc(fmtDate(r.ts))}${r.note ? ' · ' + esc(typeof r.note === 'string' ? r.note : nm(r.note)) : ''}</div></td>
        <td style="text-align:end">${r.status === 'open' && boss() ? `<span style="display:inline-flex;gap:6px"><button class="btn btn-sm btn-primary" data-act="decideReq" data-arg="${r.id}|1">${Lx('Approve', 'موافقة')}</button><button class="btn btn-sm btn-outline" data-act="decideReq" data-arg="${r.id}|0">${Lx('Decline', 'رفض')}</button></span>`
          : `<span class="status ${r.status === 'ordered' ? 'ok' : r.status === 'no' ? 'muted' : 'low'}">${r.status === 'ordered' ? Lx('Added to order', 'أُضيف للطلب') : r.status === 'no' ? Lx('Declined', 'مرفوض') : Lx('Waiting', 'بالانتظار')}</span>`}</td></tr>`).join('')}</tbody></table></div>` : ''}</section>
    ${cost ? `<section class="card flush" style="flex:1 1 360px"><div class="card-h"><h2>${icon('inv', 18)} ${Lx('Slow-moving stock', 'مخزون بطيء الحركة')}</h2><span class="tiny">${Lx('Money sitting on the shelf', 'أموال مركونة على الرف')}</span></div>
      ${slow.length ? `<div class="table-wrap"><table class="t rt"><tbody>${slow.map(x => `<tr><td class="lead"><span class="cell-main">${esc(nm(ing(x.id).name))}</span><div class="cell-sub">${x.days == null ? Lx('Not used by any recipe now', 'لا تستخدمه أي وصفة حاليًا') : Lx('Enough for ', 'يكفي ') + Math.round(x.days) + Lx(' days', ' يومًا')}</div></td><td class="num">${esc(qf(x.qty, ing(x.id).unit))}<div class="cell-sub">${esc(money(x.val))}</div></td></tr>`).join('')}</tbody></table></div>
        <p class="tiny" style="margin:0;padding:var(--pad)">${Lx('Idea: use it in a special of the week, or stop reordering it.', 'فكرة: استخدمه في عرض الأسبوع، أو أوقف إعادة طلبه.')}</p>` : `<div class="empty">${Lx('Nothing is sitting unused.', 'لا يوجد مخزون راكد.')}</div>`}</section>` : ''}</div>`; });

/* ------------------------------------------------------------------ Purchasing: deliveries that differ, supplier performance */
addExtra('pur', v => { const d = S.d, open = !d.poReceived && perm(d, S.role, 'receive') !== 'no', perf = supplierPerf(d);
  const pct0 = x => x == null ? '—' : Math.round(x * 100) + '%';
  return `
  ${open ? `<section class="card stack"><h2 style="font-size:16px;display:flex;gap:8px;align-items:center">${icon('pur', 18)} ${Lx('Delivery did not match the order?', 'التوريد لا يطابق الطلب؟')}</h2>
    <p class="tiny" style="margin:0">${Lx('Count what actually arrived. Only that goes into stock, and the system shows how much the invoice overcharges.', 'عدّ ما وصل فعلًا. يدخل المخزون فقط، ويوضح النظام كم تزيد الفاتورة.')}</p>
    <div class="row" style="gap:10px;align-items:flex-end">${PO.map(l => { const i = ing(l.ing); return `<label class="field" style="flex:0 1 170px">${esc(nm(i.name))} · ${Lx('ordered', 'المطلوب')} ${l.packs}<input class="input" type="number" min="0" max="${l.packs}" inputmode="numeric" data-bind="rcv.${l.ing}" value="${esc((S.rcv || {})[l.ing] ?? '')}" placeholder="${l.packs}"></label>`; }).join('')}
      <button class="btn btn-outline" data-act="receivePartial">${Lx('Receive what arrived', 'استلم ما وصل')}</button></div></section>` : ''}
  <section class="card flush"><div class="card-h"><h2>${icon('pur', 18)} ${Lx('How suppliers perform', 'أداء الموردين')}</h2><span class="tiny">${Lx('Last 60 days of deliveries', 'توريدات آخر 60 يومًا')}</span></div>
    <div class="table-wrap"><table class="t rt"><thead><tr><th>${Lx('Supplier', 'المورد')}</th><th class="num">${Lx('Deliveries', 'التوريدات')}</th><th class="num">${Lx('On time', 'في الموعد')}</th><th class="num">${Lx('Complete', 'كاملة')}</th><th class="num">${Lx('Price change', 'تغيّر السعر')}</th><th class="num">${Lx('Score', 'التقييم')}</th></tr></thead>
    <tbody>${perf.map(p => `<tr><td class="lead cell-main">${esc(p.name)}</td><td class="num" data-label="${Lx('Deliveries', 'التوريدات')}">${p.n}</td><td class="num ${p.onTime != null && p.onTime < 0.8 ? 'tone-bad' : ''}" data-label="${Lx('On time', 'في الموعد')}">${pct0(p.onTime)}</td>
      <td class="num ${p.full != null && p.full < 0.8 ? 'tone-bad' : ''}" data-label="${Lx('Complete', 'كاملة')}">${pct0(p.full)}</td><td class="num ${p.change > 0.05 ? 'tone-bad' : ''}" data-label="${Lx('Price change', 'تغيّر السعر')}">${(p.change >= 0 ? '+' : '') + (p.change * 100).toFixed(1)}%</td>
      <td class="num" data-label="${Lx('Score', 'التقييم')}">${p.score == null ? '—' : '★'.repeat(p.score) + '<span class="muted">' + '★'.repeat(5 - p.score) + '</span>'}</td></tr>`).join('')}</tbody></table></div></section>`; });

/* ------------------------------------------------------------------ Staff: attendance, payroll, fair performance */
addExtra('staff', v => { const d = S.d, owner = S.role === 'Owner', pay = owner || S.role === 'Accountant', att = attToday(d), pr = payroll(d), perf = perfToday(d);
  const stL = {in:[Lx('At work', 'في العمل'), 'ok'], done:[Lx('Finished', 'انتهى'), 'muted'], due:[Lx('Starts soon', 'يبدأ قريبًا'), 'muted'], missing:[Lx('Not in yet', 'لم يحضر بعد'), 'low'], absent:[Lx('Absent', 'غائب'), 'out'], off:[Lx('Day off', 'إجازة'), 'muted']};
  return `
  <section class="card flush"><div class="card-h"><h2>${icon('clock', 18)} ${Lx('Attendance today', 'الحضور اليوم')}</h2><span class="tiny">${Lx('Workers clock in from their own screen', 'يسجّل العاملون الحضور من شاشتهم')}</span></div>
    <div class="table-wrap"><table class="t rt"><thead><tr><th>${Lx('Worker', 'العامل')}</th><th>${Lx('Schedule', 'المواعيد')}</th><th>${Lx('Clocked in', 'الحضور')}</th><th class="num">${Lx('Late', 'التأخير')}</th><th class="num">${Lx('Hours', 'الساعات')}</th><th>${Lx('Now', 'الآن')}</th></tr></thead>
    <tbody>${att.map(x => `<tr><td class="lead cell-main">${esc(x.name)}</td><td data-label="${Lx('Schedule', 'المواعيد')}">${x.sched ? pad(x.sched[0]) + ':00–' + pad(x.sched[1]) + ':00' : '—'}</td>
      <td data-label="${Lx('Clocked in', 'الحضور')}">${x.a ? esc(new Date(x.a.in).toTimeString().slice(0, 5)) + (x.a.out ? '–' + esc(new Date(x.a.out).toTimeString().slice(0, 5)) : '') : '—'}</td>
      <td class="num ${x.lateMin > 10 ? 'tone-bad' : ''}" data-label="${Lx('Late', 'التأخير')}">${x.lateMin ? x.lateMin + Lx(' min', ' د') : '—'}</td><td class="num" data-label="${Lx('Hours', 'الساعات')}">${x.hours ? x.hours.toFixed(1) : '—'}</td>
      <td data-label="${Lx('Now', 'الآن')}"><span class="status ${stL[x.state][1]}">${stL[x.state][0]}</span></td></tr>`).join('')}</tbody></table></div></section>
  <section class="card flush"><div class="card-h"><h2>${icon('trend', 18)} ${Lx('Fair performance today', 'الأداء العادل اليوم')}</h2><span class="tiny">${Lx('Per hour worked, so a short shift is not compared with a long one', 'لكل ساعة عمل، حتى لا تُقارن وردية قصيرة بطويلة')}</span></div>
    <div class="table-wrap"><table class="t rt"><thead><tr><th>${Lx('Worker', 'العامل')}</th><th class="num">${Lx('Hours', 'الساعات')}</th><th>${Lx('Work done', 'العمل المنجز')}</th><th class="num">${Lx('Per hour', 'لكل ساعة')}</th><th class="num">${Lx('Remakes', 'إعادات')}</th></tr></thead>
    <tbody>${perf.map(p => `<tr><td class="lead cell-main">${esc(p.name)}</td><td class="num" data-label="${Lx('Hours', 'الساعات')}">${p.hours.toFixed(1)}</td><td data-label="${Lx('Work done', 'العمل المنجز')}">${p.work ? p.work.n + ' ' + esc(p.work.what) : Lx('Supervising', 'إشراف')}</td>
      <td class="num" data-label="${Lx('Per hour', 'لكل ساعة')}">${p.perHour != null ? p.perHour.toFixed(1) + (p.salesPerHour != null ? `<div class="cell-sub">${esc(money(p.salesPerHour))}${Lx('/h', '/س')}</div>` : '') : '—'}</td><td class="num" data-label="${Lx('Remakes', 'إعادات')}">${p.remakes}</td></tr>`).join('')}</tbody></table></div>
    <p class="tiny" style="margin:0;padding:var(--pad)">${Lx('Numbers are a starting point for a conversation, not a verdict. Busy hours, the kind of orders and helping others are not visible here.', 'الأرقام بداية حوار لا حكم. ساعات الذروة ونوع الطلبات ومساعدة الآخرين لا تظهر هنا.')}</p></section>
  ${pay ? `<section class="card flush"><div class="card-h"><h2>${icon('coin', 18)} ${Lx('Payroll this month', 'مرتبات هذا الشهر')}</h2><span class="tiny">${Lx('Overtime ×1.5 · first hour of lateness a month is free · tips shared equally', 'الإضافي ×1.5 · أول ساعة تأخير في الشهر مسموحة · الإكراميات تُقسم بالتساوي')}</span></div>
    <div class="table-wrap"><table class="t rt"><thead><tr><th>${Lx('Worker', 'العامل')}</th><th class="num">${Lx('Salary', 'المرتب')}</th><th class="num">${Lx('Overtime', 'الإضافي')}</th><th class="num">${Lx('Absence', 'الغياب')}</th><th class="num">${Lx('Lateness', 'التأخير')}</th><th class="num">${Lx('Bonus / deduction', 'مكافأة / خصم')}</th><th class="num">${Lx('Tips share', 'نصيب الإكراميات')}</th><th class="num">${Lx('To pay', 'الصافي')}</th></tr></thead>
    <tbody>${pr.map(p => `<tr><td class="lead"><span class="cell-main">${esc(p.name)}</span><div class="cell-sub">${p.m.days} ${Lx('days', 'يوم')} · ${p.m.ot}${Lx('h overtime', 'س إضافي')} · ${p.m.late} ${Lx('min late', 'د تأخير')}${p.adj.length ? ' · ' + esc(p.adj.map(a => typeof a.note === 'string' ? a.note : nm(a.note)).filter(Boolean).join('; ')) : ''}</div></td>
      <td class="num" data-label="${Lx('Salary', 'المرتب')}">${esc(money(p.base))}</td><td class="num" data-label="${Lx('Overtime', 'الإضافي')}">${p.ot ? '+' + esc(money(p.ot)) : '—'}</td><td class="num ${p.absent ? 'tone-bad' : ''}" data-label="${Lx('Absence', 'الغياب')}">${p.absent ? '−' + esc(money(p.absent)) : '—'}</td>
      <td class="num ${p.late ? 'tone-bad' : ''}" data-label="${Lx('Lateness', 'التأخير')}">${p.late ? '−' + esc(money(p.late)) : '—'}</td><td class="num" data-label="${Lx('Bonus', 'مكافأة')}">${p.bonus ? (p.bonus > 0 ? '+' : '−') + esc(money(Math.abs(p.bonus))) : '—'}</td>
      <td class="num" data-label="${Lx('Tips', 'إكراميات')}">+${esc(money(p.tips))}</td><td class="num" data-label="${Lx('To pay', 'الصافي')}"><b>${esc(money(p.net))}</b></td></tr>`).join('')}</tbody></table></div>
    ${owner ? `<div class="row" style="gap:10px;align-items:flex-end;padding:var(--pad)"><label class="field" style="flex:1 1 160px">${Lx('Worker', 'العامل')}<select class="select" data-bind="paWho">${ON_PAYROLL(d).map(w => `<option value="${w.id}" ${S.paWho === w.id ? 'selected' : ''}>${esc(staffName(w))}</option>`).join('')}</select></label>
      <div class="field" style="flex:0 0 auto">${Lx('Type', 'النوع')}<div class="seg"><button data-act="paKind" data-arg="bonus" aria-pressed="${S.paKind !== 'ded'}">${Lx('Bonus', 'مكافأة')}</button><button data-act="paKind" data-arg="ded" aria-pressed="${S.paKind === 'ded'}">${Lx('Deduction', 'خصم')}</button></div></div>
      <label class="field" style="flex:0 1 110px">${Lx('Amount', 'المبلغ')}<input class="input" type="number" min="0" inputmode="decimal" data-bind="paAmt" value="${esc(S.paAmt)}"></label>
      <label class="field" style="flex:1 1 200px">${Lx('Reason', 'السبب')}<input class="input" data-bind="paNote" value="${esc(S.paNote)}"></label><button class="btn btn-outline" data-act="addPayAdj">${Lx('Add', 'أضف')}</button></div>` : ''}</section>` : ''}`; });
