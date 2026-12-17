/* BrewLedger demo – Accounting, Audit and Staff screens (loaded before app.js; uses its helpers at render time). */
'use strict';

/* Accounting: the accountant's daily closing, supplier balances, payroll, VAT and the journal. */
function accounting(v) {
  const L = (en, ar) => esc(T(en, ar)), b = computeBooks(S), day = b.day;
  const ledger = rows => rows.map(r => `<div class="ledger-row"><div>${esc(r.label)}<div class="how">${esc(r.pro)}</div></div><div class="v ${r.tone ? 'tone-' + r.tone : ''}">${esc(money(r.value))}</div></div>`).join('');
  const closeBox = day.closed ? `<span class="status ok">${L('Closed by', 'أقفلها')} ${esc(day.closed.by)} · ${esc(day.closed.time)}</span>`
    : day.shiftOpen ? `<span class="status low">${L('Close the till shift first:', 'أغلق وردية الدرج أولًا:')} ${esc(day.shiftOpen)}</span>`
    : b.canClose ? `<button class="btn btn-sm btn-primary" data-act="closeDay">${icon('lock', 15)} ${L('Close the books for today', 'إقفال حسابات اليوم')}</button>` : '';
  const ag = b.aging, pr = b.payroll, vat = b.vat;
  return `
  <div class="row">
    <section class="card" style="flex:1 1 420px"><div class="card-h"><h2>${icon('wallet', 18)} ${L('Daily closing · today', 'الإقفال اليومي · اليوم')}</h2>${closeBox}</div>${ledger(day.rows)}
      <p class="tiny" style="margin:10px 0 0">${L('Each line says where the money is: in the drawer, with the bank, with a wallet company or a delivery app, or owed to the staff.', 'كل سطر يوضح أين المال: في الدرج، أو لدى البنك، أو شركة المحفظة، أو تطبيق التوصيل، أو مستحق للعاملين.')}</p></section>
    <section class="card stack" style="flex:1 1 320px"><div class="card-h" style="margin:0"><h2>${icon('percent', 18)} ${L('VAT', 'ضريبة القيمة المضافة')} · ${esc(vat.month)}</h2><span class="status low">${L('Estimate', 'تقديري')}</span></div>
      <div class="ledger-row"><div>${L('VAT inside your sales', 'الضريبة داخل مبيعاتك')}<div class="how">${esc(money(vat.sales))} × 14 / 114</div></div><div class="v">${esc(money(vat.out))}</div></div>
      <div class="ledger-row"><div>${L('VAT you paid on purchases', 'الضريبة التي دفعتها على المشتريات')}<div class="how">${esc(money(vat.buy))} × 14 / 114 · ${L('can be deducted', 'تُخصم')}</div></div><div class="v">${esc(money(-vat.in))}</div></div>
      <div class="ledger-row strong"><div>${L('Expected to pay the Tax Authority', 'المتوقع سداده لمصلحة الضرائب')}<div class="how">${L('Your accountant files the real return', 'المحاسب يقدّم الإقرار الفعلي')}</div></div><div class="v">${esc(money(vat.due))}</div></div>
      <p class="tiny" style="margin:0">${L('Menu prices include VAT, so part of every sale belongs to the Tax Authority, not to the cafe.', 'أسعار القائمة شاملة الضريبة، فجزء من كل بيع يخص مصلحة الضرائب وليس الكافيه.')}</p></section>
  </div>
  <section class="card flush"><div class="card-h"><h2>${icon('receipt', 18)} ${L('What you owe suppliers', 'المستحق للموردين')}</h2><span class="tiny">${L('Total unpaid', 'إجمالي غير المدفوع')} <b>${esc(money(ag.owed))}</b></span></div>
    <div class="stat-grid" style="padding:0 var(--pad) var(--pad)">${ag.buckets.map(x => `<div class="stat ${x.k === 'old' && x.n ? 'hl' : ''}"><span>${esc(x.label)} · ${x.n}</span><b class="${x.k !== 'ok' && x.n ? 'tone-bad' : ''}">${esc(money(x.total))}</b></div>`).join('')}</div>
    <div class="table-wrap"><table class="t rt"><thead><tr><th>${L('Invoice', 'الفاتورة')}</th><th>${L('Supplier', 'المورد')}</th><th>${L('Due', 'الاستحقاق')}</th><th class="num">${L('Amount', 'المبلغ')}</th><th>${L('Status', 'الحالة')}</th></tr></thead>
    <tbody>${ag.list.map(x => `<tr><td class="lead cell-main">${esc(x.no)}</td><td data-label="${L('Supplier', 'المورد')}">${esc(x.supplier)}</td><td data-label="${L('Due', 'الاستحقاق')}">${esc(x.due)}</td><td class="num" data-label="${L('Amount', 'المبلغ')}">${esc(x.total)}</td>
      <td data-label="${L('Status', 'الحالة')}"><span class="status ${x.late > 30 ? 'out' : x.late >= 0 ? 'low' : 'ok'}">${x.late >= 0 ? esc(x.late + T(' days late', ' يوم تأخير')) : esc(-x.late + T(' days left', ' يوم متبقٍ'))}</span></td></tr>`).join('')}</tbody></table></div>
    <p class="tiny" style="margin:0;padding:0 var(--pad) var(--pad)">${L('Pay invoices from Purchasing. Late invoices can cost you a supplier\'s trust or a better price.', 'ادفع الفواتير من شاشة المشتريات. التأخير قد يفقدك ثقة المورد أو سعرًا أفضل.')}</p></section>
  <section class="card flush"><div class="card-h"><h2>${icon('user', 18)} ${L('Payroll summary · monthly', 'ملخص المرتبات · شهريًا')}</h2><span class="tiny">${L('Salaries total', 'إجمالي المرتبات')} <b>${esc(money(pr.total))}</b> = ${L('the Salaries expense used in profit', 'مصروف المرتبات المستخدم في الربح')}</span></div>
    <div class="table-wrap"><table class="t rt"><thead><tr><th>${L('Name', 'الاسم')}</th><th>${L('Job', 'الوظيفة')}</th><th class="num">${L('Salary', 'الراتب')}</th><th class="num">${L('Tips share this month', 'نصيب الإكراميات هذا الشهر')}</th></tr></thead>
    <tbody>${pr.rows.map(r => `<tr><td class="lead cell-main">${esc(r.name)}</td><td data-label="${L('Job', 'الوظيفة')}">${esc(r.role)}</td><td class="num" data-label="${L('Salary', 'الراتب')}">${esc(money(r.salary))}</td><td class="num" data-label="${L('Tips', 'الإكراميات')}">${esc(money(r.tips))}</td></tr>`).join('')}</tbody></table></div>
    <p class="tiny" style="margin:0;padding:0 var(--pad) var(--pad)">${L('Tips are shared equally in this demo; attendance, overtime, bonuses and deductions come with the HR part.', 'الإكراميات تُقسم بالتساوي في هذا العرض؛ الحضور والإضافي والمكافآت والخصومات تأتي مع جزء شؤون العاملين.')}</p></section>
  <section class="card flush"><div class="card-h"><h2>${icon('file', 18)} ${L('Journal · today', 'دفتر اليومية · اليوم')}</h2>
      <button class="btn btn-sm btn-outline" data-act="exportJournal">${icon('file', 16)} ${L('Export for the accountant (CSV)', 'تصدير للمحاسب (CSV)')}</button></div>
    <p class="tiny" style="margin:0;padding:0 var(--pad)">${L('The system writes the double entries by itself from every sale, refund, waste record, delivery and payment. Total debits', 'النظام يكتب القيود المزدوجة بنفسه من كل بيع واسترداد وهالك وتوريد ودفع. إجمالي المدين')} <b>${esc(money(b.jTotal))}</b> = ${L('total credits', 'إجمالي الدائن')} <b>${esc(money(b.jTotal))}</b> · ${b.journal.length} ${L('lines', 'سطرًا')}.</p>
    <div class="table-wrap"><table class="t rt"><thead><tr><th>${L('Account', 'الحساب')}</th><th class="num">${L('Debit', 'مدين')}</th><th class="num">${L('Credit', 'دائن')}</th></tr></thead>
    <tbody>${b.trial.map(t => `<tr><td class="lead cell-main">${esc(t.name)}</td><td class="num" data-label="${L('Debit', 'مدين')}">${t.dr ? esc(money(t.dr)) : ''}</td><td class="num" data-label="${L('Credit', 'دائن')}">${t.cr ? esc(money(t.cr)) : ''}</td></tr>`).join('')}</tbody>
    <tfoot><tr><td>${L('Total', 'الإجمالي')}</td><td class="num">${esc(money(b.jTotal))}</td><td class="num">${esc(money(b.jTotal))}</td></tr></tfoot></table></div></section>`;
}

function exportJournal() {
  const b = computeBooks(S), q = s => '"' + String(s).replace(/"/g, '""') + '"';
  const rows = [[T('Date', 'التاريخ'), T('Reference', 'المرجع'), T('Description', 'البيان'), T('Debit account', 'الحساب المدين'), T('Credit account', 'الحساب الدائن'), T('Amount', 'المبلغ')]];
  b.journal.forEach(r => rows.push([isoDay(Date.now()), r.ref, r.memo, nm(ACC[r.dr]), nm(ACC[r.cr]), r.amt.toFixed(2)]));
  const blob = new Blob(['﻿' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'brewledger-journal-' + isoDay(Date.now()) + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* Audit: read-only checks for the auditor (and the owner and manager). */
function audit(v) {
  const L = (en, ar) => esc(T(en, ar)), a = computeAudit(S, S.tamper), c = a.chain;
  const q = (x, u) => x ? (x > 0 ? '+' : '') + qf(x, u) : '—';
  return `
  ${S.role === 'Auditor' ? roleNote(T('Read-only: the auditor can see and export everything but cannot change anything.', 'للقراءة فقط: المراجع يرى ويصدّر كل شيء لكن لا يمكنه تغيير أي شيء.')) : ''}
  <section class="card stack"><div class="card-h" style="margin:0"><h2>${icon('lock', 18)} ${L('Sealed activity log', 'سجل النشاط المختوم')}</h2>
      <button class="btn btn-sm btn-outline" data-act="tamper">${S.tamper ? L('Back to the real log', 'العودة للسجل الحقيقي') : L('Demo: try editing an old entry', 'تجربة: محاولة تعديل قيد قديم')}</button></div>
    ${c.ok ? `<div class="banner">${icon('check', 18)} <span><b>${L('Intact.', 'سليم.')}</b> ${L('All', 'كل')} ${c.n} ${L('entries since', 'قيدًا منذ')} ${esc(c.first)} ${L('match their seals. Nothing was changed or deleted.', 'تطابق أختامها. لم يُعدَّل أو يُحذف شيء.')}</span></div>`
      : `<div class="banner warn">${icon('warn', 18)} <span><b>${L('Changed!', 'تم التعديل!')}</b> ${L('The entry at', 'القيد في')} ${esc(c.badAt.time)} (${esc(c.badAt.who)}: ${esc(c.badAt.what)}) ${L('no longer matches its seal, and neither does anything after it. In this demo the change is only on screen; the real log is untouched.', 'لم يعد يطابق ختمه، ولا ما بعده. في هذا العرض التعديل على الشاشة فقط؛ السجل الحقيقي لم يُمس.')}</span></div>`}
    <p class="tiny" style="margin:0">${L('Each entry carries a fingerprint of itself and of the entry before it, like a chain. Editing or deleting any old entry breaks the chain from that point, so it shows at once.', 'كل قيد يحمل بصمة لنفسه وللقيد السابق مثل السلسلة. تعديل أو حذف أي قيد قديم يكسر السلسلة من تلك النقطة فيظهر فورًا.')}</p></section>
  <section class="card flush"><div class="card-h"><h2>${icon('warn', 18)} ${L('Discounts, free items, refunds and cancellations · today', 'الخصومات والمجاني والمرتجعات والإلغاءات · اليوم')}</h2><span class="tiny">${L('Total', 'الإجمالي')} <b>${esc(money(a.exTotal))}</b></span></div>
    <div class="table-wrap"><table class="t rt"><thead><tr><th>${L('Time', 'الوقت')}</th><th>${L('What', 'ماذا')}</th><th>${L('By', 'بواسطة')}</th><th>${L('Approved by', 'وافق عليه')}</th><th>${L('Reason', 'السبب')}</th><th class="num">${L('Amount', 'المبلغ')}</th></tr></thead>
    <tbody>${a.ex.length ? a.ex.map(x => `<tr><td data-label="${L('Time', 'الوقت')}">${esc(x.time)}</td><td class="lead"><span class="cell-main">${esc(x.kind)}</span> <span class="cell-sub">· ${esc(x.ref)}</span></td><td data-label="${L('By', 'بواسطة')}">${esc(x.who)}</td><td data-label="${L('Approved by', 'وافق عليه')}">${esc(x.ok)}</td><td data-label="${L('Reason', 'السبب')}">${esc(x.why)}</td><td class="num" data-label="${L('Amount', 'المبلغ')}">${x.amt ? esc(money(x.amt)) : '—'}</td></tr>`).join('')
      : `<tr><td colspan="6" class="muted">${L('None today.', 'لا يوجد اليوم.')}</td></tr>`}</tbody></table></div></section>
  <section class="card flush"><div class="card-h"><h2>${icon('wallet', 18)} ${L('Cash by shift', 'النقدية حسب الوردية')}</h2></div><div class="table-wrap"><table class="t rt">
    <thead><tr><th>${L('Shift', 'الوردية')}</th><th>${L('When', 'متى')}</th><th class="num">${L('Should hold', 'المتوقع')}</th><th class="num">${L('Counted', 'المعدود')}</th><th>${L('Result', 'النتيجة')}</th></tr></thead>
    <tbody>${a.shifts.map(x => `<tr><td class="lead"><span class="cell-main">${esc(x.id)}</span> <span class="cell-sub">· ${esc(x.who)}</span></td><td data-label="${L('When', 'متى')}">${esc(x.when)}</td><td class="num" data-label="${L('Should hold', 'المتوقع')}">${esc(x.expected)}</td><td class="num" data-label="${L('Counted', 'المعدود')}">${esc(x.counted)}</td>
      <td data-label="${L('Result', 'النتيجة')}">${x.diff == null ? `<span class="status muted">${L('Open', 'مفتوحة')}</span>` : `<span class="status ${x.diff < 0 ? 'out' : x.diff > 0 ? 'low' : 'ok'}">${x.diff ? esc((x.diff < 0 ? T('Short ', 'عجز ') : T('Over ', 'زيادة ')) + money(Math.abs(x.diff))) : L('Exact', 'مطابق')}</span>`}</td></tr>`).join('')}</tbody></table></div></section>
  <section class="card flush"><div class="card-h"><h2>${icon('pur', 18)} ${L('Ordered, received and invoiced', 'المطلوب والمستلم والمفوتر')}</h2></div><div class="table-wrap"><table class="t rt">
    <thead><tr><th>${L('Order', 'أمر الشراء')}</th><th>${L('Item', 'الصنف')}</th><th class="num">${L('Ordered', 'المطلوب')}</th><th class="num">${L('Received', 'المستلم')}</th><th class="num">${L('Invoiced', 'المفوتر')}</th><th>${L('Check', 'المراجعة')}</th></tr></thead>
    <tbody>${a.po.map(p => p.lines.map(l => `<tr><td class="lead"><span class="cell-main">${esc(p.no)}</span> <span class="cell-sub">· ${esc(p.sup)} · ${esc(p.date)} · ${esc(p.inv)}</span></td><td data-label="${L('Item', 'الصنف')}">${esc(l.name)} (${esc(l.pack)})</td><td class="num" data-label="${L('Ordered', 'المطلوب')}">${l.ordered}</td><td class="num" data-label="${L('Received', 'المستلم')}">${l.received}</td><td class="num" data-label="${L('Invoiced', 'المفوتر')}">${l.invoiced}</td>
      <td data-label="${L('Check', 'المراجعة')}">${l.extra ? `<span class="status out">${L('Charged for', 'فوتر')} ${l.invoiced - l.received} ${L('not received', 'غير مستلم')} · ${esc(money(l.extra))}</span>` : `<span class="status ok">${L('Matches', 'مطابق')}</span>`}</td></tr>`).join('')).join('')}</tbody></table></div></section>
  <section class="card flush"><div class="card-h"><h2>${icon('inv', 18)} ${L('Stock reconciliation', 'مطابقة المخزون')}</h2><span class="tiny">${L('Opening + received − used − waste ± transfers ± counts = stock now', 'الافتتاحي + المستلم − المستخدم − الهالك ± التحويلات ± الجرد = المخزون الآن')}</span></div><div class="table-wrap"><table class="t rt">
    <thead><tr><th>${L('Item', 'الصنف')}</th><th class="num">${L('Opening', 'افتتاحي')}</th><th class="num">${L('Received', 'مستلم')}</th><th class="num">${L('Used in sales', 'مستخدم في البيع')}</th><th class="num">${L('Waste', 'هالك')}</th><th class="num">${L('Transfers', 'تحويلات')}</th><th class="num">${L('Count corrections', 'تسويات الجرد')}</th><th class="num">${L('Stock now', 'المخزون الآن')}</th><th></th></tr></thead>
    <tbody>${a.recon.map(r => `<tr><td class="lead cell-main">${esc(r.name)}</td><td class="num" data-label="${L('Opening', 'افتتاحي')}">${esc(qf(r.open, r.unit))}</td><td class="num" data-label="${L('Received', 'مستلم')}">${esc(q(r.recv, r.unit))}</td><td class="num" data-label="${L('Used', 'مستخدم')}">${esc(q(r.sold, r.unit))}</td><td class="num" data-label="${L('Waste', 'هالك')}">${esc(q(r.waste, r.unit))}</td><td class="num" data-label="${L('Transfers', 'تحويلات')}">${esc(q(r.transfer, r.unit))}</td>
      <td class="num ${r.count < 0 ? 'tone-bad' : ''}" data-label="${L('Counts', 'الجرد')}">${esc(q(r.count, r.unit))}</td><td class="num" data-label="${L('Stock now', 'المخزون الآن')}" style="font-weight:700">${esc(qf(r.stock, r.unit))}</td><td>${r.check ? '<span class="yes">✓</span>' : '<span class="status out">!</span>'}</td></tr>`).join('')}</tbody></table></div></section>
  <div><button class="btn btn-outline" data-act="exportAudit">${icon('file', 16)} ${L('Export the audit pack (CSV)', 'تصدير ملف المراجعة (CSV)')}</button></div>`;
}

function exportAudit() {
  const a = computeAudit(S), q = s => '"' + String(s).replace(/"/g, '""') + '"', rows = [[T('Activity log', 'سجل النشاط')], [T('Time', 'الوقت'), T('Who', 'من'), T('What', 'ماذا'), T('Seal', 'الختم'), T('Previous seal', 'الختم السابق')]];
  S.d.audit.forEach(e => rows.push([new Date(e.ts).toISOString(), userName(e.user), (AUDIT[e.act] || (() => e.act))(e.p), e.h || '', e.ph || '']));
  rows.push([], [T('Exceptions today', 'الاستثناءات اليوم')], [T('Time', 'الوقت'), T('What', 'ماذا'), T('Reference', 'المرجع'), T('By', 'بواسطة'), T('Approved by', 'وافق عليه'), T('Reason', 'السبب'), T('Amount', 'المبلغ')]);
  a.ex.forEach(x => rows.push([x.time, x.kind, x.ref, x.who, x.ok, x.why, x.amt.toFixed(2)]));
  const blob = new Blob(['﻿' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const el = document.createElement('a'); el.href = URL.createObjectURL(blob); el.download = 'brewledger-audit-' + isoDay(Date.now()) + '.csv'; el.click(); setTimeout(() => URL.revokeObjectURL(el.href), 1000);
}

/* Staff: workers (with the owner's add form), what each role can do, and which screens it opens. */
function staffScreen(v) {
  const L = (en, ar) => esc(T(en, ar)), owner = S.role === 'Owner', pay = owner || S.role === 'Accountant', d = S.d;
  const roles = Object.keys(USERS), scr = SCREENS();
  return `
  <section class="card flush"><div class="card-h"><h2>${icon('user', 18)} ${L('Workers', 'العاملون')}</h2>${pay ? `<span class="tiny">${L('Monthly salaries', 'المرتبات الشهرية')} <b>${esc(money(salaryTotal(d)))}</b></span>` : ''}</div>
    <div class="table-wrap"><table class="t rt"><thead><tr><th>${L('Name', 'الاسم')}</th><th>${L('Job', 'الوظيفة')}</th><th>${L('Phone', 'الهاتف')}</th>${pay ? `<th class="num">${L('Salary', 'الراتب')}</th>` : ''}<th>${L('Since', 'منذ')}</th></tr></thead>
    <tbody>${(d.staff || []).map(w => `<tr><td class="lead"><div class="item-cell">${avatar(typeof w.name === 'string' ? w.name : w.name.en, 'var(--grad)')}<span class="cell-main">${esc(staffName(w))}</span></div></td><td data-label="${L('Job', 'الوظيفة')}">${esc(nm(JOB_ROLES[w.role] || { en: w.role }))}</td>
      <td data-label="${L('Phone', 'الهاتف')}" dir="ltr">${esc(w.phone || '—')}</td>${pay ? `<td class="num" data-label="${L('Salary', 'الراتب')}">${esc(money(w.salary))}</td>` : ''}<td data-label="${L('Since', 'منذ')}">${esc(fmtDate(new Date(w.since).getTime(), { month: 'short', year: 'numeric' }))}</td></tr>`).join('')}</tbody></table></div></section>
  ${owner ? `<section class="card stack"><h2 style="font-size:16px;display:flex;gap:8px;align-items:center">${icon('plus', 18)} ${L('Add a worker', 'إضافة عامل')}</h2>
    <div class="row" style="gap:10px;align-items:flex-end"><label class="field" style="flex:2 1 180px">${L('Name', 'الاسم')}<input class="input" data-bind="wName" value="${esc(S.wName)}" placeholder="${L('e.g. Nour Hassan', 'مثال: نور حسن')}"></label>
      <label class="field" style="flex:1 1 150px">${L('Phone', 'الهاتف')}<input class="input" type="tel" dir="ltr" data-bind="wPhone" value="${esc(S.wPhone)}" placeholder="+20 1…"></label>
      <label class="field" style="flex:1 1 120px">${L('Monthly salary (EGP)', 'الراتب الشهري (ج.م)')}<input class="input" type="number" min="0" inputmode="decimal" data-bind="wSalary" value="${esc(S.wSalary)}"></label></div>
    <div class="field">${L('Job', 'الوظيفة')}<div class="chips">${Object.keys(JOB_ROLES).map(k => `<button class="chip" data-act="wRole" data-arg="${k}" aria-pressed="${S.wRole === k}">${esc(nm(JOB_ROLES[k]))}</button>`).join('')}</div></div>
    <div><button class="btn btn-primary" data-act="addStaff">${icon('plus', 18, 2.2)} ${L('Add worker', 'إضافة العامل')}</button></div>
    <p class="tiny" style="margin:0">${L('The salary is added to the monthly Salaries expense at once. In the real app each worker also gets a sign-in PIN.', 'يُضاف الراتب لمصروف المرتبات الشهري فورًا. في التطبيق الحقيقي يحصل كل عامل على رمز دخول.')}</p></section>` : ''}
  <section class="card flush"><div class="card-h"><h2>${icon('lock', 18)} ${L('What each role can do', 'ما يمكن لكل دور فعله')}</h2><span class="tiny">${owner ? L('Tap a cell to change it: Yes → With PIN → No.', 'اضغط على خانة لتغييرها: نعم ← برمز المدير ← لا.') : L('Only the owner can change these.', 'المالك فقط يغيّرها.')}</span></div>
    <div class="table-wrap"><table class="t"><thead><tr><th>${L('Action', 'الإجراء')}</th>${PERM_ROLES.map(r => `<th class="c">${esc(nm(USERS[r].role))}</th>`).join('')}</tr></thead>
    <tbody>${Object.keys(PERM_ACTS).map(k => `<tr><td class="cell-main">${esc(nm(PERM_ACTS[k]))}</td>${PERM_ROLES.map(r => { const p = perm(d, r, k), cls = p === 'yes' ? 'ok' : p === 'pin' ? 'low' : 'muted';
      return `<td class="c">${owner ? `<button class="status ${cls}" style="border:0;cursor:pointer" data-act="setPerm" data-arg="${k}|${r}">${esc(nm(PERM_L[p]))}</button>` : `<span class="status ${cls}">${esc(nm(PERM_L[p]))}</span>`}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="tiny" style="margin:0;padding:var(--pad)">${L('The owner can do everything. The auditor can see everything but change nothing.', 'المالك يمكنه فعل كل شيء. المراجع يرى كل شيء ولا يغيّر شيئًا.')}</p>
    <div class="row" style="gap:10px;align-items:flex-end;padding:0 var(--pad) var(--pad)"><label class="field" style="flex:0 1 240px">${L('Free items limit per day', 'سقف الأصناف المجانية يوميًا')} · ${L('now', 'الآن')} ${esc(money((d.limits || {}).free || 300))}${owner ? `<input class="input" type="number" min="0" inputmode="decimal" data-bind="limFree" value="${esc(S.limFree)}" placeholder="${esc(String((d.limits || {}).free || 300))}">` : ''}</label>
      ${owner ? `<button class="btn btn-outline" data-act="setLimit">${L('Save limit', 'حفظ السقف')}</button>` : ''}<span class="tiny">${L('Staff meals: one per person per day. Above the free-items limit only the owner can approve.', 'وجبات الموظفين: واحدة لكل شخص يوميًا. فوق سقف المجاني يوافق المالك فقط.')}</span></div></section>
  <section class="card flush"><div class="card-h"><h2>${L('Which screens each role opens', 'الشاشات التي يفتحها كل دور')}</h2><span class="tiny">${L('Switch "Signed in as" at the top to see each view.', 'غيّر "الدخول باسم" في الأعلى لرؤية كل عرض.')}</span></div><div class="table-wrap"><table class="t">
    <thead><tr><th>${L('Screen', 'الشاشة')}</th>${roles.map(r => `<th class="c">${esc(nm(USERS[r].role))}</th>`).join('')}</tr></thead>
    <tbody>${scr.map(([k, title]) => `<tr><td class="cell-main">${esc(title)}</td>${roles.map(r => `<td class="c">${can(r, k) ? '<span class="yes">✓</span>' : '<span class="no">—</span>'}</td>`).join('')}</tr>`).join('')}
      <tr><td class="cell-main">${L('See costs and profit', 'رؤية التكاليف والربح')}</td>${roles.map(r => `<td class="c">${seesCost(r) ? '<span class="yes">✓</span>' : '<span class="no">—</span>'}</td>`).join('')}</tr></tbody></table></div></section>`;
}

/* Suspicious activity: each case in plain words, with its evidence and next steps; the owner marks it reviewed. */
function riskScreen(v) {
  const L = (en, ar) => esc(T(en, ar)), r = riskCases(S.d), owner = S.role === 'Owner', people = riskPeople(S.d);
  const lvl = { red: T('Check now', 'افحص الآن'), yellow: T('Needs attention', 'يحتاج انتباه') };
  const card = c => { const open = S.caseOpen === c.id;
    return `<div class="case ${c.review ? 'done' : c.level}"><div class="case-h"><span class="status ${c.review ? 'muted' : c.level === 'red' ? 'out' : 'low'}">${c.review ? (c.review.outcome === 'ok' ? L('Explained', 'تم تفسيرها') : L('Confirmed problem', 'مشكلة مؤكدة')) : esc(lvl[c.level])}</span>
      <b>${esc(c.title)}</b>${c.impact ? `<span class="case-amt">${esc(money(c.impact))}</span>` : ''}</div>
      <div class="case-meta">${icon('user', 14)} ${esc(c.who.join(' · '))} &nbsp; ${icon('clock', 14)} ${esc(c.when)}</div>
      <p class="case-why">${esc(c.why)}</p>
      <button class="btn btn-sm btn-outline" data-act="caseOpen" data-arg="${esc(c.id)}">${open ? L('Hide details', 'إخفاء التفاصيل') : L('Evidence and next steps', 'الأدلة والخطوات التالية')}</button>
      ${open ? `<div class="case-body"><b>${L('Evidence', 'الأدلة')}</b><ul>${c.evidence.map(x => `<li>${esc(x)}</li>`).join('')}</ul><b>${L('What to do next', 'ماذا تفعل الآن')}</b><ul>${c.next.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        ${c.review ? `<p class="tiny" style="margin:0">${L('Reviewed by', 'راجعها')} ${esc(userName(c.review.by))} · ${esc(fmtDate(c.review.ts))}${c.review.note ? ' · “' + esc(c.review.note) + '”' : ''}</p>`
          : owner ? `<label class="field">${L('Your note (what you found)', 'ملاحظتك (ما وجدته)')}<input class="input" data-bind="rvNote" value="${esc(S.rvNote)}" placeholder="${L('e.g. Recounted with Sara, a refund was not entered', 'مثال: أعدت العدّ مع سارة، استرداد لم يُسجَّل')}"></label>
            <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-sm btn-primary" data-act="reviewCase" data-arg="${esc(c.id)}|ok">${L('Explained, no problem', 'تم تفسيرها، لا مشكلة')}</button><button class="btn btn-sm btn-outline" data-act="reviewCase" data-arg="${esc(c.id)}|bad">${L('Confirmed problem', 'مشكلة مؤكدة')}</button></div>` : ''}</div>` : ''}</div>`; };
  const open = r.cases.filter(c => !c.review), done = r.cases.filter(c => c.review);
  return `
  ${S.role === 'Auditor' ? roleNote(T('Read-only: the auditor can see every case; the owner reviews them.', 'للقراءة فقط: المراجع يرى كل الحالات؛ والمالك يراجعها.')) : ''}
  <section class="card stack"><div class="card-h" style="margin:0"><h2>${icon('aud', 18)} ${L('What the system checked today', 'ما فحصه النظام اليوم')}</h2><span class="tiny">${r.checks.length} ${L('checks', 'فحوص')} · ${open.length} ${L('open cases', 'حالة مفتوحة')}</span></div>
    <div class="chips">${r.checks.map(c => `<span class="chip" style="cursor:default"><i class="dot" style="margin:0;box-shadow:none;width:8px;height:8px;background:${c.n ? 'var(--low-dot)' : 'var(--ok-dot)'}"></i>&nbsp;${esc(c.name)}${c.n ? ` <span class="cnt">${c.n}</span>` : ''}</span>`).join('')}</div>
    <p class="tiny" style="margin:0">${L('A case shows where to look. It does not prove that anyone did anything wrong; talk to the people involved before deciding.', 'الحالة توضح أين تبحث. لا تُثبت أن أحدًا أخطأ؛ تحدّث مع المعنيين قبل الحكم.')}</p></section>
  <div class="stack">${open.length ? open.map(card).join('') : `<div class="empty"><div class="empty-ic">${icon('check', 26)}</div>${L('Nothing open. Everything checked looks normal.', 'لا شيء مفتوح. كل ما تم فحصه طبيعي.')}</div>`}</div>
  <section class="card flush"><div class="card-h"><h2>${icon('staff', 18)} ${L('By person', 'حسب الشخص')}</h2><span class="tiny">${L('Read it over weeks, not one day. Busier shifts naturally have more of everything.', 'اقرأها على مدى أسابيع لا يوم واحد. الورديات الأكثر ازدحامًا لها أرقام أكبر طبيعيًا.')}</span></div>
    <div class="table-wrap"><table class="t rt"><thead><tr><th>${L('Person', 'الشخص')}</th><th class="num">${L('Cash short (all shifts)', 'عجز نقدي (كل الورديات)')}</th><th class="num">${L('Discounts given today', 'خصومات منحها اليوم')}</th><th class="num">${L('Approvals given', 'موافقات منحها')}</th><th class="num">${L('Refunds', 'مرتجعات')}</th><th class="num">${L('Wrong PINs today', 'رموز خاطئة اليوم')}</th><th class="num">${L('Use beyond recipe', 'استخدام فوق الوصفة')}</th></tr></thead>
    <tbody>${people.map(p => `<tr><td class="lead cell-main">${esc(p.name)}</td><td class="num ${p.short ? 'tone-bad' : ''}" data-label="${L('Cash short', 'عجز نقدي')}">${esc(money(p.short))}</td><td class="num" data-label="${L('Discounts given', 'خصومات')}">${esc(money(p.given))}</td><td class="num" data-label="${L('Approvals', 'موافقات')}">${p.approved}</td><td class="num" data-label="${L('Refunds', 'مرتجعات')}">${p.refunds}</td><td class="num" data-label="${L('Wrong PINs', 'رموز خاطئة')}">${p.pins}</td><td class="num" data-label="${L('Beyond recipe', 'فوق الوصفة')}">${esc(money(p.dev))}</td></tr>`).join('')}</tbody></table></div></section>
  ${done.length ? `<section class="card stack"><h2 style="font-size:16px">${L('Reviewed', 'تمت مراجعتها')} (${done.length})</h2>${done.map(card).join('')}</section>` : ''}`;
}
