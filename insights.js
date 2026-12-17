/* BrewLedger demo – money and insights (loaded after ops-ui.js): break-even, the year month by month, branches,
   menu analysis, busy times, forecasts and the tax e-receipt. Anything that is a guess is labelled as an estimate. */
'use strict';

/* ------------------------------------------------------------------ calculations */
function avgDay(d) { const h = d.history, n = Math.max(1, h.length), s = k => h.reduce((a, x) => a + x[k], 0) / n;
  const net = s('gross') - s('refunds'); return {orders:s('orders'), net, cogs:s('cogs'), waste:s('waste'), margin:net ? (net - s('cogs')) / net : 0}; }

/* Break-even: the sales needed each month to pay every fixed cost, given what is left of each pound after ingredients. */
function breakEven(d) { const fixed = opexMonth(d), a = avgDay(d), m = a.margin - a.waste / Math.max(1, a.net) - 0.006, month = fixed / m;
  const now = new Date(), t0m = new Date(now.getFullYear(), now.getMonth(), 1).getTime(), days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const soFar = d.history.filter(x => x.ts >= t0m).reduce((s, x) => s + x.gross - x.refunds, 0) + finance(d).net, dayNo = now.getDate();
  return {fixed, margin:m, month, day:month / days, soFar, dayNo, days, pace:soFar / dayNo * days, reachDay:soFar >= month ? null : Math.ceil(dayNo + (month - soFar) / Math.max(1, soFar / dayNo))}; }

/* The year: past months are sample history built from the usual day, with Ramadan and summer patterns. */
const SEASON = [0.92, 0.9, 1.18, 0.86, 0.95, 1.02, 1.12, 1.15, 1.0, 0.97, 0.94, 1.06];
function yearData(d) { const a = avgDay(d), now = new Date(), fix = opexMonth(d), out = [];
  for (let i = 11; i >= 0; i--) { const dt = new Date(now.getFullYear(), now.getMonth() - i, 1), mi = dt.getMonth(), days = new Date(dt.getFullYear(), mi + 1, 0).getDate();
    const grow = 0.95 + (11 - i) * 0.01, sales = a.net * days * SEASON[mi] * grow * (i ? 1 : now.getDate() / days), cogs = sales * (1 - a.margin) * (mi === 2 ? 1.04 : 1), waste = a.waste * days * (i ? 1 : now.getDate() / days);
    const opex = fix * (i ? 1 : now.getDate() / days), profit = sales - cogs - waste - opex - sales * 0.012;
    out.push({ts:dt.getTime(), sales, cogs, waste, opex, profit, partial:!i}); }
  return out; }

/* Branches: the second branch is sample data to show the comparison. */
function branches(d) { const a = avgDay(d), fix = opexMonth(d), rentD = (d.expenses.find(e => /rent/i.test(nm(e.name) + (e.name.en || ''))) || {amount:fix * 0.3}).amount;
  const mk = (name, k, rent, staff, sample) => { const sales = a.net * 30 * k, cogs = sales * (1 - a.margin) * (sample ? 1.06 : 1), other = (fix - rentD - salaryTotal(d)) * (sample ? 0.8 : 1);
    const profit = sales - cogs - rent - staff - other - a.waste * 30 * k; return {name, sales, foodPct:cogs / sales, rent, staff, profit, margin:profit / sales, sample}; };
  return [mk(T('Downtown', 'وسط البلد'), 1, rentD, salaryTotal(d), false), mk(T('Heliopolis', 'مصر الجديدة'), 0.74, rentD * 1.15, salaryTotal(d) * 0.85, true)]; }

/* Menu analysis: how often each item sells (last 30 days) against how much it leaves after ingredients. */
const POP30 = {latteM:520, latteL:310, caramelM:280, icedVanL:190, mochaM:120, espresso:240, chkSand:265, friesR:340};
function menuMatrix(d) { const t0 = dayStart(Date.now()), today = {};
  d.orders.filter(o => o.ts >= t0 && o.status === 'done').forEach(o => o.lines.forEach(l => { today[l.pid] = (today[l.pid] || 0) + l.count; }));
  const rows = PRODUCTS.map(p => { const units = (POP30[p.id] || 100) + (today[p.id] || 0), cost = recipeCost(d, p.id), margin = p.price - cost;
    return {pid:p.id, name:pname(p), units, price:p.price, cost, margin, pct:margin / p.price, profit:units * margin}; });
  const popLine = rows.reduce((a, r) => a + r.units, 0) / rows.length * 0.7, mLine = rows.reduce((a, r) => a + r.profit, 0) / rows.reduce((a, r) => a + r.units, 0);
  rows.forEach(r => { const pop = r.units >= popLine, hi = r.margin >= mLine; r.kind = pop && hi ? 'star' : pop ? 'horse' : hi ? 'gem' : 'dog'; });
  return {rows:rows.sort((a, b) => b.profit - a.profit), popLine, mLine}; }
const MENU_KIND = {
  star:{en:'Stars', ar:'النجوم', tip:{en:'Popular and profitable. Keep them visible and never run out.', ar:'مطلوبة ومربحة. اجعلها ظاهرة ولا تدعها تنفد.'}},
  horse:{en:'Workhorses', ar:'الأحصنة العاملة', tip:{en:'Sell a lot but leave little. Try a small price rise or a cheaper recipe.', ar:'تُباع كثيرًا وتترك ربحًا قليلًا. جرّب زيادة سعر بسيطة أو وصفة أوفر.'}},
  gem:{en:'Hidden gems', ar:'جواهر مخفية', tip:{en:'Profitable but few people order them. Put them on the board or suggest them at the till.', ar:'مربحة لكن قليلون يطلبونها. ضعها على اللوحة أو اقترحها عند الكاشير.'}},
  dog:{en:'Rethink', ar:'أعد التفكير', tip:{en:'Few orders and little profit. Change, rename or remove.', ar:'طلبات قليلة وربح قليل. غيّرها أو أعد تسميتها أو احذفها.'}}};

/* Busy times: average orders per hour for each weekday (last 4 weeks). */
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
const HOUR_SHAPE = [0.5, 0.9, 0.8, 0.6, 0.7, 1.0, 0.9, 0.6, 0.6, 0.8, 1.0, 1.1, 0.9, 0.6, 0.3];
function heatmap(d) { const days = [6, 0, 1, 2, 3, 4, 5], sum = HOUR_SHAPE.reduce((a, x) => a + x, 0), grid = {}, cnt = {};
  d.history.forEach(h => { const dw = new Date(h.ts).getDay(); cnt[dw] = (cnt[dw] || 0) + 1; HOURS.forEach((hr, i) => { const k = dw + '-' + hr; grid[k] = (grid[k] || 0) + h.orders * HOUR_SHAPE[i] / sum; }); });
  const rows = days.map(dw => ({dw, cells:HOURS.map(hr => (grid[dw + '-' + hr] || 0) / Math.max(1, cnt[dw] || 1))}));
  const max = Math.max(...rows.flatMap(r => r.cells)); let peak = {v:0}; rows.forEach(r => r.cells.forEach((v, i) => { if (v > peak.v) peak = {v, dw:r.dw, hr:HOURS[i]}; }));
  let quiet = {v:1e9}; rows.forEach(r => r.cells.forEach((v, i) => { if (HOURS[i] >= 10 && HOURS[i] <= 20 && v < quiet.v) quiet = {v, dw:r.dw, hr:HOURS[i]}; }));
  return {rows, max, peak, quiet}; }
const dayName = dw => new Date(2026, 0, 4 + dw).toLocaleDateString(theme.lang === 'ar' ? 'ar-EG' : 'en-GB', {weekday:'short'});

/* Forecast: the usual day for each weekday, adjusted by the recent trend. Always shown as a range. */
function forecast(d) { const h = d.history, by = {}; h.forEach(x => { const dw = new Date(x.ts).getDay(); (by[dw] = by[dw] || []).push(x.gross - x.refunds); });
  const first = h.slice(0, 7).reduce((a, x) => a + x.gross, 0), last = h.slice(-7).reduce((a, x) => a + x.gross, 0), trend = Math.max(-0.1, Math.min(0.1, (last - first) / first / 3));
  const t0 = dayStart(Date.now()), days = [];
  for (let i = 1; i <= 7; i++) { const ts = t0 + i * DAY, dw = new Date(ts).getDay(), list = by[dw] || [avgDay(d).net], mid = list.reduce((a, x) => a + x, 0) / list.length * (1 + trend);
    days.push({ts, mid, lo:mid * 0.88, hi:mid * 1.12}); }
  const week = days.reduce((a, x) => a + x.mid, 0), a = avgDay(d), need = ING.filter(i => i.daily >= 0.01).map(i => ({id:i.id, need:i.daily * 7 * (1 + trend), have:Math.max(0, d.stock[i.id])})).map(x => Object.assign(x, {buy:x.need - x.have, val:(x.need - x.have) * d.cost[x.id]})).filter(x => x.buy > 0).sort((a, b) => b.val - a.val);
  return {days, week, trend, month:avgDay(d).net * 30 * (1 + trend), orders:a.orders * 7, need}; }

/* Tax e-receipt: prices include VAT; the receipt shows the tax part and an e-receipt number with a QR code. */
function eReceipt(o) { const vat = o.revenue * VAT / (1 + VAT), id = (hash(o.no + '|' + (o.ts || 0)) + hash(String(o.revenue))).toUpperCase();
  return {vat, before:o.revenue - vat, id, url:'https://invoicing.eta.gov.eg/receipts/search/' + id}; }

/* ------------------------------------------------------------------ screen */
function insightsScreen(v) { const L = Lx, d = S.d, be = breakEven(d), yr = yearData(d), br = branches(d), mm = menuMatrix(d), hm = heatmap(d), fc = forecast(d), tab = S.insTab || 'money';
  const est = `<span class="status muted">${L('Estimate', 'تقدير')}</span>`, sample = `<span class="status muted">${L('Sample data', 'بيانات تجريبية')}</span>`;
  const tabs = [['money', T('Break-even and year', 'نقطة التعادل والسنة')], ['menu', T('Menu analysis', 'تحليل القائمة')], ['busy', T('Busy times', 'أوقات الذروة')], ['ahead', T('Next week', 'الأسبوع القادم')], ['branches', T('Branches', 'الفروع')]];
  const bar = (x, max, tone) => `<span class="mini-bar"><i style="width:${Math.max(2, Math.min(100, x / max * 100))}%;${tone ? 'background:' + tone : ''}"></i></span>`;
  let body = '';
  if (tab === 'money') { const maxY = Math.max(...yr.map(x => x.sales)), totP = yr.reduce((a, x) => a + x.profit, 0), totS = yr.reduce((a, x) => a + x.sales, 0);
    body = `<div class="row">
      <section class="card stack" style="flex:1 1 360px"><h2 style="font-size:16px">${icon('trend', 18)} ${L('Break-even: when do you start making money?', 'نقطة التعادل: متى تبدأ في الربح؟')}</h2>
        <p style="margin:0">${L('Your fixed costs (rent, salaries, bills) are ', 'تكاليفك الثابتة (إيجار ومرتبات وفواتير) ')}<b>${esc(money(be.fixed))}</b>${L(' a month. After ingredients, waste and fees, each EGP 100 of sales leaves ', ' شهريًا. بعد المكونات والهالك والعمولات، كل 100 ج.م مبيعات تترك ')}<b>${esc(money(be.margin * 100))}</b>.</p>
        <p style="margin:0">${L('So you need ', 'إذن تحتاج ')}<b>${esc(money(be.month))}</b>${L(' of sales a month, about ', ' مبيعات شهريًا، أي حوالي ')}<b>${esc(money(be.day))}</b>${L(' a day, before any profit.', ' يوميًا، قبل أي ربح.')}</p>
        <div>${bar(be.soFar, be.month, be.soFar >= be.month ? 'var(--ok-dot)' : 'var(--accent)')}</div>
        <p class="tiny" style="margin:0">${L('This month so far: ', 'هذا الشهر حتى الآن: ')}${esc(money(be.soFar))} ${L('of', 'من')} ${esc(money(be.month))} · ${be.reachDay == null ? L('break-even reached, every extra sale now makes profit', 'تم بلوغ التعادل، كل بيع إضافي الآن ربح') : be.reachDay <= be.days ? L('at this pace you break even around day ', 'بهذا المعدل تبلغ التعادل حوالي يوم ') + be.reachDay : L('at this pace you will not break even this month', 'بهذا المعدل لن تبلغ التعادل هذا الشهر')} ${est}</p></section>
      <section class="card flush" style="flex:2 1 480px"><div class="card-h"><h2>${icon('rep', 18)} ${L('The last 12 months', 'آخر 12 شهرًا')}</h2>${sample}</div>
        <div class="table-wrap"><table class="t rt"><thead><tr><th>${L('Month', 'الشهر')}</th><th class="num">${L('Sales', 'المبيعات')}</th><th></th><th class="num">${L('Profit', 'الربح')}</th></tr></thead><tbody>
        ${yr.map(x => `<tr><td class="lead cell-main">${esc(new Date(x.ts).toLocaleDateString(theme.lang === 'ar' ? 'ar-EG' : 'en-GB', {month:'short', year:'numeric'}))}${x.partial ? ' <span class="tiny">' + L('so far', 'حتى الآن') + '</span>' : ''}</td><td class="num" data-label="${L('Sales', 'المبيعات')}">${esc(money(x.sales))}</td><td style="min-width:120px">${bar(x.sales, maxY)}</td><td class="num ${x.profit < 0 ? 'tone-bad' : ''}" data-label="${L('Profit', 'الربح')}">${esc(money(x.profit))}</td></tr>`).join('')}
        <tr><td class="lead"><b>${L('12 months', '12 شهرًا')}</b></td><td class="num"><b>${esc(money(totS))}</b></td><td></td><td class="num"><b>${esc(money(totP))}</b> <span class="tiny">(${pct(totP / totS)})</span></td></tr></tbody></table></div>
        <p class="tiny" style="margin:0;padding:var(--pad)">${L('Earlier months are sample history for the demo; the real system keeps every month. March is Ramadan: more evening sales, higher food cost.', 'الشهور السابقة بيانات تجريبية للعرض؛ النظام الفعلي يحفظ كل شهر. مارس هو رمضان: مبيعات مسائية أكثر وتكلفة طعام أعلى.')}</p></section></div>`; }
  if (tab === 'menu') { const groups = ['star', 'horse', 'gem', 'dog'];
    body = `<div class="kpi-grid">${groups.map(k => { const list = mm.rows.filter(r => r.kind === k); return `<section class="card stack"><h2 style="font-size:16px">${esc(nm(MENU_KIND[k]))} <span class="tiny">(${list.length})</span></h2><p class="tiny" style="margin:0">${esc(nm(MENU_KIND[k].tip))}</p>${list.map(r => `<span class="chip" style="cursor:default">${esc(r.name)}</span>`).join(' ') || '<span class="tiny">—</span>'}</section>`; }).join('')}</div>
    <section class="card flush"><div class="card-h"><h2>${icon('pie', 18)} ${L('Every item, last 30 days', 'كل صنف، آخر 30 يومًا')}</h2><span class="tiny">${L('Popular = above 70% of an equal share · Profitable = leaves more than the menu average of ', 'مطلوب = أعلى من 70% من الحصة المتساوية · مربح = يترك أكثر من متوسط ')}${esc(money(mm.mLine))}</span></div>
      <div class="table-wrap"><table class="t rt"><thead><tr><th>${L('Item', 'الصنف')}</th><th class="num">${L('Sold', 'المباع')}</th><th class="num">${L('Price', 'السعر')}</th><th class="num">${L('Ingredients', 'المكونات')}</th><th class="num">${L('Left per item', 'يتبقى لكل صنف')}</th><th class="num">${L('Total left', 'الإجمالي المتبقي')}</th><th>${L('Group', 'المجموعة')}</th></tr></thead>
      <tbody>${mm.rows.map(r => `<tr><td class="lead cell-main">${esc(r.name)}</td><td class="num" data-label="${L('Sold', 'المباع')}">${r.units}</td><td class="num" data-label="${L('Price', 'السعر')}">${esc(money(r.price))}</td><td class="num" data-label="${L('Ingredients', 'المكونات')}">${esc(money(r.cost))} <span class="tiny">(${pct(1 - r.pct)})</span></td>
        <td class="num" data-label="${L('Left per item', 'يتبقى')}">${esc(money(r.margin))}</td><td class="num" data-label="${L('Total left', 'الإجمالي')}"><b>${esc(money(r.profit))}</b></td><td data-label="${L('Group', 'المجموعة')}"><span class="status ${r.kind === 'star' ? 'ok' : r.kind === 'dog' ? 'out' : 'low'}">${esc(nm(MENU_KIND[r.kind]))}</span></td></tr>`).join('')}</tbody></table></div></section>`; }
  if (tab === 'busy') body = `<section class="card stack"><div class="card-h" style="margin:0"><h2>${icon('clock', 18)} ${L('Orders per hour, usual week', 'الطلبات في الساعة، أسبوع معتاد')}</h2><span class="tiny">${L('Last 4 weeks', 'آخر 4 أسابيع')}</span></div>
    <div class="table-wrap"><table class="heat"><thead><tr><th></th>${HOURS.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${hm.rows.map(r => `<tr><th>${esc(dayName(r.dw))}</th>${r.cells.map(c => `<td style="--a:${(c / hm.max).toFixed(2)}" title="${c.toFixed(1)}">${c >= hm.max * 0.75 ? Math.round(c) : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p style="margin:0">${L('Busiest: ', 'الأكثر ازدحامًا: ')}<b>${esc(dayName(hm.peak.dw))} ${hm.peak.hr}:00</b> (${hm.peak.v.toFixed(1)} ${L('orders an hour', 'طلب في الساعة')}). ${L('Quietest daytime hour: ', 'أهدأ ساعة نهارية: ')}<b>${esc(dayName(hm.quiet.dw))} ${hm.quiet.hr}:00</b>.</p>
    <p class="tiny" style="margin:0">${L('Use it for schedules (an extra person at the peak) and for offers in quiet hours, like the happy hour.', 'استخدمه في جداول العمل (شخص إضافي وقت الذروة) وللعروض في الساعات الهادئة مثل الساعة السعيدة.')}</p></section>`;
  if (tab === 'ahead') { const mx = Math.max(...fc.days.map(x => x.hi));
    body = `<div class="row"><section class="card flush" style="flex:2 1 460px"><div class="card-h"><h2>${icon('spark', 18)} ${L('Expected sales, next 7 days', 'المبيعات المتوقعة، الأيام السبعة القادمة')}</h2>${est}</div>
      <div class="table-wrap"><table class="t rt"><tbody>${fc.days.map(x => `<tr><td class="lead cell-main">${esc(fmtDate(x.ts, {weekday:'long', day:'numeric', month:'short'}))}</td><td style="min-width:140px">${bar(x.mid, mx)}</td><td class="num">${esc(money(x.mid))}<div class="cell-sub">${esc(money(x.lo))} – ${esc(money(x.hi))}</div></td></tr>`).join('')}</tbody></table></div>
      <p class="tiny" style="margin:0;padding:var(--pad)">${L('Based on the same weekday over the last 4 weeks and the recent trend (', 'مبني على نفس اليوم في آخر 4 أسابيع والاتجاه الحالي (')}${(fc.trend >= 0 ? '+' : '') + (fc.trend * 100).toFixed(1)}%). ${L('Holidays, weather and events can move it; the range shows how far.', 'الأعياد والطقس والمناسبات قد تغيّره؛ النطاق يوضح المدى.')}</p></section>
      <section class="card stack" style="flex:1 1 300px"><h2 style="font-size:16px">${L('In short', 'باختصار')} ${est}</h2>
        <p style="margin:0">${L('Next 7 days: about ', 'الأيام السبعة القادمة: حوالي ')}<b>${esc(money(fc.week))}</b>${L(' from about ', ' من حوالي ')}${Math.round(fc.orders)} ${L('orders.', 'طلب.')}</p>
        <p style="margin:0">${L('Next 30 days: about ', 'الثلاثون يومًا القادمة: حوالي ')}<b>${esc(money(fc.month))}</b>.</p>
        <b>${L('To cover the next 7 days, buy about:', 'لتغطية الأيام السبعة القادمة، اشترِ حوالي:')}</b>${fc.need.length ? `<ul style="margin:0;padding-inline-start:20px">${fc.need.slice(0, 6).map(x => `<li>${esc(qf(x.buy, ing(x.id).unit))} ${esc(nm(ing(x.id).name))} <span class="tiny">(${L('have', 'لديك')} ${esc(qf(x.have, ing(x.id).unit))})</span></li>`).join('')}</ul><span class="tiny">${L('Total about ', 'الإجمالي حوالي ')}${esc(money(fc.need.reduce((a, x) => a + x.val, 0)))}</span>` : `<span class="tiny">${L('Nothing.', 'لا شيء.')}</span>`}</section></div>`; }
  if (tab === 'branches') body = `<section class="card flush"><div class="card-h"><h2>${icon('globe', 18)} ${L('Profit by branch, last 30 days', 'الربح حسب الفرع، آخر 30 يومًا')}</h2>${sample}</div>
    <div class="table-wrap"><table class="t rt"><thead><tr><th>${L('Branch', 'الفرع')}</th><th class="num">${L('Sales', 'المبيعات')}</th><th class="num">${L('Food cost', 'تكلفة الطعام')}</th><th class="num">${L('Rent', 'الإيجار')}</th><th class="num">${L('Salaries', 'المرتبات')}</th><th class="num">${L('Profit', 'الربح')}</th><th class="num">${L('Of each EGP 100', 'من كل 100 ج.م')}</th></tr></thead>
    <tbody>${br.map(b => `<tr><td class="lead cell-main">${esc(b.name)}${b.sample ? ' <span class="tiny">(' + L('sample', 'تجريبي') + ')</span>' : ''}</td><td class="num" data-label="${L('Sales', 'المبيعات')}">${esc(money(b.sales))}</td><td class="num" data-label="${L('Food cost', 'تكلفة الطعام')}">${pct(b.foodPct)}</td><td class="num" data-label="${L('Rent', 'الإيجار')}">${esc(money(b.rent))}</td><td class="num" data-label="${L('Salaries', 'المرتبات')}">${esc(money(b.staff))}</td>
      <td class="num ${b.profit < 0 ? 'tone-bad' : ''}" data-label="${L('Profit', 'الربح')}"><b>${esc(money(b.profit))}</b></td><td class="num" data-label="${L('Of each EGP 100', 'من كل 100')}">${esc(money(b.margin * 100))}</td></tr>`).join('')}</tbody></table></div>
    <p class="tiny" style="margin:0;padding:var(--pad)">${L('Each branch has its own stock, staff and till; the owner sees them side by side. The second branch is sample data to show how it looks.', 'لكل فرع مخزونه وعاملوه وكاشيره؛ والمالك يراها جنبًا إلى جنب. الفرع الثاني بيانات تجريبية لتوضيح الشكل.')}</p></section>`;
  return `<div class="seg" style="flex-wrap:wrap;align-self:flex-start">${tabs.map(([k, n]) => `<button data-act="insTab" data-arg="${k}" aria-pressed="${tab === k}">${esc(n)}</button>`).join('')}</div>${body}`; }

if (typeof module !== 'undefined') module.exports = {breakEven, yearData, branches, menuMatrix, heatmap, forecast, eReceipt, avgDay};
