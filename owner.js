/* BrewLedger demo – owner-friendly accounting (loaded after customers.js).
   Rules: sales are never called profit, the cash balance is never called profit, unpaid bills are always shown,
   estimates are labelled, missing records are flagged, every figure says where it comes from. */
'use strict';

const TAX_RATE = 0.225;
const LVL = () => S.lvl || 'simple';
const LINE = {
  gross:{s:{en:'Sales at menu prices', ar:'المبيعات بأسعار القائمة'}, p:{en:'Gross sales', ar:'إجمالي المبيعات'}},
  disc:{s:{en:'Discounts and free items', ar:'الخصومات والمجاني'}, p:{en:'Sales discounts and allowances', ar:'خصومات المبيعات'}},
  refunds:{s:{en:'Money given back', ar:'أموال رُدّت للعملاء'}, p:{en:'Sales returns (refunds)', ar:'مردودات المبيعات'}},
  net:{s:{en:'Money from sales', ar:'دخل المبيعات'}, p:{en:'Net revenue', ar:'صافي الإيرادات'}},
  cogs:{s:{en:'Ingredients used', ar:'المكونات المستخدمة'}, p:{en:'Cost of goods sold (COGS)', ar:'تكلفة البضاعة المباعة'}},
  gp:{s:{en:'Left after ingredients', ar:'المتبقي بعد المكونات'}, p:{en:'Gross profit', ar:'مجمل الربح'}},
  loss:{s:{en:'Thrown away or missing', ar:'هالك أو مفقود'}, p:{en:'Waste and inventory shrinkage', ar:'الهالك وعجز المخزون'}},
  opex:{s:{en:'Running costs (today\'s share of rent, salaries, bills)', ar:'تكاليف التشغيل (نصيب اليوم من الإيجار والمرتبات والفواتير)'}, p:{en:'Operating expenses (accrued daily)', ar:'المصروفات التشغيلية (مستحقة يوميًا)'}},
  fees:{s:{en:'Card, wallet and delivery-app fees', ar:'عمولات البطاقات والمحافظ وتطبيقات التوصيل'}, p:{en:'Payment processing and commission fees', ar:'رسوم الدفع والعمولات'}},
  op:{s:{en:'Profit from running the place', ar:'ربح التشغيل'}, p:{en:'Operating profit (EBIT)', ar:'الربح التشغيلي'}},
  tax:{s:{en:'Income tax to set aside', ar:'ضريبة الدخل المطلوب تجنيبها'}, p:{en:'Income tax provision (22.5%)', ar:'مخصص ضريبة الدخل (22.5%)'}},
  np:{s:{en:'What you really keep', ar:'ما يتبقى لك فعلًا'}, p:{en:'Net profit after tax', ar:'صافي الربح بعد الضريبة'}}};
const lineName = k => nm(LVL() === 'pro' ? LINE[k].p : LINE[k].s);
const lineSub = k => LVL() === 'simple' ? '' : nm(LVL() === 'pro' ? LINE[k].s : LINE[k].p);

/* ------------------------------------------------------------------ the numbers, with where each one comes from */
function moneyToday(d) { const f = finance(d), t0 = dayStart(Date.now()), refunds = d.refunds, loss = d.wasteCost + f.countLoss, op = f.np, tax = op > 0 ? op * TAX_RATE : 0;
  const orders = d.orders.filter(o => o.ts >= t0), cashExp = d.shift ? d.shift.float + d.shift.cash + d.shift.tips : null;
  const byPay = {}; f.done.forEach(o => { byPay[o.pay] = (byPay[o.pay] || 0) + o.revenue; });
  const items = {}; f.done.forEach(o => o.lines.forEach(l => { const k = l.pid; items[k] = items[k] || {n:0, rev:0, cogs:0}; items[k].n += l.count; items[k].rev += l.revenue; items[k].cogs += l.cogs || 0; }));
  const top = Object.keys(items).sort((a, b) => items[b].n - items[a].n);
  const unpaid = d.invoices.filter(i => !i.paid), late = unpaid.filter(i => i.due < Date.now());
  const usual = avgDay(d), yest = d.history[d.history.length - 1];
  return {f, refunds, loss, op, tax, final:op - tax, orders, byPay, items, top, unpaid, late, cashExp, usual, yest,
    notCash:Object.keys(byPay).filter(k => !['Cash', 'Free', 'Staff'].includes(k)).reduce((a, k) => a + byPay[k], 0)}; }

function traceOf(d, k, m) { const f = m.f, L = (en, ar) => T(en, ar), list = (rows, n) => rows.slice(0, n || 8);
  const ord = o => ({a:o.no + ' · ' + o.time + ' · ' + userName(o.user), b:money(o.revenue), no:o.no});
  switch (k) {
    case 'gross': return {how:L('Every order today at the menu price, before any discount.', 'كل طلب اليوم بسعر القائمة قبل أي خصم.'), rows:list(m.orders.map(ord)), more:m.orders.length, src:L('Point of sale', 'نقطة البيع')};
    case 'disc': return {how:L('Offer discounts ', 'خصومات العروض ') + money(f.disc) + ' + ' + L('manual discounts, free items and staff meals ', 'الخصومات اليدوية والمجاني ووجبات الموظفين ') + money(f.mdisc),
      rows:list(m.orders.filter(o => o.discount || o.mdisc).map(o => ({a:o.no + ' · ' + (o.mdisc ? mdText(o.mdisc) : T('Offer', 'عرض')), b:'−' + money((o.discount || 0) + (o.mdisc ? o.mdisc.amount : 0)), no:o.no}))), src:L('Point of sale', 'نقطة البيع')};
    case 'refunds': return {how:L('Orders refunded today.', 'الطلبات المستردة اليوم.'), rows:m.orders.filter(o => o.refund).map(o => ({a:o.no + ' · ' + nm(RFREASONS[o.refund.reason]) + ' · ' + T('approved by ', 'وافق ') + userName(o.refund.by), b:'−' + money(o.revenue), no:o.no})), src:L('Receipts', 'الإيصالات')};
    case 'net': return {how:money(f.gross) + ' − ' + money(f.disc + f.mdisc) + ' − ' + money(m.refunds) + ' = ' + money(f.net), rows:Object.keys(m.byPay).map(p => ({a:payLabel(p), b:money(m.byPay[p])})), src:L('Paid by', 'طريقة الدفع')};
    case 'cogs': return {how:L('For each item sold: the recipe that was valid at the time of the sale × the ingredient cost on that day. Old sales are never recalculated with today\'s recipe or prices.', 'لكل صنف مُباع: الوصفة السارية وقت البيع × تكلفة المكونات يومها. لا يُعاد حساب المبيعات القديمة بوصفة أو أسعار اليوم.'),
      rows:m.top.map(p => ({a:m.items[p].n + ' × ' + pname(prod(p)), b:money(m.items[p].cogs)})), src:L('Recipe builder', 'منشئ الوصفات')};
    case 'gp': return {how:money(f.net) + ' − ' + money(f.cogs) + ' = ' + money(f.gp) + ' (' + pct(f.gp / Math.max(1, f.net)) + T(' of sales', ' من المبيعات') + ')', rows:[], src:''};
    case 'loss': return {how:L('Waste recorded ', 'الهالك المسجل ') + money(d.wasteCost) + ' + ' + L('missing at counts ', 'الناقص في الجرد ') + money(f.countLoss),
      rows:list(d.waste.map(w => ({a:w.time + ' · ' + qf(w.qty, ing(w.id).unit) + ' ' + nm(ing(w.id).name) + ' · ' + nm(REASONS[w.reason]), b:money(w.val)})).concat((d.devs || []).map(x => ({a:x.time + ' · ' + qf(x.qty, ing(x.ing).unit) + ' ' + nm(ing(x.ing).name) + ' · ' + T('beyond recipe', 'فوق الوصفة'), b:money(x.val)}))), 10), src:L('Inventory and Suspicious activity', 'المخزون والنشاط المريب')};
    case 'opex': return {how:L('Monthly costs ÷ 31 days, plus anything paid once today.', 'التكاليف الشهرية ÷ 31 يومًا، مع أي مصروف مرة واحدة اليوم.'), rows:d.expenses.filter(e => e.freq === 'month').map(e => ({a:nm(e.name) + ' ' + money(e.amount) + T('/month', '/شهر'), b:money(e.amount / 31)})), src:L('Financial reports', 'التقارير المالية')};
    case 'fees': return {how:L('Card 1.5%, wallet 1%, online 2%, delivery app 20% of the order.', 'البطاقة 1.5% والمحفظة 1% والأونلاين 2% وتطبيق التوصيل 20% من الطلب.'), rows:f.done.filter(o => o.fee).slice(0, 8).map(o => ({a:o.no + ' · ' + payLabel(o.pay), b:money(o.fee), no:o.no})), more:f.done.filter(o => o.fee).length, src:L('Paid by', 'طريقة الدفع')};
    case 'op': return {how:money(f.gp) + ' − ' + money(m.loss) + ' − ' + money(f.opex) + ' − ' + money(f.fees) + ' = ' + money(m.op), rows:[], src:''};
    case 'tax': return {how:m.op > 0 ? money(m.op) + ' × 22.5% = ' + money(m.tax) + '. ' + T('An estimate: the real tax is worked out on the whole year by your accountant.', 'تقدير: الضريبة الفعلية تُحسب على السنة كاملة بواسطة المحاسب.') : T('No profit today, so nothing to set aside.', 'لا ربح اليوم، فلا شيء يُجنّب.'), rows:[], src:''};
    case 'np': return {how:money(m.op) + ' − ' + money(m.tax) + ' = ' + money(m.final), rows:[], src:''};
  } return {how:'', rows:[]}; }

/* ------------------------------------------------------------------ "?" explanations */
function termHelp(k, m) { const f = m.f, E = {
  net:[T('All the money from today\'s sales after discounts and refunds.', 'كل دخل مبيعات اليوم بعد الخصومات والمرتجعات.'), T('It is the starting point: every cost is paid out of it.', 'هو نقطة البداية: كل تكلفة تُدفع منه.'), T('Sales at menu price − discounts − refunds.', 'المبيعات بسعر القائمة − الخصومات − المرتجعات.'), T('Today: ', 'اليوم: ') + money(f.gross) + ' − ' + money(f.disc + f.mdisc) + ' − ' + money(m.refunds) + ' = ' + money(f.net) + '.'],
  cogs:[T('What the coffee, milk, chicken and other ingredients in the sold items cost you.', 'تكلفة القهوة واللبن والدجاج وباقي المكونات في الأصناف المباعة.'), T('If it grows faster than sales, prices or recipes need a look.', 'إذا زادت أسرع من المبيعات، فالأسعار أو الوصفات تحتاج مراجعة.'), T('Recipe at the time of sale × ingredient cost.', 'الوصفة وقت البيع × تكلفة المكونات.'), T('Today: ', 'اليوم: ') + money(f.cogs) + ' = ' + pct(f.cogs / Math.max(1, f.net)) + T(' of sales.', ' من المبيعات.')],
  gp:[T('What is left from sales after paying for the ingredients.', 'ما يتبقى من المبيعات بعد دفع ثمن المكونات.'), T('This money has to cover rent, salaries and bills before any profit.', 'هذا المبلغ يجب أن يغطي الإيجار والمرتبات والفواتير قبل أي ربح.'), T('Money from sales − ingredients used.', 'دخل المبيعات − المكونات المستخدمة.'), T('Today: ', 'اليوم: ') + money(f.gp) + '.'],
  opex:[T('Rent, salaries, electricity, internet and other costs that come whether you sell or not.', 'الإيجار والمرتبات والكهرباء والإنترنت وتكاليف تأتي سواء بعت أم لا.'), T('They decide how much you must sell to break even.', 'هي التي تحدد كم يجب أن تبيع لتصل للتعادل.'), T('Monthly costs ÷ 31, so each day carries its share.', 'التكاليف الشهرية ÷ 31، ليتحمل كل يوم نصيبه.'), T('Today\'s share: ', 'نصيب اليوم: ') + money(f.opex) + '.'],
  op:[T('What the café earned today from its normal work, after every running cost.', 'ما كسبه المكان اليوم من عمله العادي بعد كل تكاليف التشغيل.'), T('It tells you if the business itself works, before tax.', 'يخبرك إن كان العمل نفسه ناجحًا قبل الضريبة.'), T('Left after ingredients − waste − running costs − fees.', 'المتبقي بعد المكونات − الهالك − التشغيل − العمولات.'), T('Today: ', 'اليوم: ') + money(m.op) + '.'],
  np:[T('What you really keep after tax.', 'ما يتبقى لك فعلًا بعد الضريبة.'), T('It is still not cash in the drawer: card money arrives later and bills may be unpaid.', 'ليس نقدًا في الدرج: أموال البطاقات تصل لاحقًا وقد تكون هناك فواتير غير مدفوعة.'), T('Profit from running the place − income tax (estimate).', 'ربح التشغيل − ضريبة الدخل (تقدير).'), T('Today: ', 'اليوم: ') + money(m.final) + '.'],
  loss:[T('Ingredients thrown away, used beyond the recipe or missing at a count.', 'مكونات أُلقيت أو استُخدمت فوق الوصفة أو نقصت في الجرد.'), T('It is money spent that never reached a customer.', 'أموال صُرفت ولم تصل لعميل.'), T('Waste records + count shortages.', 'سجلات الهالك + عجز الجرد.'), T('Today: ', 'اليوم: ') + money(m.loss) + '.'],
  fees:[T('What the bank, the wallet and the delivery apps keep from each payment.', 'ما يأخذه البنك والمحفظة وتطبيقات التوصيل من كل دفعة.'), T('Delivery apps take a big share: price app orders with that in mind.', 'تطبيقات التوصيل تأخذ نسبة كبيرة: سعّر طلباتها على هذا الأساس.'), T('A percentage of each non-cash order.', 'نسبة من كل طلب غير نقدي.'), T('Today: ', 'اليوم: ') + money(f.fees) + '.']}[k];
  if (!E) return ''; const L = Lx;
  return `<div class="help-box"><p><b>${L('What it means:', 'المعنى:')}</b> ${esc(E[0])}</p><p><b>${L('Why it matters:', 'لماذا يهم:')}</b> ${esc(E[1])}</p><p><b>${L('How it is calculated:', 'طريقة الحساب:')}</b> ${esc(E[2])}</p><p><b>${L('From your data:', 'من بياناتك:')}</b> ${esc(E[3])}</p></div>`; }
const HELP_KEYS = {net:'net', cogs:'cogs', gp:'gp', opex:'opex', op:'op', np:'np', loss:'loss', fees:'fees'};

/* ------------------------------------------------------------------ the story of the day */
function storyToday(d, m) { const f = m.f, now = nowTime().time, n = f.done.length, top = m.top[0], lw = d.waste.slice().sort((a, b) => b.val - a.val)[0];
  const vs = m.usual.net ? f.net / m.usual.net - 1 : 0, out = [];
  out.push(T('By ', 'حتى الساعة ') + now + T(' you served ', ' خدمت ') + n + T(' orders. Customers paid ', ' طلبًا. دفع العملاء ') + money(f.net) + T(' after ', ' بعد ') + money(f.disc + f.mdisc) + T(' of discounts and free items', ' خصومات ومجاني') + (m.refunds ? T(', and ', '، ورُدّ ') + money(m.refunds) + T(' was refunded', ' للعملاء') : '') + '.');
  out.push(T('The ingredients for those orders cost ', 'تكلفة مكونات هذه الطلبات ') + money(f.cogs) + T(', so ', '، فتبقى ') + money(f.gp) + T(' was left — ', ' — ') + money(f.gp / Math.max(1, f.net) * 100) + T(' from every EGP 100.', ' من كل 100 ج.م.'));
  if (m.loss > 0) out.push(money(m.loss) + T(' was thrown away or went missing', ' أُهدر أو فُقد') + (lw ? T(', mostly ', '، أغلبه ') + nm(ing(lw.id).name) + ' (' + nm(REASONS[lw.reason]) + ')' : '') + '.');
  out.push(T('Today\'s share of rent, salaries and bills is ', 'نصيب اليوم من الإيجار والمرتبات والفواتير ') + money(f.opex) + T(', and card and app fees took ', '، وأخذت العمولات ') + money(f.fees) + '.');
  out.push(m.op >= 0 ? T('That leaves a profit from running the place of ', 'يتبقى ربح تشغيل قدره ') + money(m.op) + '.' : T('That is a loss of ', 'هذه خسارة قدرها ') + money(-m.op) + T(' so far today. Evenings are usually busier; it is one day, not a trend.', ' حتى الآن. المساء عادة أكثر ازدحامًا؛ إنه يوم واحد وليس اتجاهًا.'));
  out.push(T('This is profit on paper. The drawer only holds the cash; ', 'هذا ربح على الورق. الدرج يحوي النقد فقط؛ ') + money(m.notCash) + T(' paid by card, wallet, online or apps arrives in the bank later.', ' مدفوعة بالبطاقة أو المحفظة أو أونلاين أو التطبيقات تصل للبنك لاحقًا.'));
  if (top) out.push(T('Best seller: ', 'الأكثر مبيعًا: ') + pname(prod(top)) + ' (' + m.items[top].n + '). ' + (Math.abs(vs) > 0.03 ? T('Sales are ', 'المبيعات ') + (vs > 0 ? T('above', 'أعلى من') : T('below', 'أقل من')) + T(' a usual full day by ', ' اليوم المعتاد كاملًا بنسبة ') + pct(Math.abs(vs)) + T(' (the day is not over).', ' (اليوم لم ينتهِ).') : ''));
  if (m.late.length) out.push(T('Remember: ', 'تذكّر: ') + m.late.length + T(' supplier bill(s) are late, ', ' فاتورة مورد متأخرة بقيمة ') + money(m.late.reduce((a, i) => a + i.total, 0)) + '.');
  return out; }

/* ------------------------------------------------------------------ traffic lights */
function lights(d, m) { const f = m.f, be = breakEven(d), food = f.cogs / Math.max(1, f.net), lossP = m.loss / Math.max(1, f.net);
  const sh = (d.shifts || []).filter(x => x.counted != null).sort((a, b) => b.to - a.to)[0], lateOld = m.late.filter(i => Date.now() - i.due > 30 * DAY);
  const cnt = {}; d.audit.filter(a => a.act === 'count').forEach(a => { cnt[a.p.id] = Math.max(cnt[a.p.id] || 0, a.ts); });
  const notCounted = ING.filter(i => i.daily >= 0.01 && !(cnt[i.id] > Date.now() - 7 * DAY));
  const L = (g, y, r, v) => v === 'g' ? g : v === 'y' ? y : r;
  const mk = (title, v, value, why, next) => ({title, v, value, why, next});
  const out = [
    mk(T('Ingredient cost', 'تكلفة المكونات'), food <= 0.35 ? 'g' : food <= 0.42 ? 'y' : 'r', pct(food) + T(' of sales', ' من المبيعات'), T('Healthy for a café is up to 35%.', 'المعدل الصحي للكافيه حتى 35%.'), food <= 0.35 ? T('Nothing to do.', 'لا شيء مطلوب.') : T('Check Menu analysis for items that leave little, and recent price rises from suppliers.', 'راجع تحليل القائمة للأصناف قليلة الربح وزيادات أسعار الموردين.')),
    mk(T('Waste and missing stock', 'الهالك ونقص المخزون'), lossP <= 0.02 ? 'g' : lossP <= 0.04 ? 'y' : 'r', money(m.loss) + ' (' + pct(lossP) + ')', T('Up to 2% of sales is normal.', 'حتى 2% من المبيعات طبيعي.'), lossP <= 0.02 ? T('Nothing to do.', 'لا شيء مطلوب.') : T('Open Suspicious activity: 150 ml of vanilla went missing at this morning\'s count.', 'افتح النشاط المريب: نقص 150 مل فانيليا في جرد الصباح.')),
    mk(T('Cash drawer', 'درج النقد'), !sh || sh.diff === 0 ? 'g' : Math.abs(sh.diff) <= 20 ? 'y' : 'r', sh ? (sh.diff ? money(sh.diff) : T('matched', 'مطابق')) + ' · ' + sh.id : '—', T('Last closed shift: counted against what the till recorded.', 'آخر وردية مغلقة: مقارنة المعدود بالمسجل.'), !sh || !sh.diff ? T('Nothing to do.', 'لا شيء مطلوب.') : T('Recount with the cashier; see the case in Suspicious activity.', 'أعد العد مع الكاشير؛ راجع الحالة في النشاط المريب.')),
    mk(T('Supplier bills', 'فواتير الموردين'), !m.late.length ? 'g' : lateOld.length ? 'r' : 'y', money(m.unpaid.reduce((a, i) => a + i.total, 0)) + T(' unpaid', ' غير مدفوعة'), m.late.length + T(' late, ', ' متأخرة، ') + lateOld.length + T(' over 30 days late.', ' متأخرة أكثر من 30 يومًا.'), lateOld.length ? T('Pay or agree a date with PackPro: their bill is the oldest.', 'ادفع أو اتفق على موعد مع PackPro: فاتورتهم الأقدم.') : T('Pay before the due date to keep good prices.', 'ادفع قبل الموعد للحفاظ على الأسعار.')),
    mk(T('On track to break even this month', 'في الطريق لنقطة التعادل هذا الشهر'), be.pace >= be.month ? 'g' : be.pace >= be.month * 0.9 ? 'y' : 'r', money(be.soFar) + ' / ' + money(be.month), T('At this pace the month ends at about ', 'بهذا المعدل ينتهي الشهر عند حوالي ') + money(be.pace) + T(' (estimate).', ' (تقدير).'), be.pace >= be.month ? T('Keep going.', 'استمر.') : T('Push the quiet hours with offers.', 'نشّط الساعات الهادئة بالعروض.')),
    mk(T('Records up to date', 'السجلات محدّثة'), notCounted.length <= 3 ? 'g' : notCounted.length <= 8 ? 'y' : 'r', notCounted.length + T(' item(s) not counted this week', ' صنف لم يُجرد هذا الأسبوع'), T('Profit can only be trusted if stock is counted regularly.', 'لا يُوثق بالربح إلا إذا جُرد المخزون بانتظام.'), notCounted.length ? T('Count these this week: ', 'اجرد هذه هذا الأسبوع: ') + notCounted.slice(0, 5).map(i => nm(i.name)).join(', ') + (notCounted.length > 5 ? '…' : '') : T('Nothing to do.', 'لا شيء مطلوب.'))];
  return out; }

/* ------------------------------------------------------------------ "Where did my money go?" */
function moneyQuestions(d, m) { const f = m.f, cashIn = m.byPay.Cash || 0, yd = m.yest, mo = opexMonth(d), stockVal = f.invVal;
  const owe = m.unpaid.reduce((a, i) => a + i.total, 0);
  return [
    {q:T('Why is the cash in the drawer less than my sales?', 'لماذا النقد في الدرج أقل من مبيعاتي؟'), a:[T('Only cash sales go in the drawer: ', 'المبيعات النقدية فقط تدخل الدرج: ') + money(cashIn) + T(' of ', ' من ') + money(f.net) + '.',
      T('Card, wallet, online and app payments (', 'مدفوعات البطاقة والمحفظة والأونلاين والتطبيقات (') + money(m.notCash) + T(') go to the bank, usually 1–3 days later.', ') تذهب للبنك عادة بعد 1–3 أيام.'),
      d.shift ? T('The open drawer should hold ', 'الدرج المفتوح يجب أن يحوي ') + money(m.cashExp) + T(' = starting cash ', ' = المبلغ الافتتاحي ') + money(d.shift.float) + ' + ' + T('cash sales in this shift ', 'مبيعات نقدية في الوردية ') + money(d.shift.cash) + ' + ' + T('cash tips ', 'إكراميات ') + money(d.shift.tips) + '.' : '']},
    {q:T('Is my profit the same as my cash?', 'هل ربحي هو نفس النقد؟'), a:[T('No. Profit counts what you earned; cash is what you hold now.', 'لا. الربح هو ما كسبته؛ النقد هو ما في يدك الآن.'), T('Unpaid supplier bills (', 'فواتير موردين غير مدفوعة (') + money(owe) + T(') are costs already counted but not yet paid, so cash looks higher than it really is.', ') تكاليف محسوبة لم تُدفع بعد، فيبدو النقد أعلى من حقيقته.'), T('Stock on the shelves (', 'المخزون على الرفوف (') + money(stockVal) + T(') is money you paid that is not cash anymore.', ') أموال دفعتها ولم تعد نقدًا.')]},
    {q:T('Where does most of my money go each month?', 'أين يذهب أغلب مالي كل شهر؟'), a:d.expenses.filter(e => e.freq === 'month').sort((a, b) => b.amount - a.amount).map(e => nm(e.name) + ': ' + money(e.amount) + ' (' + pct(e.amount / mo) + T(' of fixed costs)', ' من التكاليف الثابتة)')).concat([T('Ingredients: about ', 'المكونات: حوالي ') + money(m.usual.cogs * 30) + T(' a month (estimate from the last 30 days).', ' شهريًا (تقدير من آخر 30 يومًا).')])},
    {q:T('How much do I owe right now?', 'كم أنا مديون الآن؟'), a:m.unpaid.map(i => i.no + ' · ' + i.supplier + ': ' + money(i.total) + (i.due < Date.now() ? T(' · late', ' · متأخرة') : T(' · due ', ' · تستحق ') + fmtDate(i.due, {day:'numeric', month:'short'}))).concat([T('Total: ', 'الإجمالي: ') + money(owe) + '. ' + T('Salaries for this month (', 'مرتبات هذا الشهر (') + money(salaryTotal(d)) + T(') are due at month end.', ') تستحق آخر الشهر.')])},
    {q:T('Why is today different from yesterday?', 'لماذا اليوم مختلف عن أمس؟'), a:yd ? [T('Yesterday: ', 'أمس: ') + yd.orders + T(' orders, ', ' طلبًا، ') + money(yd.gross - yd.refunds) + T(' from sales, waste ', ' مبيعات، هالك ') + money(yd.waste) + '.', T('Today so far: ', 'اليوم حتى الآن: ') + f.done.length + T(' orders, ', ' طلبًا، ') + money(f.net) + T(', waste and missing ', '، هالك ونقص ') + money(m.loss) + '.', T('The day is not over, so compare again after closing.', 'اليوم لم ينته؛ قارن مرة أخرى بعد الإغلاق.')] : []}]; }

/* ------------------------------------------------------------------ Ask my business: answers only from records, with the calculation */
function askBusiness(d, q) { const m = moneyToday(d), f = m.f, s = (q || '').toLowerCase(), has = (...w) => w.some(x => s.includes(x));
  const A = (text, calc, src, est) => ({text, calc:calc || [], src:src || '', est:!!est});
  if (!s.trim()) return null;
  if (has('profit', 'ربح', 'كسب', 'earn')) return A(T('Profit from running the place today: ', 'ربح التشغيل اليوم: ') + money(m.op) + T('. After setting aside income tax (estimate) you keep ', '. بعد تجنيب ضريبة الدخل (تقدير) يتبقى لك ') + money(m.final) + '.',
    [T('Money from sales ', 'دخل المبيعات ') + money(f.net), '− ' + T('ingredients ', 'المكونات ') + money(f.cogs), '− ' + T('waste and missing ', 'الهالك والنقص ') + money(m.loss), '− ' + T('running costs ', 'التشغيل ') + money(f.opex), '− ' + T('fees ', 'العمولات ') + money(f.fees), '= ' + money(m.op)], T('My money', 'أموالي'), true);
  if (has('cash', 'drawer', 'نقد', 'درج', 'كاش')) return A(d.shift ? T('The open drawer should hold ', 'يجب أن يحوي الدرج المفتوح ') + money(m.cashExp) + '.' : T('No shift is open.', 'لا توجد وردية مفتوحة.'),
    d.shift ? [T('Starting cash ', 'الافتتاحي ') + money(d.shift.float), '+ ' + T('cash sales ', 'المبيعات النقدية ') + money(d.shift.cash), '+ ' + T('cash tips ', 'الإكراميات ') + money(d.shift.tips)] : [], T('Point of sale · Till shifts', 'نقطة البيع · الورديات'));
  if (has('owe', 'bill', 'supplier', 'invoice', 'مديون', 'فاتور', 'مورد', 'دين')) return A(T('You owe suppliers ', 'عليك للموردين ') + money(m.unpaid.reduce((a, i) => a + i.total, 0)) + T(' in ', ' في ') + m.unpaid.length + T(' bills; ', ' فواتير؛ ') + m.late.length + T(' are late.', ' متأخرة.'),
    m.unpaid.map(i => i.no + ' ' + i.supplier + ' ' + money(i.total)), T('Purchasing · Accounting', 'المشتريات · المحاسبة'));
  if (has('best', 'top', 'popular', 'most sold', 'أكثر', 'افضل', 'أفضل')) { const t = m.top[0]; return t ? A(T('Best seller today: ', 'الأكثر مبيعًا اليوم: ') + pname(prod(t)) + ' (' + m.items[t].n + T(' sold, ', ' مباع، ') + money(m.items[t].rev) + ').', m.top.slice(0, 5).map(p => m.items[p].n + ' × ' + pname(prod(p))), T('Point of sale', 'نقطة البيع')) : A(T('No sales yet today.', 'لا مبيعات بعد اليوم.')); }
  if (has('waste', 'thrown', 'missing', 'هالك', 'هدر', 'ناقص', 'مفقود')) return A(T('Thrown away or missing today: ', 'الهالك والمفقود اليوم: ') + money(m.loss) + '.', [T('Waste ', 'الهالك ') + money(d.wasteCost), T('Missing at counts ', 'نقص الجرد ') + money(f.countLoss)], T('Inventory', 'المخزون'));
  if (has('sale', 'sold', 'revenue', 'مبيع', 'بعت', 'ايراد', 'إيراد')) return A(T('Money from sales today: ', 'دخل المبيعات اليوم: ') + money(f.net) + T(' from ', ' من ') + f.done.length + T(' orders. This is not profit.', ' طلبًا. هذا ليس ربحًا.'),
    [T('At menu prices ', 'بأسعار القائمة ') + money(f.gross), '− ' + T('discounts ', 'الخصومات ') + money(f.disc + f.mdisc), '− ' + T('refunds ', 'المرتجعات ') + money(m.refunds), '= ' + money(f.net)], T('Point of sale', 'نقطة البيع'));
  if (has('stock', 'inventory', 'مخزون', 'بضاع')) return A(T('Stock on the shelves is worth ', 'قيمة المخزون على الرفوف ') + money(f.invVal) + T(' at average purchase cost.', ' بمتوسط سعر الشراء.'), [], T('Inventory', 'المخزون'));
  if (has('break', 'تعادل')) { const be = breakEven(d); return A(T('You need about ', 'تحتاج حوالي ') + money(be.month) + T(' of sales a month to cover every fixed cost.', ' مبيعات شهريًا لتغطية التكاليف الثابتة.'), [T('Fixed costs ', 'التكاليف الثابتة ') + money(be.fixed), '÷ ' + T('share left per pound ', 'المتبقي من كل جنيه ') + be.margin.toFixed(2)], T('Business insights', 'رؤى العمل'), true); }
  if (has('salar', 'payroll', 'wage', 'مرتب', 'رواتب', 'أجور')) return A(T('Monthly salaries: ', 'المرتبات الشهرية: ') + money(salaryTotal(d)) + T(' for ', ' لـ ') + ON_PAYROLL(d).length + T(' workers.', ' عاملين.'), ON_PAYROLL(d).map(w => staffName(w) + ' ' + money(w.salary)), T('Staff', 'العاملون'));
  if (has('tip', 'إكرامي', 'اكرامي', 'بقشيش')) return A(T('Tips today: ', 'الإكراميات اليوم: ') + money(f.tips) + T('. Tips belong to the staff and are never counted as income.', '. الإكراميات للعاملين ولا تُحسب دخلًا.'), [], T('Point of sale', 'نقطة البيع'));
  if (has('expens', 'cost', 'rent', 'مصروف', 'مصاريف', 'تكلف', 'إيجار', 'ايجار')) return A(T('Fixed costs: ', 'التكاليف الثابتة: ') + money(opexMonth(d)) + T(' a month, ', ' شهريًا، ') + money(f.opex) + T(' today.', ' اليوم.'), d.expenses.filter(e => e.freq === 'month').map(e => nm(e.name) + ' ' + money(e.amount)), T('Financial reports', 'التقارير المالية'));
  if (has('yesterday', 'أمس', 'امبارح', 'إمبارح')) { const y = m.yest; return A(T('Yesterday: ', 'أمس: ') + y.orders + T(' orders and ', ' طلبًا و') + money(y.gross - y.refunds) + T(' from sales. Today so far: ', ' مبيعات. اليوم حتى الآن: ') + f.done.length + T(' orders and ', ' طلبًا و') + money(f.net) + '.', [], T('Financial reports', 'التقارير المالية')); }
  return A(T('I can only answer from your records, and I don\'t have a record for that. Try one of the suggested questions.', 'أجيب فقط من سجلاتك، ولا يوجد سجل لهذا السؤال. جرّب أحد الأسئلة المقترحة.'), [], '', false); }

/* ------------------------------------------------------------------ screen */
function myMoney(v) { const L = Lx, d = S.d, m = moneyToday(d), f = m.f, lvl = LVL();
  const pctOf = x => lvl === 'simple' ? '' : `<span class="tiny">${pct(x / Math.max(1, f.net))}</span>`;
  const row = (k, val, sign, cls) => { const open = S.mTrace === k, tr = open ? traceOf(d, k, m) : null;
    return `<div class="mrow ${cls || ''}"><button class="mrow-main" data-act="mTrace" data-arg="${k}" aria-expanded="${open}"><span class="mrow-name">${esc(lineName(k))}${lineSub(k) ? `<span class="tiny">${esc(lineSub(k))}</span>` : ''}</span>
      <span class="mrow-val">${sign || ''}${esc(money(Math.abs(val)))}${['gross', 'disc', 'refunds', 'net'].includes(k) ? '' : ' ' + pctOf(Math.abs(val))}</span></button>${HELP_KEYS[k] ? `<button class="help-q" data-act="mHelp" data-arg="${k}" aria-label="${L('What does this mean?', 'ما معنى هذا؟')}">?</button>` : '<span class="help-q-sp"></span>'}
      ${S.mHelp === k ? termHelp(k, m) : ''}${tr ? `<div class="trace"><p><b>${L('How:', 'الحساب:')}</b> ${esc(tr.how)}</p>${tr.rows.length ? `<ul>${tr.rows.map(r => `<li>${r.no ? `<button class="link" data-act="receiptOf" data-arg="${esc(r.no)}">${esc(r.a)}</button>` : esc(r.a)}<b>${esc(r.b)}</b></li>`).join('')}</ul>${tr.more > tr.rows.length ? `<span class="tiny">+${tr.more - tr.rows.length} ${L('more', 'أخرى')}</span>` : ''}` : ''}${tr.src ? `<span class="tiny">${L('Source: ', 'المصدر: ')}${esc(tr.src)}</span>` : ''}</div>` : ''}</div>`; };
  const ls = lights(d, m), qs = moneyQuestions(d, m), ans = S.askQ ? askBusiness(d, S.askQ) : null;
  const sugg = [T('How much profit did I make today?', 'كم ربحت اليوم؟'), T('How much cash should be in the drawer?', 'كم يجب أن يكون في الدرج؟'), T('How much do I owe suppliers?', 'كم أنا مديون للموردين؟'), T('What is my best seller?', 'ما الأكثر مبيعًا؟'), T('How much was wasted?', 'كم الهالك؟'), T('What is my break-even?', 'ما نقطة التعادل؟')];
  const dot = v2 => `<i class="tl tl-${v2}"></i>`;
  return `
  <div class="row" style="align-items:center;gap:10px"><div class="seg">${[['simple', T('Simple', 'بسيط')], ['detail', T('Detailed', 'مفصّل')], ['pro', T('Professional', 'احترافي')]].map(([k, n]) => `<button data-act="lvl" data-arg="${k}" aria-pressed="${lvl === k}">${esc(n)}</button>`).join('')}</div>
    <span class="tiny">${icon('clock', 14)} ${L('Figures as of ', 'الأرقام حتى ')}${nowTime().time} · ${L('they update with every sale', 'تتحدث مع كل بيع')}</span></div>
  <section class="card stack story"><h2 style="font-size:17px">${icon('spark', 18)} ${L('Your business today, in plain words', 'عملك اليوم بكلمات بسيطة')}</h2>${storyToday(d, m).map(p => `<p style="margin:0">${esc(p)}</p>`).join('')}</section>
  <div class="row">
    <section class="card stack" style="flex:3 1 460px"><div class="card-h" style="margin:0"><h2>${icon('coin', 18)} ${L('Where today\'s money went', 'أين ذهبت أموال اليوم')}</h2><span class="tiny">${L('Tap any line to see the records behind it', 'اضغط أي سطر لترى السجلات خلفه')}</span></div>
      <div class="mtable">${row('gross', f.gross)}${row('disc', f.disc + f.mdisc, '− ')}${row('refunds', m.refunds, '− ')}${row('net', f.net, '', 'sub')}${row('cogs', f.cogs, '− ')}${row('gp', f.gp, '', 'sub')}
        ${row('loss', m.loss, '− ')}${row('opex', f.opex, '− ')}${row('fees', f.fees, '− ')}${row('op', m.op, m.op < 0 ? '− ' : '', 'sub big')}
        <div class="mrow-note">${L('Profit from running the place is kept apart from what you finally keep, after tax.', 'ربح التشغيل منفصل عما يتبقى لك في النهاية بعد الضريبة.')}</div>
        ${row('tax', m.tax, '− ', 'est')}${row('np', m.final, m.final < 0 ? '− ' : '', 'sub big final')}</div>
      <p class="tiny" style="margin:0">${L('Not included: tips (', 'غير مشمول: الإكراميات (')}${esc(money(f.tips))}${L(') belong to the staff. Unpaid supplier bills: ', ') للعاملين. فواتير موردين غير مدفوعة: ')}${esc(money(m.unpaid.reduce((a, i) => a + i.total, 0)))}${L(' — counted as costs when the goods were used, still to be paid in cash.', ' — محسوبة كتكلفة عند استخدام البضاعة، ولم تُدفع نقدًا بعد.')}</p></section>
    <section class="card stack" style="flex:2 1 320px"><h2 style="font-size:16px">${L('Health check', 'فحص الصحة')}</h2>
      ${ls.map(x => `<div class="light"><div class="light-h">${dot(x.v)}<b>${esc(x.title)}</b><span class="light-v">${esc(x.value)}</span></div><span class="tiny">${esc(x.why)}</span><span class="light-next">${x.v === 'g' ? '' : '→ '}${esc(x.next)}</span></div>`).join('')}</section></div>
  <div class="row">
    <section class="card stack" style="flex:1 1 380px"><h2 style="font-size:16px">${icon('search', 18)} ${L('Where did my money go?', 'أين ذهبت أموالي؟')}</h2>
      ${qs.map((x, i) => `<div class="qa"><button class="qa-q" data-act="mQ" data-arg="${i}" aria-expanded="${S.mQ === String(i)}">${esc(x.q)}</button>${S.mQ === String(i) ? `<ul>${x.a.filter(Boolean).map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}</div>`).join('')}</section>
    <section class="card stack" style="flex:1 1 380px"><h2 style="font-size:16px">${icon('bell', 18)} ${L('Ask my business', 'اسأل عملك')}</h2>
      <p class="tiny" style="margin:0">${L('Answers come only from your records and show the calculation. If there is no record, it says so instead of guessing.', 'الإجابات من سجلاتك فقط وتعرض الحساب. إذا لم يوجد سجل، يقول ذلك بدل التخمين.')}</p>
      <div style="display:flex;gap:8px"><input class="input" data-bind="askIn" value="${esc(S.askIn)}" placeholder="${L('Type a question…', 'اكتب سؤالًا…')}" style="flex:1"><button class="btn btn-primary" data-act="ask">${L('Ask', 'اسأل')}</button></div>
      <div class="chips">${sugg.map(q => `<button class="chip" data-act="askS" data-arg="${esc(q)}">${esc(q)}</button>`).join('')}</div>
      ${ans ? `<div class="answer"><span class="tiny">${esc(S.askQ)}</span><p style="margin:4px 0">${esc(ans.text)}${ans.est ? ` <span class="status muted">${L('Estimate', 'تقدير')}</span>` : ''}</p>${ans.calc.length ? `<div class="calc">${ans.calc.map(c => `<div>${esc(c)}</div>`).join('')}</div>` : ''}${ans.src ? `<span class="tiny">${L('From: ', 'من: ')}${esc(ans.src)}</span>` : ''}</div>` : ''}</section></div>`; }

if (typeof module !== 'undefined') module.exports = {moneyToday, askBusiness, lights, storyToday, moneyQuestions, traceOf};
