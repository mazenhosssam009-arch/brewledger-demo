/* BrewLedger demo – screens. Rendering only; all numbers come from logic.js. */
'use strict';

const STORE = 'brewledger-demo-v1';
const THEME = 'brewledger-theme-v2';

function defaults() {
  return { d: seed(), screen: 'dash', role: 'Owner', cart: [], oat: false, pay: 'Cash', toast: '', toastTone: 'ok',
    q: '', filter: 'all', wIng: 'milk', wQty: '250', wReason: 'Spilled', cIng: 'beans', cQty: '',
    recPid: 'caramelM', draft: null, scan: '', themeOpen: false };
}
function load() {
  const s = defaults();
  try { const saved = JSON.parse(localStorage.getItem(STORE)); if (saved && saved.v === 1) s.d = saved.d; } catch (e) {}
  return s;
}
let S = load();
let theme = (() => { try { return JSON.parse(localStorage.getItem(THEME)) || {}; } catch (e) { return {}; } })();
theme = { mode: theme.mode || 'light', accent: theme.accent || 'caramel' };
let shownScreen = null; // plays the entrance animation only when the screen changes

function persist() { try { localStorage.setItem(STORE, JSON.stringify({ v: 1, d: S.d })); } catch (e) {} }
function applyTheme() {
  document.documentElement.dataset.theme = theme.mode;
  document.documentElement.dataset.accent = theme.accent;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = theme.mode === 'dark' ? '#120c09' : '#f6f2ed';
  try { localStorage.setItem(THEME, JSON.stringify(theme)); } catch (e) {}
}
function set(patch) { Object.assign(S, patch); render(); }
function run(name, ...args) {
  const d = clone(S.d);
  const user = S.role === 'Owner' ? 'Owner' : 'Sara (barista)';
  const msg = Actions[name](d, S, user, ...args);
  if (msg == null) return false;
  S.d = d; S.toast = msg; S.toastTone = /⚠|missing/.test(msg) ? 'warn' : 'ok';
  persist();
  requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  return true;
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Math.round(n).toLocaleString('en-US');

/* ------------------------------------------------------------------ icons */
const ICONS = {
  dash: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  pos: '<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 3v3M12 3v3"/>',
  iced: '<path d="M6 7h12l-1.6 13a1.5 1.5 0 0 1-1.5 1.3H9.1a1.5 1.5 0 0 1-1.5-1.3L6 7z"/><path d="M5 7h14M13 7l2-5"/><rect x="9" y="11" width="3" height="3" rx=".6"/><rect x="12.5" y="14" width="2.6" height="2.6" rx=".6"/>',
  inv: '<path d="M21 8 12 3 3 8v8l9 5 9-5V8z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  rec: '<path d="M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3V4z"/><path d="M18 7h2v13M8 9h6M8 13h6"/>',
  pur: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  rep: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-4-4-7.4-9-7.4z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10.5" cy="7.5" r="1"/><circle cx="15" cy="8" r="1"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  warn: '<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17.5v.5"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  cart: '<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2"/><circle cx="10" cy="20.5" r="1.2"/><circle cx="17" cy="20.5" r="1.2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  percent: '<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  scan: '<path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2M7 8v8M10 8v8M13 8v8M17 8v8"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M15 9.2c-.5-1-1.7-1.6-3-1.6-1.7 0-3 .9-3 2.2 0 3 6 1.6 6 4.5 0 1.3-1.3 2.3-3 2.3-1.4 0-2.6-.6-3.1-1.7M12 6v1.6M12 16.6V18"/>',
  flame: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6 0-3.7 3.2-5.6 3.9-9 .1-.4.6-.6.9-.3C13.6 8.4 18.5 11 18.5 15c0 3.4-2.6 6-6.5 6z"/><path d="M12 21c-1.7 0-2.8-1.2-2.8-2.7 0-2 2-2.8 2.8-4.8 1 1.6 2.8 2.6 2.8 4.8 0 1.5-1.1 2.7-2.8 2.7z"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  wallet: '<path d="M4 7a2 2 0 0 1 2-2h11v4"/><rect x="3" y="9" width="18" height="11" rx="2"/><circle cx="16.5" cy="14.5" r="1.3"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3z"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  pie: '<path d="M12 3v9h9a9 9 0 1 1-9-9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15V3.5z"/>',
  heart: '<path d="M3 12h4l2-5 4 10 2-5h6"/>'
};
const icon = (n, s = 20, w = 1.8) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;

/* Product and ingredient colours (placeholders until the client's photos/branding). */
const ART = {
  latteM: ['linear-gradient(140deg,#e0b285,#9a6136)', 'pos'],
  latteL: ['linear-gradient(140deg,#cf9a6a,#7a4524)', 'pos'],
  caramelM: ['linear-gradient(140deg,#ffc664,#c8601a)', 'pos'],
  icedVanL: ['linear-gradient(140deg,#a9dcf6,#4f86d6)', 'iced'],
  mochaM: ['linear-gradient(140deg,#9a6644,#3b1f13)', 'pos'],
  espresso: ['linear-gradient(140deg,#6b4632,#1d110a)', 'pos']
};
const CAT_COLOR = { Coffee: 'linear-gradient(140deg,#9a6644,#4a2a18)', Dairy: 'linear-gradient(140deg,#8fc3f5,#4f86d6)', Syrups: 'linear-gradient(140deg,#ffc664,#d9791b)',
  Sauces: 'linear-gradient(140deg,#b0704a,#5e2f17)', Packaging: 'linear-gradient(140deg,#b2a6ff,#7462e8)', Condiments: 'linear-gradient(140deg,#7ee0a6,#22a55b)' };
const initials = name => name.replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const avatar = (name, bg) => `<span class="avatar" style="--av:${bg}">${initials(name)}</span>`;

/* ------------------------------------------------------------------ charts */
/* Smooth line through the points (Catmull-Rom converted to Bézier curves). */
function smoothPath(pts) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1].toFixed(1)}`;
  }
  return d;
}
let gid = 0;
function areaChart(hours, { w = 600, h = 160, animate = false, peak = true, fillTop = .45 } = {}) {
  const max = Math.max(1, ...hours.map(x => x.r));
  const pts = hours.map((x, i) => [Math.round(i / (hours.length - 1) * w), h - 6 - (x.r / max) * (h - 34)]);
  const line = smoothPath(pts), id = 'g' + (++gid);
  const pi = hours.reduce((b, x, i) => x.r > hours[b].r ? i : b, 0);
  const grid = [0.25, 0.5, 0.75].map(g => `<line class="grid" x1="0" x2="${w}" y1="${(h * g).toFixed(0)}" y2="${(h * g).toFixed(0)}" vector-effect="non-scaling-stroke"/>`).join('');
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--accent-2)" stop-opacity="${fillTop}"/><stop offset="1" stop-color="var(--accent-2)" stop-opacity="0"/></linearGradient></defs>
      ${grid}<path d="${line} L${w},${h} L0,${h} Z" fill="url(#${id})"/>
      <path class="line" d="${line}" vector-effect="non-scaling-stroke"/></svg>
    ${peak && hours[pi].r ? `<span class="peak" style="left:${pts[pi][0] / w * 100}%;top:${pts[pi][1] / h * 100}%"></span>
    <span class="peak-tag" style="left:${Math.min(88, Math.max(12, pts[pi][0] / w * 100))}%;top:${pts[pi][1] / h * 100}%">${hours[pi].h}:00 · EGP ${fmt(hours[pi].r)}</span>` : ''}`;
}
function donut(parts, center, sub) {
  const total = parts.reduce((a, p) => a + Math.max(0, p.v), 0) || 1;
  let at = 0;
  const stops = parts.map(p => { const from = at; at += Math.max(0, p.v) / total * 360; return `${p.c} ${from.toFixed(1)}deg ${at.toFixed(1)}deg`; }).join(',');
  return `<div class="donut-wrap"><div class="donut" style="background:conic-gradient(${stops})" role="img" aria-label="${esc(sub)}">
      <div class="donut-c"><b>${center}</b><span>${sub}</span></div></div>
    <div class="legend">${parts.map(p => `<div><i style="background:${p.c}"></i><span>${p.l}</span><b>${money(p.v)}</b></div>`).join('')}</div></div>`;
}

/* ------------------------------------------------------------------ screens */
const SCREENS = [
  ['dash', 'Dashboard', 'Home', 'Today at a glance. Every figure is calculated from the records in this demo.'],
  ['pos', 'Point of sale', 'Sell', 'A sale deducts the approved recipe from stock and records revenue at once.'],
  ['inv', 'Inventory', 'Stock', 'Live stock, status, forecasts, waste, counts and the full movement history.'],
  ['rec', 'Recipe builder', 'Recipes', 'The owner decides every quantity. Changes create a new version; old sales keep theirs.'],
  ['pur', 'Purchasing', 'Buy', 'Scan items, receive deliveries, and track supplier invoices.'],
  ['rep', 'Financial reports', 'Reports', 'Revenue, cost, waste, expenses and profit, each line showing how it was calculated.']
];
const NAV_ICON = { dash: 'dash', pos: 'pos', inv: 'inv', rec: 'rec', pur: 'pur', rep: 'rep' };
const KPI_ICON = [['coin', ''], ['inv', ''], ['trend', 'good'], ['flame', 'warn'], ['receipt', ''], ['wallet', 'good'], ['inv', ''], ['star', '']];

function dashboard(v, entering) {
  const z = v.viz, up = z.np >= 0;
  const hero = v.owner ? `
  <section class="hero" aria-label="Today's result">
    <div>
      <div class="hero-k">${icon('wallet', 16)} Estimated net profit · today</div>
      <div class="hero-v"><small>EGP</small>${fmt(z.np)}</div>
      <span class="pill ${up ? 'up' : 'down'}">${icon(up ? 'trend' : 'warn', 14, 2.2)} ${up ? 'Profitable day' : 'Running at a loss'}</span>
      <div class="hero-stats">
        <div class="hero-stat"><span>Orders</span><b>${z.orders}</b></div>
        <div class="hero-stat"><span>Avg ticket</span><b>${fmt(z.avgTicket)}</b></div>
        <div class="hero-stat"><span>Gross margin</span><b>${Math.round(z.margin * 100)}%</b></div>
      </div>
    </div>
    <div class="hero-chart">
      <div class="hero-chart-h"><b>Sales by hour</b><span>Net revenue EGP ${fmt(z.net)}</span></div>
      <div class="area ${entering ? 'reveal' : ''}">${areaChart(z.hours)}</div>
      <div class="area-axis">${z.hours.filter((x, i) => i % 3 === 0).map(x => `<span>${x.h}:00</span>`).join('')}</div>
    </div>
  </section>` : '';
  const st = z.status, total = st.ok + st.low + st.out + st.extra || 1;
  const seg = [['ok', 'Sufficient', 'var(--ok-dot)'], ['low', 'Running low', 'var(--low-dot)'], ['out', 'Out of stock', 'var(--out-dot)'], ['extra', 'Extra stock', 'var(--extra-dot)']];
  const kpis = v.owner ? v.kpis : v.kpis.filter((k, i) => i === 0 || i === 7);
  return `
  ${hero}
  <section class="card" aria-labelledby="ins-h">
    <div class="card-h"><h2 id="ins-h">Smart insights</h2><span class="ai-tag">${icon('spark', 13, 2.2)} Auto-generated</span></div>
    <div class="insights">${v.insights.map(i => `
      <div class="insight ${i.tone}"><div class="insight-ic ${i.tone}">${icon(i.icon)}</div>
      <div><b>${esc(i.title)}</b><span>${esc(i.text)}</span></div></div>`).join('')}</div>
  </section>
  <div class="kpis">${kpis.map(k => { const [ic, tone] = KPI_ICON[v.kpis.indexOf(k)]; return `
    <div class="card kpi"><div class="kpi-top"><div class="kpi-label">${esc(k.label)}</div><div class="kpi-ic ${k.tone === 'bad' ? 'bad' : tone}">${icon(ic, 19)}</div></div>
    <div class="kpi-value ${k.tone ? 'tone-' + k.tone : ''}">${esc(k.value)}</div>
    <div class="kpi-how">${esc(k.how)}</div></div>`; }).join('')}</div>
  <div class="row">
    ${v.owner ? `<section class="card" style="flex:1.2 1 340px">
      <div class="card-h"><h2>${icon('pie', 18)} Where today's money went</h2></div>
      ${donut([{ l: 'Ingredients (COGS)', v: z.cogs, c: 'var(--accent)' }, { l: 'Operating expenses', v: z.opex, c: '#8b7cf6' }, { l: 'Waste & stock loss', v: z.waste, c: 'var(--out-dot)' }, { l: up ? 'Net profit' : 'Net profit (loss)', v: Math.max(0, z.np), c: 'var(--ok-dot)' }],
        'EGP ' + fmt(z.net), 'net revenue')}
    </section>` : ''}
    <section class="card" style="flex:1 1 280px">
      <div class="card-h"><h2>${icon('heart', 18)} Stock health</h2><span class="tiny">${total} items</span></div>
      <div class="health-bar">${seg.map(([k, , c]) => st[k] ? `<i style="flex-grow:${st[k]};background:${c}"></i>` : '').join('')}</div>
      <div class="health-grid">${seg.map(([k, l, c]) => `<button class="health-cell" style="text-align:left;cursor:pointer" data-act="goFilter" data-arg="${k}"><b>${st[k]}</b><span><i class="dot" style="background:${c};margin:0;box-shadow:none;width:8px;height:8px"></i>${l}</span></button>`).join('')}</div>
    </section>
    <section class="card" style="flex:1.2 1 320px">
      <div class="card-h"><h2>${icon('bell', 18)} Alerts</h2><span class="badge">${v.alertCount}</span></div>
      <div class="alerts">${v.alerts.slice(0, 5).map(a => `<div class="alert"><span class="dot ${a.tone}"></span><div><b>${esc(a.title)}</b><br><span class="muted">${esc(a.text)}</span></div></div>`).join('')}</div>
    </section>
  </div>
  <section class="card flush">
    <div class="card-h"><h2>${icon('star', 18)} Products today</h2><span class="tiny">Sales and profit per product</span></div>
    <div class="table-wrap"><table class="t rt">
      <thead><tr><th>Product</th><th class="num">Sold</th><th class="num">Revenue</th><th class="num">Ingredient cost</th><th class="num">Gross profit</th><th style="width:180px">Margin</th></tr></thead>
      <tbody>${v.topProducts.map((p, i) => `<tr><td class="lead"><div class="item-cell"><span class="rank ${i === 0 ? 'gold' : ''}">${i + 1}</span><span class="cell-main">${esc(p.name)}</span></div></td><td class="num" data-label="Sold">${p.qty}</td><td class="num" data-label="Revenue">${p.rev}</td><td class="num" data-label="Ingredient cost">${p.cogs}</td><td class="num" data-label="Gross profit">${p.gp}</td>
        <td data-label="Margin"><div class="lvl"><div class="lvl-top"><span></span><span>${p.margin}</span></div><div class="meter ${z.margins[i] < .55 ? 'low' : 'ok'}"><i style="width:${Math.round(Math.max(0, z.margins[i]) * 100)}%"></i></div></div></td></tr>`).join('')}</tbody>
    </table></div>
  </section>`;
}

function pos(v) {
  const inCart = pid => S.cart.filter(c => c.pid === pid).reduce((a, c) => a + c.count, 0);
  const cart = S.cart.length ? v.cartLines.map(c => `
    <div class="cart-line"><div class="n"><span class="qty-pill">${c.count}×</span>${esc(c.name)}</div>
    <div class="num" style="font-weight:700">${c.total}</div>
    <button class="icon-btn" data-act="remove" data-arg="${c.ix}" aria-label="Remove one ${esc(c.name)}">${icon('minus', 16)}</button></div>`).join('')
    : `<div class="empty"><div class="empty-ic">${icon('cart', 28)}</div><b style="color:var(--text)">No items yet</b><div>Tap a drink to start an order.</div></div>`;
  return `
  <div class="pos">
    <div class="stack">
      <label class="toggle"><input type="checkbox" data-act="toggleOat" ${S.oat ? 'checked' : ''}>
        <span><b>Oat milk</b> <span class="muted">+EGP 10 · the recipe swaps milk for oat milk</span></span></label>
      <div class="menu-grid">${v.menu.map(m => { const [bg, ic] = ART[m.pid] || ['var(--grad)', 'pos']; const n = inCart(m.pid); return `
        <button class="menu-item" data-act="add" data-arg="${m.pid}" aria-label="Add ${esc(m.name)} ${esc(m.size)}, ${m.price}">
          ${n ? `<span class="in-cart">${n}</span>` : ''}
          <span class="menu-art" style="--art:${bg}">${icon(ic, 46, 1.6)}</span>
          <span class="name">${esc(m.name)}</span><span class="meta">${esc(m.size)} · recipe ${m.ver}</span>
          <span class="foot"><span class="price">${m.price}</span><span class="plus">${icon('plus', 18, 2.4)}</span></span></button>`; }).join('')}</div>
    </div>
    <section class="card cart" aria-label="Current order">
      <div class="card-h" style="margin:0"><h2>${icon('receipt', 18)} Current order</h2>${S.cart.length ? `<button class="btn btn-sm btn-outline" data-act="clearCart">Clear</button>` : ''}</div>
      ${cart}
      <hr class="receipt-sep">
      <div class="total"><span>Total</span><b>${v.cartTotal}</b></div>
      <div class="seg" role="group" aria-label="Payment method" style="width:100%">${['Cash', 'Card', 'Wallet'].map(p => `<button style="flex:1" data-act="pay" data-arg="${p}" aria-pressed="${S.pay === p}">${p}</button>`).join('')}</div>
      <button class="btn btn-primary btn-block btn-lg" data-act="checkout" ${S.cart.length ? '' : 'disabled'}>${icon('check', 20, 2.4)} Complete sale</button>
      <p class="tiny" style="margin:0">On completion, revenue is recorded and each ingredient in the <b>approved recipe version</b> is deducted at today's average cost. That cost is saved with the order, so later changes never rewrite it.</p>
    </section>
  </div>`;
}

function inventory(v) {
  const z = v.viz;
  const filters = [['all', 'All', ING.length], ['ok', 'Sufficient', z.status.ok], ['low', 'Running low', z.status.low], ['out', 'Out of stock', z.status.out], ['extra', 'Extra stock', z.status.extra]];
  const chipsFor = (field, act) => ING.map(i => `<button class="chip" data-act="${act}" data-arg="${i.id}" aria-pressed="${S[field] === i.id}">${esc(i.name)}</button>`).join('');
  return `
  <div class="row" style="align-items:center">
    <label class="search"><span class="sr">Search items</span>${icon('search', 18)}<input class="input" data-bind="q" placeholder="Search items…" value="${esc(S.q)}" autocomplete="off"></label>
    <div class="chips">${filters.map(([k, l, n]) => `<button class="chip" data-act="filter" data-arg="${k}" aria-pressed="${S.filter === k}">${l}<span class="cnt">${n}</span></button>`).join('')}</div>
  </div>
  <section class="card flush">
    <div class="table-wrap"><table class="t rt">
      <thead><tr><th>Item</th><th style="width:200px">Stock level</th><th class="num">Minimum</th><th>Status</th><th class="num">Avg cost</th><th class="num">Value</th><th class="num">Runs out in</th><th class="num">Suggested order</th></tr></thead>
      <tbody>${v.invRows.length ? v.invRows.map(r => `<tr>
        <td class="lead"><div class="item-cell">${avatar(r.name, CAT_COLOR[r.cat])}<div><div class="cell-main">${esc(r.name)}</div><div class="cell-sub">${esc(r.cat)} · ${esc(r.loc)}</div></div></div></td>
        <td data-label="In stock"><div class="lvl"><div class="lvl-top"><span>${r.stock}</span></div><div class="meter ${r.status.key}"><i style="width:${Math.round(r.level * 100)}%"></i><span class="min" style="left:${(r.minLevel * 100).toFixed(1)}%" title="Minimum"></span></div></div></td>
        <td class="num" data-label="Minimum">${r.min}</td>
        <td data-label="Status"><span class="status ${r.status.key}">${r.status.label}</span></td>
        <td class="num" data-label="Avg cost">${r.cost}</td><td class="num" data-label="Value">${r.value}</td>
        <td class="num" data-label="Runs out in" style="font-weight:700">${r.days}</td><td class="num" data-label="Suggested order">${r.reorder}</td></tr>`).join('')
        : `<tr><td colspan="8"><div class="empty">No items match.</div></td></tr>`}</tbody>
    </table></div>
  </section>
  <p class="tiny" style="margin:0">The bar shows stock against the item's maximum; the thin mark is the minimum. "Runs out in" and suggested orders use average daily usage (a demo figure) and the supplier's delivery time. The owner approves every purchase.</p>
  <div class="row">
    <section class="card stack" style="flex:1 1 340px">
      <h2 style="font-size:16px;display:flex;gap:8px;align-items:center">${icon('flame', 18)} Record waste</h2>
      <div class="field">Item<div class="chips">${chipsFor('wIng', 'wPick')}</div></div>
      <div class="row" style="gap:10px">
        <label class="field" style="flex:1 1 120px">Quantity (${v.wUnit})<input class="input" type="number" inputmode="decimal" min="0" data-bind="wQty" value="${esc(S.wQty)}"></label>
        <label class="field" style="flex:1 1 160px">Reason<select class="select" data-bind="wReason">${['Spilled', 'Expired', 'Damaged', 'Wrong preparation'].map(r => `<option ${S.wReason === r ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
      </div>
      <button class="btn btn-warn" data-act="addWaste">Record waste</button>
    </section>
    <section class="card stack" style="flex:1 1 340px">
      <h2 style="font-size:16px;display:flex;gap:8px;align-items:center">${icon('check', 18)} Physical stock count</h2>
      <div class="field">Item<div class="chips">${chipsFor('cIng', 'cPick')}</div></div>
      <div class="notice info">Based on purchases, sales and waste, the system expects <b>${v.cExpected}</b>.</div>
      <label class="field">Actually counted (${v.cUnit})<input class="input" type="number" inputmode="decimal" min="0" data-bind="cQty" value="${esc(S.cQty)}" placeholder="Enter the counted amount"></label>
      <button class="btn btn-dark" data-act="addCount">Post count and show the difference</button>
    </section>
  </div>
  <section class="card flush">
    <div class="card-h"><h2>Stock movement history</h2><span class="tiny">Stock is never edited directly. Each change is a record with its source and user.</span></div>
    <div class="table-wrap"><table class="t rt">
      <thead><tr><th>Time</th><th>Type</th><th>Item</th><th class="num">Quantity</th><th class="num">Value</th><th>Source</th></tr></thead>
      <tbody>${v.moves.map(m => `<tr><td data-label="Time">${m.time}</td><td class="lead cell-main">${esc(m.type)}</td><td data-label="Item">${esc(m.item)}</td>
        <td class="num ${m.neg ? 'qty-neg' : 'qty-pos'}" data-label="Quantity">${m.qty}</td><td class="num" data-label="Value">${m.cost}</td><td data-label="Source">${esc(m.src)}</td></tr>`).join('')}</tbody>
    </table></div>
  </section>`;
}

function recipes(v) {
  const r = v.rec, owner = v.owner;
  return `
  <div class="rec">
    <nav class="card rec-list" aria-label="Products">${r.list.map(p => `
      <button class="rec-item" data-act="recPick" data-arg="${p.pid}" aria-current="${p.pid === r.pid}">${avatar(p.name, (ART[p.pid] || [])[0])}<span><b>${esc(p.name)}</b><span>${esc(p.size)} · ${p.ver}</span></span></button>`).join('')}</nav>
    <section class="card stack">
      <div class="card-h" style="margin:0"><h2 style="font-size:20px">${esc(r.name)} · recipe ${r.ver}</h2><span class="status ok">${esc(r.approved)}</span></div>
      ${owner ? '' : `<div class="notice">${icon('lock', 16)} Read-only. Only the owner can change recipes; switch to Owner at the top.</div>`}
      <div class="table-wrap" style="border:1px solid var(--border);border-radius:16px"><table class="t rt">
        <thead><tr><th>Ingredient</th><th>Per serving</th><th class="num">Cost per unit (today)</th><th class="num">Line cost</th></tr></thead>
        <tbody>${r.lines.map(l => `<tr><td class="lead cell-main">${esc(l.name)}</td>
          <td data-label="Per serving"><span style="display:inline-flex;gap:8px;align-items:center"><input class="qty-input" type="number" inputmode="decimal" min="0" aria-label="${esc(l.name)} quantity" data-bind="recQty" data-arg="${l.ix}" value="${esc(l.qty)}" ${owner ? '' : 'disabled'}><span class="muted">${l.unit}</span></span></td>
          <td class="num" data-label="Cost per unit">${l.uc}</td><td class="num" data-label="Line cost" style="font-weight:700">${l.cost}</td></tr>`).join('')}</tbody>
        <tfoot><tr><td>Cost per serving</td><td></td><td></td><td class="num">${r.cost}</td></tr></tfoot>
      </table></div>
      <div class="stat-grid">
        <div class="stat"><span>Selling price</span><b>${r.price}</b></div>
        <div class="stat"><span>Profit per serving</span><b>${r.profit}</b></div>
        <div class="stat hl"><span>Margin</span><b>${r.margin}</b></div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center"><button class="btn btn-primary" data-act="saveVersion" ${r.canSave ? '' : 'disabled'}>${icon('check', 18, 2.4)} Approve as new version</button>
      <span class="tiny">Applies to sales from now on. Past orders keep their version.</span></div>
      <h3 style="font-size:15px;margin-top:8px">Version history (kept forever)</h3>
      <div class="timeline">${r.versions.map((x, i) => `<div class="version ${i === 0 ? 'current' : ''}"><b>${x.label}</b> <span class="muted">· ${esc(x.meta)}</span><br><span class="muted">${esc(x.lines)}</span></div>`).join('')}</div>
    </section>
  </div>`;
}

function purchasing(v) {
  return `
  <section class="card stack">
    <div class="card-h" style="margin:0"><h2>${icon('scan', 18)} Barcode scan</h2><span class="tiny">USB scanner, phone camera, or type a code</span></div>
    <div class="scan-box">
      <div class="chips" style="position:relative;z-index:1"><span class="tiny" style="align-self:center">Try:</span>${v.scan.codes.map(c => `<button class="chip" style="font-family:var(--font-mono)" data-act="scan" data-arg="${c}">${c}</button>`).join('')}</div>
      <input class="input" style="font-family:var(--font-mono);position:relative;z-index:1" data-bind="scan" placeholder="Scan or type a barcode…" value="${esc(S.scan)}" inputmode="numeric" autocomplete="off" aria-label="Barcode">
      <div class="scan-result ${v.scan.ok ? 'ok' : ''}">${esc(v.scan.text)}</div>
    </div>
  </section>
  <section class="card flush">
    <div class="card-h"><h2>${icon('pur', 18)} PO-0007 · Nile Fresh Supplies</h2><span class="status ${v.po.open ? 'low' : 'ok'}">${v.po.status}</span></div>
    <div class="table-wrap"><table class="t rt">
      <thead><tr><th>Item</th><th>Ordered</th><th class="num">Unit cost</th><th class="num">Line total</th></tr></thead>
      <tbody>${v.po.lines.map(l => `<tr><td class="lead cell-main">${esc(l.name)}</td><td data-label="Ordered">${esc(l.label)}</td><td class="num" data-label="Unit cost">${l.uc}</td><td class="num" data-label="Line total">${l.total}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td>Total</td><td></td><td></td><td class="num">${v.po.total}</td></tr></tfoot>
    </table></div>
    <div style="padding:var(--pad)" class="stack">
      ${v.po.open ? `<div><button class="btn btn-primary" data-act="receive">${icon('check', 18, 2.4)} Receive full delivery</button></div>` : ''}
      <p class="tiny" style="margin:0">Receiving raises stock and updates each item's average cost. The money goes into <b>inventory value</b> and supplier payables. It becomes a cost only when the ingredients are sold or wasted.</p>
    </div>
  </section>
  <section class="card stack">
    <h2 style="font-size:16px;display:flex;gap:8px;align-items:center">${icon('receipt', 18)} Supplier invoices</h2>
    ${v.invoices.length ? v.invoices.map(i => `<div class="row" style="align-items:center;gap:12px;padding:12px;border:1px solid var(--border);border-radius:14px">
      <div style="flex:1 1 220px"><b>${i.no}</b> <span class="muted">· ${esc(i.supplier)} · ${i.total}</span></div>
      <span class="status ${i.paid ? 'ok' : 'low'}">${i.paid ? 'Paid' : 'Unpaid'}</span>
      ${i.paid ? '' : `<button class="btn btn-sm btn-outline" data-act="payInvoice" data-arg="${i.ix}" ${v.owner ? '' : 'disabled'}>Mark paid</button>`}</div>`).join('')
      : `<div class="empty"><div class="empty-ic">${icon('receipt', 26)}</div>No invoices yet. Receive PO-0007 to create one.</div>`}
  </section>`;
}

function reports(v) {
  if (!v.owner) return `<section class="card empty" style="padding:56px"><div class="empty-ic">${icon('lock', 28)}</div><b style="color:var(--text)">Owner and managers only</b><span>Switch to Owner at the top to see financial reports.</span></section>`;
  const ledger = rows => rows.map(r => `<div class="ledger-row ${r.strong ? 'strong' : ''}"><div>${esc(r.label)}<div class="how">${esc(r.how)}</div></div><div class="v ${r.tone ? 'tone-' + r.tone : ''}">${r.value}</div></div>`).join('');
  return `
  <div class="row">
    <section class="card" style="flex:1 1 400px"><div class="card-h"><h2>${icon('rep', 18)} Profit and loss · today</h2></div>${ledger(v.pl)}</section>
    <section class="card" style="flex:1 1 320px"><div class="card-h"><h2>${icon('wallet', 18)} Cash flow and stock · today</h2></div>${ledger(v.cash)}</section>
  </div>
  <section class="card flush">
    <div class="card-h"><h2>${icon('receipt', 18)} Order history</h2><span class="tiny">Each order keeps the recipe version and costs it was sold with.</span></div>
    <div class="table-wrap"><table class="t rt">
      <thead><tr><th>Order</th><th>Items (recipe version)</th><th class="num">Revenue</th><th class="num">Frozen cost</th><th>Paid</th><th>Status</th></tr></thead>
      <tbody>${v.orders.map(o => `<tr><td class="lead"><span class="cell-main">${o.no}</span> <span class="cell-sub">· ${o.time}</span></td>
        <td data-label="Items">${esc(o.items)}</td><td class="num" data-label="Revenue" style="font-weight:700">${o.rev}</td><td class="num" data-label="Frozen cost">${o.cogs}</td><td data-label="Paid">${o.pay}</td>
        <td data-label="Status"><div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;align-items:center"><span class="tone-${o.tone}" style="font-weight:700">${esc(o.status)}</span>
        ${o.canRefund ? `<button class="btn btn-sm btn-outline" data-act="refund" data-arg="${o.no}|0">Refund · not made</button><button class="btn btn-sm btn-outline" data-act="refund" data-arg="${o.no}|1">Refund · already made</button>` : ''}</div></td></tr>`).join('')}</tbody>
    </table></div>
  </section>`;
}

/* ----------------------------------------------------------------- layout */
function tools() {
  const accents = [['caramel', 'linear-gradient(135deg,#eea765,#c2612a)'], ['teal', 'linear-gradient(135deg,#3fd0bd,#0d8a7f)'], ['indigo', 'linear-gradient(135deg,#8f88ff,#5046e5)'], ['rose', 'linear-gradient(135deg,#ff8fab,#d6336c)']];
  return `<div class="top-tools">
    <div class="seg" role="group" aria-label="Signed in as (demo)">${['Owner', 'Employee'].map(r => `<button data-act="role" data-arg="${r}" aria-pressed="${S.role === r}">${r}</button>`).join('')}</div>
    <div class="pop-wrap">
      <button class="icon-btn" data-act="themeToggle" aria-label="Appearance" aria-expanded="${S.themeOpen}">${icon('palette')}</button>
      ${S.themeOpen ? `<div class="popover" role="dialog" aria-label="Appearance">
        <b>Appearance</b>
        <div class="seg" role="group" aria-label="Mode">${[['light', 'Light'], ['dark', 'Dark']].map(([k, l]) => `<button style="flex:1" data-act="mode" data-arg="${k}" aria-pressed="${theme.mode === k}">${l}</button>`).join('')}</div>
        <div><div class="tiny" style="margin-bottom:8px">Accent colour</div><div class="swatches">${accents.map(([k, c]) => `<button class="swatch" style="background:${c}" data-act="accent" data-arg="${k}" aria-pressed="${theme.accent === k}" aria-label="${k}"></button>`).join('')}</div></div>
        <span class="tiny">Your client's own colours, fonts and logo can replace these.</span>
        <button class="btn btn-sm btn-outline pop-reset" data-act="reset">${icon('reset', 16)} Reset demo data</button>
      </div>` : ''}
    </div>
    <button class="icon-btn reset-btn" data-act="reset" aria-label="Reset demo data" title="Reset demo data">${icon('reset')}</button>
  </div>`;
}

function greeting() {
  const d = new Date(), h = d.getHours();
  const date = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  return (h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening') + ' · ' + date;
}

function render() {
  const v = compute(S);
  const scr = SCREENS.find(s => s[0] === S.screen);
  const entering = shownScreen !== S.screen; shownScreen = S.screen;
  const views = { dash: dashboard, pos, inv: inventory, rec: recipes, pur: purchasing, rep: reports };
  const navBadge = k => k === 'dash' && v.alertCount ? `<span class="badge">${v.alertCount}</span>` : (k === 'rep' && !v.owner ? icon('lock', 14) : '');
  const focus = captureFocus();
  document.getElementById('app').innerHTML = `
  <div class="app">
    <aside class="side">
      <div class="brand"><div class="brand-mark">${icon('pos', 22, 2)}</div><div><div class="brand-name">BrewLedger</div><div class="brand-sub"><span class="live-dot"></span>Downtown branch · live</div></div></div>
      <div><div class="nav-label">Menu</div>
      <nav class="nav" aria-label="Sections">${SCREENS.map(([k, label]) => `<button class="nav-btn" data-act="go" data-arg="${k}" ${S.screen === k ? 'aria-current="page"' : ''}>${icon(NAV_ICON[k])}<span>${label === 'Point of sale' ? 'POS · sell' : label.replace('Financial reports', 'Reports').replace('Recipe builder', 'Recipes')}</span>${navBadge(k)}</button>`).join('')}</nav></div>
      <div class="side-foot">
        ${v.owner ? `<div class="side-card"><div class="k">Net revenue today</div><div class="v">EGP ${fmt(v.viz.net)}</div><div class="area" style="min-height:40px;height:40px">${areaChart(v.viz.hours, { w: 200, h: 40, peak: false, fillTop: .35 })}</div></div>` : ''}
        <p class="side-note">Demonstration data. Changes are saved on this device only.</p>
      </div>
    </aside>
    <div class="main">
      <header class="top" id="top">
        <div class="mobile-brand"><div class="brand-mark">${icon('pos', 18, 2)}</div><div class="brand-name">BrewLedger</div>${tools()}</div>
        <div class="top-title"><div class="eyebrow">${esc(greeting())}</div><h1>${scr[1]}</h1><p>${scr[3]}</p></div>
        ${tools()}
        <span class="demo-badge">Demonstration data</span>
      </header>
      <div class="content ${entering ? 'enter' : ''}">
        ${S.toast ? `<div class="toast ${S.toastTone}" role="status"><div class="toast-ic">${icon(S.toastTone === 'warn' ? 'warn' : 'check', 18)}</div><div class="toast-body">${esc(S.toast)}</div><button class="icon-btn" style="width:32px;height:32px;border:0" data-act="closeToast" aria-label="Dismiss">${icon('close', 16)}</button></div>` : ''}
        ${views[S.screen](v, entering)}
      </div>
    </div>
    <nav class="tabbar" aria-label="Sections">${SCREENS.map(([k, , short]) => `<button class="tab" data-act="go" data-arg="${k}" ${S.screen === k ? 'aria-current="page"' : ''}>${icon(NAV_ICON[k], 22)}<span>${short}</span>${k === 'dash' && v.alertCount ? `<span class="badge">${v.alertCount}</span>` : ''}</button>`).join('')}</nav>
  </div>`;
  restoreFocus(focus);
  onScroll();
}

/* Keep the cursor in a text field while the screen re-renders. */
function captureFocus() {
  const el = document.activeElement;
  if (!el || !el.dataset || !el.dataset.bind) return null;
  let start = null, end = null; try { start = el.selectionStart; end = el.selectionEnd; } catch (e) {}
  return { bind: el.dataset.bind, arg: el.dataset.arg, start, end };
}
function restoreFocus(f) {
  if (!f) return;
  const sel = `[data-bind="${f.bind}"]` + (f.arg != null ? `[data-arg="${f.arg}"]` : '');
  const el = [...document.querySelectorAll(sel)].find(e => e.offsetParent !== null);
  if (!el) return;
  el.focus({ preventScroll: true });
  try { if (f.start != null) el.setSelectionRange(f.start, f.end); } catch (e) {}
}

/* ----------------------------------------------------------------- events */
const ACT = {
  go: k => { set({ screen: k, toast: '', themeOpen: false }); window.scrollTo({ top: 0 }); },
  goFilter: k => { set({ screen: 'inv', filter: k, toast: '' }); window.scrollTo({ top: 0 }); },
  role: r => set({ role: r, toast: '' }),
  reset: () => { if (confirm('Reset the demo to the start of the day? All demo changes on this device will be cleared.')) { S = defaults(); persist(); S.toast = 'Demo data reset to the start of the day.'; shownScreen = null; render(); } },
  closeToast: () => set({ toast: '' }),
  themeToggle: () => set({ themeOpen: !S.themeOpen }),
  mode: m => { theme.mode = m; applyTheme(); render(); },
  accent: a => { theme.accent = a; applyTheme(); render(); },
  toggleOat: () => set({ oat: !S.oat }),
  add: pid => { const oat = S.oat && pid !== 'espresso'; const cart = S.cart.map(c => ({ ...c })); const f = cart.find(c => c.pid === pid && c.oat === oat); if (f) f.count++; else cart.push({ pid, count: 1, oat }); set({ cart, toast: '' }); },
  remove: ix => { const cart = S.cart.map(c => ({ ...c })); cart[ix].count--; set({ cart: cart.filter(c => c.count > 0) }); },
  clearCart: () => set({ cart: [] }),
  pay: p => set({ pay: p }),
  checkout: () => { if (!S.cart.length) return; run('checkout'); S.cart = []; render(); },
  filter: k => set({ filter: k }),
  wPick: id => set({ wIng: id }),
  cPick: id => set({ cIng: id, cQty: '' }),
  addWaste: () => { if (!run('addWaste')) S.toast = 'Enter a waste quantity above zero.', S.toastTone = 'warn'; render(); },
  addCount: () => { if (run('addCount')) S.cQty = ''; else S.toast = 'Enter the counted quantity.', S.toastTone = 'warn'; render(); },
  recPick: pid => set({ recPid: pid, draft: null }),
  saveVersion: () => { if (!S.draft) return; run('saveVersion'); S.draft = null; render(); },
  scan: code => set({ scan: code }),
  receive: () => { run('receive'); render(); },
  payInvoice: ix => { run('payInvoice', Number(ix)); render(); },
  refund: arg => { const [no, made] = arg.split('|'); run('refund', no, made === '1'); render(); }
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b) { if (S.themeOpen && !e.target.closest('.popover')) set({ themeOpen: false }); return; }
  if (b.disabled) return;
  if (b.type === 'checkbox') return; // handled by change
  const fn = ACT[b.dataset.act]; if (fn) fn(b.dataset.arg);
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.act === 'toggleOat') return ACT.toggleOat();
  if (t.dataset.bind === 'wReason') return set({ wReason: t.value });
});
document.addEventListener('input', e => {
  const t = e.target, k = t.dataset.bind; if (!k || k === 'wReason') return;
  if (k === 'recQty') {
    const rv = latest(S.d, S.recPid);
    const qtys = (S.draft && S.draft.pid === S.recPid) ? S.draft.qtys.slice() : rv.lines.map(l => String(l[1]));
    qtys[Number(t.dataset.arg)] = t.value;
    return set({ draft: { pid: S.recPid, qtys } });
  }
  set({ [k]: t.value });
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.themeOpen) set({ themeOpen: false }); });
function onScroll() { const top = document.getElementById('top'); if (top) top.classList.toggle('scrolled', window.scrollY > 4); }
window.addEventListener('scroll', onScroll, { passive: true });

// Home-screen shortcuts open a screen directly (?screen=pos).
const startScreen = new URLSearchParams(location.search).get('screen');
if (SCREENS.some(s => s[0] === startScreen)) S.screen = startScreen;

applyTheme();
render();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
