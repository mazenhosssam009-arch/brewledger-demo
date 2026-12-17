/* BrewLedger demo – calculation logic (no DOM). DEMONSTRATION DATA ONLY.
   Every text the screens show goes through T(english, arabic) so the demo can switch language. */
'use strict';
const DATA_V = 8; // bump when the sample data changes: every device and the live copy reseed once

let LANG = 'en';
function setLang(l) { LANG = l === 'ar' ? 'ar' : 'en'; }
const T = (en, ar) => (LANG === 'ar' && ar != null ? ar : en);
const nm = x => (x == null ? '' : typeof x === 'string' ? x : T(x.en, x.ar)); // a {en, ar} name or a plain string

/* ------------------------------------------------------------------ master data */
const ING = [
  {id:'beans',name:{en:'Coffee beans',ar:'بن القهوة'},cat:'Coffee',loc:'dry',unit:'g',min:2000,max:9000,daily:1500,lead:2,stock:6000,cost:0.75,sup:'delta',
   codes:[{c:'6221031000012',pack:{en:'Bag 1 kg',ar:'كيس 1 كجم'},size:1000}]},
  {id:'milk',name:{en:'Full-cream milk',ar:'حليب كامل الدسم'},cat:'Dairy',loc:'fridge',unit:'ml',min:10000,max:45000,daily:14000,lead:1,stock:30000,cost:0.04,sup:'nile',
   codes:[{c:'6223001360015',pack:{en:'Carton 1 L',ar:'كرتونة 1 لتر'},size:1000},{c:'6223001360992',pack:{en:'Box 12 × 1 L',ar:'صندوق 12 × 1 لتر'},size:12000}]},
  {id:'oat',name:{en:'Oat milk',ar:'حليب الشوفان'},cat:'Dairy',loc:'fridge',unit:'ml',min:3000,max:9000,daily:900,lead:3,stock:3200,cost:0.11,sup:'nile',
   codes:[{c:'7394376616501',pack:{en:'Carton 1 L',ar:'كرتونة 1 لتر'},size:1000}]},
  {id:'caramel',name:{en:'Caramel syrup',ar:'شراب الكراميل'},cat:'Syrups',loc:'bar',unit:'ml',min:750,max:3000,daily:350,lead:4,stock:1000,cost:0.40,sup:'nile',
   codes:[{c:'3052911210014',pack:{en:'Bottle 750 ml',ar:'زجاجة 750 مل'},size:750}]},
  {id:'vanilla',name:{en:'Vanilla syrup',ar:'شراب الفانيليا'},cat:'Syrups',loc:'bar',unit:'ml',min:750,max:2000,daily:250,lead:4,stock:2600,cost:0.38,sup:'nile',
   codes:[{c:'3052911220013',pack:{en:'Bottle 750 ml',ar:'زجاجة 750 مل'},size:750}]},
  {id:'choc',name:{en:'Chocolate sauce',ar:'صوص الشوكولاتة'},cat:'Sauces',loc:'bar',unit:'ml',min:600,max:2400,daily:300,lead:3,stock:0,cost:0.30,sup:'nile',
   codes:[{c:'6221007040011',pack:{en:'Bottle 2 L',ar:'زجاجة 2 لتر'},size:2000}]},
  {id:'cup12',name:{en:'Cup 12 oz',ar:'كوب 12 أونصة'},cat:'Packaging',loc:'back',unit:'pc',min:200,max:1000,daily:55,lead:5,stock:420,cost:1.5,sup:'pack',
   codes:[{c:'6290000120127',pack:{en:'Sleeve of 50',ar:'رزمة 50 كوب'},size:50}]},
  {id:'cup16',name:{en:'Cup 16 oz',ar:'كوب 16 أونصة'},cat:'Packaging',loc:'back',unit:'pc',min:200,max:800,daily:25,lead:5,stock:200,cost:1.8,sup:'pack',
   codes:[{c:'6290000160123',pack:{en:'Sleeve of 50',ar:'رزمة 50 كوب'},size:50}]},
  {id:'lid',name:{en:'Lid (12/16 oz)',ar:'غطاء (12/16 أونصة)'},cat:'Packaging',loc:'back',unit:'pc',min:300,max:1500,daily:80,lead:5,stock:600,cost:0.5,sup:'pack',
   codes:[{c:'6290000990010',pack:{en:'Sleeve of 100',ar:'رزمة 100 غطاء'},size:100}]},
  {id:'sugar',name:{en:'Sugar sachets',ar:'أكياس سكر'},cat:'Condiments',loc:'dry',unit:'g',min:2000,max:8000,daily:400,lead:2,stock:5000,cost:0.03,sup:'delta',
   codes:[{c:'6221155010017',pack:{en:'Box 1 kg',ar:'علبة 1 كجم'},size:1000}]},
  {id:'hazel',name:{en:'Hazelnut syrup',ar:'شراب البندق'},cat:'Syrups',loc:'bar',unit:'ml',min:0,max:1500,daily:0.0001,lead:4,stock:1500,cost:0.42,sup:'nile',
   codes:[{c:'3052911230012',pack:{en:'Bottle 750 ml',ar:'زجاجة 750 مل'},size:750}]},
  {id:'bun',name:{en:'Brioche bun',ar:'خبز بريوش'},cat:'Bakery',loc:'kitchen',unit:'pc',min:20,max:80,daily:25,lead:1,stock:40,cost:6,sup:'farm',shelf:4,
   codes:[{c:'6224000100018',pack:{en:'Bag of 10',ar:'كيس 10 قطع'},size:10}]},
  {id:'chicken',name:{en:'Chicken breast',ar:'صدور دجاج'},cat:'Meat',loc:'freezer',unit:'g',min:3000,max:12000,daily:3500,lead:1,stock:6000,cost:0.22,sup:'farm',shelf:3,
   codes:[{c:'6224000200015',pack:{en:'Tray 1 kg',ar:'صينية 1 كجم'},size:1000}]},
  {id:'cheese',name:{en:'Cheddar cheese',ar:'جبنة شيدر'},cat:'Dairy',loc:'fridge',unit:'g',min:1000,max:5000,daily:700,lead:2,stock:2500,cost:0.32,sup:'farm',shelf:20,
   codes:[{c:'6224000300012',pack:{en:'Block 1 kg',ar:'قالب 1 كجم'},size:1000}]},
  {id:'fries',name:{en:'Frozen fries',ar:'بطاطس مجمدة'},cat:'Frozen',loc:'freezer',unit:'g',min:4000,max:20000,daily:4000,lead:2,stock:9000,cost:0.06,sup:'farm',
   codes:[{c:'6224000400019',pack:{en:'Bag 2.5 kg',ar:'كيس 2.5 كجم'},size:2500}]},
  {id:'box',name:{en:'Food box',ar:'علبة طعام'},cat:'Packaging',loc:'back',unit:'pc',min:100,max:600,daily:40,lead:5,stock:300,cost:2,sup:'pack',
   codes:[{c:'6290000550015',pack:{en:'Pack of 100',ar:'عبوة 100 علبة'},size:100}]}
];
/* Days a delivery stays usable (perishables only); used for batch expiry dates. */
ING.forEach(i => { if (!i.shelf) i.shelf = {milk:7, oat:60}[i.id] || 0; });
const CATS = {Coffee:'قهوة',Dairy:'ألبان',Syrups:'شرابات',Sauces:'صوصات',Packaging:'تغليف',Condiments:'إضافات',Bakery:'مخبوزات',Meat:'لحوم ودواجن',Frozen:'مجمدات'};
const LOCS = {dry:{en:'Dry store',ar:'المخزن الجاف'},fridge:{en:'Fridge 1',ar:'ثلاجة 1'},bar:{en:'Bar shelf',ar:'رف البار'},back:{en:'Back store',ar:'المخزن الخلفي'},
  kitchen:{en:'Kitchen shelf',ar:'رف المطبخ'},freezer:{en:'Freezer',ar:'الفريزر'}};
const PRODUCTS = [
  {id:'latteM',name:{en:'Latte',ar:'لاتيه'},size:'M',price:55,lines:[['beans',18],['milk',200],['cup12',1],['lid',1]]},
  {id:'latteL',name:{en:'Latte',ar:'لاتيه'},size:'L',price:65,lines:[['beans',22],['milk',280],['cup16',1],['lid',1]]},
  {id:'caramelM',name:{en:'Caramel Latte',ar:'كراميل لاتيه'},size:'M',price:70,lines:[['beans',18],['milk',200],['caramel',20],['cup12',1],['lid',1]]},
  {id:'icedVanL',name:{en:'Iced Vanilla Latte',ar:'آيس فانيليا لاتيه'},size:'L',price:75,lines:[['beans',22],['milk',250],['vanilla',25],['cup16',1],['lid',1]]},
  {id:'mochaM',name:{en:'Mocha',ar:'موكا'},size:'M',price:70,lines:[['beans',18],['milk',180],['choc',30],['cup12',1],['lid',1]]},
  {id:'espresso',name:{en:'Espresso',ar:'إسبريسو'},size:'D',price:35,lines:[['beans',18]]},
  {id:'chkSand',name:{en:'Grilled chicken sandwich',ar:'ساندوتش دجاج مشوي'},size:'R',price:120,st:'kitchen',lines:[['bun',1],['chicken',150],['cheese',30],['box',1]]},
  {id:'friesR',name:{en:'Fries',ar:'بطاطس مقلية'},size:'R',price:45,st:'kitchen',lines:[['fries',200],['box',1]]}
];
PRODUCTS.forEach(p => { p.st = p.st || 'bar'; });
const SIZES = {M:{en:'Medium',ar:'وسط'},L:{en:'Large',ar:'كبير'},D:{en:'Double',ar:'دبل'},R:{en:'Regular',ar:'عادي'}};
const PAYS = {Cash:'نقدًا',Card:'بطاقة',Wallet:'محفظة',Online:'دفع إلكتروني',Free:'مجاني (ضيافة)',Staff:'وجبة موظف',App:'عبر تطبيق التوصيل'};
/* Fees the cafe pays on each sale: card and wallet processing, and the delivery app's commission. Set by the owner. */
const FEES = {Card:0.015, Wallet:0.01};
const APPS = {talabat:{name:{en:'Talabat',ar:'طلبات'}, rate:0.2}, own:{name:{en:'Own delivery',ar:'توصيل خاص'}, rate:0}};
/* Manager approval: cashiers need the manager's PIN for discounts, free items, staff meals and refunds (demo PIN). */
const MGR_PIN = '1234';
const pinOk = (user, pin) => user === 'Owner' || user === 'Manager' || String(pin || '') === MGR_PIN;
const DREASONS = {regular:{en:'Regular customer',ar:'عميل دائم'}, complaint:{en:'Complaint or mistake',ar:'شكوى أو خطأ'}, guest:{en:"Owner's guest",ar:'ضيف المالك'}, staff:{en:'Staff meal',ar:'وجبة موظف'}};
const RFREASONS = {mistake:{en:'Wrong item entered',ar:'صنف خاطئ'}, quality:{en:'Customer not happy with it',ar:'العميل غير راضٍ'}, wait:{en:'Waited too long',ar:'انتظار طويل'}};
const STAFF = ['Cashier', 'Barista', 'Chef'];
const OAT_PRICE = 10;
/* Customisations: each has its own price and its own ingredient effect (negative = less of an ingredient). */
const EXTRAS = {
  shot:{name:{en:'Extra shot',ar:'شوت إضافي'}, price:15, lines:[['beans',18]], ok:p => p.st === 'bar'},
  syrup:{name:{en:'Extra vanilla',ar:'فانيليا إضافية'}, price:10, lines:[['vanilla',20]], ok:p => p.st === 'bar' && p.id !== 'espresso'},
  cheese:{name:{en:'Extra cheese',ar:'جبنة إضافية'}, price:15, lines:[['cheese',30]], ok:p => p.id === 'chkSand'},
  nocheese:{name:{en:'No cheese',ar:'بدون جبنة'}, price:0, lines:[['cheese',-30]], ok:p => p.id === 'chkSand'}
};
const SUPPLIERS = [
  {id:'nile',name:'Nile Fresh Supplies',phone:'+20 10 0000 0001',terms:{en:'Pay within 15 days',ar:'الدفع خلال 15 يومًا'}},
  {id:'delta',name:'Delta Coffee Roasters',phone:'+20 10 0000 0002',terms:{en:'Cash on delivery',ar:'الدفع عند الاستلام'}},
  {id:'pack',name:'PackPro Packaging',phone:'+20 10 0000 0003',terms:{en:'Pay within 30 days',ar:'الدفع خلال 30 يومًا'}},
  {id:'farm',name:'Green Valley Foods',phone:'+20 10 0000 0004',terms:{en:'Pay within 7 days',ar:'الدفع خلال 7 أيام'}}
];
/* PO-0007 in purchase units: each line is a number of packs, converted to stock units on receipt. */
const PO = [
  {ing:'milk',code:1,packs:2,packPrice:504},    // 2 boxes of 12 × 1 L = 24 L at EGP 42/L
  {ing:'beans',code:0,packs:5,packPrice:800},   // 5 bags of 1 kg
  {ing:'caramel',code:0,packs:6,packPrice:330}  // 6 bottles of 750 ml = 4.5 L at EGP 440/L
];
const USERS = {
  Owner:{name:{en:'Karim (owner)',ar:'كريم (المالك)'},role:{en:'Owner',ar:'المالك'}},
  Manager:{name:{en:'Mona (manager)',ar:'منى (المديرة)'},role:{en:'Manager',ar:'المدير'}},
  Cashier:{name:{en:'Sara (cashier)',ar:'سارة (الكاشير)'},role:{en:'Cashier',ar:'الكاشير'}},
  Barista:{name:{en:'Omar (barista)',ar:'عمر (الباريستا)'},role:{en:'Barista',ar:'الباريستا'}},
  Chef:{name:{en:'Youssef (chef)',ar:'يوسف (الشيف)'},role:{en:'Chef',ar:'الشيف'}},
  Accountant:{name:{en:'Hoda (accountant)',ar:'هدى (المحاسبة)'},role:{en:'Accountant',ar:'المحاسب'}},
  Auditor:{name:{en:'Tarek (auditor)',ar:'طارق (المراجع)'},role:{en:'Auditor',ar:'المراجع'}}
};
/* Which screens each role may open. Costs and profit are hidden from cashiers, baristas and chefs. */
const ACCESS = {
  dash:['Owner','Manager'], pos:['Owner','Manager','Cashier'], orders:['Owner','Manager','Cashier'], bar:['Owner','Manager','Barista','Chef'],
  inv:['Owner','Manager','Cashier','Barista','Chef','Accountant','Auditor'], rec:['Owner','Manager'], pur:['Owner','Manager','Accountant'],
  acct:['Owner','Accountant'], aud:['Owner','Manager','Auditor'], risk:['Owner','Auditor'], insights:['Owner','Manager','Accountant'], money:['Owner','Accountant'], staff:['Owner','Manager','Accountant'], cust:['Owner','Manager'],
  rep:['Owner','Accountant','Auditor'], admin:['Owner']
};
const can = (role, screen) => (ACCESS[screen] || []).includes(role);
const seesCost = role => ['Owner', 'Manager', 'Accountant', 'Auditor'].includes(role);

/* ------------------------------------------------------------------ helpers */
const clone = o => JSON.parse(JSON.stringify(o));
const ing = id => ING.find(i => i.id === id);
const prod = id => PRODUCTS.find(p => p.id === id);
const sup = id => SUPPLIERS.find(s => s.id === id);
const pname = p => nm(p.name) + ' ' + nm(SIZES[p.size]);
const money = n => { const v = Math.abs(Math.round(n * 100) / 100).toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2}); const s = n < -0.004 ? '−' : ''; return LANG === 'ar' ? s + v + ' ج.م' : s + 'EGP ' + v; };
const money0 = n => { const v = Math.round(n).toLocaleString('en-US'); return LANG === 'ar' ? v + ' ج.م' : 'EGP ' + v; };
const pct = n => (Math.round(n * 1000) / 10).toFixed(1) + '%';
const pad = n => String(n).padStart(2, '0');
const UNIT_AR = {kg:'كجم',g:'جم',L:'لتر',ml:'مل',pcs:'قطعة',pc:'قطعة'};
function qf(q, u) { const a = Math.abs(q); let v = q, uu = u === 'pc' ? 'pcs' : u;
  if (u === 'g' && a >= 1000) { v = q / 1000; uu = 'kg'; } else if (u === 'ml' && a >= 1000) { v = q / 1000; uu = 'L'; }
  if (uu === 'pcs' && Math.abs(v) === 1) uu = 'pc';
  return (Math.round(v * 100) / 100).toLocaleString('en-US') + ' ' + T(uu, UNIT_AR[uu]); }
function unitCostLabel(id, c) { const u = ing(id).unit; return u === 'pc' ? money(c) + '/' + T('pc', 'قطعة') : money(c * 1000) + '/' + (u === 'g' ? T('kg', 'كجم') : T('L', 'لتر')); }
const unitLabel = id => { const u = ing(id).unit; return T(u === 'pc' ? 'pcs' : u, UNIT_AR[u]); };
function nowTime() { const d = new Date(); return {time:pad(d.getHours()) + ':' + pad(d.getMinutes()), hour:d.getHours(), ts:d.getTime()}; }
const DAY = 864e5;
const dayStart = ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
const fmtDate = (ts, opt) => new Date(ts).toLocaleDateString(LANG === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', opt || {day:'numeric', month:'short', year:'numeric'});
const userName = r => nm((USERS[r] || USERS.Owner).name);
const isoDay = ts => { const d = new Date(ts); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };

function addStock(s, id, q, uc) { const old = s.stock[id], oc = s.cost[id]; s.stock[id] = old + q; s.cost[id] = old > 0 ? (old * oc + q * uc) / (old + q) : uc; }
/* The recipe in force now: the newest APPROVED version whose start time has passed. */
function latest(s, pid, at) { const t = at == null ? Date.now() : at; const v = s.recipes[pid].filter(x => x.status === 'approved' && x.eff <= t); return v[v.length - 1]; }
/* Sealed activity log: each entry carries a fingerprint of itself plus the entry before it, so changing or
   deleting any old entry breaks every fingerprint after it. (Demo hash; the real app uses SHA-256 on the server.) */
function hash(str) { let a = 0x811c9dc5, b = 0x1b873593; for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 2246822519); }
  return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0'); }
const sealBody = e => JSON.stringify([e.ts, e.user, e.act, e.p]);
function seal(e, prev) { e.ph = prev || '0'; e.h = hash(e.ph + sealBody(e)); return e; }
function log(s, user, act, p) { s.audit.unshift(seal({ts:Date.now(), time:nowTime().time, user, act, p:p || {}}, s.audit[0] && s.audit[0].h)); if (s.audit.length > 200) s.audit.length = 200; }
/* Every stock movement also adds to running totals per item (opening, received, sold, waste…) for the audit. */
function move(s, m) { s.moves.unshift(m); if (s.moves.length > 300) s.moves.length = 300;
  const r = (s.recon = s.recon || {})[m.id] || (s.recon[m.id] = {}); r[m.type] = (r[m.type] || 0) + m.qty; }

/* Owner offers: a discount on a menu item (or the whole menu) for a period, optionally only at certain hours.
   The list price never changes; each sale records the list price, the discount and the price paid. */
const OFFER_HOURS = {all:null, happy:[15, 17], morning:[8, 11]};
function activeOffer(s, pid, at) { const t = at == null ? Date.now() : at, h = new Date(t).getHours();
  return (s.offers || []).filter(o => !o.stopped && o.from <= t && t < o.to && (o.pid === 'all' || o.pid === pid) && (!o.hours || (h >= o.hours[0] && h < o.hours[1]))).pop() || null; }
function offerCut(o, price) { if (!o) return 0; const c = o.type === 'pct' ? price * o.value / 100 : o.type === 'off' ? o.value : price - o.value;
  return Math.max(0, Math.min(price, Math.round(c * 100) / 100)); }
const extrasOf = (p, x) => (x || []).filter(k => EXTRAS[k] && EXTRAS[k].ok(p));
function priceOf(s, pid, oat, at, x) { const p = prod(pid), o = activeOffer(s, pid, at), cut = offerCut(o, p.price);
  const extra = (oat ? OAT_PRICE : 0) + extrasOf(p, x).reduce((a, k) => a + EXTRAS[k].price, 0);
  return {list:p.price + extra, cut, unit:p.price + extra - cut, offer:o}; }
function offerTag(o) { return !o ? '' : o.type === 'pct' ? o.value + T('% off', '% خصم') : o.type === 'off' ? money(o.value) + T(' off', ' خصم') : T('Offer', 'عرض'); }
function recipeCost(s, pid) { return latest(s, pid).lines.reduce((a, [id, q]) => a + q * s.cost[id], 0); }

/* A completed sale: deducts the recipe from stock and freezes each ingredient's cost inside the order. */
function sell(s, cart, pay, t, user, src, opt) {
  s.seq++; const o = {no:'#' + (1000 + s.seq), time:t.time, hour:t.hour, ts:t.ts, pay, status:'done', src:src || {k:'counter'}, user, lines:[], revenue:0, cogs:0, flags:[]};
  const total = {};
  o.discount = 0;
  cart.forEach(c => { const p = prod(c.pid), v = latest(s, c.pid), x = extrasOf(p, c.x), pr = priceOf(s, c.pid, c.oat, t.ts, x), unit = pr.unit; let cogs = 0; const cons = [];
    /* The approved recipe, with oat milk swapped in and each customisation's own ingredients added or removed. */
    const use = {}; v.lines.forEach(([id, q]) => { const u = (c.oat && id === 'milk') ? 'oat' : id; use[u] = (use[u] || 0) + q; });
    x.forEach(k => EXTRAS[k].lines.forEach(([id, q]) => { use[id] = (use[id] || 0) + q; }));
    Object.keys(use).forEach(id => { const qty = use[id] * c.count; if (qty <= 0) return; const uc = s.cost[id]; cogs += qty * uc; cons.push({id, qty, uc}); total[id] = (total[id] || 0) + qty; });
    const line = {pid:c.pid, oat:!!c.oat, x, st:p.st, ver:v.v, count:c.count, unit, revenue:unit * c.count, cogs, cons};
    if (pr.cut) { line.list = pr.list; line.discount = pr.cut * c.count; line.offer = pr.offer.id; o.discount += line.discount; }
    o.lines.push(line); o.revenue += unit * c.count; o.cogs += cogs; });
  /* A discount, free item or staff meal approved at the till: the price is reduced, the ingredients and their cost are not. */
  const md = opt && opt.md;
  if (md && o.revenue > 0) { const amt = md.kind === 'pct' ? Math.round(o.revenue * md.value) / 100 : o.revenue, k = 1 - amt / o.revenue;
    o.lines.forEach(l => { l.pre = l.revenue; l.revenue *= k; l.unit *= k; }); o.revenue -= amt;
    o.mdisc = {kind:md.kind, value:md.value || 0, amount:amt, reason:md.reason, by:md.by, staff:md.staff || null};
    if (md.kind !== 'pct') pay = o.pay = md.kind === 'free' ? 'Free' : 'Staff'; }
  if (o.src.k === 'app') pay = o.pay = 'App';
  o.fee = Math.round((o.src.k === 'app' ? APPS[o.src.app].rate : FEES[pay] || 0) * o.revenue * 100) / 100;
  o.tip = (opt && opt.tip > 0 && (pay === 'Cash' || pay === 'Card')) ? opt.tip : 0; s.tips = (s.tips || 0) + o.tip;
  if (s.shift && pay === 'Cash') { s.shift.cash += o.revenue; s.shift.tips += o.tip; }
  Object.keys(total).forEach(id => { const q = total[id]; s.stock[id] -= q; if (s.stock[id] < 0) { o.flags.push(id); s.negatives[id] = true; }
    move(s, {time:t.time, type:'sale', id, qty:-q, val:-q * s.cost[id], src:{k:'order', ref:o.no, user}}); });
  s.pays[pay] = (s.pays[pay] || 0) + o.revenue; s.orders.unshift(o);
  s.tickets.push({no:o.no, src:o.src, items:cart.map(c => ({pid:c.pid, count:c.count, oat:!!c.oat, x:extrasOf(prod(c.pid), c.x), st:prod(c.pid).st})), status:'new', ts:t.ts});
  return o;
}

/* 29 earlier days of daily totals so reports can show a week and a month (synthetic demo history). */
function makeHistory(now, opexDay) {
  const h = [];
  for (let i = 29; i >= 1; i--) { const ts = dayStart(now) - i * DAY; const dow = new Date(ts).getDay(); const wk = (dow === 5 || dow === 6) ? 1.3 : 1;
    const orders = Math.round((44 + (i * 7) % 17) * wk); const gross = orders * (80 + (i * 13) % 11);
    h.push({ts, orders, gross, refunds:i % 9 === 0 ? 65 : 0, cogs:gross * (0.45 + ((i * 5) % 7) / 100), waste:35 + (i * 11) % 60, opex:opexDay}); }
  return h;
}

function seed() {
  const now = Date.now(), t0 = dayStart(now);
  const s = {v:DATA_V, stock:{}, cost:{}, recipes:{}, orders:[], moves:[], waste:[], invoices:[], negatives:{}, seq:0, qseq:0, pays:{Cash:0, Card:0, Wallet:0, App:0}, tips:0,
    refunds:0, wasteCost:0, countDiff:0, purchases:0, paidOut:0, poReceived:false, tickets:[], qorders:[], audit:[], transfers:[],
    expenses:[
      {id:1, name:{en:'Rent',ar:'الإيجار'}, amount:20000, freq:'month'}, {id:2, name:{en:'Salaries',ar:'المرتبات'}, amount:36000, freq:'month'},
      {id:3, name:{en:'Electricity & water',ar:'الكهرباء والمياه'}, amount:4500, freq:'month'}, {id:4, name:{en:'Internet',ar:'الإنترنت'}, amount:500, freq:'month'}],
    priceHist:{}, maadi:{}, created:now};
  ING.forEach(i => { s.stock[i.id] = i.stock; s.cost[i.id] = i.cost; s.maadi[i.id] = Math.round(i.stock * 0.4);
    s.priceHist[i.id] = [[60, 0.92], [30, 0.96], [10, 1]].map(([d, f]) => ({ts:t0 - d * DAY, price:i.cost * f, sup:i.sup}));
    move(s, {time:'07:00', type:'open', id:i.id, qty:i.stock, val:i.stock * i.cost, src:{k:'open'}}); });
  PRODUCTS.forEach(p => { s.recipes[p.id] = [{v:1, ts:t0 - 15 * DAY, eff:0, by:'Owner', status:'approved', lines:p.lines}]; });
  /* Sara's till shift, opened this morning with EGP 500 in the drawer; two earlier shifts, one of them EGP 40 short. */
  s.shift = {id:'SH-12', user:'Cashier', from:t0 + 7.9 * 36e5, float:500, cash:0, tips:0}; s.shseq = 12;
  s.shifts = [{id:'SH-11', user:'Cashier', from:t0 - DAY + 7.9 * 36e5, to:t0 - DAY + 16 * 36e5, float:500, expected:3410, counted:3370, diff:-40},
    {id:'SH-10', user:'Cashier', from:t0 - 2 * DAY + 7.9 * 36e5, to:t0 - 2 * DAY + 16 * 36e5, float:500, expected:2985, counted:2985, diff:0}];
  const cycle = ['latteM','latteM','espresso','caramelM','latteL','icedVanL','latteM','caramelM','espresso','latteL'];
  const perHour = [3,5,4,3,4,6,5,3,3,4,5,4,2], payCycle = ['Cash','Card','Card','Wallet','Cash']; let n = 0;
  perHour.forEach((cnt, hi) => { for (let k = 0; k < cnt; k++) { const h = 8 + hi, m = Math.floor((k + 1) * 60 / (cnt + 1)), pid = cycle[n % cycle.length];
    const cart = [{pid, count:1 + (n % 3 === 0 ? 1 : 0), oat:n % 7 === 3 && pid !== 'espresso'}]; if (n % 6 === 1) cart.push({pid:'espresso', count:1, oat:false});
    sell(s, cart, payCycle[n % 5], {time:pad(h) + ':' + pad(m), hour:h, ts:t0 + h * 36e5 + m * 6e4}, 'Cashier', n % 4 === 2 ? {k:'table', n:1 + n % 6} : {k:'counter'}, {tip:n % 9 === 4 ? 10 : 0}); n++; } });
  /* Restaurant orders: food from the kitchen, delivery-app orders, and the approved discounts and staff meals of the day. */
  const at = (h, m) => ({time:pad(h) + ':' + pad(m), hour:h, ts:t0 + h * 36e5 + m * 6e4});
  [[12, 10, [{pid:'chkSand', count:2, x:['cheese']}, {pid:'friesR', count:2}], 'Card', {k:'counter'}, {}],
   [13, 5, [{pid:'chkSand', count:1}, {pid:'friesR', count:1}, {pid:'icedVanL', count:1}], 'App', {k:'app', app:'talabat'}, {}],
   [13, 40, [{pid:'chkSand', count:1, x:['nocheese']}], 'Cash', {k:'table', n:3}, {}],
   [14, 20, [{pid:'chkSand', count:3}, {pid:'friesR', count:3}], 'App', {k:'app', app:'talabat'}, {}],
   [15, 30, [{pid:'chkSand', count:1}, {pid:'latteM', count:1, x:['shot']}], 'Cash', {k:'counter'}, {md:{kind:'pct', value:10, reason:'regular', by:'Manager'}}],
   [16, 5, [{pid:'chkSand', count:1}], 'Cash', {k:'counter'}, {md:{kind:'staff', reason:'staff', by:'Manager', staff:'Barista'}}],
   [17, 15, [{pid:'caramelM', count:1}], 'Cash', {k:'counter'}, {md:{kind:'free', reason:'complaint', by:'Manager'}}]]
    .forEach(([h, m, cart, pay, src, opt]) => sell(s, cart, pay, at(h, m), 'Cashier', src, opt));
  s.orders.sort((a, b) => b.ts - a.ts);
  s.tickets.forEach(tk => { tk.status = 'done'; });
  s.tickets.slice(-3).forEach((tk, i) => { tk.status = ['ready', 'preparing', 'new'][i]; tk.ts = now - (9 - i * 4) * 6e4; });
  s.tickets = s.tickets.filter(tk => tk.status !== 'done');
  const w = 400; s.stock.milk -= w; s.wasteCost += w * s.cost.milk; s.waste.unshift({time:'09:40', id:'milk', qty:w, val:w * s.cost.milk, reason:'spill'});
  move(s, {time:'09:40', type:'waste', reason:'spill', id:'milk', qty:-w, val:-w * s.cost.milk, src:{k:'waste', user:'Barista'}});
  s.qorders.push({id:'Q-' + (++s.qseq), table:4, cart:[{pid:'caramelM', count:1, oat:false}, {pid:'espresso', count:1, oat:false}], total:105, ts:now - 2 * 6e4, status:'awaiting'});
  s.offers = [{id:'OF-1', pid:'mochaM', type:'pct', value:20, hours:OFFER_HOURS.happy, from:t0, to:t0 + 7 * DAY, by:'Owner', ts:t0 + 8 * 36e5}];
  s.history = makeHistory(now, opexDay(s));
  [['login', 'Owner', {}, 7.9], ['open', 'Manager', {}, 7.0], ['waste', 'Barista', {id:'milk', q:400, r:'spill'}, 9.67], ['price', 'Owner', {pid:'icedVanL'}, 11.5]]
    .forEach(([act, user, p, hr]) => s.audit.push({ts:t0 + hr * 36e5, time:pad(Math.floor(hr)) + ':' + pad(Math.round(hr % 1 * 60)), user, act, p}));
  if (typeof seedBooks === 'function') seedBooks(s, t0, now);
  if (typeof seedRisk === 'function') seedRisk(s, t0, now);
  if (typeof seedOps === 'function') seedOps(s, t0, now);
  if (typeof seedCustomers === 'function') seedCustomers(s, t0, now);
  s.audit.sort((a, b) => b.ts - a.ts);
  for (let i = s.audit.length - 1; i >= 0; i--) seal(s.audit[i], s.audit[i + 1] && s.audit[i + 1].h);
  return s;
}

/* ------------------------------------------------------------------ rules */
function reorderQty(d, id) { const i = ing(id), q = d.stock[id]; const point = Math.max(i.min, i.daily * (i.lead + 2)); if (q >= point) return 0;
  const target = Math.min(i.max, Math.max(i.min, i.daily * (i.lead + 7))); return Math.max(0, Math.ceil(target - q)); }
const STATUS = {ok:{en:'Sufficient',ar:'كافٍ'}, low:{en:'Running low',ar:'منخفض'}, out:{en:'Out of stock',ar:'نفد'}, extra:{en:'Extra stock',ar:'زائد'}};
function stockStatus(d, id) { const i = ing(id), q = d.stock[id]; const k = q <= 0 ? 'out' : q < i.min ? 'low' : q > i.max ? 'extra' : 'ok'; return {key:k, label:nm(STATUS[k])}; }
function opexMonth(d) { return d.expenses.filter(e => e.freq === 'month').reduce((a, e) => a + e.amount, 0); }
function opexDay(d) { const t0 = dayStart(Date.now()); return opexMonth(d) / 31 + d.expenses.filter(e => e.freq === 'once' && e.ts >= t0).reduce((a, e) => a + e.amount, 0); }
function finance(d) {
  const done = d.orders.filter(o => o.status === 'done');
  /* Gross sales at list price − offer discounts − refunds = net sales (the same as the money actually charged, less refunds). */
  const disc = d.orders.reduce((a, o) => a + (o.discount || 0), 0), mdisc = d.orders.reduce((a, o) => a + (o.mdisc ? o.mdisc.amount : 0), 0);
  const gross = d.orders.reduce((a, o) => a + o.revenue, 0) + disc + mdisc, net = gross - disc - mdisc - d.refunds, cogs = done.reduce((a, o) => a + o.cogs, 0);
  const fees = done.reduce((a, o) => a + (o.fee || 0), 0), tips = done.reduce((a, o) => a + (o.tip || 0), 0);
  const opex = opexDay(d), gp = net - cogs, countLoss = -d.countDiff, np = gp - d.wasteCost - countLoss - opex - fees;
  const invVal = ING.reduce((a, i) => a + Math.max(0, d.stock[i.id]) * d.cost[i.id], 0);
  return {done, gross, disc, mdisc, net, cogs, gp, countLoss, np, invVal, opex, fees, tips};
}
const QR_EXPIRE = 15 * 6e4;
const cartTotalOf = (cart, d) => cart.reduce((a, c) => a + priceOf(d, c.pid, c.oat, null, c.x).unit * c.count, 0);
const itemLabel = c => c.count + '× ' + pname(prod(c.pid)) + (c.oat ? T(' · oat milk', ' · حليب شوفان') : '') + (c.x || []).map(k => EXTRAS[k] ? ' · ' + nm(EXTRAS[k].name) : '').join('');
const srcLabel = src => !src ? '' : src.k === 'table' ? T('Table ', 'طاولة ') + src.n : src.k === 'app' ? nm(APPS[src.app].name) : T('Counter', 'الكاشير');
const payLabel = p => T(p === 'App' ? 'Paid in the app' : p === 'Free' ? 'Free (on the house)' : p === 'Staff' ? 'Staff meal' : p, PAYS[p]);
/* "20% discount · Regular customer · approved by Mona (manager)" */
function mdText(m) { if (!m) return ''; const what = m.kind === 'pct' ? m.value + T('% discount', '% خصم') : m.kind === 'free' ? T('Free (on the house)', 'مجاني (ضيافة)') : T('Staff meal for ', 'وجبة موظف لـ ') + userName(m.staff);
  return what + ' · ' + nm(DREASONS[m.reason] || {en:m.reason}) + ' · ' + T('approved by ', 'وافق عليه ') + userName(m.by); }
const REASONS = {spill:{en:'Spilled',ar:'انسكب'}, expired:{en:'Expired',ar:'منتهي الصلاحية'}, damaged:{en:'Damaged',ar:'تالف'}, wrong:{en:'Wrong preparation',ar:'تحضير خاطئ'}};
const MOVE_TYPES = {open:{en:'Opening balance',ar:'رصيد افتتاحي'}, sale:{en:'Sale',ar:'بيع'}, waste:{en:'Waste',ar:'هالك'}, count:{en:'Count correction',ar:'تسوية جرد'},
  receipt:{en:'Purchase receipt',ar:'استلام مشتريات'}, dev:{en:'Used more than the recipe',ar:'استخدام أكثر من الوصفة'}, refund:{en:'Refund return',ar:'مرتجع'}, transfer:{en:'Transfer to Maadi',ar:'تحويل إلى فرع المعادي'}};
function moveSrc(src) { if (!src) return ''; const u = src.user ? ' · ' + userName(src.user) : '';
  return ({open:T('Day opening', 'افتتاح اليوم'), order:T('Order ', 'طلب ') + src.ref, waste:T('Waste record', 'تسجيل هالك'), count:T('Stock count', 'جرد'),
    po:src.ref + ' · ' + T('delivery', 'استلام'), dev:T('Recipe deviation', 'انحراف عن الوصفة') + (src.ref ? ' · ' + src.ref : ''), scan:T('Scan & receive', 'استلام بالمسح'), refund:T('Refund of ', 'استرداد ') + src.ref, transfer:src.ref}[src.k] || '') + u; }
const AUDIT = {
  login:p => T('Signed in', 'سجّل الدخول'), open:p => T('Opened the day', 'فتح اليوم'), price:p => T('Changed the price of ', 'غيّر سعر ') + pname(prod(p.pid)),
  sale:p => T('Sale ', 'بيع ') + p.no + ' · ' + money(p.total) + ' · ' + payLabel(p.pay) + (p.md ? ' · ' + mdText(p.md) : ''),
  shiftOpen:p => T('Opened till shift ', 'فتح وردية الدرج ') + p.id + T(' with ', ' بمبلغ ') + money(p.float),
  shiftClose:p => T('Closed shift ', 'أغلق الوردية ') + p.id + ' · ' + T('counted ', 'العدّ ') + money(p.counted) + (p.diff ? ' · ' + (p.diff < 0 ? T('short ', 'عجز ') : T('over ', 'زيادة ')) + money(Math.abs(p.diff)) : T(' · exact', ' · مطابق')),
  pinFail:p => T('Wrong manager PIN (', 'رمز مدير خاطئ (') + p.what + ')',
  qpay:p => T('Took payment for table ', 'استلم دفع طاولة ') + p.table + ' · ' + p.no + ' · ' + money(p.total),
  qcancel:p => T('Cancelled QR order ', 'ألغى طلب QR ') + p.id, waste:p => T('Recorded waste: ', 'سجّل هالك: ') + qf(p.q, ing(p.id).unit) + ' ' + nm(ing(p.id).name) + ' (' + nm(REASONS[p.r]) + ')',
  count:p => T('Stock count: ', 'جرد: ') + nm(ing(p.id).name) + ' · ' + T('difference ', 'الفرق ') + qf(p.diff, ing(p.id).unit),
  recipeDraft:p => T('Proposed recipe ', 'اقترح وصفة ') + pname(prod(p.pid)) + ' v' + p.v, recipeOk:p => T('Approved recipe ', 'اعتمد وصفة ') + pname(prod(p.pid)) + ' v' + p.v + (p.later ? T(' from tomorrow', ' من الغد') : ''),
  recipeNo:p => T('Rejected recipe ', 'رفض وصفة ') + pname(prod(p.pid)) + ' v' + p.v, receive:p => T('Received PO-0007 · ', 'استلم أمر الشراء PO-0007 · ') + money(p.total),
  scanRecv:p => T('Received by scan: ', 'استلام بالمسح: ') + qf(p.q, ing(p.id).unit) + ' ' + nm(ing(p.id).name), pay:p => T('Paid invoice ', 'دفع فاتورة ') + p.no,
  refund:p => T('Refunded ', 'استرد ') + p.no + ' · ' + money(p.total) + (p.reason ? ' · ' + nm(RFREASONS[p.reason]) : '') + (p.by && p.by !== p.user ? ' · ' + T('approved by ', 'وافق عليه ') + userName(p.by) : ''), expense:p => T('Added expense: ', 'أضاف مصروفًا: ') + p.name + ' · ' + money(p.amount),
  transfer:p => T('Transferred ', 'حوّل ') + qf(p.q, ing(p.id).unit) + ' ' + nm(ing(p.id).name) + T(' to Maadi', ' إلى فرع المعادي'),
  bar:p => T('Order ', 'طلب ') + p.no + ' → ' + nm(TICKET[p.st]),
  offerNew:p => T('Started offer ', 'بدأ عرض ') + p.id + ': ' + p.what + ' · ' + p.tag, offerStop:p => T('Stopped offer ', 'أوقف عرض ') + p.id
};
const TICKET = {new:{en:'New',ar:'جديد'}, preparing:{en:'Preparing',ar:'قيد التحضير'}, ready:{en:'Ready',ar:'جاهز'}};

/* ------------------------------------------------------------------ everything the screens show */
function compute(S) {
  const d = S.d, role = S.role, owner = role === 'Owner', cost = seesCost(role);
  const f = finance(d);
  const agg = {}; f.done.forEach(o => o.lines.forEach(l => { const k = l.pid; const a = agg[k] || (agg[k] = {name:pname(prod(l.pid)), qty:0, rev:0, cogs:0}); a.qty += l.count; a.rev += l.revenue; a.cogs += l.cogs; }));
  const prods = Object.values(agg).sort((a, b) => b.qty - a.qty);
  const best = prods[0], mostProfit = prods.slice().sort((a, b) => (b.rev - b.cogs) - (a.rev - a.cogs))[0];
  const used = {}; f.done.forEach(o => o.lines.forEach(l => l.cons.forEach(c => { used[c.id] = (used[c.id] || 0) + c.qty * c.uc; })));
  const topIng = Object.keys(used).sort((a, b) => used[b] - used[a])[0];
  const om = opexMonth(d);

  const kpis = [
    {k:'rev', icon:'coin', label:T('Net revenue', 'صافي الإيرادات'), value:money(f.net), how:T('Gross sales ', 'إجمالي المبيعات ') + money(f.gross) + (f.disc ? T(' − offers ', ' − العروض ') + money(f.disc) : '') + (f.mdisc ? T(' − discounts & free items ', ' − الخصومات والمجاني ') + money(f.mdisc) : '') + T(' − refunds ', ' − المرتجعات ') + money(d.refunds)},
    {k:'cogs', icon:'inv', label:T('Ingredient cost (COGS)', 'تكلفة المكونات'), value:money(f.cogs), how:T('Frozen recipe cost of ', 'التكلفة المحفوظة لـ ') + f.done.length + T(' completed orders', ' طلبًا مكتملًا')},
    {k:'gp', icon:'trend', tone:'good', label:T('Gross profit', 'إجمالي الربح'), value:money(f.gp), how:T('Net revenue − COGS · ', 'صافي الإيرادات − التكلفة · ') + (f.net ? pct(f.gp / f.net) : '0%')},
    {k:'waste', icon:'flame', tone:'warn', label:T('Waste and stock loss', 'الهالك وفروقات الجرد'), value:money(d.wasteCost + f.countLoss), how:T('Recorded waste + unexplained count differences', 'الهالك المسجّل + فروقات الجرد غير المبررة')},
    {k:'opex', icon:'receipt', label:T('Operating expenses (today)', 'المصروفات التشغيلية (اليوم)'), value:money(f.opex), how:T('Monthly ', 'شهريًا ') + money(om) + T(' ÷ 31 days + one-off today', ' ÷ 31 يومًا + مصروفات اليوم')},
    {k:'np', icon:'wallet', tone:f.np >= 0 ? 'good' : 'bad', label:T('Estimated net profit', 'صافي الربح التقديري'), value:money(f.np), how:T('Gross profit − waste − stock loss − expenses − card and app fees', 'إجمالي الربح − الهالك − فروقات الجرد − المصروفات − رسوم البطاقات والتطبيقات')},
    {k:'inv', icon:'inv', label:T('Inventory value', 'قيمة المخزون'), value:money(f.invVal), how:T('Σ stock × average cost (an asset, not an expense)', 'المخزون × متوسط التكلفة (أصل وليس مصروفًا)')},
    {k:'best', icon:'star', label:T('Best seller', 'الأكثر مبيعًا'), value:best ? best.name : '—', how:(best ? best.qty + T(' sold', ' مباع') : '') + (mostProfit ? T(' · most profit: ', ' · الأعلى ربحًا: ') + mostProfit.name : '') + (topIng ? T(' · most used: ', ' · الأكثر استخدامًا: ') + nm(ing(topIng).name) : '')},
    {k:'orders', icon:'receipt', label:T('Orders today', 'طلبات اليوم'), value:String(f.done.length), how:T('Counter + table QR orders', 'الكاشير + طلبات الطاولات')}];
  const kpiShown = owner ? kpis.filter(k => k.k !== 'orders') : kpis.filter(k => ['orders', 'rev', 'waste', 'best'].includes(k.k));

  const hrs = []; for (let h = 8; h <= 20; h++) hrs.push({h, r:f.done.filter(o => o.hour === h).reduce((a, o) => a + o.revenue, 0)});

  const alerts = [];
  ING.forEach(i => { const st = stockStatus(d, i.id), days = d.stock[i.id] / i.daily, n = nm(i.name);
    if (d.negatives[i.id] && d.stock[i.id] < 0) alerts.push({tone:'bad', title:T('Negative stock · ', 'مخزون سالب · ') + n, text:T('Sold ', 'تم بيع ') + qf(-d.stock[i.id], i.unit) + T(' more than recorded stock. Check the last delivery or count.', ' أكثر من المخزون المسجّل. راجع آخر استلام أو جرد.')});
    else if (st.key === 'out') alerts.push({tone:'bad', title:T('Out of stock · ', 'نفد · ') + n, text:T('Reorder now. Products that use it will be flagged when sold.', 'اطلب الآن. المنتجات التي تستخدمه ستُعلَّم عند البيع.')});
    else if (st.key === 'low') alerts.push({tone:'warn', title:T('Running low · ', 'منخفض · ') + n, text:qf(d.stock[i.id], i.unit) + T(' left, about ', ' متبقٍ، حوالي ') + days.toFixed(1) + T(' days at the usual rate.', ' يوم بالمعدل المعتاد.')});
    else if (st.key === 'extra') alerts.push({tone:'info', title:T('Extra stock · ', 'مخزون زائد · ') + n, text:qf(d.stock[i.id] - i.max, i.unit) + T(' above the maximum. Hold purchases.', ' فوق الحد الأقصى. أوقف الشراء.')});
    else if (reorderQty(d, i.id) > 0) alerts.push({tone:'warn', title:T('Order soon · ', 'اطلب قريبًا · ') + n, text:T('Runs out in ', 'ينفد خلال ') + days.toFixed(1) + T(' days, and the supplier needs ', ' يوم، والمورد يحتاج ') + i.lead + T(' days.', ' أيام.')}); });
  if (cost) prods.forEach(p => { const m = p.rev ? (p.rev - p.cogs) / p.rev : 0; if (m < 0.55) alerts.push({tone:'warn', title:T('Low margin · ', 'هامش منخفض · ') + p.name, text:T('Margin ', 'الهامش ') + pct(m) + T('. Review the price or the recipe.', '. راجع السعر أو الوصفة.')}); });
  const pendingRec = PRODUCTS.filter(p => d.recipes[p.id].some(v => v.status === 'pending'));
  if (owner) pendingRec.forEach(p => alerts.unshift({tone:'info', title:T('Recipe waiting for approval · ', 'وصفة بانتظار الاعتماد · ') + pname(p), text:T('Proposed by the manager. Open Recipes to approve or reject.', 'اقترحها المدير. افتح الوصفات للاعتماد أو الرفض.')}));

  const menu = PRODUCTS.map(p => { const pr = priceOf(d, p.id, S.oat && p.st === 'bar' && p.id !== 'espresso');
    return {pid:p.id, name:nm(p.name), size:nm(SIZES[p.size]), ver:'v' + latest(d, p.id).v, price:money(pr.unit), was:pr.cut ? money(pr.list) : '', tag:offerTag(pr.offer), base:p.price, out:typeof soldOut === 'function' && soldOut(d, p.id)}; });
  const cartLines = S.cart.map((c, ix) => { const pr = priceOf(d, c.pid, c.oat, null, c.x);
    return {ix, count:c.count, name:itemLabel(Object.assign({}, c, {count:''})).replace(/^× /, ''), total:money(pr.unit * c.count), was:pr.cut ? money(pr.list * c.count) : ''}; });
  /* The till: the open shift (the cashier counts blind; managers see what the drawer should hold) and the order being rung up. */
  const sh = d.shift, shExp = sh ? sh.float + sh.cash + sh.tips : 0;
  const shift = sh ? {id:sh.id, who:userName(sh.user), since:new Date(sh.from).toTimeString().slice(0, 5), float:money(sh.float), expected:money(shExp), sales:money(sh.cash), tips:money(sh.tips), blind:!['Owner', 'Manager'].includes(role)} : null;
  const shifts = (d.shifts || []).slice(0, 6).map(x => ({id:x.id, who:userName(x.user), when:fmtDate(x.from, {weekday:'short', day:'numeric', month:'short'}) + ' · ' + new Date(x.from).toTimeString().slice(0, 5) + '–' + new Date(x.to).toTimeString().slice(0, 5),
    expected:money(x.expected), counted:money(x.counted), diff:x.diff, diffL:x.diff ? (x.diff < 0 ? T('Short ', 'عجز ') : T('Over ', 'زيادة ')) + money(Math.abs(x.diff)) : T('Exact', 'مطابق')}));
  const sub = cartTotalOf(S.cart, d), md = S.mdisc, mdAmt = !md || !sub ? 0 : md.kind === 'pct' ? Math.round(sub * md.value) / 100 : sub;
  const till = {sub:money(sub), disc:mdAmt ? money(-mdAmt) : '', discL:md ? mdText(md) : '', total:money(sub - mdAmt), tip:parseFloat(S.tip) > 0 ? money(parseFloat(S.tip)) : '',
    app:S.src && S.src !== 'counter' ? APPS[S.src] : null, fee:S.src && S.src !== 'counter' ? money((sub - mdAmt) * APPS[S.src].rate) : ''};
  const recent = d.orders.slice(0, 5).map(o => ({no:o.no, time:o.time, total:money(o.revenue), status:o.status}));

  /* Offers (owner): the list with today's results, and a live preview of the offer being set up. */
  const ofNow = Date.now(), soldWith = id => { let n = 0, cut = 0, rev = 0, cg = 0; f.done.forEach(o => o.lines.forEach(l => { if (l.offer === id) { n += l.count; cut += l.discount; rev += l.revenue; cg += l.cogs; } })); return {n, cut, rev, cg}; };
  const hourNow = new Date(ofNow).getHours();
  const offerList = (d.offers || []).slice().reverse().map(o => { const r = soldWith(o.id), live = !o.stopped && ofNow < o.to;
    const state = o.stopped ? T('Stopped', 'متوقف') : ofNow >= o.to ? T('Ended', 'انتهى') : o.from > ofNow ? T('Scheduled', 'مجدول')
      : !o.hours || (hourNow >= o.hours[0] && hourNow < o.hours[1]) ? T('Running now', 'يعمل الآن') : T('Waiting for its hours', 'بانتظار موعده');
    return {id:o.id, what:o.pid === 'all' ? T('Whole menu', 'القائمة كلها') : pname(prod(o.pid)), tag:o.type === 'price' ? T('New price ', 'سعر جديد ') + money(o.value) : offerTag(o),
      when:(o.hours ? pad(o.hours[0]) + ':00–' + pad(o.hours[1]) + ':00 · ' : T('All day · ', 'طوال اليوم · ')) + (o.to - o.from > 300 * DAY ? T('until stopped', 'حتى الإيقاف') : T('until ', 'حتى ') + fmtDate(o.to - 1, {weekday:'short', day:'numeric', month:'short'})),
      state, live, by:userName(o.by), sold:r.n, cut:money(r.cut), gp:money(r.rev - r.cg), loss:r.rev - r.cg < 0}; });
  const ofPid = S.ofPid || 'mochaM', ofVal = parseFloat(S.ofVal), ofType = S.ofType || 'pct';
  const previewOf = pid => { const p = prod(pid), cut = offerCut({type:ofType, value:ofVal || 0}, p.price), rc = recipeCost(d, pid), now2 = p.price - cut;
    return {name:pname(p), list:money(p.price), now:money(now2), cost:money(rc), profit:money(now2 - rc), loss:now2 < rc, pct:p.price ? pct(cut / p.price) : '0%'}; };
  const offerForm = {pid:ofPid, type:ofType, rows:(ofPid === 'all' ? PRODUCTS.map(p => p.id) : [ofPid]).map(previewOf), valid:ofVal > 0 && !(ofType === 'pct' && ofVal > 100)};

  const q = (S.q || '').trim().toLowerCase();
  const invRows = ING.map(i => { const st = stockStatus(d, i.id), qq = d.stock[i.id], days = qq / i.daily, ro = reorderQty(d, i.id);
    return {id:i.id, status:st, name:nm(i.name), cat:i.cat, catL:T(i.cat, CATS[i.cat]), loc:nm(LOCS[i.loc]), stock:qf(qq, i.unit), min:qf(i.min, i.unit), cost:unitCostLabel(i.id, d.cost[i.id]),
      value:money(Math.max(0, qq) * d.cost[i.id]), days:qq <= 0 ? T('Now', 'الآن') : i.daily < 0.01 ? T('Not in use', 'غير مستخدم') : days.toFixed(1) + T(' days', ' يوم'), reorder:ro ? qf(ro, i.unit) + ' ≈ ' + Math.ceil(ro / i.codes[0].size) + ' × ' + nm(i.codes[0].pack) : '—',
      pack:nm(i.codes[0].pack) + ' = ' + qf(i.codes[0].size, i.unit), level:Math.max(0, Math.min(1, qq / i.max)), minLevel:i.min / i.max}; })
    .filter(r => (S.filter === 'all' || r.status.key === S.filter) && (r.name.toLowerCase().includes(q) || ing(r.id).name.en.toLowerCase().includes(q)));
  const moves = d.moves.slice(0, 14).map(m => ({time:m.time, type:nm(MOVE_TYPES[m.type]) + (m.reason ? ' · ' + nm(REASONS[m.reason]) : ''), item:nm(ing(m.id).name),
    qty:(m.qty > 0 ? '+' : '') + qf(m.qty, ing(m.id).unit), neg:m.qty < 0, cost:money(m.val), src:moveSrc(m.src)}));

  /* Recipes: the version in force, any version waiting for approval or scheduled, and the draft being edited. */
  const rp = prod(S.recPid), vs = d.recipes[S.recPid], rv = latest(d, S.recPid);
  const pending = vs.find(v => v.status === 'pending'), scheduled = vs.find(v => v.status === 'approved' && v.eff > Date.now());
  const base = pending || scheduled || rv;
  const draft = (S.draft && S.draft.pid === S.recPid) ? S.draft.qtys : base.lines.map(l => String(l[1]));
  const changed = draft.some((x, ix) => Number(x) !== base.lines[ix][1]);
  const validDraft = draft.every(x => x !== '' && Number(x) >= 0 && isFinite(Number(x)));
  let rc = 0; const recLines = base.lines.map(([id], ix) => { const qq = Number(draft[ix]) || 0, c = qq * d.cost[id]; rc += c;
    return {ix, name:nm(ing(id).name), unit:unitLabel(id), qty:draft[ix], uc:unitCostLabel(id, d.cost[id]), cost:money(c), changed:Number(draft[ix]) !== rv.lines[ix][1]}; });
  const vMeta = v => (v.status === 'pending' ? T('proposed by ', 'اقترحها ') : v.status === 'rejected' ? T('rejected · proposed by ', 'مرفوضة · اقترحها ') : T('approved by ', 'اعتمدها ')) + userName(v.by) + ' · ' + fmtDate(v.ts) + (v.status === 'approved' && v.eff > Date.now() ? T(' · starts ', ' · تبدأ ') + fmtDate(v.eff, {weekday:'short', day:'numeric', month:'short'}) + ' 00:00' : '');
  const rec = {pid:S.recPid, name:pname(rp), ver:'v' + rv.v, approved:T('In use · approved ', 'مستخدمة · معتمدة ') + fmtDate(rv.ts), lines:recLines, cost:money(rc), price:money(rp.price), profit:money(rp.price - rc), margin:pct((rp.price - rc) / rp.price),
    canEdit:(role === 'Owner' || role === 'Manager') && !pending, dirty:changed && validDraft, pending:pending ? {v:pending.v, by:userName(pending.by)} : null, scheduled:scheduled ? {v:scheduled.v, when:fmtDate(scheduled.eff, {weekday:'long', day:'numeric', month:'long'})} : null,
    list:PRODUCTS.map(p => ({pid:p.id, name:nm(p.name), size:nm(SIZES[p.size]), ver:'v' + latest(d, p.id).v, pending:d.recipes[p.id].some(v => v.status === 'pending')})),
    versions:vs.slice().reverse().map(v => ({label:'v' + v.v + (v === rv ? T(' · in use', ' · مستخدمة') : ''), current:v === rv, status:v.status, meta:vMeta(v), lines:v.lines.map(([id, x]) => qf(x, ing(id).unit) + ' ' + nm(ing(id).name)).join(' · ')}))};

  /* Barcode: unit or pack barcodes, with conversion to stock units. */
  const code = (S.scan || '').trim(); let hit = null; ING.forEach(i => i.codes.forEach(c => { if (c.c === code) hit = {i, c}; }));
  const packs = Math.max(0, parseFloat(S.scanPacks) || 0);
  const scan = {codes:['6223001360992', '6221031000012', '3052911210014', '6290000120127'], ok:!!hit,
    text:!code ? T('Waiting for a scan…', 'في انتظار المسح…') : hit ? T('Matched: ', 'تم التعرف: ') + nm(hit.i.name) + ' · ' + nm(hit.c.pack) + ' · ' + T('in stock ', 'في المخزون ') + qf(d.stock[hit.i.id], hit.i.unit) : T('No item has this barcode. The owner can assign it to an item.', 'لا يوجد صنف بهذا الباركود. يمكن للمالك ربطه بصنف.'),
    hit:hit ? {id:hit.i.id, pack:nm(hit.c.pack), conv:packs + ' × ' + nm(hit.c.pack) + ' = ' + qf(packs * hit.c.size, hit.i.unit), cost:unitCostLabel(hit.i.id, d.cost[hit.i.id])} : null};
  const poLines = PO.map(l => { const i = ing(l.ing), c = i.codes[l.code], qty = l.packs * c.size; return {name:nm(i.name), label:l.packs + ' × ' + nm(c.pack) + ' = ' + qf(qty, i.unit), uc:money(l.packPrice) + ' / ' + nm(c.pack), total:money(l.packs * l.packPrice)}; });
  const po = {lines:poLines, total:money(PO.reduce((a, l) => a + l.packs * l.packPrice, 0)), open:!d.poReceived, status:d.poReceived ? T('Received in full', 'تم الاستلام بالكامل') : T('Approved · awaiting delivery', 'معتمد · بانتظار التوريد')};
  const invoices = d.invoices.map((v, ix) => ({ix, no:v.no, supplier:v.supplier, total:money(v.total), paid:v.paid, due:v.due ? fmtDate(v.due, {day:'numeric', month:'short'}) : '', late:!v.paid && v.due && v.due < Date.now()})).reverse();
  const suppliers = SUPPLIERS.concat(d.suppliers || []).map(s => ({name:s.name, phone:s.phone, terms:nm(s.terms), added:!!s.added, items:s.items || ING.filter(i => i.sup === s.id).map(i => nm(i.name)).join(T(', ', '، ')),
    lead:(() => { const ls = s.lead ? [s.lead] : ING.filter(i => i.sup === s.id).map(i => i.lead), a = Math.min(...ls), b = Math.max(...ls); return (a === b ? a : a + '–' + b) + (b === 1 ? T(' day', ' يوم') : T(' days', ' أيام')); })()}));
  const priceRows = ING.map(i => { const h = d.priceHist[i.id]; const first = h[0].price, last = h[h.length - 1].price;
    return {name:nm(i.name), sup:sup(i.sup).name, points:h.map(x => ({date:fmtDate(x.ts, {day:'numeric', month:'short'}), price:unitCostLabel(i.id, x.price)})), change:(last - first) / first}; });

  /* Reports for a date range: earlier days come from the stored daily history, today from live records. */
  const range = S.range || 1;
  const today = {ts:dayStart(Date.now()), orders:f.done.length, gross:f.gross, disc:f.disc, mdisc:f.mdisc, fees:f.fees, refunds:d.refunds, cogs:f.cogs, waste:d.wasteCost + f.countLoss, opex:f.opex, live:true};
  const days = d.history.slice(d.history.length - (range - 1)).concat([today]).slice(-range);
  const sum = k => days.reduce((a, x) => a + (x[k] || 0), 0);
  const R = {orders:sum('orders'), gross:sum('gross'), disc:sum('disc'), mdisc:sum('mdisc'), fees:sum('fees'), refunds:sum('refunds'), cogs:sum('cogs'), waste:sum('waste'), opex:sum('opex')};
  R.net = R.gross - R.disc - R.mdisc - R.refunds; R.gp = R.net - R.cogs; R.np = R.gp - R.waste - R.opex - R.fees;
  const rangeName = range === 1 ? T('today', 'اليوم') : T('last ' + range + ' days', 'آخر ' + range + ' يومًا');
  const pl = [
    {label:T('Gross sales', 'إجمالي المبيعات'), how:R.orders + T(' orders', ' طلبًا'), value:money(R.gross)},
    {label:T('− Offer discounts', '− خصومات العروض'), how:T('Owner offers: list price − price charged', 'عروض المالك: السعر الأصلي − السعر المدفوع'), value:money(-R.disc)},
    {label:T('− Discounts, free items and staff meals', '− الخصومات والمجاني ووجبات الموظفين'), how:T('Given at the till, each approved by the manager', 'تُمنح عند الكاشير وكل منها بموافقة المدير'), value:money(-R.mdisc)},
    {label:T('− Refunds', '− المرتجعات'), how:T('Refunded orders', 'طلبات مستردة'), value:money(-R.refunds)},
    {label:T('Net revenue', 'صافي الإيرادات'), how:T('Gross sales − offers − discounts − refunds', 'إجمالي المبيعات − العروض − الخصومات − المرتجعات'), value:money(R.net), strong:true},
    {label:T('− Cost of goods sold', '− تكلفة البضاعة المباعة'), how:T('Ingredient cost frozen on each completed order', 'تكلفة المكونات المحفوظة مع كل طلب'), value:money(-R.cogs)},
    {label:T('Gross profit', 'إجمالي الربح'), how:R.net ? pct(R.gp / R.net) + T(' of net revenue', ' من صافي الإيرادات') : '', value:money(R.gp), strong:true},
    {label:T('− Waste and stock differences', '− الهالك وفروقات الجرد'), how:T('Waste records, refunds of drinks already made, count gaps', 'الهالك والمرتجعات بعد التحضير وفروقات الجرد'), value:money(-R.waste)},
    {label:T('− Operating expenses', '− المصروفات التشغيلية'), how:d.expenses.filter(e => e.freq === 'month').map(e => nm(e.name)).join(', ') + ' (' + money(om) + T('/month ÷ 31 per day)', '/شهر ÷ 31 يوميًا)'), value:money(-R.opex)},
    {label:T('− Card, wallet and delivery-app fees', '− رسوم البطاقات والمحافظ وتطبيقات التوصيل'), how:T('Card 1.5% · wallet 1% · Talabat commission 20%', 'البطاقة 1.5% · المحفظة 1% · عمولة طلبات 20%'), value:money(-R.fees)},
    {label:T('Operating profit before tax (estimated)', 'ربح التشغيل قبل الضريبة (تقديري)'), how:R.net ? T('Net margin ', 'هامش صافٍ ') + pct(R.np / R.net) : '', value:money(R.np), strong:true, tone:R.np >= 0 ? 'good' : 'bad'}];
  const cash = [
    {label:T('Cash in (customer payments)', 'النقد الداخل (مدفوعات العملاء)'), how:['Cash', 'Card', 'Wallet'].map(k => T(k, PAYS[k]) + ' ' + money(d.pays[k] || 0)).join(' · '), value:money(f.net - (d.pays.App || 0))},
    {label:T('Cash out (supplier payments)', 'النقد الخارج (مدفوعات الموردين)'), how:T('Invoices marked paid', 'فواتير مدفوعة'), value:money(-d.paidOut)},
    {label:T('Net cash today', 'صافي النقد اليوم'), how:T('Cash in − cash out (not the same as profit)', 'الداخل − الخارج (ليس هو الربح)'), value:money(f.net - (d.pays.App || 0) - d.paidOut), strong:true},
    {label:T('Tips collected', 'الإكراميات'), how:T('Belong to the staff: kept apart, never counted as income', 'ملك العاملين: تُحفظ منفصلة ولا تُحسب دخلًا'), value:money(f.tips)},
    {label:T('Delivery apps will pay', 'مستحق من تطبيقات التوصيل'), how:T('App orders after their commission, paid to the cafe later', 'طلبات التطبيقات بعد العمولة، تُدفع للكافيه لاحقًا'), value:money(f.done.filter(o => o.pay === 'App').reduce((a, o) => a + o.revenue - (o.fee || 0), 0))},
    {label:T('Purchases received', 'المشتريات المستلمة'), how:T('Added to inventory value, NOT an expense', 'تُضاف لقيمة المخزون وليست مصروفًا'), value:money(d.purchases)},
    {label:T('Unpaid supplier invoices', 'فواتير موردين غير مدفوعة'), how:T('Accounts payable', 'حسابات دائنة'), value:money(d.invoices.filter(i => !i.paid).reduce((a, i) => a + i.total, 0))},
    {label:T('Closing inventory value', 'قيمة المخزون الختامية'), how:T('Σ stock × average cost', 'المخزون × متوسط التكلفة'), value:money(f.invVal), strong:true}];
  const ST = {done:T('Completed', 'مكتمل'), ret:T('Refunded · returned to stock', 'مسترد · أُعيد للمخزون'), wasted:T('Refunded · cost to waste', 'مسترد · التكلفة إلى الهالك')};
  const orders = d.orders.slice(0, 25).map(o => ({no:o.no, time:o.time, src:srcLabel(o.src), items:o.lines.map(l => itemLabel(l) + ' · v' + l.ver).join(', ') + (o.mdisc ? ' · ' + mdText(o.mdisc) : ''), rev:money(o.revenue), cogs:money(o.cogs), pay:payLabel(o.pay),
    status:ST[o.status] + (o.flags.length ? T(' · stock flag', ' · تنبيه مخزون') : ''), tone:o.status === 'done' ? (o.flags.length ? 'warn' : 'good') : 'muted', canRefund:o.status === 'done' && owner}));
  const daily = days.map(x => ({ts:x.ts, date:fmtDate(x.ts, {day:'numeric', month:'short'}), live:!!x.live, orders:x.orders, net:x.gross - (x.disc || 0) - (x.mdisc || 0) - x.refunds, np:x.gross - (x.disc || 0) - (x.mdisc || 0) - x.refunds - x.cogs - x.waste - x.opex - (x.fees || 0),
    gross:x.gross, refunds:x.refunds, cogs:x.cogs, waste:x.waste, opex:x.opex}));

  /* Live order flow: QR orders waiting for payment, and the barista's tickets. */
  const now = Date.now();
  const mins = ts => Math.max(0, Math.floor((now - ts) / 6e4));
  const qwait = d.qorders.filter(o => o.status === 'awaiting').map(o => ({id:o.id, table:o.table, items:o.cart.map(itemLabel), total:money(o.total), mins:mins(o.ts), expired:now - o.ts > QR_EXPIRE}));
  const tickets = d.tickets.map(tk => ({no:tk.no, src:srcLabel(tk.src), table:tk.src.k === 'table', app:tk.src.k === 'app', items:tk.items.map(i => ({label:itemLabel(i), st:i.st || prod(i.pid).st})), status:tk.status, mins:mins(tk.ts)}));

  /* Management: expenses, branches, users, activity. */
  const expenses = d.expenses.map(e => ({id:e.id, name:nm(e.name), amount:money(e.amount), freq:e.freq === 'month' ? T('Monthly', 'شهري') : T('One-off · today', 'مرة واحدة · اليوم'), perDay:money(e.freq === 'month' ? e.amount / 31 : e.amount)}));
  const branches = [
    {name:T('Downtown (this branch)', 'وسط البلد (هذا الفرع)'), orders:f.done.length, rev:money(f.net), stockVal:money(f.invVal), here:true},
    {name:T('Maadi', 'المعادي'), orders:37, rev:money(3190), stockVal:money(ING.reduce((a, i) => a + d.maadi[i.id] * d.cost[i.id], 0)), here:false}];
  const maadi = ING.map(i => ({name:nm(i.name), here:qf(d.stock[i.id], i.unit), there:qf(d.maadi[i.id], i.unit)}));
  const audit = d.audit.slice(0, 40).map(a => ({time:a.time, user:userName(a.user), role:a.user, text:(AUDIT[a.act] || (() => a.act))(a.p)}));

  const insights = [];
  const urgent = ING.map(i => ({i, days:d.stock[i.id] / i.daily, ro:reorderQty(d, i.id)})).filter(x => x.ro > 0).sort((a, b) => a.days - b.days);
  if (urgent.length) { const u = urgent[0];
    insights.push({icon:'cart', tone:'warn', title:T('Reorder ', 'اطلب ') + nm(u.i.name) + T(' today', ' اليوم'), text:(d.stock[u.i.id] <= 0 ? T('It is already out.', 'نفد بالفعل.') : T('About ', 'حوالي ') + u.days.toFixed(1) + T(' days left and delivery takes ', ' يوم متبقٍ والتوريد يستغرق ') + u.i.lead + T(' days.', ' أيام.')) + T(' Suggested order: ', ' الكمية المقترحة: ') + qf(u.ro, u.i.unit) + '.' + (urgent.length > 1 ? ' ' + (urgent.length - 1) + T(' more items also need ordering.', ' أصناف أخرى تحتاج للطلب.') : '')}); }
  const peak = hrs.slice().sort((a, b) => b.r - a.r)[0];
  if (peak && peak.r) insights.push({icon:'clock', tone:'info', title:T('Busiest hour: ', 'أكثر ساعة ازدحامًا: ') + peak.h + ':00', text:money(peak.r) + T(' in sales (', ' مبيعات (') + pct(peak.r / Math.max(1, f.net)) + T(' of the day). Plan staff and prep before it.', ' من اليوم). جهّز العاملين والتحضير قبلها.')});
  const low = prods.filter(p => p.rev).map(p => ({p, m:(p.rev - p.cogs) / p.rev})).sort((a, b) => a.m - b.m)[0];
  if (low && cost) insights.push({icon:'percent', tone:low.m < 0.55 ? 'warn' : 'good', title:T('Lowest margin: ', 'أقل هامش: ') + low.p.name, text:T('Keeps ', 'يحتفظ بـ ') + pct(low.m) + T(' of its price as gross profit. ', ' من سعره كربح. ') + (low.m < 0.55 ? T('A small price rise or recipe review would help.', 'زيادة بسيطة في السعر أو مراجعة الوصفة ستفيد.') : T('Healthy for now.', 'جيد حاليًا.'))});
  if (owner && f.np !== 0) insights.push({icon:'trend', tone:f.np >= 0 ? 'good' : 'bad', title:f.np >= 0 ? T('Today is profitable', 'اليوم مربح') : T('Today is running at a loss', 'اليوم يحقق خسارة'), text:T('After ingredient cost, waste and the daily share of ', 'بعد تكلفة المكونات والهالك والحصة اليومية من ') + money(om) + T(' monthly expenses: ', ' مصروفات شهرية: ') + money(f.np) + '.'});
  if (owner && typeof riskCases === 'function') { const rc = riskCases(d); if (rc.open.length) insights.unshift({icon:'warn', tone:rc.red ? 'bad' : 'warn', title:rc.open.length + T(' things need checking', ' أمور تحتاج للفحص') + (rc.red ? T(' (' + rc.red + ' urgent)', ' (' + rc.red + ' عاجلة)') : ''), text:T('Top: ', 'الأهم: ') + rc.open[0].title + '. ' + T('Open Suspicious activity for the evidence.', 'افتح "نشاط مريب" لرؤية الأدلة.')}); }
  if (!owner && qwait.length) insights.unshift({icon:'bell', tone:'info', title:qwait.length + T(' table order(s) waiting for payment', ' طلب طاولة بانتظار الدفع'), text:T('Open Orders to take payment and send them to the barista.', 'افتح الطلبات لاستلام الدفع وإرسالها للباريستا.')});

  return {role, owner, cost, insights, kpis:kpiShown, alerts:alerts.slice(0, 8), alertCount:alerts.length,
    topProducts:prods.map(p => ({name:p.name, qty:p.qty, rev:money(p.rev), cogs:money(p.cogs), gp:money(p.rev - p.cogs), margin:p.rev ? pct((p.rev - p.cogs) / p.rev) : '—', m:p.rev ? (p.rev - p.cogs) / p.rev : 0})),
    offerList, offerForm, menu, cartLines, cartTotal:till.total, till, shift, shifts, recent, invRows, moves, wUnit:unitLabel(S.wIng), cUnit:unitLabel(S.cIng), cExpected:qf(d.stock[S.cIng], ing(S.cIng).unit),
    rec, scan, po, invoices, suppliers, priceRows, pl, cash, orders, daily, rangeName, R, qwait, tickets, expenses, opexMonth:money(om), opexDay:money(f.opex), branches, maadi, audit,
    viz:{net:f.net, cogs:f.cogs, gp:f.gp, np:f.np, waste:d.wasteCost + Math.max(0, f.countLoss), opex:f.opex, invVal:f.invVal,
      orders:f.done.length, avgTicket:f.done.length ? f.net / f.done.length : 0, margin:f.net ? f.gp / f.net : 0,
      hours:hrs, status:ING.reduce((a, i) => { a[stockStatus(d, i.id).key]++; return a; }, {ok:0, low:0, out:0, extra:0})}};
}

/* A customer's view of their own QR order (the customer page). */
function qorderStatus(d, id) {
  const o = d.qorders.find(x => x.id === id); if (!o) return null;
  if (o.status === 'cancelled') return {step:-1, o};
  if (o.status === 'awaiting') return {step:Date.now() - o.ts > QR_EXPIRE ? -2 : 0, o};
  const tk = d.tickets.find(t => t.no === o.no);
  return {step:!tk ? 4 : tk.status === 'new' ? 1 : tk.status === 'preparing' ? 2 : 3, o};
}

/* ------------------------------------------------------------------ actions: change a copy, return the message */
const Actions = {
  checkout(d, S, user) { const t = nowTime(), app = S.src && S.src !== 'counter' ? S.src : null;
    if (S.mdisc && S.mdisc.kind === 'free' && S.mdisc.by !== 'Owner' && typeof freeLeft === 'function' && cartTotalOf(S.cart, d) > freeLeft(d)) return null;
    const o = sell(d, S.cart, S.pay, t, user, app ? {k:'app', app} : {k:'counter'}, {md:S.mdisc, tip:parseFloat(S.tip) || 0}); const used = {}; o.lines.forEach(l => l.cons.forEach(c => { used[c.id] = (used[c.id] || 0) + c.qty; }));
    log(d, user, 'sale', {no:o.no, total:o.revenue, pay:o.pay, md:o.mdisc || null}); S.receipt = o.no;
    const costTxt = seesCost(user) ? T(' Ingredient cost frozen: ', ' التكلفة المحفوظة: ') + money(o.cogs) + '.' : '';
    return T('Order ', 'الطلب ') + o.no + T(' completed · ', ' اكتمل · ') + money(o.revenue) + ' (' + payLabel(o.pay) + ').' + costTxt +
      (o.mdisc ? ' ' + mdText(o.mdisc) + '.' : '') + (o.tip ? T(' Tip ', ' إكرامية ') + money(o.tip) + T(' kept for the staff.', ' محفوظة للعاملين.') : '') +
      (o.fee && seesCost(user) ? T(' Fee ', ' رسوم ') + money(o.fee) + '.' : '') + T(' Sent to the kitchen and bar.', ' أُرسل للمطبخ والبار.') +
      '\n' + T('Deducted: ', 'تم خصم: ') + Object.keys(used).map(id => qf(used[id], ing(id).unit) + ' ' + nm(ing(id).name)).join(', ') + '.' +
      (o.flags.length ? '\n⚠ ' + T('Not enough stock recorded for: ', 'المخزون المسجّل غير كافٍ لـ: ') + o.flags.map(id => nm(ing(id).name)).join(', ') + T('. The sale went through and was flagged for the owner.', '. تم البيع وتنبيه المالك.') : ''); },
  /* Customer page: a new QR order waiting for payment. */
  qorder(d, S, user, table, cart) { if (!cart.length) return null; const id = 'Q-' + (++d.qseq);
    d.qorders.push({id, table, cart:clone(cart), total:cartTotalOf(cart, d), ts:Date.now(), status:'awaiting'}); S.myOrder = id; return id; },
  qpay(d, S, user, id, pay) { const o = d.qorders.find(x => x.id === id); if (!o || o.status !== 'awaiting') return null; const t = nowTime();
    const so = sell(d, o.cart, pay, t, user, {k:'table', n:o.table}); o.status = 'paid'; o.no = so.no; S.receipt = so.no;
    log(d, user, 'qpay', {table:o.table, no:so.no, total:so.revenue});
    return T('Table ', 'طاولة ') + o.table + T(' paid ', ' دفعت ') + money(so.revenue) + ' (' + T(pay, PAYS[pay]) + T('). Order ', '). الطلب ') + so.no + T(' is now on the barista screen.', ' الآن على شاشة الباريستا.') +
      (so.flags.length ? '\n⚠ ' + T('Not enough stock recorded for: ', 'المخزون المسجّل غير كافٍ لـ: ') + so.flags.map(id2 => nm(ing(id2).name)).join(', ') + '.' : ''); },
  qcancel(d, S, user, id) { const o = d.qorders.find(x => x.id === id); if (!o || o.status !== 'awaiting') return null; o.status = 'cancelled'; log(d, user, 'qcancel', {id});
    return T('QR order ', 'طلب QR ') + id + T(' cancelled. Nothing was deducted from stock.', ' أُلغي. لم يُخصم شيء من المخزون.'); },
  qsimulate(d, S, user) { const picks = [['latteM', 'mochaM'], ['icedVanL'], ['caramelM', 'latteL', 'espresso'], ['latteM']][d.qseq % 4];
    const cart = picks.map((pid, i) => ({pid, count:1 + (i === 0 && d.qseq % 3 === 0 ? 1 : 0), oat:pid === 'latteL'}));
    const table = 1 + (d.qseq * 5) % 6; d.qorders.push({id:'Q-' + (++d.qseq), table, cart, total:cartTotalOf(cart, d), ts:Date.now(), status:'awaiting'});
    return T('A customer at table ', 'عميل على طاولة ') + table + T(' sent an order from their phone. It is waiting for payment.', ' أرسل طلبًا من هاتفه. بانتظار الدفع.'); },
  bar(d, S, user, no, st) { const tk = d.tickets.find(x => x.no === no); if (!tk) return null;
    if (st === 'collected') { d.tickets = d.tickets.filter(x => x !== tk); return ''; }
    tk.status = st; log(d, user, 'bar', {no, st}); return ''; },
  addWaste(d, S, user) { const q = parseFloat(S.wQty); if (!(q > 0) || perm(d, user, 'waste') === 'no') return null; const i = ing(S.wIng), t = nowTime(), v = q * d.cost[i.id];
    d.stock[i.id] -= q; d.wasteCost += v; d.waste.unshift({time:t.time, id:i.id, qty:q, val:v, reason:S.wReason});
    move(d, {time:t.time, type:'waste', reason:S.wReason, id:i.id, qty:-q, val:-v, src:{k:'waste', user}}); log(d, user, 'waste', {id:i.id, q, r:S.wReason});
    return T('Waste recorded: ', 'تم تسجيل الهالك: ') + qf(q, i.unit) + ' ' + nm(i.name) + ' (' + nm(REASONS[S.wReason]) + ')' + (seesCost(user) ? T(', value ', '، القيمة ') + money(v) : '') + T('. Stock reduced; it shows separately as waste in reports.', '. تم خفض المخزون ويظهر كهالك في التقارير.'); },
  addCount(d, S, user) { if (S.cQty === '' || !(parseFloat(S.cQty) >= 0) || perm(d, user, 'count') === 'no') return null; const q = parseFloat(S.cQty), i = ing(S.cIng), t = nowTime();
    const diff = q - d.stock[i.id], v = diff * d.cost[i.id]; d.stock[i.id] = q; d.countDiff += v; delete d.negatives[i.id];
    if (diff !== 0) move(d, {time:t.time, type:'count', id:i.id, qty:diff, val:v, src:{k:'count', user}}); log(d, user, 'count', {id:i.id, diff});
    return diff === 0 ? T('Count matches the system exactly.', 'الجرد مطابق للنظام تمامًا.') : T('Count posted for ', 'تم ترحيل جرد ') + nm(i.name) + ': ' + (diff < 0 ? T('missing ', 'ناقص ') : T('extra ', 'زائد ')) + qf(Math.abs(diff), i.unit) + T(' worth ', ' بقيمة ') + money(Math.abs(v)) + '. ' +
      (diff < 0 ? T('Sales and recorded waste do not explain this, so it is shown in reports for the owner to investigate.', 'المبيعات والهالك لا يفسران ذلك، لذا يظهر في التقارير ليراجعه المالك.') : T('Stock was higher than expected.', 'المخزون أعلى من المتوقع.')); },
  /* Recipes: the manager proposes; the owner approves now or from tomorrow, or rejects. */
  saveVersion(d, S, user, when) { const vs = d.recipes[S.recPid], p = prod(S.recPid), rv = latest(d, S.recPid); if (!S.draft) return null;
    const lines = rv.lines.map(([id], ix) => [id, Number(S.draft.qtys[ix]) || 0]); const v = vs.length + 1, now = Date.now();
    if (user !== 'Owner') { vs.push({v, ts:now, eff:Infinity, by:user, status:'pending', lines}); log(d, user, 'recipeDraft', {pid:p.id, v});
      return pname(p) + ' v' + v + T(' sent to the owner for approval. Sales keep using v', ' أُرسلت للمالك للاعتماد. المبيعات تستمر على v') + rv.v + T(' until then.', ' حتى ذلك الحين.'); }
    const later = when === 'tomorrow'; vs.forEach(x => { if (x.status === 'approved' && x.eff > now) x.status = 'superseded'; });
    vs.push({v, ts:now, eff:later ? dayStart(now) + DAY : now, by:'Owner', status:'approved', lines}); log(d, user, 'recipeOk', {pid:p.id, v, later});
    return pname(p) + ' v' + v + (later ? T(' approved, starting tomorrow at 00:00. Today\'s sales still use v', ' معتمدة وتبدأ غدًا 00:00. مبيعات اليوم تستخدم v') + rv.v + '.' : T(' approved. New sales use it from now on; orders already sold keep v', ' معتمدة. المبيعات الجديدة تستخدمها من الآن؛ الطلبات السابقة تحتفظ بـ v') + rv.v + T(' and their original costs.', ' وتكاليفها الأصلية.')); },
  decide(d, S, user, ok, when) { const vs = d.recipes[S.recPid], p = prod(S.recPid), pv = vs.find(v => v.status === 'pending'); if (!pv || user !== 'Owner') return null; const now = Date.now();
    if (!ok) { pv.status = 'rejected'; log(d, user, 'recipeNo', {pid:p.id, v:pv.v}); return pname(p) + ' v' + pv.v + T(' rejected. Nothing changed.', ' مرفوضة. لم يتغير شيء.'); }
    const later = when === 'tomorrow'; pv.status = 'approved'; pv.ts = now; pv.eff = later ? dayStart(now) + DAY : now; log(d, user, 'recipeOk', {pid:p.id, v:pv.v, later});
    return pname(p) + ' v' + pv.v + T(' approved', ' معتمدة') + (later ? T(', starting tomorrow at 00:00.', '، تبدأ غدًا 00:00.') : T('. New sales use it from now on.', '. المبيعات الجديدة تستخدمها من الآن.')); },
  receive(d, S, user) { if (d.poReceived || perm(d, user, 'receive') === 'no') return null; const t = nowTime(); let tot = 0;
    PO.forEach(l => { const i = ing(l.ing), c = i.codes[l.code], qty = l.packs * c.size, uc = l.packPrice / c.size; addStock(d, l.ing, qty, uc); tot += l.packs * l.packPrice;
      d.priceHist[l.ing].push({ts:t.ts, price:uc, sup:i.sup}); move(d, {time:t.time, type:'receipt', id:l.ing, qty, val:qty * uc, src:{k:'po', ref:'PO-0007', user}}); });
    d.purchases += tot; d.poReceived = true; d.invoices.push({no:'INV-58213', supplier:'Nile Fresh Supplies', total:tot, paid:false, ts:t.ts, due:dayStart(t.ts) + 15 * DAY}); log(d, user, 'receive', {total:tot});
    return T('Delivery received: packs converted to stock units (2 boxes → 24 L milk, 6 bottles → 4.5 L caramel) and average costs updated. Caramel now costs more (EGP 440/L vs 400/L), so future Caramel Lattes cost more; past orders are unchanged. Invoice INV-58213 for ',
      'تم الاستلام: تحويل العبوات لوحدات المخزون (صندوقان → 24 لتر حليب، 6 زجاجات → 4.5 لتر كراميل) وتحديث متوسط التكلفة. الكراميل أغلى الآن (440 ج.م/لتر بدل 400)، فترتفع تكلفة الكراميل لاتيه القادمة دون تغيير الطلبات السابقة. الفاتورة INV-58213 بقيمة ') + money(tot) + T(' is unpaid.', ' غير مدفوعة.'); },
  scanReceive(d, S, user) { if (perm(d, user, 'receive') === 'no') return null; const code = (S.scan || '').trim(); let hit = null; ING.forEach(i => i.codes.forEach(c => { if (c.c === code) hit = {i, c}; }));
    const packs = parseFloat(S.scanPacks); if (!hit || !(packs > 0)) return null; const t = nowTime(), qty = packs * hit.c.size, uc = d.cost[hit.i.id];
    addStock(d, hit.i.id, qty, uc); d.purchases += qty * uc; move(d, {time:t.time, type:'receipt', id:hit.i.id, qty, val:qty * uc, src:{k:'scan', user}}); log(d, user, 'scanRecv', {id:hit.i.id, q:qty});
    return packs + ' × ' + nm(hit.c.pack) + ' = ' + qf(qty, hit.i.unit) + ' ' + nm(hit.i.name) + T(' added to stock.', ' أُضيفت للمخزون.'); },
  payInvoice(d, S, user, ix) { const v = d.invoices[ix]; if (!v || v.paid || perm(d, user, 'payInv') !== 'yes') return null; v.paid = true; v.paidTs = Date.now(); d.paidOut += v.total; log(d, user, 'pay', {no:v.no});
    return T('Invoice ', 'الفاتورة ') + v.no + T(' paid. Cash out increased; profit is unchanged, because the purchase was never counted as an expense.', ' مدفوعة. زاد النقد الخارج؛ الربح لم يتغير لأن الشراء لم يُحسب مصروفًا.'); },
  refund(d, S, user, no, made) { const o = d.orders.find(x => x.no === no), pm = perm(d, user, 'refund'); if (!o || o.status !== 'done' || pm === 'no' || (pm === 'pin' && String(S.pin || '') !== MGR_PIN)) return null; const t = nowTime();
    o.status = made ? 'wasted' : 'ret'; o.refund = {ts:t.ts, by:pm === 'yes' ? user : 'Manager', user, reason:S.rfReason || 'mistake'}; d.refunds += o.revenue; d.pays[o.pay] -= o.revenue;
    if (d.shift && o.pay === 'Cash') d.shift.cash -= o.revenue;
    if (!made) d.tickets = d.tickets.filter(tk => tk.no !== no); // not made: take it off the kitchen and bar screens
    log(d, user, 'refund', {no, total:o.revenue, reason:o.refund.reason, by:o.refund.by});
    if (made) { d.wasteCost += o.cogs; return T('Order ', 'الطلب ') + no + T(' refunded (', ' مسترد (') + money(o.revenue) + T('). Already made, so its frozen cost ', '). تم تحضيره، فانتقلت تكلفته ') + money(o.cogs) + T(' moved from COGS to waste.', ' من التكلفة إلى الهالك.'); }
    o.lines.forEach(l => l.cons.forEach(c => { addStock(d, c.id, c.qty, c.uc); move(d, {time:t.time, type:'refund', id:c.id, qty:c.qty, val:c.qty * c.uc, src:{k:'refund', ref:no, user}}); }));
    return T('Order ', 'الطلب ') + no + T(' refunded (', ' مسترد (') + money(o.revenue) + T('). Not made, so its ingredients went back to stock at their original cost.', '). لم يُحضَّر، فعادت مكوناته للمخزون بتكلفتها الأصلية.'); },
  addExpense(d, S, user) { const a = parseFloat(S.eAmt), n = (S.eName || '').trim(); if (!n || !(a > 0)) return null;
    d.expenses.push({id:Date.now(), name:n, amount:a, freq:S.eFreq === 'month' ? 'month' : 'once', ts:Date.now()}); log(d, user, 'expense', {name:n, amount:a});
    return T('Expense added: ', 'تمت إضافة المصروف: ') + n + ' · ' + money(a) + (S.eFreq === 'month' ? T(' per month (', ' شهريًا (') + money(a / 31) + T(' per day in profit).', ' يوميًا في الربح).') : T(' today. Today\'s net profit is lower by this amount.', ' اليوم. صافي ربح اليوم أقل بهذا المبلغ.')); },
  transfer(d, S, user) { const q = parseFloat(S.tQty), i = ing(S.tIng); if (!(q > 0) || !i) return null; const t = nowTime(), v = q * d.cost[i.id];
    d.stock[i.id] -= q; d.maadi[i.id] += q; move(d, {time:t.time, type:'transfer', id:i.id, qty:-q, val:-v, src:{k:'transfer', ref:'TR-' + (100 + d.transfers.length), user}});
    d.transfers.unshift({time:t.time, id:i.id, q}); log(d, user, 'transfer', {id:i.id, q});
    return qf(q, i.unit) + ' ' + nm(i.name) + T(' transferred to Maadi at its average cost (', ' حُوِّلت إلى المعادي بمتوسط تكلفتها (') + money(v) + T('). Downtown stock went down, Maadi\'s went up; no profit or loss.', '). نقص مخزون وسط البلد وزاد مخزون المعادي دون ربح أو خسارة.'); },
  /* Owner offers. Stopping keeps the record (sales already made under it still point to it). */
  addOffer(d, S, user) { if (user !== 'Owner') return null; const type = S.ofType || 'pct', value = parseFloat(S.ofVal), pid = S.ofPid || 'mochaM';
    if (!(value > 0) || (type === 'pct' && value > 100)) return null; d.offers = d.offers || [];
    if (type !== 'pct' && (pid === 'all' ? PRODUCTS.some(p => value > p.price) : value > prod(pid).price)) return null;
    const now = Date.now(), from = now, to = S.ofDays === 'today' ? dayStart(now) + DAY : S.ofDays === 'week' ? dayStart(now) + 7 * DAY : now + 3650 * DAY;
    const o = {id:'OF-' + (d.offers.length + 1), pid, type, value, hours:OFFER_HOURS[S.ofHours || 'all'] || null, from, to, by:user, ts:now}; d.offers.push(o);
    const what = pid === 'all' ? T('Whole menu', 'القائمة كلها') : pname(prod(pid)), tag = type === 'price' ? T('New price ', 'سعر جديد ') + money(value) : offerTag(o);
    log(d, user, 'offerNew', {id:o.id, what, tag});
    const losers = (pid === 'all' ? PRODUCTS : [prod(pid)]).filter(p => p.price - offerCut(o, p.price) < recipeCost(d, p.id));
    return T('Offer ', 'العرض ') + o.id + T(' started: ', ' بدأ: ') + what + ' · ' + tag + T('. The menus, the cashier screen and the QR menu show the new price now. Each sale records the full price and the discount separately.', '. القوائم وشاشة الكاشير وقائمة QR تعرض السعر الجديد الآن. كل بيع يسجل السعر الكامل والخصم منفصلين.') +
      (losers.length ? '\n⚠ ' + T('Sold below its ingredient cost: ', 'يُباع بأقل من تكلفة مكوناته: ') + losers.map(p => pname(p)).join(', ') + T('. Each sale loses money.', '. كل بيع يحقق خسارة.') : ''); },
  stopOffer(d, S, user, id) { const o = (d.offers || []).find(x => x.id === id); if (!o || o.stopped || user !== 'Owner') return null; o.stopped = Date.now(); o.to = Math.min(o.to, o.stopped); log(d, user, 'offerStop', {id});
    return T('Offer ', 'العرض ') + id + T(' stopped. Prices are back to normal; sales already made under it keep their discounted price.', ' أُوقف. عادت الأسعار لطبيعتها؛ المبيعات السابقة تحتفظ بسعرها المخفّض.'); },
  /* Till shifts: open with a starting amount; close with a blind count. The difference is recorded against the shift. */
  openShift(d, S, user) { if (d.shift) return null; const f = parseFloat(S.shFloat); if (!(f >= 0)) return null;
    d.shseq = (d.shseq || 0) + 1; d.shift = {id:'SH-' + d.shseq, user, from:Date.now(), float:f, cash:0, tips:0}; d.shifts = d.shifts || []; log(d, user, 'shiftOpen', {id:d.shift.id, float:f});
    return T('Shift ', 'الوردية ') + d.shift.id + T(' opened with ', ' فُتحت بمبلغ ') + money(f) + T(' in the drawer.', ' في الدرج.'); },
  closeShift(d, S, user) { const sh = d.shift, c = parseFloat(S.shCount); if (!sh || !(c >= 0)) return null;
    const expected = sh.float + sh.cash + sh.tips, diff = Math.round((c - expected) * 100) / 100;
    d.shifts = d.shifts || []; d.shifts.unshift({id:sh.id, user:sh.user, from:sh.from, to:Date.now(), float:sh.float, expected, counted:c, diff, closedBy:user}); d.shift = null;
    log(d, user, 'shiftClose', {id:sh.id, counted:c, diff});
    return T('Shift ', 'الوردية ') + sh.id + T(' closed. The drawer should hold ', ' أُغلقت. كان يجب أن يحتوي الدرج على ') + money(expected) + T(' (starting cash + cash sales + cash tips − cash refunds); you counted ', ' (المبلغ الافتتاحي + المبيعات النقدية + الإكراميات − المرتجعات النقدية)؛ عددت ') + money(c) + '. ' +
      (diff === 0 ? T('It matches exactly.', 'مطابق تمامًا.') : '⚠ ' + (diff < 0 ? T('Short by ', 'عجز ') : T('Over by ', 'زيادة ')) + money(Math.abs(diff)) + T('. It is recorded against this shift and shown to the owner.', '. سُجّل على هذه الوردية ويظهر للمالك.')); },
  pinFail(d, S, user, what) { log(d, user, 'pinFail', {what}); return ''; },
  login(d, S, user) { log(d, user, 'login', {}); return ''; }
};

if (typeof module !== 'undefined') module.exports = {ING, PRODUCTS, EXTRAS, MGR_PIN, seed, compute, Actions, clone, latest, finance, setLang, qorderStatus, ACCESS, can};
