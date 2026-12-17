/* BrewLedger demo – customers (loaded after insights.js): phone sign-in, points and levels, birthday reward, visit streak,
   "your usual", online payment, ratings and complaints, a wait-time promise and the drink-of-the-week vote.
   The owner's Customers screen shows members, complaints, the vote and simple ideas to bring people back. */
'use strict';

const LEVELS = [{k:'bronze', min:0, en:'Bronze', ar:'برونزي'}, {k:'silver', min:500, en:'Silver', ar:'فضي'}, {k:'gold', min:1500, en:'Gold', ar:'ذهبي'}];
const REWARDS = [{id:'r1', pts:120, pid:'espresso'}, {id:'r2', pts:250, pid:'latteM'}, {id:'r3', pts:300, pid:'chkSand'}];
const DEMO_OTP = '0000';
FEES.Online = FEES.Online || 0.02;
const levelOf = c => LEVELS.filter(l => c.life >= l.min).pop();
const nextLevel = c => LEVELS.find(l => l.min > c.life);
const custOf = (d, id) => (d.customers || []).find(c => c.id === id);
const custName = c => typeof c.name === 'string' ? c.name : nm(c.name);
function weekStreak(c) { const wk = ts => Math.floor((dayStart(ts) - 4 * DAY) / (7 * DAY)), now = wk(Date.now()), set = new Set(c.visits.map(wk));
  let n = 0, w = set.has(now) ? now : now - 1; while (set.has(w)) { n++; w--; } return {n, thisWeek:set.has(now)}; }
const bdayThisMonth = c => c.bday && Number(c.bday.slice(0, 2)) === new Date().getMonth() + 1;
const promiseMin = d => Math.min(20, 4 + 2 * d.tickets.filter(t => t.status !== 'ready').length);

function seedCustomers(s, t0, now) {
  const m = pad(new Date(now).getMonth() + 1), v = (...ago) => ago.map(a => t0 - a * DAY + 10 * 36e5);
  s.customers = [
    {id:'C1', name:{en:'Nour A.', ar:'نور أ.'}, phone:'+20 100 555 0101', pts:340, life:1620, visits:v(1, 3, 8, 9, 15, 17, 22, 29, 36), bday:m + '-24', spend:4380, usual:[{pid:'latteM', count:1, oat:true}], fav:'latteM'},
    {id:'C2', name:{en:'Ahmed K.', ar:'أحمد ك.'}, phone:'+20 101 555 0102', pts:95, life:610, visits:v(2, 9, 16, 30), bday:'03-02', spend:1720, usual:[{pid:'chkSand', count:1}, {pid:'friesR', count:1}], fav:'chkSand'},
    {id:'C3', name:{en:'Laila M.', ar:'ليلى م.'}, phone:'+20 102 555 0103', pts:180, life:420, visits:v(0, 6, 13), bday:'11-11', spend:980, usual:[{pid:'icedVanL', count:1}], fav:'icedVanL'},
    {id:'C4', name:{en:'Omar S.', ar:'عمر س.'}, phone:'+20 106 555 0104', pts:60, life:260, visits:v(41, 48, 55), bday:'07-19', spend:690, usual:[{pid:'espresso', count:2}], fav:'espresso'},
    {id:'C5', name:{en:'Yara H.', ar:'يارا ح.'}, phone:'+20 109 555 0105', pts:510, life:2210, visits:v(0, 2, 4, 7, 9, 11, 14, 16, 21, 23), bday:'01-30', spend:6120, usual:[{pid:'caramelM', count:1}], fav:'caramelM'},
    {id:'C6', name:{en:'Hassan F.', ar:'حسن ف.'}, phone:'+20 111 555 0106', pts:30, life:150, visits:v(34, 62), bday:'09-05', spend:310, usual:[{pid:'mochaM', count:1}], fav:'mochaM'}];
  s.feedback = [
    {id:'FB-1', ts:t0 + 9.6 * 36e5, cust:'C3', no:'#1014', stars:2, text:{en:'Waited 25 minutes for an iced vanilla latte.', ar:'انتظرت 25 دقيقة لآيس فانيليا لاتيه.'}, status:'open'},
    {id:'FB-2', ts:t0 - DAY + 19 * 36e5, cust:'C2', no:'#0988', stars:3, text:{en:'Fries were cold.', ar:'البطاطس كانت باردة.'}, status:'open'},
    {id:'FB-3', ts:t0 + 8.4 * 36e5, cust:'C1', no:'#1006', stars:5, text:{en:'Best oat latte in the area!', ar:'أفضل لاتيه بالشوفان في المنطقة!'}, status:'done'},
    {id:'FB-4', ts:t0 - 2 * DAY + 13 * 36e5, cust:'C5', no:'#0921', stars:5, text:{en:'Sara at the till is always kind.', ar:'سارة على الكاشير لطيفة دائمًا.'}, status:'done'},
    {id:'FB-5', ts:t0 - 3 * DAY + 11 * 36e5, cust:'C4', no:'#0874', stars:4, text:'', status:'done'}];
  s.votes = {caramelM:14, icedVanL:21, mochaM:9, chkSand:17};
  s.voteFor = ['caramelM', 'icedVanL', 'mochaM', 'chkSand'];
  s.winback = {};
}

Object.assign(AUDIT, {
  fbReply:p => T('Answered a complaint from ', 'ردّ على شكوى من ') + p.name + (p.pts ? T(' and gave ', ' ومنح ') + p.pts + T(' points', ' نقطة') : ''),
  winback:p => T('Sent a "we miss you" offer to ', 'أرسل عرض "وحشتنا" إلى ') + p.n + T(' customer(s)', ' عميل'),
  dotw:p => T('Made ', 'جعل ') + p.name + T(' the drink of the week', ' مشروب الأسبوع')
});

/* Points for paid orders from a signed-in customer; an apology bonus if the order was later than promised. */
const _qorder = Actions.qorder, _qpay = Actions.qpay, _bar = Actions.bar;
Object.assign(Actions, {
  qorder(d, S, user, table, cart) { const id = _qorder(d, S, user, table, cart); if (id) { const o = d.qorders.find(x => x.id === id); o.cust = S.me || null; o.promise = promiseMin(d); } return id; },
  qpay(d, S, user, id, pay) { const msg = _qpay(d, S, user, id, pay); const o = d.qorders.find(x => x.id === id), c = o && o.cust && custOf(d, o.cust);
    if (msg != null && c) { const so = d.orders.find(x => x.no === o.no), pts = Math.floor(so.revenue / 10); c.pts += pts; c.life += pts; c.spend += so.revenue; c.visits.push(Date.now()); c.usual = clone(o.cart); o.pts = pts; }
    return msg; },
  bar(d, S, user, no, st) { const r = _bar(d, S, user, no, st); if (st === 'ready') { const o = d.qorders.find(x => x.no === no), c = o && o.cust && custOf(d, o.cust);
      if (c && !o.late && Date.now() > o.ts + o.promise * 6e4) { o.late = 20; c.pts += 20; } } return r; },
  custSignIn(d, S, user) { const ph = (S.cPhone || '').replace(/[^\d+]/g, ''); if (ph.length < 8 || S.cCode !== DEMO_OTP) return null;
    d.customers = d.customers || []; let c = d.customers.find(x => x.phone.replace(/[^\d+]/g, '').endsWith(ph.slice(-8)));
    if (!c) { c = {id:'C' + (d.customers.length + 1), name:(S.cName || '').trim() || T('Guest', 'ضيف'), phone:S.cPhone, pts:25, life:25, visits:[], bday:S.cBday || '', spend:0, usual:null, fav:null, joined:Date.now()}; d.customers.push(c); }
    S.me = c.id; return c.joined ? T('Welcome! 25 points to start.', 'أهلًا! 25 نقطة للبداية.') : T('Welcome back, ', 'أهلًا بعودتك، ') + custName(c) + '!'; },
  qpayOnline(d, S, user, id) { const r = Actions.qpay(d, S, 'Cashier', id, 'Online'); if (r == null) return null; S.receipt = null; return T('Paid online. Your order went straight to the bar and kitchen.', 'تم الدفع أونلاين. ذهب طلبك مباشرة للبار والمطبخ.'); },
  redeem(d, S, user, rid) { const c = custOf(d, S.me), r = REWARDS.find(x => x.id === rid); if (!c || !r || c.pts < r.pts) return null; c.pts -= r.pts;
    const code = 'R-' + hash(c.id + Date.now()).slice(0, 5).toUpperCase(); (d.rewards = d.rewards || []).push({code, cust:c.id, pid:r.pid, ts:Date.now()});
    return T('Show this code at the cashier: ', 'اعرض هذا الكود على الكاشير: ') + code + ' · ' + pname(prod(r.pid)) + T(' on the house.', ' مجانًا.'); },
  rate(d, S, user, id) { const o = d.qorders.find(x => x.id === id), n = Number(S.fbStars); if (!o || !(n >= 1 && n <= 5) || o.rated) return null; o.rated = n;
    d.feedback = d.feedback || []; d.feedback.unshift({id:'FB-' + (d.feedback.length + 1), ts:Date.now(), cust:o.cust || null, no:o.no || o.id, stars:n, text:(S.fbText || '').trim(), status:n <= 3 ? 'open' : 'done'});
    return n <= 3 ? T('Sorry about that. The manager will see your note today.', 'نأسف لذلك. سيرى المدير ملاحظتك اليوم.') : T('Thank you!', 'شكرًا لك!'); },
  vote(d, S, user, pid) { if (!(d.voteFor || []).includes(pid)) return null; d.votes[pid] = (d.votes[pid] || 0) + 1; return T('Vote counted. The winner is announced on Sunday.', 'تم احتساب صوتك. يُعلن الفائز يوم الأحد.'); },
  fbReply(d, S, user, id, pts) { const f = (d.feedback || []).find(x => x.id === id); if (!f || f.status !== 'open' || !['Owner', 'Manager'].includes(user)) return null;
    const c = f.cust && custOf(d, f.cust), give = pts && c ? 50 : 0; if (give) c.pts += give; f.status = 'done'; f.reply = {by:user, ts:Date.now(), text:(S.fbReply || '').trim(), pts:give};
    log(d, user, 'fbReply', {name:c ? custName(c) : T('a guest', 'ضيف'), pts:give}); return T('Marked as handled.', 'تم التعامل معها.') + (give ? T(' 50 points were added to their account as an apology.', ' أُضيفت 50 نقطة لحسابه كاعتذار.') : ''); },
  winback(d, S, user) { if (!['Owner', 'Manager'].includes(user)) return null; const list = lapsed(d).filter(c => !(d.winback || {})[c.id]); if (!list.length) return null;
    d.winback = d.winback || {}; list.forEach(c => { d.winback[c.id] = Date.now(); c.pts += 30; }); log(d, user, 'winback', {n:list.length});
    return T('Sent to ', 'أُرسل إلى ') + list.length + T(' customer(s): "We miss you, 30 points are waiting." (In the demo nothing is really sent.)', ' عميل: "وحشتنا، 30 نقطة بانتظارك." (في العرض لا يُرسل شيء فعليًا.)'); },
  dotw(d, S, user) { if (user !== 'Owner') return null; const pid = Object.keys(d.votes).sort((a, b) => d.votes[b] - d.votes[a])[0]; d.dotw = pid; log(d, user, 'dotw', {name:pname(prod(pid))});
    return pname(prod(pid)) + T(' is the drink of the week. Customers see it at the top of the QR menu.', ' هو مشروب الأسبوع. يراه العملاء أعلى قائمة QR.'); }
});
const lapsed = d => (d.customers || []).filter(c => c.visits.length && Date.now() - Math.max(...c.visits) > 30 * DAY);

/* ------------------------------------------------------------------ customer phone page */
function custExtra(st) { const L = Lx, d = S.d, c = S.me && custOf(d, S.me);
  if (st) { const o = st.o; let h = '';
    if (st.step >= 0 && st.step < 3 && o.promise) { const left = Math.ceil((o.ts + o.promise * 6e4 - Date.now()) / 6e4);
      h += `<section class="card cust-promise">${icon('clock', 18)} ${left > 0 ? L('Ready in about ', 'جاهز خلال حوالي ') + left + L(' min', ' دقيقة') : L('Taking longer than promised, sorry.', 'يستغرق أكثر من الموعد، نعتذر.')}${c ? ' · ' + L('if we are late, you get 20 points', 'إذا تأخرنا تحصل على 20 نقطة') : ''}</section>`; }
    if (o.late) h += `<section class="card cust-promise">${L('We were late. 20 points were added to your account.', 'تأخرنا. أُضيفت 20 نقطة لحسابك.')}</section>`;
    if (o.pts) h += `<section class="card cust-promise">${icon('star', 18)} ${L('You earned ', 'ربحت ')}${o.pts}${L(' points with this order.', ' نقطة بهذا الطلب.')}</section>`;
    if (st.step >= 3 && !o.rated) h += `<section class="card stack"><b>${L('How was it?', 'كيف كان طلبك؟')}</b><div class="stars">${[1, 2, 3, 4, 5].map(n => `<button class="star-btn" data-act="fbStar" data-arg="${n}" aria-pressed="${Number(S.fbStars) >= n}" aria-label="${n}">★</button>`).join('')}</div>
      <input class="input" data-bind="fbText" value="${esc(S.fbText)}" placeholder="${L('Anything we should know? (optional)', 'هل هناك ما يجب أن نعرفه؟ (اختياري)')}"><button class="btn btn-primary" data-act="rate" data-arg="${o.id}">${L('Send', 'إرسال')}</button></section>`;
    if (o.rated) h += `<section class="card cust-promise">${L('Thanks for your rating', 'شكرًا لتقييمك')} ${'★'.repeat(o.rated)}</section>`;
    if (st.step === 0 && o.status === 'awaiting') h += `<section class="card stack"><b>${L('Skip the queue: pay now', 'تخطَّ الطابور: ادفع الآن')}</b><p class="tiny" style="margin:0">${L('Demo payment: no card details are asked for and nothing is charged.', 'دفع تجريبي: لا تُطلب بيانات بطاقة ولا يُخصم شيء.')}</p>
      <button class="btn btn-primary" data-act="payOnline" data-arg="${o.id}">${icon('wallet', 18)} ${L('Pay ', 'ادفع ')}${esc(money(o.total))}${L(' online', ' أونلاين')}</button></section>`;
    return h; }
  const dotw = d.dotw && prod(d.dotw), voted = S.voted;
  const vote = `<section class="card stack"><b>${icon('star', 16)} ${L('Vote for next week\'s drink of the week', 'صوّت لمشروب الأسبوع القادم')}</b>${voted ? `<span class="tiny">${L('Thanks for voting!', 'شكرًا لتصويتك!')}</span>` : `<div class="chips">${(d.voteFor || []).map(pid => `<button class="chip" data-act="vote" data-arg="${pid}">${esc(pname(prod(pid)))}</button>`).join('')}</div>`}</section>`;
  const promo = dotw ? `<section class="card cust-promise">${icon('spark', 18)} ${L('Drink of the week: ', 'مشروب الأسبوع: ')}<b>${esc(pname(dotw))}</b></section>` : '';
  if (!c) return `${promo}<section class="card stack"><b>${L('Collect points with your phone number', 'اجمع النقاط برقم هاتفك')}</b><span class="tiny">${L('1 point for every EGP 10 · free drinks · a birthday treat', 'نقطة لكل 10 ج.م · مشروبات مجانية · هدية عيد الميلاد')}</span>
    ${S.signOpen ? `<label class="field">${L('Phone number', 'رقم الهاتف')}<input class="input" type="tel" inputmode="tel" data-bind="cPhone" value="${esc(S.cPhone)}" placeholder="010 1234 5678"></label>
      <label class="field">${L('Your first name (new members)', 'اسمك الأول (للأعضاء الجدد)')}<input class="input" data-bind="cName" value="${esc(S.cName)}"></label>
      <label class="field">${L('Code sent by SMS', 'الكود المرسل برسالة')} <span class="tiny">(${L('demo code', 'كود تجريبي')} ${DEMO_OTP})</span><input class="input" inputmode="numeric" data-bind="cCode" value="${esc(S.cCode)}"></label>
      <button class="btn btn-primary" data-act="custSignIn">${L('Sign in', 'دخول')}</button>
      <p class="tiny" style="margin:0">${L('Try ', 'جرّب ')}0100 555 0101 ${L('to see a regular customer.', 'لرؤية عميل دائم.')}</p>` : `<button class="btn btn-outline" data-act="signOpen">${L('Sign in or join', 'دخول أو اشتراك')}</button>`}</section>${vote}`;
  const lv = levelOf(c), nx = nextLevel(c), sk = weekStreak(c);
  return `${promo}<section class="card stack loyalty"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>${L('Hi ', 'أهلًا ')}${esc(custName(c))}</b><span class="status ${lv.k === 'gold' ? 'low' : 'muted'}">${esc(nm(lv))}</span></div>
    <div class="pts"><b>${c.pts}</b> ${L('points', 'نقطة')}</div>${nx ? `<span class="mini-bar"><i style="width:${Math.round((c.life - lv.min) / (nx.min - lv.min) * 100)}%"></i></span><span class="tiny">${nx.min - c.life} ${L('more points to ', 'نقطة أخرى للوصول إلى ')}${esc(nm(nx))}</span>` : `<span class="tiny">${L('Top level: free extra shot on every drink', 'أعلى مستوى: شوت إضافي مجاني مع كل مشروب')}</span>`}
    ${sk.n ? `<span>🔥 ${sk.n} ${L('week(s) in a row', 'أسبوع متتالي')}${sk.thisWeek ? '' : ' · ' + L('visit this week to keep it', 'زرنا هذا الأسبوع للحفاظ عليها')}</span>` : ''}
    ${bdayThisMonth(c) ? `<span class="cust-bday">🎂 ${L('Happy birthday month! A free drink is waiting: show this page at the cashier.', 'شهر عيد ميلاد سعيد! مشروب مجاني بانتظارك: اعرض هذه الصفحة على الكاشير.')}</span>` : ''}
    ${c.usual ? `<button class="btn btn-primary" data-act="usual">${L('Order my usual: ', 'اطلب المعتاد: ')}${esc(c.usual.map(itemLabel).join(' + '))}</button>` : ''}
    <div class="chips">${REWARDS.map(r => `<button class="chip" data-act="redeem" data-arg="${r.id}" ${c.pts < r.pts ? 'disabled' : ''}>${esc(pname(prod(r.pid)))} · ${r.pts} ${L('pts', 'نقطة')}</button>`).join('')}</div>
    <button class="btn btn-sm btn-outline" data-act="signOut" style="align-self:flex-start">${L('Sign out', 'خروج')}</button></section>${vote}`; }

/* ------------------------------------------------------------------ owner screen */
function customersScreen(v) { const L = Lx, d = S.d, cs = d.customers || [], fb = d.feedback || [], open = fb.filter(f => f.status === 'open'), lap = lapsed(d), owner = S.role === 'Owner';
  const rated = fb.filter(f => f.stars), avg = rated.reduce((a, f) => a + f.stars, 0) / Math.max(1, rated.length), back = cs.filter(c => c.visits.length >= 2).length / Math.max(1, cs.length);
  const votes = Object.keys(d.votes || {}).sort((a, b) => d.votes[b] - d.votes[a]), vMax = Math.max(1, ...votes.map(k => d.votes[k]));
  const last = c => c.visits.length ? Math.max(...c.visits) : null;
  return `
  <div class="kpis">${[[T('Members', 'الأعضاء'), cs.length, T('signed up with their phone', 'مسجلون برقم الهاتف')], [T('Come back', 'يعودون'), pct(back), T('visited 2 times or more', 'زاروا مرتين أو أكثر')],
    [T('Average rating', 'متوسط التقييم'), avg.toFixed(1) + ' ★', rated.length + T(' ratings', ' تقييم')], [T('Open complaints', 'شكاوى مفتوحة'), open.length, T('answer within a day', 'رد خلال يوم')]]
    .map(([a, b, c2]) => `<div class="kpi card"><span class="tiny">${esc(a)}</span><b style="font-size:26px">${esc(String(b))}</b><span class="tiny">${esc(c2)}</span></div>`).join('')}</div>
  <section class="card flush"><div class="card-h"><h2>${icon('bell', 18)} ${L('Ratings and complaints', 'التقييمات والشكاوى')}</h2><span class="tiny">${L('3 stars or less opens a complaint', '3 نجوم أو أقل تفتح شكوى')}</span></div>
    <div class="table-wrap"><table class="t rt"><tbody>${fb.map(f => { const c = f.cust && custOf(d, f.cust); return `<tr><td class="lead"><span class="cell-main">${'★'.repeat(f.stars)}<span class="muted">${'★'.repeat(5 - f.stars)}</span> · ${esc(c ? custName(c) : T('Guest', 'ضيف'))} · ${esc(f.no)}</span>
      <div class="cell-sub">${esc(fmtDate(f.ts))}${f.text ? ' · “' + esc(typeof f.text === 'string' ? f.text : nm(f.text)) + '”' : ''}${f.reply ? ' · ' + L('answered by ', 'ردّ ') + esc(userName(f.reply.by)) + (f.reply.text ? ': ' + esc(f.reply.text) : '') + (f.reply.pts ? ' (+' + f.reply.pts + L(' points', ' نقطة') + ')' : '') : ''}</div></td>
      <td style="text-align:end">${f.status === 'open' && ['Owner', 'Manager'].includes(S.role) ? `<span style="display:inline-flex;gap:6px;flex-wrap:wrap;justify-content:flex-end"><button class="btn btn-sm btn-primary" data-act="fbReply" data-arg="${f.id}|1">${L('Handled + 50 points', 'تم + 50 نقطة')}</button><button class="btn btn-sm btn-outline" data-act="fbReply" data-arg="${f.id}|0">${L('Handled', 'تم')}</button></span>`
        : `<span class="status ${f.status === 'open' ? 'out' : 'ok'}">${f.status === 'open' ? L('Open', 'مفتوحة') : L('Done', 'تمت')}</span>`}</td></tr>`; }).join('')}</tbody></table></div>
    ${open.length && ['Owner', 'Manager'].includes(S.role) ? `<div style="padding:0 var(--pad) var(--pad)"><input class="input" data-bind="fbReply" value="${esc(S.fbReply)}" placeholder="${L('Note on what you did (optional), e.g. called her and apologised', 'ملاحظة بما فعلته (اختياري)، مثل: اتصلت بها واعتذرت')}"></div>` : ''}</section>
  <div class="row">
    <section class="card stack" style="flex:1 1 340px"><h2 style="font-size:16px">${icon('star', 18)} ${L('Drink of the week vote', 'تصويت مشروب الأسبوع')}</h2>
      ${votes.map(k => `<div><div style="display:flex;justify-content:space-between"><span>${esc(pname(prod(k)))}</span><b>${d.votes[k]}</b></div><span class="mini-bar"><i style="width:${d.votes[k] / vMax * 100}%"></i></span></div>`).join('')}
      ${d.dotw ? `<span class="tiny">${L('Now showing: ', 'المعروض الآن: ')}${esc(pname(prod(d.dotw)))}</span>` : ''}${owner ? `<button class="btn btn-outline" data-act="dotw" style="align-self:flex-start">${L('Make the winner the drink of the week', 'اجعل الفائز مشروب الأسبوع')}</button>` : ''}</section>
    <section class="card stack" style="flex:1 1 340px"><h2 style="font-size:16px">${icon('spark', 18)} ${L('Ideas that bring people back', 'أفكار تعيد العملاء')}</h2>
      <ul style="margin:0;padding-inline-start:20px;display:flex;flex-direction:column;gap:6px">
        <li>${L('Points on every order and free drinks at 120, 250 and 300 points (already on).', 'نقاط على كل طلب ومشروبات مجانية عند 120 و250 و300 نقطة (مفعّل).')}</li>
        <li>${L('A free drink in the birthday month (already on).', 'مشروب مجاني في شهر الميلاد (مفعّل).')}</li>
        <li>${L('A week streak: customers see how many weeks in a row they came.', 'سلسلة الأسابيع: يرى العميل كم أسبوعًا متتاليًا زارنا.')}</li>
        <li>${L('A wait-time promise: 20 points if the order is late.', 'وعد بوقت الانتظار: 20 نقطة إذا تأخر الطلب.')}</li>
        <li>${lap.length} ${L('customer(s) have not come for 30 days or more: ', 'عميل لم يأتِ منذ 30 يومًا أو أكثر: ')}${esc(lap.map(custName).join(', ') || '—')}</li></ul>
      ${lap.some(c => !(d.winback || {})[c.id]) && ['Owner', 'Manager'].includes(S.role) ? `<button class="btn btn-outline" data-act="winback" style="align-self:flex-start">${L('Send them "we miss you" + 30 points', 'أرسل لهم "وحشتنا" + 30 نقطة')}</button>` : `<span class="tiny">${L('Win-back offer sent.', 'تم إرسال عرض العودة.')}</span>`}</section></div>
  <section class="card flush"><div class="card-h"><h2>${icon('user', 18)} ${L('Members', 'الأعضاء')}</h2><span class="tiny">${L('Phone numbers are visible to the owner and manager only', 'أرقام الهواتف يراها المالك والمدير فقط')}</span></div>
    <div class="table-wrap"><table class="t rt"><thead><tr><th>${L('Customer', 'العميل')}</th><th>${L('Level', 'المستوى')}</th><th class="num">${L('Points', 'النقاط')}</th><th class="num">${L('Visits', 'الزيارات')}</th><th>${L('Last visit', 'آخر زيارة')}</th><th>${L('Favourite', 'المفضل')}</th><th class="num">${L('Spent', 'أنفق')}</th></tr></thead>
    <tbody>${cs.slice().sort((a, b) => b.spend - a.spend).map(c => `<tr><td class="lead"><span class="cell-main">${esc(custName(c))}${bdayThisMonth(c) ? ' 🎂' : ''}</span><div class="cell-sub">${esc(c.phone)}</div></td><td data-label="${L('Level', 'المستوى')}">${esc(nm(levelOf(c)))}</td><td class="num" data-label="${L('Points', 'النقاط')}">${c.pts}</td>
      <td class="num" data-label="${L('Visits', 'الزيارات')}">${c.visits.length}</td><td data-label="${L('Last visit', 'آخر زيارة')}" class="${last(c) && Date.now() - last(c) > 30 * DAY ? 'tone-bad' : ''}">${last(c) ? esc(fmtDate(last(c), {day:'numeric', month:'short'})) : '—'}</td><td data-label="${L('Favourite', 'المفضل')}">${c.fav ? esc(pname(prod(c.fav))) : '—'}</td><td class="num" data-label="${L('Spent', 'أنفق')}">${esc(money(c.spend))}</td></tr>`).join('')}</tbody></table></div></section>`; }

if (typeof module !== 'undefined') module.exports = {seedCustomers, levelOf, weekStreak, lapsed};
