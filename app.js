/* BrewLedger demo – screens. Rendering only; all numbers come from logic.js. */
'use strict';

const STORE = 'brewledger-demo-v2';
const THEME = 'brewledger-theme-v2';
const params = new URLSearchParams(location.search);
const TABLE = parseInt(params.get('table'), 10) || 0; // ?table=N opens the customer ordering page

function loadD() { try { const saved = JSON.parse(localStorage.getItem(STORE)); if (saved && saved.v === DATA_V && saved.d && saved.d.v === DATA_V) return saved.d; } catch (e) {} return null; }
function defaults() {
  return { d: loadD() || seed(), screen: 'dash', role: 'Owner', cart: [], oat: false, pay: 'Cash', toast: '', toastTone: 'ok',
    q: '', filter: 'all', wIng: 'milk', wQty: '250', wReason: 'spill', cIng: 'beans', cQty: '', recPid: 'caramelM', draft: null, recWhen: 'now',
    insTab: 'money', lvl: localStorage.getItem('bl-lvl') || 'simple', mTrace: null, mHelp: null, mQ: null, askIn: '', askQ: '', me: localStorage.getItem('bl-me') || null, voted: localStorage.getItem('bl-voted') || null, signOpen: false, cPhone: '', cName: '', cCode: '', fbStars: 0, fbText: '', fbReply: '',
    rqIng: 'chicken', rqQty: '', rqNote: '', rcv: {}, paWho: 'Barista', paKind: 'bonus', paAmt: '', paNote: '',
    caseOpen: null, rvNote: '', dvIng: 'milk', dvQty: '', dvReason: 'asked', dvRef: '', limFree: '',
    wName: '', wPhone: '', wSalary: '4000', wRole: 'Waiter', sName: '', sPhone: '', sItems: '', sDays: '15', sLead: '2', tamper: false,
    xs: [], src: 'counter', tip: '', mdisc: null, discOpen: false, dKind: 'pct10', dReason: 'regular', dStaff: 'Barista', pin: '', shFloat: '500', shCount: '', shClosing: false, station: null, rfReason: 'mistake',
    scan: '', scanPacks: '1', range: 1, adminTab: 'offers', ofPid: 'mochaM', ofType: 'pct', ofVal: '20', ofDays: 'week', ofHours: 'all', eName: '', eAmt: '', eFreq: 'once', tIng: 'beans', tQty: '500',
    themeOpen: false, moreOpen: false, receipt: null, custOpen: false, myOrder: sessionStorage.getItem('bl-my-order') || null };
}
let S = defaults();
let theme = (() => { try { return JSON.parse(localStorage.getItem(THEME)) || {}; } catch (e) { return {}; } })();
theme = { mode: theme.mode || 'light', accent: theme.accent || 'caramel', lang: params.get('lang') || theme.lang || 'en', role: theme.role || 'Owner' };
if (params.get('role') && USERS[params.get('role')]) theme.role = params.get('role');
S.role = theme.role;
let shownScreen = null;

function persist() { try { localStorage.setItem(STORE, JSON.stringify({ v: DATA_V, d: S.d })); } catch (e) {} }
if (!loadD()) persist();

/* ------------------------------------------------------------- live sync
   With BL_LIVE_DB set (live-config.js), every phone and laptop shares one copy of the demo data
   in a Firebase Realtime Database: a phone order shows up on the cashier and barista screens at once.
   Without it (or with ?offline=1) each device keeps its own copy, as before. */
const LIVE_DB = String(window.BL_LIVE_DB || '').replace(/\/+$/, '');
const LIVE = !!LIVE_DB && !params.get('offline') && location.protocol !== 'file:';
const LIVE_URL = LIVE_DB + '/demo.json';
const live = { state: LIVE ? 'connecting' : 'off', etag: true, cache: null, first: true, queue: Promise.resolve() };
function liveData(v) { try { const d = v && typeof v.s === 'string' ? JSON.parse(v.s) : null; return d && d.v === DATA_V ? d : null; } catch (e) { return null; } }
function liveBody(d) { return JSON.stringify({ s: JSON.stringify(d), t: Date.now() }); }
function setLive(state) { if (live.state === state) return; live.state = state; document.querySelectorAll('.live-pill').forEach(el => { el.className = 'live-pill ' + state; el.innerHTML = livePillInner(); }); }
function livePillInner() { return '<i></i>' + esc({ on: T('Live', 'مباشر'), connecting: T('Connecting…', 'جارٍ الاتصال…'), offline: T('Offline', 'غير متصل') }[live.state] || ''); }
function livePill() { return LIVE ? `<span class="live-pill ${live.state}" title="${esc(T('Orders and changes are shared with every open screen', 'الطلبات والتغييرات تظهر على كل الشاشات المفتوحة'))}">${livePillInner()}</span>` : ''; }
/* Data from the database: show it, unless someone is typing in a box (it shows on their next tap). */
function liveAdopt(d) {
  /* Data was reset on another device: this phone's earlier order no longer exists (a new order may reuse its number). */
  if (S.myOrder && String(d.epoch || 0) !== (sessionStorage.getItem('bl-my-epoch') || '0')) { S.myOrder = null; sessionStorage.removeItem('bl-my-order'); }
  S.d = d; try { localStorage.setItem(STORE, JSON.stringify({ v: DATA_V, d })); } catch (e) {}
  const a = document.activeElement; if (!(a && a.dataset && a.dataset.bind && a.dataset.bind !== 'role')) render();
}
/* Send one change. With ETags the change is re-applied to the newest data if another device wrote first. */
function liveSend(apply) {
  if (!LIVE) return;
  const snap = Object.assign({}, S, { d: null, cart: clone(S.cart), draft: S.draft && clone(S.draft) }), mine = S.myOrder;
  live.queue = live.queue.then(async () => {
    for (let tries = 0; tries < 5; tries++) {
      let d = null, etag = null;
      if (live.etag) {
        try { const r = await fetch(LIVE_URL, { headers: { 'X-Firebase-ETag': 'true' }, cache: 'no-store' }); etag = r.headers.get('ETag'); const base = liveData(await r.json());
          if (!etag) live.etag = false; else if (base) { d = clone(base); if (apply && apply(d, snap) == null) return; } }
        catch (e) { live.etag = false; }
      }
      if (!d) d = S.d; // no ETag support: last write wins
      const r = await fetch(LIVE_URL, { method: 'PUT', headers: live.etag && etag ? { 'if-match': etag } : {}, body: liveBody(d) });
      if (r.status === 412) continue;
      if (!r.ok) throw new Error('HTTP ' + r.status);
      if (snap.myOrder !== mine && S.myOrder === mine) { S.myOrder = snap.myOrder; sessionStorage.setItem('bl-my-order', snap.myOrder); }
      setLive('on'); return;
    }
  }).catch(() => setLive('offline'));
}
function liveConnect() {
  if (!LIVE || !window.EventSource) return;
  const es = new EventSource(LIVE_URL);
  const take = (e, merge) => { try { const m = JSON.parse(e.data); if (!m) return;
      if (m.path === '/') live.cache = merge ? Object.assign(live.cache || {}, m.data) : m.data; else { live.cache = live.cache || {}; live.cache[m.path.replace(/^\//, '')] = m.data; }
      setLive('on'); const d = liveData(live.cache);
      if (d) liveAdopt(d); else if (live.first) liveSend(null); // empty database: start it with this device's data
      live.first = false; } catch (err) {} };
  es.addEventListener('put', e => take(e, false));
  es.addEventListener('patch', e => take(e, true));
  es.addEventListener('cancel', () => { setLive('offline'); es.close(); });
  es.onerror = () => setLive(navigator.onLine === false ? 'offline' : 'connecting');
}
function applyTheme() {
  setLang(theme.lang);
  const h = document.documentElement;
  h.dataset.theme = theme.mode; h.dataset.accent = theme.accent; h.lang = theme.lang; h.dir = theme.lang === 'ar' ? 'rtl' : 'ltr';
  const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = theme.mode === 'dark' ? '#120c09' : '#f6f2ed';
  try { localStorage.setItem(THEME, JSON.stringify(theme)); } catch (e) {}
}
function set(patch) { Object.assign(S, patch); render(); }
/* Every change: take the newest saved data (another tab may have changed it), apply the action, save. */
function run(name, ...args) {
  if (S.role === 'Auditor' && name !== 'login' && !TABLE) return null; // the auditor changes nothing
  const fresh = loadD(); const d = clone(fresh || S.d);
  const msg = Actions[name](d, S, S.role, ...args);
  if (msg == null) return null;
  S.d = d; persist();
  const role = S.role; liveSend((d2, s2) => Actions[name](d2, s2, role, ...args));
  if (msg !== '' && typeof msg === 'string' && name !== 'qorder') { S.toast = msg; S.toastTone = /⚠/.test(msg) ? 'warn' : 'ok'; requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' })); }
  return msg;
}
/* Role rules: a clear message instead of a silent failure. */
function denied(act) { if (perm(S.d, S.role, act) === 'yes') return false;
  S.toast = T('Your role cannot do this. The owner can change it in Staff.', 'دورك لا يسمح بذلك. يمكن للمالك تغييره من شاشة العاملين.'); S.toastTone = 'warn'; render(); return true; }
const READ_ONLY_OK = ['go', 'more', 'goFilter', 'lang', 'reset', 'closeToast', 'themeToggle', 'mode', 'accent', 'receiptOf', 'closeReceipt', 'printReceipt', 'printQr', 'filter', 'range', 'exportCsv', 'printReport',
  'adminTab', 'exportJournal', 'exportAudit', 'tamper', 'caseOpen', 'dvPick', 'insTab', 'lvl', 'mTrace', 'mHelp', 'mQ', 'ask', 'askS', 'recPick', 'station', 'wPick', 'cPick', 'scan'];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Math.round(n).toLocaleString('en-US');

/* ------------------------------------------------------------------ icons */
const ICONS = {
  dash: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  pos: '<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 3v3M12 3v3"/>',
  iced: '<path d="M6 7h12l-1.6 13a1.5 1.5 0 0 1-1.5 1.3H9.1a1.5 1.5 0 0 1-1.5-1.3L6 7z"/><path d="M5 7h14M13 7l2-5"/><rect x="9" y="11" width="3" height="3" rx=".6"/><rect x="12.5" y="14" width="2.6" height="2.6" rx=".6"/>',
  food: '<path d="M4 11a8 8 0 0 1 16 0z"/><path d="M3 14h18"/><path d="M5 17h14a2 2 0 0 1-2 3H7a2 2 0 0 1-2-3z"/>',
  inv: '<path d="M21 8 12 3 3 8v8l9 5 9-5V8z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  rec: '<path d="M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3V4z"/><path d="M18 7h2v13M8 9h6M8 13h6"/>',
  pur: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  rep: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  orders: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  bar: '<path d="M5 11h12v3a6 6 0 0 1-6 6h0a6 6 0 0 1-6-6v-3z"/><path d="M17 12h1a2.5 2.5 0 0 1 0 5h-1"/><path d="M8 3c0 2 2 2 2 4M12 3c0 2 2 2 2 4"/>',
  admin: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  acct: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M16 11h0M8 15h2M12 15h2M8 18h2M12 18h4"/>',
  aud: '<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6l-8-3z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  staff: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5a5 5 0 0 1 5.5 5"/>',
  money: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.8"/><path d="M6 9.5v5M18 9.5v5"/>',
  cust: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.8c1.7.8 2.7 2.5 3 5.2"/>',
  insights: '<path d="M3 20h18M6 16v-4M11 16V8M16 16v-6M21 4l-5 5-4-3-6 5"/>',
  risk: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v3.5M11 14h0"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-4-4-7.4-9-7.4z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10.5" cy="7.5" r="1"/><circle cx="15" cy="8" r="1"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="m5 12 5 5 9-10"/>', minus: '<path d="M5 12h14"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  warn: '<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17.5v.5"/>',
  cart: '<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2"/><circle cx="10" cy="20.5" r="1.2"/><circle cx="17" cy="20.5" r="1.2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', percent: '<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  scan: '<path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2M7 8v8M10 8v8M13 8v8M17 8v8"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M15 9.2c-.5-1-1.7-1.6-3-1.6-1.7 0-3 .9-3 2.2 0 3 6 1.6 6 4.5 0 1.3-1.3 2.3-3 2.3-1.4 0-2.6-.6-3.1-1.7M12 6v1.6M12 16.6V18"/>',
  flame: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6 0-3.7 3.2-5.6 3.9-9 .1-.4.6-.6.9-.3C13.6 8.4 18.5 11 18.5 15c0 3.4-2.6 6-6.5 6z"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  wallet: '<path d="M4 7a2 2 0 0 1 2-2h11v4"/><rect x="3" y="9" width="18" height="11" rx="2"/><circle cx="16.5" cy="14.5" r="1.3"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3z"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  pie: '<path d="M12 3v9h9a9 9 0 1 1-9-9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15V3.5z"/>', heart: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
  print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>', qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h2M20 14v2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', branch: '<path d="M3 21V9l9-6 9 6v12"/><path d="M9 21v-6h6v6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>', send: '<path d="M4 12 20 4l-6 16-3-7-7-1z"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'
};
const icon = (n, s = 20, w = 1.8) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

const ART = { latteM: ['linear-gradient(140deg,#e0b285,#9a6136)', 'pos'], latteL: ['linear-gradient(140deg,#cf9a6a,#7a4524)', 'pos'], caramelM: ['linear-gradient(140deg,#ffc664,#c8601a)', 'pos'],
  icedVanL: ['linear-gradient(140deg,#a9dcf6,#4f86d6)', 'iced'], mochaM: ['linear-gradient(140deg,#9a6644,#3b1f13)', 'pos'], espresso: ['linear-gradient(140deg,#6b4632,#1d110a)', 'pos'],
  chkSand: ['linear-gradient(140deg,#f6c27a,#c26a2b)', 'food'], friesR: ['linear-gradient(140deg,#ffe08a,#e0a21b)', 'food'] };
const CAT_COLOR = { Coffee: 'linear-gradient(140deg,#9a6644,#4a2a18)', Dairy: 'linear-gradient(140deg,#8fc3f5,#4f86d6)', Syrups: 'linear-gradient(140deg,#ffc664,#d9791b)',
  Sauces: 'linear-gradient(140deg,#b0704a,#5e2f17)', Packaging: 'linear-gradient(140deg,#b2a6ff,#7462e8)', Condiments: 'linear-gradient(140deg,#7ee0a6,#22a55b)',
  Bakery: 'linear-gradient(140deg,#f6c27a,#b8742f)', Meat: 'linear-gradient(140deg,#ff9a8b,#d1454a)', Frozen: 'linear-gradient(140deg,#a8e6ff,#3aa0d8)' };
const initials = name => { const w = name.replace(/[()0-9/]/g, ' ').split(' ').filter(Boolean); return (w[0] ? [...w[0]][0] : '') + (w[1] ? [...w[1]][0] : ''); };
const avatar = (name, bg) => `<span class="avatar" style="--av:${bg}">${esc(initials(name).toUpperCase())}</span>`;

/* ------------------------------------------------------------------ charts */
function smoothPath(pts) { let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0]},${p2[1].toFixed(1)}`; }
  return d; }
let gid = 0;
function areaChart(hours, { w = 600, h = 160, peak = true, fillTop = .45 } = {}) {
  const max = Math.max(1, ...hours.map(x => x.r));
  const pts = hours.map((x, i) => [Math.round(i / (hours.length - 1) * w), h - 6 - (x.r / max) * (h - 34)]);
  const line = smoothPath(pts), id = 'g' + (++gid), pi = hours.reduce((b, x, i) => x.r > hours[b].r ? i : b, 0);
  const grid = [0.25, 0.5, 0.75].map(g => `<line class="grid" x1="0" x2="${w}" y1="${(h * g).toFixed(0)}" y2="${(h * g).toFixed(0)}" vector-effect="non-scaling-stroke"/>`).join('');
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--accent-2)" stop-opacity="${fillTop}"/><stop offset="1" stop-color="var(--accent-2)" stop-opacity="0"/></linearGradient></defs>
    ${grid}<path d="${line} L${w},${h} L0,${h} Z" fill="url(#${id})"/><path class="line" d="${line}" vector-effect="non-scaling-stroke"/></svg>
    ${peak && hours[pi].r ? `<span class="peak" style="left:${pts[pi][0] / w * 100}%;top:${pts[pi][1] / h * 100}%"></span><span class="peak-tag" style="left:${Math.min(88, Math.max(12, pts[pi][0] / w * 100))}%;top:${pts[pi][1] / h * 100}%">${hours[pi].h}:00 · ${esc(money0(hours[pi].r))}</span>` : ''}`;
}
function donut(parts, center, sub) {
  const total = parts.reduce((a, p) => a + Math.max(0, p.v), 0) || 1; let at = 0;
  const stops = parts.map(p => { const from = at; at += Math.max(0, p.v) / total * 360; return `${p.c} ${from.toFixed(1)}deg ${at.toFixed(1)}deg`; }).join(',');
  return `<div class="donut-wrap"><div class="donut" style="background:conic-gradient(${stops})" role="img" aria-label="${esc(sub)}"><div class="donut-c"><b>${esc(center)}</b><span>${esc(sub)}</span></div></div>
    <div class="legend">${parts.map(p => `<div><i style="background:${p.c}"></i><span>${esc(p.l)}</span><b>${esc(money(p.v))}</b></div>`).join('')}</div></div>`;
}

/* ------------------------------------------------------------------ screens */
const SCREENS = () => [
  ['dash', T('Dashboard', 'لوحة التحكم'), T('Home', 'الرئيسية'), T('Today at a glance. Every figure is calculated from the records in this demo.', 'اليوم في لمحة. كل رقم محسوب من سجلات هذا العرض.')],
  ['money', T('My money', 'أموالي'), T('Money', 'أموالي'), T('Today\'s money in plain words: where it came from, where it went, what you keep, and answers to your questions.', 'أموال اليوم بكلمات بسيطة: من أين أتت وأين ذهبت وماذا يتبقى لك، وإجابات أسئلتك.')],
  ['pos', T('Point of sale', 'نقطة البيع'), T('Sell', 'بيع'), T('A sale deducts the approved recipe from stock and records revenue at once.', 'البيع يخصم الوصفة المعتمدة من المخزون ويسجّل الإيراد فورًا.')],
  ['orders', T('Table orders', 'طلبات الطاولات'), T('Orders', 'الطلبات'), T('Customers scan the table QR code, order on their phone, and pay here.', 'العملاء يمسحون رمز QR على الطاولة، يطلبون من هاتفهم، ويدفعون هنا.')],
  ['bar', T('Kitchen & bar', 'المطبخ والبار'), T('Kitchen', 'المطبخ'), T('Paid orders appear here in order: drinks on the bar screen, food on the kitchen screen.', 'الطلبات المدفوعة تظهر هنا بالترتيب: المشروبات على شاشة البار والطعام على شاشة المطبخ.')],
  ['inv', T('Inventory', 'المخزون'), T('Stock', 'المخزون'), T('Live stock, status, forecasts, waste, counts and the full movement history.', 'المخزون الحالي والحالة والتوقعات والهالك والجرد وسجل الحركات.')],
  ['rec', T('Recipe builder', 'الوصفات'), T('Recipes', 'الوصفات'), T('The owner decides every quantity. Changes create a new version; old sales keep theirs.', 'المالك يحدد كل كمية. أي تغيير ينشئ نسخة جديدة؛ المبيعات القديمة تحتفظ بنسختها.')],
  ['pur', T('Purchasing', 'المشتريات'), T('Buy', 'الشراء'), T('Scan items, receive deliveries, suppliers, prices and invoices.', 'مسح الأصناف واستلام التوريدات والموردين والأسعار والفواتير.')],
  ['acct', T('Accounting', 'المحاسبة'), T('Accounts', 'المحاسبة'), T('Daily closing, what you owe suppliers, payroll, VAT and the journal, all written by the system.', 'الإقفال اليومي والمستحق للموردين والمرتبات والضريبة ودفتر اليومية، يكتبها النظام بنفسه.')],
  ['rep', T('Financial reports', 'التقارير المالية'), T('Reports', 'التقارير'), T('Revenue, cost, waste, expenses and profit for any period, each line showing how it was calculated.', 'الإيرادات والتكلفة والهالك والمصروفات والربح لأي فترة، مع طريقة حساب كل بند.')],
  ['aud', T('Audit', 'المراجعة'), T('Audit', 'المراجعة'), T('Checks anyone can trust: the sealed log, cash by shift, discounts and refunds, deliveries and stock.', 'فحوص موثوقة: السجل المختوم والنقدية بالوردية والخصومات والمرتجعات والتوريدات والمخزون.')],
  ['cust', T('Customers', 'العملاء'), T('Customers', 'العملاء'), T('Members and points, ratings and complaints, the drink-of-the-week vote and ideas to bring people back.', 'الأعضاء والنقاط والتقييمات والشكاوى وتصويت مشروب الأسبوع وأفكار لإعادة العملاء.')],
  ['insights', T('Business insights', 'رؤى العمل'), T('Insights', 'رؤى'), T('Break-even, the year month by month, which menu items earn the most, busy hours and next week\'s sales.', 'نقطة التعادل والسنة شهرًا بشهر وأي الأصناف تربح أكثر وساعات الذروة ومبيعات الأسبوع القادم.')],
  ['risk', T('Suspicious activity', 'نشاط مريب'), T('Checks', 'الفحوص'), T('Cash gaps, missing stock, unusual discounts and refunds, in plain words, with the evidence and what to do next.', 'فروقات النقد ونقص المخزون والخصومات والمرتجعات غير المعتادة، بكلمات بسيطة مع الأدلة وماذا تفعل.')],
  ['staff', T('Staff', 'العاملون'), T('Staff', 'العاملون'), T('Workers, salaries, and what each role can see and do.', 'العاملون والمرتبات وما يمكن لكل دور رؤيته وفعله.')],
  ['admin', T('Management', 'الإدارة'), T('Manage', 'الإدارة'), T('Expenses, branches, staff permissions and a log of every action.', 'المصروفات والفروع وصلاحيات العاملين وسجل بكل إجراء.')]
];

function roleNote(text) { return `<div class="role-note">${icon('lock', 18)}<span>${esc(text)}</span></div>`; }

function dashboard(v) {
  const z = v.viz, up = z.np >= 0;
  const hero = v.owner ? `
  <section class="hero" aria-label="${esc(T("Today's result", 'نتيجة اليوم'))}">
    <div>
      <div class="hero-k">${icon('wallet', 16)} ${esc(T('Estimated net profit · today', 'صافي الربح التقديري · اليوم'))}</div>
      <div class="hero-v"><small>${esc(T('EGP', 'ج.م'))}</small>${fmt(z.np)}</div>
      <span class="pill ${up ? 'up' : 'down'}">${icon(up ? 'trend' : 'warn', 14, 2.2)} ${esc(up ? T('Profitable day', 'يوم مربح') : T('Running at a loss', 'يحقق خسارة'))}</span>
      <div class="hero-stats">
        <div class="hero-stat"><span>${esc(T('Orders', 'الطلبات'))}</span><b>${z.orders}</b></div>
        <div class="hero-stat"><span>${esc(T('Avg ticket', 'متوسط الفاتورة'))}</span><b>${fmt(z.avgTicket)}</b></div>
        <div class="hero-stat"><span>${esc(T('Gross margin', 'هامش الربح'))}</span><b>${Math.round(z.margin * 100)}%</b></div>
      </div>
    </div>
    <div class="hero-chart">
      <div class="hero-chart-h"><b>${esc(T('Sales by hour', 'المبيعات بالساعة'))}</b><span>${esc(T('Net revenue ', 'صافي الإيرادات ') + money0(z.net))}</span></div>
      <div class="area ${shownScreen === null || S._entering ? 'reveal' : ''}">${areaChart(z.hours)}</div>
      <div class="area-axis">${z.hours.filter((x, i) => i % 3 === 0).map(x => `<span>${x.h}:00</span>`).join('')}</div>
    </div>
  </section>` : roleNote(T('Manager view: profit and money breakdown are visible to the owner only.', 'عرض المدير: الربح وتوزيع الأموال يظهران للمالك فقط.'));
  const st = z.status, total = st.ok + st.low + st.out + st.extra || 1;
  const seg = [['ok', T('Sufficient', 'كافٍ'), 'var(--ok-dot)'], ['low', T('Running low', 'منخفض'), 'var(--low-dot)'], ['out', T('Out of stock', 'نفد'), 'var(--out-dot)'], ['extra', T('Extra stock', 'زائد'), 'var(--extra-dot)']];
  return `
  ${hero}
  <section class="card"><div class="card-h"><h2>${esc(T('Smart insights', 'رؤى ذكية'))}</h2><span class="ai-tag">${icon('spark', 13, 2.2)} ${esc(T('Auto-generated', 'تلقائية'))}</span></div>
    <div class="insights">${v.insights.map(i => `<div class="insight ${i.tone}"><div class="insight-ic ${i.tone}">${icon(i.icon)}</div><div><b>${esc(i.title)}</b><span>${esc(i.text)}</span></div></div>`).join('')}</div></section>
  <div class="kpis">${v.kpis.map(k => `<div class="card kpi"><div class="kpi-top"><div class="kpi-label">${esc(k.label)}</div><div class="kpi-ic ${k.tone || ''}">${icon(k.icon, 19)}</div></div>
    <div class="kpi-value ${k.tone ? 'tone-' + k.tone : ''}">${esc(k.value)}</div><div class="kpi-how">${esc(k.how)}</div></div>`).join('')}</div>
  <div class="row">
    ${v.owner ? `<section class="card" style="flex:1.2 1 340px"><div class="card-h"><h2>${icon('pie', 18)} ${esc(T("Where today's money went", 'أين ذهبت أموال اليوم'))}</h2></div>
      ${donut([{ l: T('Ingredients (COGS)', 'المكونات'), v: z.cogs, c: 'var(--accent)' }, { l: T('Operating expenses', 'المصروفات التشغيلية'), v: z.opex, c: '#8b7cf6' }, { l: T('Waste & stock loss', 'الهالك وفروقات الجرد'), v: z.waste, c: 'var(--out-dot)' }, { l: T('Net profit', 'صافي الربح'), v: Math.max(0, z.np), c: 'var(--ok-dot)' }], money0(z.net), T('net revenue', 'صافي الإيرادات'))}</section>` : ''}
    <section class="card" style="flex:1 1 280px"><div class="card-h"><h2>${icon('heart', 18)} ${esc(T('Stock health', 'صحة المخزون'))}</h2><span class="tiny">${total} ${esc(T('items', 'صنف'))}</span></div>
      <div class="health-bar">${seg.map(([k, , c]) => st[k] ? `<i style="flex-grow:${st[k]};background:${c}"></i>` : '').join('')}</div>
      <div class="health-grid">${seg.map(([k, l, c]) => `<button class="health-cell" style="text-align:start;cursor:pointer" data-act="goFilter" data-arg="${k}"><b>${st[k]}</b><span><i class="dot" style="background:${c};margin:0;box-shadow:none;width:8px;height:8px"></i>${esc(l)}</span></button>`).join('')}</div></section>
    <section class="card" style="flex:1.2 1 320px"><div class="card-h"><h2>${icon('bell', 18)} ${esc(T('Alerts', 'التنبيهات'))}</h2><span class="badge">${v.alertCount}</span></div>
      <div class="alerts">${v.alerts.slice(0, 5).map(a => `<div class="alert"><span class="dot ${a.tone}"></span><div><b>${esc(a.title)}</b><br><span class="muted">${esc(a.text)}</span></div></div>`).join('')}</div></section>
  </div>
  <section class="card flush"><div class="card-h"><h2>${icon('star', 18)} ${esc(T('Products today', 'منتجات اليوم'))}</h2></div>
    <div class="table-wrap"><table class="t rt"><thead><tr><th>${esc(T('Product', 'المنتج'))}</th><th class="num">${esc(T('Sold', 'المباع'))}</th><th class="num">${esc(T('Revenue', 'الإيراد'))}</th>${v.owner ? `<th class="num">${esc(T('Ingredient cost', 'تكلفة المكونات'))}</th><th class="num">${esc(T('Gross profit', 'إجمالي الربح'))}</th><th style="width:180px">${esc(T('Margin', 'الهامش'))}</th>` : ''}</tr></thead>
    <tbody>${v.topProducts.map((p, i) => `<tr><td class="lead"><div class="item-cell"><span class="rank ${i === 0 ? 'gold' : ''}">${i + 1}</span><span class="cell-main">${esc(p.name)}</span></div></td><td class="num" data-label="${esc(T('Sold', 'المباع'))}">${p.qty}</td><td class="num" data-label="${esc(T('Revenue', 'الإيراد'))}">${esc(p.rev)}</td>
      ${v.owner ? `<td class="num" data-label="${esc(T('Ingredient cost', 'تكلفة المكونات'))}">${esc(p.cogs)}</td><td class="num" data-label="${esc(T('Gross profit', 'إجمالي الربح'))}">${esc(p.gp)}</td><td data-label="${esc(T('Margin', 'الهامش'))}"><div class="lvl"><div class="lvl-top"><span></span><span>${p.margin}</span></div><div class="meter ${p.m < .55 ? 'low' : 'ok'}"><i style="width:${Math.round(Math.max(0, p.m) * 100)}%"></i></div></div></td>` : ''}</tr>`).join('')}</tbody></table></div></section>`;
}

function pos(v) {
  const L = (en, ar) => esc(T(en, ar)), t = v.till, sh = v.shift, pmD = perm(S.d, S.role, S.dKind === 'staff' ? 'staffMeal' : 'disc'), boss = pmD === 'yes';
  const canDisc = perm(S.d, S.role, 'disc') !== 'no' || perm(S.d, S.role, 'staffMeal') !== 'no';
  const inCart = pid => S.cart.filter(c => c.pid === pid).reduce((a, c) => a + c.count, 0);
  const cart = S.cart.length ? v.cartLines.map(c => `<div class="cart-line"><div class="n"><span class="qty-pill">${c.count}×</span>${esc(c.name)}</div><div class="num" style="font-weight:700">${c.was ? `<s class="was">${esc(c.was)}</s> ` : ''}${esc(c.total)}</div>
    <button class="icon-btn" data-act="remove" data-arg="${c.ix}" aria-label="${L('Remove one', 'إزالة واحد')}">${icon('minus', 16)}</button></div>`).join('')
    : `<div class="empty"><div class="empty-ic">${icon('cart', 28)}</div><b style="color:var(--text)">${L('No items yet', 'لا توجد أصناف')}</b><div>${L('Tap an item to start an order.', 'اضغط على صنف لبدء الطلب.')}</div></div>`;
  /* The till shift: open with a starting amount, close with a blind count. */
  const shiftBar = sh ? `<div class="banner" style="flex-wrap:wrap"><span>${icon('wallet', 18)} <b>${L('Shift', 'الوردية')} ${esc(sh.id)}</b> · ${esc(sh.who)} · ${L('since', 'منذ')} ${esc(sh.since)} · ${L('starting cash', 'المبلغ الافتتاحي')} ${esc(sh.float)}${sh.blind ? '' : ` · <b>${L('drawer should hold', 'الدرج يجب أن يحتوي')} ${esc(sh.expected)}</b>`}</span>
      <span class="btns"><button class="btn btn-sm btn-outline" data-act="shClose">${L('Close shift', 'إغلاق الوردية')}</button></span></div>
    ${S.shClosing ? `<section class="card stack"><h2 style="font-size:16px;display:flex;gap:8px;align-items:center">${icon('lock', 18)} ${L('Close the shift', 'إغلاق الوردية')}</h2>
      <p class="tiny" style="margin:0">${sh.blind ? L('Count all the cash in the drawer, including the starting cash. You will not see the expected amount before you enter your count; the manager and owner see both.', 'عُدّ كل النقود في الدرج بما فيها المبلغ الافتتاحي. لن ترى المبلغ المتوقع قبل إدخال العدّ؛ المدير والمالك يريان الاثنين.') : L('Cashiers count blind: they do not see the expected amount, so a count cannot be adjusted to match.', 'الكاشير يعدّ دون رؤية المبلغ المتوقع، فلا يمكن تعديل العدّ ليطابقه.')}</p>
      <div class="row" style="gap:10px;align-items:flex-end"><label class="field" style="flex:0 1 220px">${L('Cash counted (EGP)', 'النقد المعدود (ج.م)')}<input class="input" type="number" min="0" inputmode="decimal" data-bind="shCount" value="${esc(S.shCount)}"></label>
        <button class="btn btn-dark" data-act="closeShift">${L('Close shift and record the count', 'إغلاق الوردية وتسجيل العدّ')}</button></div></section>` : ''}`
    : `<section class="card stack"><h2 style="font-size:16px;display:flex;gap:8px;align-items:center">${icon('wallet', 18)} ${L('Open a shift to start selling', 'افتح وردية لبدء البيع')}</h2>
      <div class="row" style="gap:10px;align-items:flex-end"><label class="field" style="flex:0 1 220px">${L('Starting cash in the drawer (EGP)', 'المبلغ الافتتاحي في الدرج (ج.م)')}<input class="input" type="number" min="0" inputmode="decimal" data-bind="shFloat" value="${esc(S.shFloat)}"></label>
        <button class="btn btn-primary" data-act="openShift">${icon('check', 18, 2.2)} ${L('Open shift', 'فتح الوردية')}</button></div></section>`;
  const srcs = [['counter', T('Counter / table', 'الكاشير / طاولة')], ['talabat', T('Talabat', 'طلبات')], ['own', T('Own delivery', 'توصيل خاص')]];
  const kinds = [['pct10', '10%'], ['pct20', '20%'], ['free', T('Free (on the house)', 'مجاني (ضيافة)')], ['staff', T('Staff meal', 'وجبة موظف')]];
  const discPanel = S.discOpen ? `<div class="stack" style="gap:10px;padding:12px;border:1px solid var(--border);border-radius:14px">
      <div class="seg" role="group" style="flex-wrap:wrap">${kinds.map(([k, l]) => `<button data-act="dKind" data-arg="${k}" aria-pressed="${S.dKind === k}">${esc(l)}</button>`).join('')}</div>
      ${S.dKind === 'staff' ? `<div class="chips">${STAFF.map(r => `<button class="chip" data-act="dStaff" data-arg="${r}" aria-pressed="${S.dStaff === r}">${esc(userName(r))}</button>`).join('')}</div>`
        : `<label class="field">${L('Reason', 'السبب')}<select class="select" data-bind="dReason">${['regular', 'complaint', 'guest'].map(k => `<option value="${k}" ${S.dReason === k ? 'selected' : ''}>${esc(nm(DREASONS[k]))}</option>`).join('')}</select></label>`}
      ${pmD !== 'pin' ? '' : `<label class="field">${L('Manager PIN', 'رمز المدير')} <span class="tiny">(${L('demo PIN', 'رمز العرض')} ${MGR_PIN})</span><input class="input" type="password" inputmode="numeric" autocomplete="off" data-bind="pin" value="${esc(S.pin)}"></label>`}
      ${pmD === 'no' ? `<div class="notice info">${L('Your role cannot give this. The owner can change it in Staff.', 'دورك لا يسمح بذلك. يمكن للمالك تغييره من شاشة العاملين.')}</div>` : `<button class="btn btn-dark" data-act="applyDisc">${icon('check', 16, 2.2)} ${boss ? L('Apply', 'تطبيق') : L('Manager approves', 'موافقة المدير')}</button>`}</div>` : '';
  return `${shiftBar}<div class="pos"><div class="stack">
    <div class="seg" role="group" aria-label="${L('Order type', 'نوع الطلب')}" style="flex-wrap:wrap">${srcs.map(([k, l]) => `<button data-act="src" data-arg="${k}" aria-pressed="${(S.src || 'counter') === k}">${icon(k === 'counter' ? 'pos' : 'send', 15)} ${esc(l)}</button>`).join('')}</div>
    <label class="toggle"><input type="checkbox" data-act="toggleOat" ${S.oat ? 'checked' : ''}><span><b>${L('Oat milk', 'حليب الشوفان')}</b> <span class="muted">${L('+EGP 10 · the recipe swaps milk for oat milk', '+10 ج.م · تستبدل الوصفة الحليب بحليب الشوفان')}</span></span></label>
    <div class="field">${L('Add to the next item', 'أضف للصنف التالي')}<div class="chips">${Object.keys(EXTRAS).map(k => `<button class="chip" data-act="xs" data-arg="${k}" aria-pressed="${S.xs.includes(k)}">${esc(nm(EXTRAS[k].name))}${EXTRAS[k].price ? ` <span class="cnt">+${EXTRAS[k].price}</span>` : ''}</button>`).join('')}</div></div>
    <div class="menu-grid">${v.menu.map(m => { const [bg, ic] = ART[m.pid]; const n = inCart(m.pid); return `<button class="menu-item${m.out ? ' sold' : ''}" data-act="add" data-arg="${m.pid}" ${m.out ? 'disabled' : ''}>${m.out ? `<span class="offer-tag on-art sold-tag">${L('Finished', 'نفد')}</span>` : ''}
      ${n ? `<span class="in-cart">${n}</span>` : ''}<span class="menu-art" style="--art:${bg}">${icon(ic, 46, 1.6)}</span>
      <span class="name">${esc(m.name)}</span><span class="meta">${esc(m.size)} · ${L('recipe', 'وصفة')} ${m.ver}</span>
      ${m.tag ? `<span class="offer-tag on-art">${esc(m.tag)}</span>` : ''}
      <span class="foot"><span class="price">${m.was ? `<s class="was">${esc(m.was)}</s> ` : ''}${esc(m.price)}</span><span class="plus">${icon('plus', 18, 2.4)}</span></span></button>`; }).join('')}</div>
    <div class="field">${L('Last orders (tap for receipt or refund)', 'آخر الطلبات (اضغط للإيصال أو الاسترداد)')}<div class="chips">${v.recent.map(o => `<button class="chip" data-act="receiptOf" data-arg="${o.no}"><b>${esc(o.no)}</b>&nbsp;${esc(o.time)} · ${esc(o.total)}${o.status !== 'done' ? ' · ' + L('refunded', 'مسترد') : ''}</button>`).join('')}</div></div></div>
    <section class="card cart"><div class="card-h" style="margin:0"><h2>${icon('receipt', 18)} ${L('Current order', 'الطلب الحالي')}</h2>${S.cart.length ? `<button class="btn btn-sm btn-outline" data-act="clearCart">${L('Clear', 'مسح')}</button>` : ''}</div>
      ${cart}<hr class="receipt-sep">
      ${t.disc ? `<div class="total" style="font-size:14px"><span>${L('Subtotal', 'المجموع')}</span><span>${esc(t.sub)}</span></div><div class="cart-line"><div class="n small">${esc(t.discL)}</div><div class="num" style="font-weight:700">${esc(t.disc)}</div><button class="icon-btn" data-act="clearDisc" aria-label="${L('Remove discount', 'إزالة الخصم')}">${icon('close', 14)}</button></div>` : ''}
      <div class="total"><span>${L('Total', 'الإجمالي')}</span><b>${esc(t.total)}</b></div>
      ${S.mdisc || !canDisc ? '' : `<button class="btn btn-sm btn-outline" data-act="discOpen" ${S.cart.length ? '' : 'disabled'}>${icon('percent', 15)} ${L('Discount, free item or staff meal', 'خصم أو مجاني أو وجبة موظف')}</button>`}${discPanel}
      ${t.app ? `<div class="notice info">${icon('send', 16)} ${L('Paid in the', 'مدفوع في تطبيق')} ${esc(nm(t.app.name))} ${L('app', '')}${t.app.rate ? ` · ${L('commission', 'العمولة')} ${Math.round(t.app.rate * 100)}%${v.cost ? ' = ' + esc(t.fee) : ''}` : ''}</div>`
        : `<div class="seg" role="group" style="width:100%">${['Cash', 'Card', 'Wallet'].map(p => `<button style="flex:1" data-act="pay" data-arg="${p}" aria-pressed="${S.pay === p}">${esc(payLabel(p))}</button>`).join('')}</div>
      <label class="field" style="flex-direction:row;align-items:center;gap:10px">${L('Tip (for the staff)', 'إكرامية (للعاملين)')}<input class="input" style="max-width:110px" type="number" min="0" inputmode="decimal" data-bind="tip" value="${esc(S.tip)}" placeholder="0"></label>`}
      <button class="btn btn-primary btn-block btn-lg" data-act="checkout" ${S.cart.length && sh ? '' : 'disabled'}>${icon('check', 20, 2.4)} ${sh ? L('Complete sale', 'إتمام البيع') : L('Open a shift first', 'افتح وردية أولًا')}</button>
      <p class="tiny" style="margin:0">${L('The sale deducts each ingredient by the approved recipe (with the extras), saves its cost with the order, prints a receipt and sends food to the kitchen and drinks to the bar.', 'البيع يخصم كل مكون حسب الوصفة المعتمدة (مع الإضافات)، ويحفظ التكلفة مع الطلب، ويطبع إيصالًا ويرسل الطعام للمطبخ والمشروبات للبار.')}</p></section></div>
  ${boss && v.shifts.length ? `<section class="card flush"><div class="card-h"><h2>${icon('wallet', 18)} ${L('Till shifts', 'ورديات الدرج')}</h2><span class="tiny">${L('Every count is kept. Shortages are shown to the owner.', 'كل عدّ محفوظ. العجز يظهر للمالك.')}</span></div><div class="table-wrap"><table class="t rt">
    <thead><tr><th>${L('Shift', 'الوردية')}</th><th>${L('When', 'متى')}</th><th class="num">${L('Should hold', 'المتوقع')}</th><th class="num">${L('Counted', 'المعدود')}</th><th>${L('Result', 'النتيجة')}</th></tr></thead>
    <tbody>${v.shifts.map(x => `<tr><td class="lead"><span class="cell-main">${esc(x.id)}</span> <span class="cell-sub">· ${esc(x.who)}</span></td><td data-label="${L('When', 'متى')}">${esc(x.when)}</td><td class="num" data-label="${L('Should hold', 'المتوقع')}">${esc(x.expected)}</td><td class="num" data-label="${L('Counted', 'المعدود')}">${esc(x.counted)}</td><td data-label="${L('Result', 'النتيجة')}"><span class="status ${x.diff < 0 ? 'out' : x.diff > 0 ? 'low' : 'ok'}">${esc(x.diffL)}</span></td></tr>`).join('')}</tbody></table></div></section>` : ''}`;
}

/* The printed QR holds the plain link; links opened from the cafe screen add demo=1, which shows a way back. */
function custUrl(n, demo) { return location.origin + location.pathname + '?table=' + n + (theme.lang === 'ar' ? '&lang=ar' : '') + (demo ? '&demo=1' : ''); }
function orders(v) {
  const payL = { Cash: T('Cash', 'نقدًا'), Card: T('Card', 'بطاقة'), Wallet: T('Wallet', 'محفظة') };
  const q = v.qwait.length ? `<div class="q-grid">${v.qwait.map(o => `<div class="q-card ${o.expired ? 'expired' : ''}">
      <div class="q-top"><div class="q-table"><span>${o.table}</span>${esc(T('Table', 'طاولة'))} ${o.table}</div><span class="age ${o.mins >= 5 ? 'hot' : ''}">${o.expired ? esc(T('Expired · 15 min', 'انتهى · 15 دقيقة')) : `<span class="pulse-dot"></span> ${o.mins} ${esc(T('min ago', 'دقيقة'))}`}</span></div>
      <ul class="q-items">${o.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>
      <div class="q-total"><span>${esc(T('To pay', 'المطلوب'))}</span><span>${esc(o.total)}</span></div>
      ${o.expired ? '' : `<div class="q-pay">${['Cash', 'Card', 'Wallet'].map(p => `<button class="btn btn-sm ${p === 'Cash' ? 'btn-primary' : 'btn-outline'}" data-act="qpay" data-arg="${o.id}|${p}">${esc(payL[p])}</button>`).join('')}</div>`}
      <button class="btn btn-sm btn-outline" data-act="qcancel" data-arg="${o.id}">${esc(o.expired ? T('Remove', 'إزالة') : T('Cancel order', 'إلغاء الطلب'))}</button></div>`).join('')}</div>`
    : `<div class="empty"><div class="empty-ic">${icon('qr', 28)}</div><b style="color:var(--text)">${esc(T('No table orders waiting', 'لا توجد طلبات بانتظار الدفع'))}</b><div>${esc(T('Orders sent from a table appear here instantly.', 'الطلبات المرسلة من الطاولات تظهر هنا فورًا.'))}</div></div>`;
  return `
  <section class="card stack">
    <div class="toolbar"><h2 style="font-size:16px;display:flex;gap:8px;align-items:center">${icon('orders', 18)} ${esc(T('Waiting for payment', 'بانتظار الدفع'))} <span class="badge" style="background:var(--grad);box-shadow:var(--glow)">${v.qwait.length}</span></h2>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-sm btn-outline" data-act="qsimulate">${icon('plus', 16)} ${esc(T('Simulate a customer order', 'محاكاة طلب عميل'))}</button>
      <a class="btn btn-sm btn-dark" href="${esc(custUrl(1, true))}" target="_blank" rel="noopener">${icon('ext', 16)} ${esc(T('Open customer page', 'فتح صفحة العميل'))}</a></div></div>
    ${q}
    <p class="tiny" style="margin:0">${esc(T('Payment turns the order into a sale (stock deducted, cost frozen, receipt printed) and sends it to the barista. Unpaid orders expire after 15 minutes, so prank orders never reach the bar.', 'الدفع يحوّل الطلب إلى بيع (خصم المخزون وحفظ التكلفة وطباعة الإيصال) ويرسله للباريستا. الطلبات غير المدفوعة تنتهي بعد 15 دقيقة فلا تصل الطلبات الوهمية للبار.'))}</p>
  </section>
  <section class="card stack print-qr">
    <div class="toolbar"><h2 style="font-size:16px;display:flex;gap:8px;align-items:center">${icon('qr', 18)} ${esc(T('Table QR codes', 'رموز QR للطاولات'))}</h2>
      <button class="btn btn-sm btn-outline no-print" data-act="printQr">${icon('print', 16)} ${esc(T('Print table cards', 'طباعة بطاقات الطاولات'))}</button></div>
    <div class="qr-grid">${[1, 2, 3, 4, 5, 6].map(n => `<div class="qr-card"><div class="qr-wrap">${QR.svg(custUrl(n))}</div><b>${esc(T('Table', 'طاولة'))} ${n}</b>
      <span class="tiny">${esc(T('Scan to order · pay at the cashier', 'امسح للطلب · الدفع عند الكاشير'))}</span><a class="no-print" href="${esc(custUrl(n, true))}" target="_blank" rel="noopener">${esc(T('Open', 'فتح'))} ↗</a></div>`).join('')}</div>
    <p class="tiny no-print" style="margin:0">${esc(LIVE ? T('Scan a code with any phone: the order appears here within a second, with a sound.', 'امسح الرمز بأي هاتف: يظهر الطلب هنا خلال ثانية مع صوت تنبيه.') : T('Demo note: the codes open the live menu. Orders reach this screen when sent from the same browser (another tab or window). In the real app they travel over the internet from any customer phone.', 'ملاحظة: الرموز تفتح القائمة الحقيقية. الطلبات تصل لهذه الشاشة عند إرسالها من نفس المتصفح (تبويب أو نافذة أخرى). في التطبيق الحقيقي تصل عبر الإنترنت من أي هاتف.'))}</p>
  </section>`;
}

function barista(v) {
  const L = (en, ar) => esc(T(en, ar)), st = S.station || (S.role === 'Chef' ? 'kitchen' : S.role === 'Barista' ? 'bar' : 'all');
  const cols = [['new', T('New', 'جديد'), T('Start', 'ابدأ'), 'preparing'], ['preparing', T('Preparing', 'قيد التحضير'), T('Ready', 'جاهز'), 'ready'], ['ready', T('Ready for pickup', 'جاهز للاستلام'), T('Picked up', 'تم الاستلام'), 'collected']];
  const mine = t => st === 'all' ? t.items : t.items.filter(i => i.st === st);
  const stLabel = { bar: T('Bar', 'البار'), kitchen: T('Kitchen', 'المطبخ') };
  return `<div class="seg" role="group" aria-label="${L('Station', 'المحطة')}">${[['all', T('All stations', 'كل المحطات')], ['bar', T('Bar (drinks)', 'البار (مشروبات)')], ['kitchen', T('Kitchen (food)', 'المطبخ (طعام)')]].map(([k, l]) => `<button data-act="station" data-arg="${k}" aria-pressed="${st === k}">${esc(l)}</button>`).join('')}</div>
  <div class="board">${cols.map(([k, label, btn, next]) => { const list = v.tickets.filter(t => t.status === k && mine(t).length); return `
    <section class="col ${k}"><div class="col-h"><span>${esc(label)}</span><span class="n">${list.length}</span></div>
    ${list.length ? list.map(t => { const own = mine(t), other = t.items.length - own.length; return `<div class="ticket"><div class="ticket-h"><b>${esc(t.no)}</b><span class="age ${t.mins >= 6 && k !== 'ready' ? 'hot' : ''}">${t.mins} ${L('min', 'د')}</span></div>
      <span class="src-chip ${t.table ? 'table' : ''}">${icon(t.table ? 'qr' : t.app ? 'send' : 'pos', 13)} ${esc(t.src)}</span>
      <ul>${own.map(i => `<li>${st === 'all' ? `<span class="tiny">${esc(stLabel[i.st])} · </span>` : ''}${esc(i.label)}</li>`).join('')}</ul>
      ${other ? `<div class="tiny">+ ${other} ${st === 'bar' ? L('item(s) from the kitchen', 'صنف من المطبخ') : L('drink(s) from the bar', 'مشروب من البار')}</div>` : ''}
      <button class="btn btn-sm ${k === 'ready' ? 'btn-outline' : 'btn-primary'}" data-act="bar" data-arg="${esc(t.no)}|${next}">${esc(btn)}</button></div>`; }).join('')
      : `<div class="col-empty">${L('Nothing here', 'لا شيء هنا')}</div>`}</section>`; }).join('')}</div>
  <p class="tiny" style="margin:0">${L('Each station sees only its own items, with no prices or costs. A sound plays when a new order arrives.', 'كل محطة ترى أصنافها فقط دون أسعار أو تكاليف. يصدر صوت عند وصول طلب جديد.')}</p>
  ${devPanel(st)}`;
}
/* "Used more than the recipe": the bar and kitchen say so honestly; the manager accepts or not. */
function devPanel(st) {
  const L = (en, ar) => esc(T(en, ar)), boss = S.role === 'Owner' || S.role === 'Manager', ids = st === 'all' ? STATION_ING.bar.concat(STATION_ING.kitchen) : STATION_ING[st];
  const dvIng = ids.includes(S.dvIng) ? S.dvIng : ids[0], t0 = dayStart(Date.now());
  const list = (S.d.devs || []).filter(x => x.ts >= t0 && (boss || x.user === S.role) && (st === 'all' || ids.includes(x.ing)));
  return `<div class="row">
    <section class="card stack" style="flex:1 1 340px"><h2 style="font-size:16px;display:flex;gap:8px;align-items:center">${icon('flame', 18)} ${L('Used more than the recipe?', 'استخدمت أكثر من الوصفة؟')}</h2>
      <p class="tiny" style="margin:0">${L('Say it here: the stock stays right and nobody is blamed later for a gap they can explain now.', 'سجّلها هنا: يبقى المخزون صحيحًا ولا يُلام أحد لاحقًا على فرق يمكنه تفسيره الآن.')}</p>
      <div class="chips">${ids.map(id => `<button class="chip" data-act="dvPick" data-arg="${id}" aria-pressed="${dvIng === id}">${esc(nm(ing(id).name))}</button>`).join('')}</div>
      <div class="row" style="gap:10px;align-items:flex-end"><label class="field" style="flex:0 1 130px">${L('Extra amount', 'الكمية الإضافية')} (${esc(unitLabel(dvIng))})<input class="input" type="number" min="0" inputmode="decimal" data-bind="dvQty" value="${esc(S.dvQty)}"></label>
        <label class="field" style="flex:1 1 180px">${L('Why', 'السبب')}<select class="select" data-bind="dvReason">${Object.keys(DEV_REASONS).map(k => `<option value="${k}" ${S.dvReason === k ? 'selected' : ''}>${esc(nm(DEV_REASONS[k]))}</option>`).join('')}</select></label>
        <label class="field" style="flex:0 1 130px">${L('Order (optional)', 'الطلب (اختياري)')}<select class="select" data-bind="dvRef"><option value="">—</option>${S.d.tickets.map(t => `<option value="${esc(t.no)}" ${S.dvRef === t.no ? 'selected' : ''}>${esc(t.no)}</option>`).join('')}</select></label></div>
      <div><button class="btn btn-warn" data-act="addDev" data-arg="${dvIng}">${L('Record it', 'سجّلها')}</button></div></section>
    <section class="card flush" style="flex:1 1 340px"><div class="card-h"><h2>${L('Today\'s recipe deviations', 'انحرافات الوصفة اليوم')}</h2></div>
      ${list.length ? `<div class="table-wrap"><table class="t rt"><tbody>${list.map(x => `<tr><td class="lead"><span class="cell-main">${esc(qf(x.qty, ing(x.ing).unit) + ' ' + nm(ing(x.ing).name))}</span><div class="cell-sub">${esc(x.time)} · ${esc(userName(x.user))}${x.ref ? ' · ' + esc(x.ref) : ''} · ${esc(nm(DEV_REASONS[x.reason]))}</div></td>
        <td style="text-align:end">${x.status === 'pending' && boss ? `<span style="display:inline-flex;gap:6px"><button class="btn btn-sm btn-primary" data-act="decideDev" data-arg="${x.id}|1">${L('Accept', 'قبول')}</button><button class="btn btn-sm btn-outline" data-act="decideDev" data-arg="${x.id}|0">${L('Not OK', 'غير مقبول')}</button></span>`
          : `<span class="status ${x.status === 'ok' ? 'ok' : x.status === 'no' ? 'out' : 'low'}">${esc(nm(DEV_STATUS[x.status]))}</span>`}</td></tr>`).join('')}</tbody></table></div>`
        : `<div class="empty">${L('None today.', 'لا يوجد اليوم.')}</div>`}</section></div>`;
}

function inventory(v) {
  const z = v.viz, cost = v.cost;
  const filters = [['all', T('All', 'الكل'), ING.length], ['ok', T('Sufficient', 'كافٍ'), z.status.ok], ['low', T('Running low', 'منخفض'), z.status.low], ['out', T('Out of stock', 'نفد'), z.status.out], ['extra', T('Extra stock', 'زائد'), z.status.extra]];
  const chipsFor = (field, act) => ING.map(i => `<button class="chip" data-act="${act}" data-arg="${i.id}" aria-pressed="${S[field] === i.id}">${esc(nm(i.name))}</button>`).join('');
  const reasons = [['spill', T('Spilled', 'انسكب')], ['expired', T('Expired', 'منتهي الصلاحية')], ['damaged', T('Damaged', 'تالف')], ['wrong', T('Wrong preparation', 'تحضير خاطئ')]];
  const L = (en, ar) => esc(T(en, ar));
  return `
  ${cost ? '' : roleNote(T('Staff view: quantities and status only. Costs and values are visible to the owner and manager.', 'عرض العاملين: الكميات والحالة فقط. التكاليف والقيم تظهر للمالك والمدير.'))}
  <div class="row" style="align-items:center"><label class="search"><span class="sr">${L('Search items', 'بحث')}</span>${icon('search', 18)}<input class="input" data-bind="q" placeholder="${L('Search items…', 'ابحث عن صنف…')}" value="${esc(S.q)}" autocomplete="off"></label>
    <div class="chips">${filters.map(([k, l, n]) => `<button class="chip" data-act="filter" data-arg="${k}" aria-pressed="${S.filter === k}">${esc(l)}<span class="cnt">${n}</span></button>`).join('')}</div></div>
  <section class="card flush"><div class="table-wrap"><table class="t rt">
    <thead><tr><th>${L('Item', 'الصنف')}</th><th style="width:200px">${L('Stock level', 'مستوى المخزون')}</th><th class="num">${L('Minimum', 'الحد الأدنى')}</th><th>${L('Status', 'الحالة')}</th>${cost ? `<th class="num">${L('Avg cost', 'متوسط التكلفة')}</th><th class="num">${L('Value', 'القيمة')}</th>` : ''}<th class="num">${L('Runs out in', 'ينفد خلال')}</th>${cost ? `<th class="num">${L('Suggested order', 'الطلب المقترح')}</th>` : ''}</tr></thead>
    <tbody>${v.invRows.length ? v.invRows.map(r => `<tr>
      <td class="lead"><div class="item-cell">${avatar(ing(r.id).name.en, CAT_COLOR[r.cat])}<div><div class="cell-main">${esc(r.name)}</div><div class="cell-sub">${esc(r.catL)} · ${esc(r.loc)} · ${esc(r.pack)}</div></div></div></td>
      <td data-label="${L('In stock', 'المخزون')}"><div class="lvl"><div class="lvl-top"><span>${esc(r.stock)}</span></div><div class="meter ${r.status.key}"><i style="width:${Math.round(r.level * 100)}%"></i><span class="min" style="inset-inline-start:${(r.minLevel * 100).toFixed(1)}%"></span></div></div></td>
      <td class="num" data-label="${L('Minimum', 'الحد الأدنى')}">${esc(r.min)}</td><td data-label="${L('Status', 'الحالة')}"><span class="status ${r.status.key}">${esc(r.status.label)}</span></td>
      ${cost ? `<td class="num" data-label="${L('Avg cost', 'متوسط التكلفة')}">${esc(r.cost)}</td><td class="num" data-label="${L('Value', 'القيمة')}">${esc(r.value)}</td>` : ''}
      <td class="num" data-label="${L('Runs out in', 'ينفد خلال')}" style="font-weight:700">${esc(r.days)}</td>${cost ? `<td class="num" data-label="${L('Suggested order', 'الطلب المقترح')}">${esc(r.reorder)}</td>` : ''}</tr>`).join('')
      : `<tr><td colspan="8"><div class="empty">${L('No items match.', 'لا توجد نتائج.')}</div></td></tr>`}</tbody></table></div></section>
  <p class="tiny" style="margin:0">${L('The bar shows stock against the maximum; the thin mark is the minimum. Suggested orders are converted to purchase packs (e.g. boxes of 12 × 1 L).', 'الشريط يوضح المخزون مقارنة بالحد الأقصى؛ العلامة الرفيعة هي الحد الأدنى. الطلبات المقترحة محوّلة لعبوات الشراء (مثل صندوق 12 × 1 لتر).')}</p>
  <div class="row">
    <section class="card stack" style="flex:1 1 340px"><h2 style="font-size:16px;display:flex;gap:8px;align-items:center">${icon('flame', 18)} ${L('Record waste', 'تسجيل هالك')}</h2>
      <div class="field">${L('Item', 'الصنف')}<div class="chips">${chipsFor('wIng', 'wPick')}</div></div>
      <div class="row" style="gap:10px"><label class="field" style="flex:1 1 120px">${L('Quantity', 'الكمية')} (${esc(v.wUnit)})<input class="input" type="number" inputmode="decimal" min="0" data-bind="wQty" value="${esc(S.wQty)}"></label>
        <label class="field" style="flex:1 1 160px">${L('Reason', 'السبب')}<select class="select" data-bind="wReason">${reasons.map(([k, l]) => `<option value="${k}" ${S.wReason === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label></div>
      <button class="btn btn-warn" data-act="addWaste">${L('Record waste', 'تسجيل الهالك')}</button></section>
    ${cost ? `<section class="card stack" style="flex:1 1 340px"><h2 style="font-size:16px;display:flex;gap:8px;align-items:center">${icon('check', 18)} ${L('Physical stock count', 'الجرد الفعلي')}</h2>
      <div class="field">${L('Item', 'الصنف')}<div class="chips">${chipsFor('cIng', 'cPick')}</div></div>
      <div class="notice info">${L('Based on purchases, sales and waste, the system expects', 'بناءً على المشتريات والمبيعات والهالك، يتوقع النظام')} <b>${esc(v.cExpected)}</b>.</div>
      <label class="field">${L('Actually counted', 'الكمية الفعلية')} (${esc(v.cUnit)})<input class="input" type="number" inputmode="decimal" min="0" data-bind="cQty" value="${esc(S.cQty)}" placeholder="${L('Enter the counted amount', 'أدخل الكمية المعدودة')}"></label>
      <button class="btn btn-dark" data-act="addCount">${L('Post count and show the difference', 'ترحيل الجرد وإظهار الفرق')}</button></section>` : ''}
  </div>
  <section class="card flush"><div class="card-h"><h2>${L('Stock movement history', 'سجل حركات المخزون')}</h2><span class="tiny">${L('Stock is never edited directly. Each change is a record with its source and user.', 'لا يُعدَّل المخزون مباشرة. كل تغيير سجل بمصدره ومستخدمه.')}</span></div>
    <div class="table-wrap"><table class="t rt"><thead><tr><th>${L('Time', 'الوقت')}</th><th>${L('Type', 'النوع')}</th><th>${L('Item', 'الصنف')}</th><th class="num">${L('Quantity', 'الكمية')}</th>${cost ? `<th class="num">${L('Value', 'القيمة')}</th>` : ''}<th>${L('Source', 'المصدر')}</th></tr></thead>
    <tbody>${v.moves.map(m => `<tr><td data-label="${L('Time', 'الوقت')}">${m.time}</td><td class="lead cell-main">${esc(m.type)}</td><td data-label="${L('Item', 'الصنف')}">${esc(m.item)}</td>
      <td class="num ${m.neg ? 'qty-neg' : 'qty-pos'}" data-label="${L('Quantity', 'الكمية')}">${esc(m.qty)}</td>${cost ? `<td class="num" data-label="${L('Value', 'القيمة')}">${esc(m.cost)}</td>` : ''}<td data-label="${L('Source', 'المصدر')}">${esc(m.src)}</td></tr>`).join('')}</tbody></table></div></section>`;
}

function recipes(v) {
  const r = v.rec, L = (en, ar) => esc(T(en, ar)), isOwner = v.owner;
  const banner = r.pending ? (isOwner
    ? `<div class="banner"><span>${icon('bell', 18)} ${L('Version', 'النسخة')} v${r.pending.v} ${L('was proposed by', 'اقترحها')} ${esc(r.pending.by)}. ${L('Sales keep using', 'المبيعات تستخدم')} ${r.ver} ${L('until you decide.', 'حتى تقرر.')}</span>
       <span class="btns"><button class="btn btn-sm btn-primary" data-act="decide" data-arg="1|now">${L('Approve now', 'اعتماد الآن')}</button><button class="btn btn-sm btn-outline" data-act="decide" data-arg="1|tomorrow">${L('Approve from tomorrow', 'اعتماد من الغد')}</button><button class="btn btn-sm btn-outline" data-act="decide" data-arg="0">${L('Reject', 'رفض')}</button></span></div>`
    : `<div class="banner warn">${icon('clock', 18)} ${L('v', 'النسخة v')}${r.pending.v} ${L('is waiting for the owner\'s approval. Sales keep using', 'بانتظار اعتماد المالك. المبيعات تستخدم')} ${r.ver}.</div>`) : '';
  const sched = r.scheduled ? `<div class="banner">${icon('clock', 18)} v${r.scheduled.v} ${L('is approved and starts', 'معتمدة وتبدأ')} ${esc(r.scheduled.when)} 00:00. ${L('Today\'s sales still use', 'مبيعات اليوم تستخدم')} ${r.ver}.</div>` : '';
  return `<div class="rec">
    <nav class="card rec-list">${r.list.map(p => `<button class="rec-item" data-act="recPick" data-arg="${p.pid}" aria-current="${p.pid === r.pid}">${avatar(prod(p.pid).name.en, ART[p.pid][0])}<span><b>${esc(p.name)}</b><span>${esc(p.size)} · ${p.ver}${p.pending ? ' · ' + L('awaiting approval', 'بانتظار الاعتماد') : ''}</span></span></button>`).join('')}</nav>
    <section class="card stack">
      <div class="card-h" style="margin:0"><h2 style="font-size:20px">${esc(r.name)} · ${L('recipe', 'وصفة')} ${r.ver}</h2><span class="status ok">${esc(r.approved)}</span></div>
      ${banner}${sched}
      ${!isOwner && !r.pending ? `<div class="notice info">${icon('user', 16)} ${L('As manager you can propose changes. The owner approves them before they apply.', 'كمدير يمكنك اقتراح تعديلات. المالك يعتمدها قبل تطبيقها.')}</div>` : ''}
      <div class="table-wrap" style="border:1px solid var(--border);border-radius:16px"><table class="t rt">
        <thead><tr><th>${L('Ingredient', 'المكون')}</th><th>${L('Per serving', 'لكل كوب')}</th><th class="num">${L('Cost per unit (today)', 'تكلفة الوحدة (اليوم)')}</th><th class="num">${L('Line cost', 'التكلفة')}</th></tr></thead>
        <tbody>${r.lines.map(l => `<tr><td class="lead cell-main">${esc(l.name)}</td>
          <td data-label="${L('Per serving', 'لكل كوب')}"><span style="display:inline-flex;gap:8px;align-items:center"><input class="qty-input ${l.changed ? 'changed' : ''}" type="number" inputmode="decimal" min="0" aria-label="${esc(l.name)}" data-bind="recQty" data-arg="${l.ix}" value="${esc(l.qty)}" ${r.canEdit ? '' : 'disabled'}><span class="muted">${esc(l.unit)}</span></span></td>
          <td class="num" data-label="${L('Cost per unit', 'تكلفة الوحدة')}">${esc(l.uc)}</td><td class="num" data-label="${L('Line cost', 'التكلفة')}" style="font-weight:700">${esc(l.cost)}</td></tr>`).join('')}</tbody>
        <tfoot><tr><td>${L('Cost per serving', 'تكلفة الكوب')}</td><td></td><td></td><td class="num">${esc(r.cost)}</td></tr></tfoot></table></div>
      <div class="stat-grid"><div class="stat"><span>${L('Selling price', 'سعر البيع')}</span><b>${esc(r.price)}</b></div><div class="stat"><span>${L('Profit per serving', 'الربح لكل كوب')}</span><b>${esc(r.profit)}</b></div><div class="stat hl"><span>${L('Margin', 'الهامش')}</span><b>${r.margin}</b></div></div>
      ${r.canEdit ? `<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">
        ${isOwner ? `<div class="seg" role="group" aria-label="${L('Starts', 'يبدأ')}"><button data-act="recWhen" data-arg="now" aria-pressed="${S.recWhen === 'now'}">${L('Start now', 'يبدأ الآن')}</button><button data-act="recWhen" data-arg="tomorrow" aria-pressed="${S.recWhen === 'tomorrow'}">${L('From tomorrow', 'من الغد')}</button></div>` : ''}
        <button class="btn btn-primary" data-act="saveVersion" ${r.dirty ? '' : 'disabled'}>${icon(isOwner ? 'check' : 'send', 18, 2.2)} ${isOwner ? L('Approve as new version', 'اعتماد كنسخة جديدة') : L('Send to owner for approval', 'إرسال للمالك للاعتماد')}</button>
        <span class="tiny">${L('Change a quantity above to enable. Past orders always keep their version.', 'غيّر كمية لتفعيل الزر. الطلبات السابقة تحتفظ بنسختها دائمًا.')}</span></div>` : ''}
      <h3 style="font-size:15px;margin-top:8px">${L('Version history (kept forever)', 'سجل النسخ (محفوظ دائمًا)')}</h3>
      <div class="timeline">${r.versions.map(x => `<div class="version ${x.current ? 'current' : ''}"><b>${esc(x.label)}</b> <span class="muted">· ${esc(x.meta)}</span><br><span class="muted">${esc(x.lines)}</span></div>`).join('')}</div>
    </section></div>`;
}

function purchasing(v) {
  const L = (en, ar) => esc(T(en, ar)), h = v.scan.hit;
  return `
  <section class="card stack"><div class="card-h" style="margin:0"><h2>${icon('scan', 18)} ${L('Scan & receive', 'المسح والاستلام')}</h2><span class="tiny">${L('USB scanner, phone camera, or type a code', 'قارئ USB أو كاميرا الهاتف أو اكتب الرمز')}</span></div>
    <div class="scan-box">
      <div class="chips" style="position:relative;z-index:1"><button class="chip" data-act="camera" style="background:var(--text);color:var(--bg);border-color:var(--text)">${icon('camera', 15)} ${L('Use camera', 'استخدم الكاميرا')}</button><span class="tiny" style="align-self:center">${L('or try:', 'أو جرّب:')}</span>${v.scan.codes.map(c => `<button class="chip" style="font-family:var(--font-mono)" data-act="scan" data-arg="${c}">${c}</button>`).join('')}</div>
      <input class="input" style="font-family:var(--font-mono);position:relative;z-index:1" data-bind="scan" placeholder="${L('Scan or type a barcode…', 'امسح أو اكتب الباركود…')}" value="${esc(S.scan)}" inputmode="numeric" autocomplete="off">
      <div class="scan-result ${v.scan.ok ? 'ok' : ''}">${esc(v.scan.text)}</div>
      ${h ? `<div class="row" style="gap:10px;align-items:flex-end;position:relative;z-index:1"><label class="field" style="flex:0 1 140px">${L('Packs received', 'عدد العبوات')}<input class="input" type="number" min="0" inputmode="decimal" data-bind="scanPacks" value="${esc(S.scanPacks)}"></label>
        <div style="flex:1 1 200px;font-weight:800;padding-bottom:12px">= ${esc(h.conv)}</div><button class="btn btn-primary" data-act="scanReceive">${icon('plus', 18, 2.2)} ${L('Add to stock', 'إضافة للمخزون')}</button></div>` : ''}
    </div></section>
  <section class="card flush"><div class="card-h"><h2>${icon('pur', 18)} PO-0007 · Nile Fresh Supplies</h2><span class="status ${v.po.open ? 'low' : 'ok'}">${esc(v.po.status)}</span></div>
    <div class="table-wrap"><table class="t rt"><thead><tr><th>${L('Item', 'الصنف')}</th><th>${L('Ordered (packs → stock units)', 'المطلوب (عبوات ← وحدات)')}</th><th class="num">${L('Pack price', 'سعر العبوة')}</th><th class="num">${L('Line total', 'الإجمالي')}</th></tr></thead>
      <tbody>${v.po.lines.map(l => `<tr><td class="lead cell-main">${esc(l.name)}</td><td data-label="${L('Ordered', 'المطلوب')}">${esc(l.label)}</td><td class="num" data-label="${L('Pack price', 'سعر العبوة')}">${esc(l.uc)}</td><td class="num" data-label="${L('Line total', 'الإجمالي')}">${esc(l.total)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td>${L('Total', 'الإجمالي')}</td><td></td><td></td><td class="num">${esc(v.po.total)}</td></tr></tfoot></table></div>
    <div style="padding:var(--pad)" class="stack">${v.po.open ? `<div><button class="btn btn-primary" data-act="receive">${icon('check', 18, 2.4)} ${L('Receive full delivery', 'استلام التوريد كاملًا')}</button></div>` : ''}
      <p class="tiny" style="margin:0">${L('Receiving converts packs to stock units, raises stock and updates average cost. The money goes into inventory value and supplier payables; it becomes a cost only when ingredients are sold or wasted.', 'الاستلام يحوّل العبوات لوحدات ويرفع المخزون ويحدّث متوسط التكلفة. المبلغ يذهب لقيمة المخزون ومستحقات المورد؛ ويصبح تكلفة فقط عند البيع أو الهالك.')}</p></div></section>
  <section class="card stack"><h2 style="font-size:16px;display:flex;gap:8px;align-items:center">${icon('receipt', 18)} ${L('Supplier invoices', 'فواتير الموردين')}</h2>
    ${v.invoices.length ? v.invoices.map(i => `<div class="row" style="align-items:center;gap:12px;padding:12px;border:1px solid var(--border);border-radius:14px"><div style="flex:1 1 220px"><b>${i.no}</b> <span class="muted">· ${esc(i.supplier)} · ${esc(i.total)}</span></div>
      ${i.due && !i.paid ? `<span class="tiny">${L('due', 'تستحق')} ${esc(i.due)}</span>` : ''}<span class="status ${i.paid ? 'ok' : i.late ? 'out' : 'low'}">${i.paid ? L('Paid', 'مدفوعة') : i.late ? L('Late', 'متأخرة') : L('Unpaid', 'غير مدفوعة')}</span>${i.paid || perm(S.d, S.role, 'payInv') !== 'yes' ? '' : `<button class="btn btn-sm btn-outline" data-act="payInvoice" data-arg="${i.ix}">${L('Mark paid', 'تسجيل الدفع')}</button>`}</div>`).join('')
      : `<div class="empty"><div class="empty-ic">${icon('receipt', 26)}</div>${L('No invoices yet. Receive PO-0007 to create one.', 'لا توجد فواتير. استلم PO-0007 لإنشاء واحدة.')}</div>`}</section>
  <section class="card flush"><div class="card-h"><h2>${icon('user', 18)} ${L('Suppliers', 'الموردون')}</h2></div><div class="table-wrap"><table class="t rt">
    <thead><tr><th>${L('Supplier', 'المورد')}</th><th>${L('Supplies', 'يورّد')}</th><th>${L('Delivery time', 'مدة التوريد')}</th><th>${L('Payment terms', 'شروط الدفع')}</th><th>${L('Phone', 'الهاتف')}</th></tr></thead>
    <tbody>${v.suppliers.map(s => `<tr><td class="lead cell-main">${esc(s.name)}</td><td data-label="${L('Supplies', 'يورّد')}">${esc(s.items)}</td><td data-label="${L('Delivery time', 'مدة التوريد')}">${esc(s.lead)}</td><td data-label="${L('Payment terms', 'شروط الدفع')}">${esc(s.terms)}</td><td data-label="${L('Phone', 'الهاتف')}" dir="ltr">${esc(s.phone || '—')}</td></tr>`).join('')}</tbody></table></div>
    ${S.role === 'Owner' || S.role === 'Manager' ? `<div class="stack" style="padding:var(--pad);border-top:1px solid var(--border)"><b>${L('Add a supplier', 'إضافة مورد')}</b>
      <div class="row" style="gap:10px;align-items:flex-end"><label class="field" style="flex:2 1 180px">${L('Name', 'الاسم')}<input class="input" data-bind="sName" value="${esc(S.sName)}" placeholder="${L('e.g. Cairo Bakery', 'مثال: مخبز القاهرة')}"></label>
        <label class="field" style="flex:1 1 150px">${L('Phone', 'الهاتف')}<input class="input" type="tel" dir="ltr" data-bind="sPhone" value="${esc(S.sPhone)}" placeholder="+20 1…"></label>
        <label class="field" style="flex:2 1 180px">${L('Supplies', 'يورّد')}<input class="input" data-bind="sItems" value="${esc(S.sItems)}" placeholder="${L('e.g. bread, croissants', 'مثال: خبز، كرواسون')}"></label>
        <label class="field" style="flex:0 1 110px">${L('Pay within (days)', 'الدفع خلال (يوم)')}<input class="input" type="number" min="0" inputmode="numeric" data-bind="sDays" value="${esc(S.sDays)}"></label>
        <label class="field" style="flex:0 1 110px">${L('Delivery (days)', 'التوريد (يوم)')}<input class="input" type="number" min="1" inputmode="numeric" data-bind="sLead" value="${esc(S.sLead)}"></label>
        <button class="btn btn-primary" data-act="addSupplier">${icon('plus', 18, 2.2)} ${L('Add', 'إضافة')}</button></div></div>` : ''}</section>
  <section class="card flush"><div class="card-h"><h2>${icon('trend', 18)} ${L('Price history', 'سجل الأسعار')}</h2><span class="tiny">${L('Every delivery records the price paid, so rises are spotted early.', 'كل توريد يسجّل السعر المدفوع لاكتشاف الزيادات مبكرًا.')}</span></div><div class="table-wrap"><table class="t rt">
    <thead><tr><th>${L('Item', 'الصنف')}</th><th>${L('Supplier', 'المورد')}</th><th>${L('Prices paid (oldest → newest)', 'الأسعار المدفوعة (الأقدم ← الأحدث)')}</th><th class="num">${L('Change', 'التغير')}</th></tr></thead>
    <tbody>${v.priceRows.map(p => `<tr><td class="lead cell-main">${esc(p.name)}</td><td data-label="${L('Supplier', 'المورد')}">${esc(p.sup)}</td><td data-label="${L('Prices', 'الأسعار')}" class="small">${p.points.map(x => `${esc(x.date)}: <b>${esc(x.price)}</b>`).join(' → ')}</td>
      <td class="num ${p.change > 0.001 ? 'tone-bad' : 'tone-good'}" data-label="${L('Change', 'التغير')}" style="font-weight:800">${p.change > 0 ? '+' : ''}${(p.change * 100).toFixed(1)}%</td></tr>`).join('')}</tbody></table></div></section>`;
}

function reports(v) {
  const L = (en, ar) => esc(T(en, ar));
  const ledger = rows => rows.map(r => `<div class="ledger-row ${r.strong ? 'strong' : ''}"><div>${esc(r.label)}<div class="how">${esc(r.how)}</div></div><div class="v ${r.tone ? 'tone-' + r.tone : ''}">${esc(r.value)}</div></div>`).join('');
  const max = Math.max(1, ...v.daily.map(x => x.net));
  const R = v.R;
  const chart = v.daily.length > 1 ? `<section class="card"><div class="card-h"><h2>${icon('rep', 18)} ${L('Revenue and net profit by day', 'الإيرادات وصافي الربح يوميًا')}</h2>
      <span class="legend-row"><span><i style="background:color-mix(in srgb, var(--accent) 35%, var(--surface-3))"></i>${L('Net revenue', 'صافي الإيرادات')}</span><span><i style="background:var(--grad)"></i>${L('Net profit', 'صافي الربح')}</span></span></div>
    <div class="dchart">${v.daily.map(x => `<div class="dcol ${x.live ? 'live' : ''}" title="${esc(x.date + ' · ' + money(x.net) + ' / ' + money(x.np))}"><div class="dbar" style="height:${(x.net / max * 100).toFixed(1)}%"><i style="height:${(Math.max(0, x.np) / Math.max(1, x.net) * 100).toFixed(1)}%"></i></div></div>`).join('')}</div>
    <div class="daxis">${v.daily.map((x, i) => `<span>${(v.daily.length <= 7 || i % 5 === 0 || x.live) ? esc(x.live ? T('Today', 'اليوم') : x.date) : ''}</span>`).join('')}</div></section>` : '';
  return `
  <div class="toolbar no-print"><div class="seg" role="group">${[[1, T('Today', 'اليوم')], [7, T('Last 7 days', 'آخر 7 أيام')], [30, T('Last 30 days', 'آخر 30 يومًا')]].map(([n, l]) => `<button data-act="range" data-arg="${n}" aria-pressed="${S.range === n}">${esc(l)}</button>`).join('')}</div>
    <div style="display:flex;gap:8px"><button class="btn btn-sm btn-outline" data-act="exportCsv">${icon('file', 16)} ${L('Excel (CSV)', 'إكسل (CSV)')}</button><button class="btn btn-sm btn-outline" data-act="printReport">${icon('print', 16)} ${L('PDF / Print', 'PDF / طباعة')}</button></div></div>
  <div class="kpi-row">${[[T('Net revenue', 'صافي الإيرادات'), money(R.net), ''], [T('Gross profit', 'إجمالي الربح'), money(R.gp), 'good'], [T('Operating profit', 'ربح التشغيل'), money(R.np), R.np >= 0 ? 'good' : 'bad'], [T('Orders', 'الطلبات'), fmt(R.orders), '']]
    .map(([l, val, tone]) => `<div class="card kpi"><div class="kpi-label">${esc(l)} · ${esc(v.rangeName)}</div><div class="kpi-value ${tone ? 'tone-' + tone : ''}">${esc(val)}</div></div>`).join('')}</div>
  ${chart}
  <div class="row">
    <section class="card" style="flex:1 1 400px"><div class="card-h"><h2>${icon('rep', 18)} ${L('Profit and loss', 'الأرباح والخسائر')} · ${esc(v.rangeName)}</h2></div>${ledger(v.pl)}</section>
    ${S.range === 1 ? `<section class="card" style="flex:1 1 320px"><div class="card-h"><h2>${icon('wallet', 18)} ${L('Cash flow and stock · today', 'التدفق النقدي والمخزون · اليوم')}</h2></div>${ledger(v.cash)}</section>` : ''}
  </div>
  ${S.range === 1 ? `<section class="card flush"><div class="card-h"><h2>${icon('receipt', 18)} ${L('Order history', 'سجل الطلبات')}</h2><span class="tiny">${L('Each order keeps the recipe version and costs it was sold with.', 'كل طلب يحتفظ بنسخة الوصفة والتكلفة التي بيع بها.')}</span></div>
    <div class="table-wrap"><table class="t rt"><thead><tr><th>${L('Order', 'الطلب')}</th><th>${L('Items (recipe version)', 'الأصناف (نسخة الوصفة)')}</th><th class="num">${L('Revenue', 'الإيراد')}</th><th class="num">${L('Frozen cost', 'التكلفة المحفوظة')}</th><th>${L('Paid', 'الدفع')}</th><th>${L('Status', 'الحالة')}</th></tr></thead>
    <tbody>${v.orders.map(o => `<tr><td class="lead"><span class="cell-main">${o.no}</span> <span class="cell-sub">· ${o.time} · ${esc(o.src)}</span></td><td data-label="${L('Items', 'الأصناف')}">${esc(o.items)}</td><td class="num" data-label="${L('Revenue', 'الإيراد')}" style="font-weight:700">${esc(o.rev)}</td><td class="num" data-label="${L('Frozen cost', 'التكلفة المحفوظة')}">${esc(o.cogs)}</td><td data-label="${L('Paid', 'الدفع')}">${esc(o.pay)}</td>
      <td data-label="${L('Status', 'الحالة')}"><div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;align-items:center"><span class="tone-${o.tone}" style="font-weight:700">${esc(o.status)}</span>
      ${o.canRefund ? `<button class="btn btn-sm btn-outline no-print" data-act="receiptOf" data-arg="${o.no}">${icon('receipt', 14)}</button><button class="btn btn-sm btn-outline no-print" data-act="refund" data-arg="${o.no}|0">${L('Refund · not made', 'استرداد · لم يُحضَّر')}</button><button class="btn btn-sm btn-outline no-print" data-act="refund" data-arg="${o.no}|1">${L('Refund · already made', 'استرداد · تم تحضيره')}</button>` : ''}</div></td></tr>`).join('')}</tbody></table></div></section>`
    : `<p class="tiny">${L('Earlier days in this demo are sample history; in the real app every day comes from its actual sales.', 'الأيام السابقة في هذا العرض بيانات نموذجية؛ في التطبيق الحقيقي كل يوم من مبيعاته الفعلية.')}</p>`}`;
}

function admin(v) {
  const L = (en, ar) => esc(T(en, ar));
  const tabs = [['offers', T('Offers', 'العروض'), 'percent'], ['exp', T('Expenses', 'المصروفات'), 'wallet'], ['br', T('Branches', 'الفروع'), 'branch'], ['log', T('Activity log', 'سجل النشاط'), 'clock']];
  let body = '';
  if (S.adminTab === 'offers') { const F = v.offerForm, unitWord = F.type === 'pct' ? '%' : T('EGP', 'ج.م');
    body = `<section class="card stack"><div class="card-h" style="margin:0"><h2>${icon('percent', 18)} ${L('New offer', 'عرض جديد')}</h2><span class="tiny">${L('Only the owner can start or stop offers', 'المالك فقط يبدأ أو يوقف العروض')}</span></div>
      <div class="field">${L('On', 'على')}<div class="chips"><button class="chip" data-act="ofPid" data-arg="all" aria-pressed="${F.pid === 'all'}">${L('Whole menu', 'القائمة كلها')}</button>${PRODUCTS.map(p => `<button class="chip" data-act="ofPid" data-arg="${p.id}" aria-pressed="${F.pid === p.id}">${esc(pname(p))}</button>`).join('')}</div></div>
      <div class="row" style="gap:10px;align-items:flex-end">
        <div class="field">${L('Discount', 'الخصم')}<div class="seg" role="group">${[['pct', T('% off', '% خصم')], ['off', T('EGP off', 'ج.م خصم')], ['price', T('New price', 'سعر جديد')]].map(([k, l]) => `<button data-act="ofType" data-arg="${k}" aria-pressed="${F.type === k}">${esc(l)}</button>`).join('')}</div></div>
        <label class="field" style="flex:0 1 140px">${L('Value', 'القيمة')} (${esc(unitWord)})<input class="input" type="number" min="0" inputmode="decimal" data-bind="ofVal" value="${esc(S.ofVal)}"></label>
        <div class="field">${L('For', 'لمدة')}<div class="seg" role="group">${[['today', T('Today', 'اليوم')], ['week', T('7 days', '7 أيام')], ['open', T('Until I stop it', 'حتى أوقفه')]].map(([k, l]) => `<button data-act="ofDays" data-arg="${k}" aria-pressed="${S.ofDays === k}">${esc(l)}</button>`).join('')}</div></div>
        <div class="field">${L('Hours', 'الساعات')}<div class="seg" role="group">${[['all', T('All day', 'طوال اليوم')], ['morning', '08–11'], ['happy', '15–17']].map(([k, l]) => `<button data-act="ofHours" data-arg="${k}" aria-pressed="${S.ofHours === k}">${esc(l)}</button>`).join('')}</div></div></div>
      <div class="table-wrap"><table class="t rt"><thead><tr><th>${L('Item', 'الصنف')}</th><th class="num">${L('Price', 'السعر')}</th><th class="num">${L('Offer price', 'سعر العرض')}</th><th class="num">${L('Ingredient cost', 'تكلفة المكونات')}</th><th class="num">${L('Profit per item', 'الربح للقطعة')}</th></tr></thead>
        <tbody>${F.rows.map(r => `<tr><td class="lead cell-main">${esc(r.name)}</td><td class="num" data-label="${L('Price', 'السعر')}">${esc(r.list)}</td><td class="num" data-label="${L('Offer price', 'سعر العرض')}"><b>${esc(r.now)}</b> <span class="muted">(−${esc(r.pct)})</span></td><td class="num" data-label="${L('Cost', 'التكلفة')}">${esc(r.cost)}</td><td class="num" data-label="${L('Profit', 'الربح')}"><span class="status ${r.loss ? 'out' : 'ok'}">${esc(r.profit)}${r.loss ? ' · ' + L('loss', 'خسارة') : ''}</span></td></tr>`).join('')}</tbody></table></div>
      ${F.rows.some(r => r.loss) ? `<div class="banner warn">${icon('warn', 18)} <span>${L('At this discount some items sell below their ingredient cost, so every sale loses money. You can still start it (e.g. to clear stock), but it will show as a loss in reports.', 'بهذا الخصم تُباع بعض الأصناف بأقل من تكلفة مكوناتها فيخسر كل بيع. يمكنك البدء (مثلًا لتصريف مخزون) لكنه سيظهر كخسارة في التقارير.')}</span></div>` : ''}
      <button class="btn btn-primary" data-act="addOffer" ${F.valid ? '' : 'disabled'}>${icon('check', 18, 2.2)} ${L('Start offer', 'بدء العرض')}</button>
      <p class="tiny" style="margin:0">${L('Menus show the old price crossed out. The ingredients used do not change, so the recipe cost stays the same and only the profit shrinks. Reports show gross sales, then the offer discounts, then net sales.', 'تظهر القوائم السعر القديم مشطوبًا. المكونات لا تتغير، فتبقى تكلفة الوصفة كما هي ويقل الربح فقط. التقارير تعرض إجمالي المبيعات ثم خصومات العروض ثم صافي المبيعات.')}</p></section>
    <section class="card flush"><div class="card-h"><h2>${L('Offers', 'العروض')}</h2><span class="tiny">${L('Results are for today', 'النتائج لليوم')}</span></div><div class="table-wrap"><table class="t rt"><thead><tr><th>${L('Offer', 'العرض')}</th><th>${L('When', 'متى')}</th><th>${L('Status', 'الحالة')}</th><th class="num">${L('Sold', 'المباع')}</th><th class="num">${L('Discount given', 'الخصم الممنوح')}</th><th class="num">${L('Gross profit', 'إجمالي الربح')}</th><th></th></tr></thead>
      <tbody>${v.offerList.length ? v.offerList.map(o => `<tr><td class="lead"><span class="cell-main">${esc(o.what)}</span> <span class="offer-tag">${esc(o.tag)}</span><div class="tiny">${esc(o.id)} · ${L('by', 'بواسطة')} ${esc(o.by)}</div></td><td data-label="${L('When', 'متى')}">${esc(o.when)}</td><td data-label="${L('Status', 'الحالة')}"><span class="status ${o.live ? 'ok' : 'muted'}">${esc(o.state)}</span></td><td class="num" data-label="${L('Sold', 'المباع')}">${o.sold}</td><td class="num" data-label="${L('Discount', 'الخصم')}">${esc(o.cut)}</td><td class="num" data-label="${L('Gross profit', 'إجمالي الربح')}">${o.loss ? `<span class="status out">${esc(o.gp)}</span>` : esc(o.gp)}</td><td>${o.live ? `<button class="btn btn-sm btn-outline" data-act="stopOffer" data-arg="${o.id}">${L('Stop', 'إيقاف')}</button>` : ''}</td></tr>`).join('') : `<tr><td colspan="7" class="muted">${L('No offers yet.', 'لا توجد عروض بعد.')}</td></tr>`}</tbody></table></div></section>`; }
  else if (S.adminTab === 'exp') body = `
    <section class="card flush"><div class="card-h"><h2>${L('Expenses', 'المصروفات')}</h2><span class="tiny">${L('Monthly total', 'الإجمالي الشهري')} <b>${esc(v.opexMonth)}</b> · ${L('today\'s share', 'حصة اليوم')} <b>${esc(v.opexDay)}</b></span></div>
      <div class="table-wrap"><table class="t rt"><thead><tr><th>${L('Expense', 'المصروف')}</th><th>${L('Type', 'النوع')}</th><th class="num">${L('Amount', 'المبلغ')}</th><th class="num">${L('Counted per day', 'المحسوب يوميًا')}</th></tr></thead>
      <tbody>${v.expenses.map(e => `<tr><td class="lead cell-main">${esc(e.name)}</td><td data-label="${L('Type', 'النوع')}">${esc(e.freq)}</td><td class="num" data-label="${L('Amount', 'المبلغ')}">${esc(e.amount)}</td><td class="num" data-label="${L('Per day', 'يوميًا')}">${esc(e.perDay)}</td></tr>`).join('')}</tbody></table></div></section>
    <section class="card stack"><h2 style="font-size:16px">${L('Add an expense', 'إضافة مصروف')}</h2>
      <div class="row" style="gap:10px;align-items:flex-end"><label class="field" style="flex:2 1 200px">${L('Name', 'الاسم')}<input class="input" data-bind="eName" value="${esc(S.eName)}" placeholder="${L('e.g. Machine repair', 'مثال: صيانة الماكينة')}"></label>
        <label class="field" style="flex:1 1 120px">${L('Amount (EGP)', 'المبلغ (ج.م)')}<input class="input" type="number" min="0" inputmode="decimal" data-bind="eAmt" value="${esc(S.eAmt)}"></label>
        <div class="seg" role="group">${[['once', T('One-off today', 'مرة واحدة اليوم')], ['month', T('Every month', 'شهريًا')]].map(([k, l]) => `<button data-act="eFreq" data-arg="${k}" aria-pressed="${S.eFreq === k}">${esc(l)}</button>`).join('')}</div>
        <button class="btn btn-primary" data-act="addExpense">${icon('plus', 18, 2.2)} ${L('Add', 'إضافة')}</button></div>
      <p class="tiny" style="margin:0">${L('Monthly expenses are spread over the month in daily profit; one-off expenses hit today\'s profit.', 'المصروفات الشهرية توزَّع على أيام الشهر؛ والمصروفات لمرة واحدة تُحسب على ربح اليوم.')}</p></section>`;
  else if (S.adminTab === 'br') body = `
    <div class="row">${v.branches.map(b => `<section class="card" style="flex:1 1 260px"><div class="card-h"><h2>${icon('branch', 18)} ${esc(b.name)}</h2>${b.here ? `<span class="status ok">${L('Signed in here', 'أنت هنا')}</span>` : ''}</div>
      <div class="stat-grid"><div class="stat"><span>${L('Orders today', 'طلبات اليوم')}</span><b>${b.orders}</b></div><div class="stat"><span>${L('Net revenue', 'صافي الإيرادات')}</span><b>${esc(b.rev)}</b></div><div class="stat"><span>${L('Stock value', 'قيمة المخزون')}</span><b>${esc(b.stockVal)}</b></div></div></section>`).join('')}</div>
    <section class="card stack"><h2 style="font-size:16px">${L('Transfer stock to Maadi', 'تحويل مخزون إلى المعادي')}</h2>
      <div class="chips">${ING.map(i => `<button class="chip" data-act="tPick" data-arg="${i.id}" aria-pressed="${S.tIng === i.id}">${esc(nm(i.name))}</button>`).join('')}</div>
      <div class="row" style="gap:10px;align-items:flex-end"><label class="field" style="flex:0 1 180px">${L('Quantity', 'الكمية')} (${esc(T(ing(S.tIng).unit === 'pc' ? 'pcs' : ing(S.tIng).unit, { g: 'جم', ml: 'مل', pc: 'قطعة' }[ing(S.tIng).unit]))})<input class="input" type="number" min="0" inputmode="decimal" data-bind="tQty" value="${esc(S.tQty)}"></label>
        <button class="btn btn-primary" data-act="transfer">${icon('send', 18, 2.2)} ${L('Transfer', 'تحويل')}</button></div>
      <p class="tiny" style="margin:0">${L('A transfer moves stock at its average cost: one branch goes down, the other goes up, with no profit or loss.', 'التحويل ينقل المخزون بمتوسط تكلفته: فرع ينقص والآخر يزيد دون ربح أو خسارة.')}</p></section>
    <section class="card flush"><div class="card-h"><h2>${L('Stock by branch', 'المخزون حسب الفرع')}</h2></div><div class="table-wrap"><table class="t rt"><thead><tr><th>${L('Item', 'الصنف')}</th><th class="num">${L('Downtown', 'وسط البلد')}</th><th class="num">${L('Maadi', 'المعادي')}</th></tr></thead>
      <tbody>${v.maadi.map(r => `<tr><td class="lead cell-main">${esc(r.name)}</td><td class="num" data-label="${L('Downtown', 'وسط البلد')}">${esc(r.here)}</td><td class="num" data-label="${L('Maadi', 'المعادي')}">${esc(r.there)}</td></tr>`).join('')}</tbody></table></div></section>`;
  else body = `<section class="card flush"><div class="card-h"><h2>${L('Activity log', 'سجل النشاط')}</h2><span class="tiny">${L('Every action is recorded with who did it and when. Nobody can edit or delete it.', 'كل إجراء يُسجَّل بمن قام به ومتى. لا أحد يستطيع تعديله أو حذفه.')}</span></div>
    <div class="table-wrap"><table class="t rt"><thead><tr><th>${L('Time', 'الوقت')}</th><th>${L('Who', 'من')}</th><th>${L('What happened', 'ما حدث')}</th></tr></thead>
    <tbody>${v.audit.map(a => `<tr><td data-label="${L('Time', 'الوقت')}">${a.time}</td><td class="lead"><div class="item-cell">${avatar(USERS[a.role] ? USERS[a.role].name.en : a.user, 'var(--grad)')}<span class="cell-main">${esc(a.user)}</span></div></td><td data-label="${L('What happened', 'ما حدث')}">${esc(a.text)}</td></tr>`).join('')}</tbody></table></div></section>`;
  return `<div class="tabs" role="tablist">${tabs.map(([k, l, ic]) => `<button role="tab" aria-selected="${S.adminTab === k}" data-act="adminTab" data-arg="${k}">${icon(ic, 16)} ${esc(l)}</button>`).join('')}</div>${body}`;
}

/* ---------------------------------------------------------------- receipt */
function receiptModal() {
  const o = S.d.orders.find(x => x.no === S.receipt); if (!o) return '';
  const L = (en, ar) => esc(T(en, ar));
  return `<div class="overlay" data-act="closeReceipt"><div class="modal" role="dialog" aria-label="${L('Receipt', 'الإيصال')}">
    <div class="receipt"><div class="c big">BrewLedger</div><div class="c">${L('Downtown branch', 'فرع وسط البلد')}</div><div class="c">${esc(fmtDate(o.ts || Date.now()))} · ${o.time}</div><hr>
      <div class="ln"><b>${L('Order', 'طلب')} ${o.no}</b><span>${esc(srcLabel(o.src))}</span></div><hr>
      ${o.lines.map(l => `<div class="ln"><span>${esc(itemLabel(l))}</span><span>${esc(money(l.discount ? l.list * l.count : l.pre != null ? l.pre : l.revenue))}</span></div>${l.discount ? `<div class="ln"><span>&nbsp;&nbsp;${L('Offer', 'عرض')} ${esc(l.offer)}</span><span>−${esc(money(l.discount))}</span></div>` : ''}`).join('')}<hr>
      ${o.mdisc ? `<div class="ln"><span>${esc(o.mdisc.kind === 'pct' ? o.mdisc.value + T('% discount', '% خصم') : o.mdisc.kind === 'free' ? T('On the house', 'ضيافة') : T('Staff meal', 'وجبة موظف'))}</span><span>−${esc(money(o.mdisc.amount))}</span></div>` : ''}
      ${o.discount || o.mdisc ? `<div class="ln"><span>${L('You saved', 'وفّرت')}</span><span>${esc(money((o.discount || 0) + (o.mdisc ? o.mdisc.amount : 0)))}</span></div>` : ''}
      <div class="ln tot"><span>${L('Total', 'الإجمالي')}</span><span>${esc(money(o.revenue))}</span></div>
      ${o.tip ? `<div class="ln"><span>${L('Tip for the staff', 'إكرامية للعاملين')}</span><span>${esc(money(o.tip))}</span></div>` : ''}
      <div class="ln"><span>${L('Paid by', 'طريقة الدفع')}</span><span>${esc(payLabel(o.pay))}</span></div>
      ${o.status !== 'done' ? `<div class="c"><b>${L('REFUNDED', 'مسترد')}</b></div>` : ''}
      <div class="ln"><span>${L('Served by', 'الكاشير')}</span><span>${esc(userName(o.user))}</span></div><hr>
      ${(() => { const e = eReceipt(o); return `<div class="ln"><span>${L('Before VAT', 'قبل الضريبة')}</span><span>${esc(money(e.before))}</span></div><div class="ln"><span>${L('VAT 14% (included)', 'ضريبة القيمة المضافة 14% (مشمولة)')}</span><span>${esc(money(e.vat))}</span></div><hr>
      <div class="c">${L('Electronic receipt', 'إيصال إلكتروني')} · ${esc(e.id)}</div><div class="c erc-qr">${QR.svg(e.url, 'qr erc')}</div><div class="c tiny">${L('Scan to check it on the Tax Authority site (demo number)', 'امسح للتحقق على موقع مصلحة الضرائب (رقم تجريبي)')}</div>`; })()}<div class="c">${L('Thank you!', 'شكرًا لزيارتكم!')}</div></div>
    ${o.status === 'done' && can(S.role, 'pos') && perm(S.d, S.role, 'refund') !== 'no' ? `<div class="stack no-print" style="gap:8px;padding:12px;border:1px solid var(--border);border-radius:14px"><b>${L('Refund this order', 'استرداد هذا الطلب')}</b>
      <label class="field">${L('Reason', 'السبب')}<select class="select" data-bind="rfReason">${Object.keys(RFREASONS).map(k => `<option value="${k}" ${S.rfReason === k ? 'selected' : ''}>${esc(nm(RFREASONS[k]))}</option>`).join('')}</select></label>
      ${perm(S.d, S.role, 'refund') === 'yes' ? '' : `<label class="field">${L('Manager PIN', 'رمز المدير')} <span class="tiny">(${L('demo PIN', 'رمز العرض')} ${MGR_PIN})</span><input class="input" type="password" inputmode="numeric" autocomplete="off" data-bind="pin" value="${esc(S.pin)}"></label>`}
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-sm btn-outline" data-act="refundPin" data-arg="${o.no}|0">${L('Refund · not made', 'استرداد · لم يُحضَّر')}</button><button class="btn btn-sm btn-outline" data-act="refundPin" data-arg="${o.no}|1">${L('Refund · already made', 'استرداد · تم تحضيره')}</button></div></div>` : ''}
    <div style="display:flex;gap:8px"><button class="btn btn-primary" style="flex:1" data-act="printReceipt">${icon('print', 18)} ${L('Print', 'طباعة')}</button><button class="btn btn-outline" style="flex:1" data-act="closeReceipt">${L('Close', 'إغلاق')}</button></div>
  </div></div>`;
}

/* ----------------------------------------------------------------- layout */
function tools() {
  const accents = [['caramel', 'linear-gradient(135deg,#eea765,#c2612a)'], ['teal', 'linear-gradient(135deg,#3fd0bd,#0d8a7f)'], ['indigo', 'linear-gradient(135deg,#8f88ff,#5046e5)'], ['rose', 'linear-gradient(135deg,#ff8fab,#d6336c)']];
  return `<div class="top-tools">${livePill()}
    <label class="who"><span class="who-dot">${esc(initials(USERS[S.role].name.en))}</span><span class="sr">${esc(T('Signed in as', 'الدخول باسم'))}</span>
      <select data-bind="role" aria-label="${esc(T('Signed in as', 'الدخول باسم'))}">${Object.keys(USERS).map(r => `<option value="${r}" ${S.role === r ? 'selected' : ''}>${esc(nm(USERS[r].role))}</option>`).join('')}</select></label>
    <button class="icon-btn lang-btn" data-act="lang" aria-label="${esc(T('Switch to Arabic', 'التبديل إلى الإنجليزية'))}">${theme.lang === 'ar' ? 'EN' : 'ع'}</button>
    <div class="pop-wrap"><button class="icon-btn" data-act="themeToggle" aria-label="${esc(T('Appearance', 'المظهر'))}" aria-expanded="${S.themeOpen}">${icon('palette')}</button>
      ${S.themeOpen ? `<div class="popover" role="dialog"><b>${esc(T('Appearance', 'المظهر'))}</b>
        <div class="seg" role="group">${[['light', T('Light', 'فاتح')], ['dark', T('Dark', 'داكن')]].map(([k, l]) => `<button style="flex:1" data-act="mode" data-arg="${k}" aria-pressed="${theme.mode === k}">${esc(l)}</button>`).join('')}</div>
        <div><div class="tiny" style="margin-bottom:8px">${esc(T('Accent colour', 'اللون الأساسي'))}</div><div class="swatches">${accents.map(([k, c]) => `<button class="swatch" style="background:${c}" data-act="accent" data-arg="${k}" aria-pressed="${theme.accent === k}" aria-label="${k}"></button>`).join('')}</div></div>
        <span class="tiny">${esc(T("Your client's own colours, fonts and logo can replace these.", 'يمكن استبدال الألوان والخطوط والشعار بهوية العميل.'))}</span>
        <button class="btn btn-sm btn-outline" data-act="reset">${icon('reset', 16)} ${esc(T('Reset demo data', 'إعادة ضبط بيانات العرض'))}</button></div>` : ''}</div>
  </div>`;
}
function greeting() { const d = new Date(), h = d.getHours();
  return (h < 12 ? T('Good morning', 'صباح الخير') : h < 18 ? T('Good afternoon', 'مساء الخير') : T('Good evening', 'مساء الخير')) + ' · ' + d.toLocaleDateString(theme.lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); }

function render() {
  if (TABLE) return renderCustomer();
  const v = compute(S), screens = SCREENS().filter(s => can(S.role, s[0]));
  if (!screens.some(s => s[0] === S.screen)) S.screen = screens[0][0];
  const scr = screens.find(s => s[0] === S.screen);
  const entering = shownScreen !== S.screen; S._entering = entering; shownScreen = S.screen;
  const views = { dash: dashboard, pos, orders, bar: barista, inv: inventory, rec: recipes, pur: purchasing, acct: accounting, rep: reports, aud: audit, risk: riskScreen, insights: insightsScreen, cust: customersScreen, money: myMoney, staff: staffScreen, admin };
  const badge = k => k === 'risk' ? riskCases(S.d).open.length : k === 'dash' && v.alertCount ? v.alertCount : k === 'orders' && v.qwait.length ? v.qwait.length : k === 'bar' ? v.tickets.filter(t => t.status === 'new').length || 0 : 0;
  const tabs = screens.length > 5 ? screens.slice(0, 4) : screens, rest = screens.length > 5 ? screens.slice(4) : [];
  const focus = captureFocus();
  document.getElementById('app').innerHTML = `
  <div class="app">
    <aside class="side">
      <div class="brand"><div class="brand-mark">${icon('pos', 22, 2)}</div><div><div class="brand-name">BrewLedger</div><div class="brand-sub"><span class="live-dot"></span>${esc(T('Downtown branch · live', 'فرع وسط البلد · مباشر'))}</div></div></div>
      <div><div class="nav-label">${esc(T('Menu', 'القائمة'))}</div>
      <nav class="nav">${screens.map(([k, label]) => `<button class="nav-btn" data-act="go" data-arg="${k}" ${S.screen === k ? 'aria-current="page"' : ''}>${icon(k === 'dash' ? 'dash' : k)}<span>${esc(label)}</span>${badge(k) ? `<span class="badge">${badge(k)}</span>` : ''}</button>`).join('')}</nav></div>
      <div class="side-foot">
        ${v.owner ? `<div class="side-card"><div class="k">${esc(T('Net revenue today', 'صافي إيرادات اليوم'))}</div><div class="v">${esc(money0(v.viz.net))}</div><div class="area" style="min-height:40px;height:40px">${areaChart(v.viz.hours, { w: 200, h: 40, peak: false, fillTop: .35 })}</div></div>` : ''}
        <p class="side-note">${esc(T('Signed in as ', 'الدخول باسم ') + nm(USERS[S.role].name) + (LIVE ? T('. Demonstration data, shared live with every open screen.', '. بيانات تجريبية مشتركة مباشرةً مع كل الشاشات المفتوحة.') : T('. Demonstration data, saved on this device only.', '. بيانات تجريبية محفوظة على هذا الجهاز فقط.')))}</p>
      </div>
    </aside>
    <div class="main">
      <header class="top" id="top">
        <div class="mobile-brand"><div class="brand-mark">${icon('pos', 18, 2)}</div><div class="brand-name">BrewLedger</div>${tools()}</div>
        <div class="top-title"><div class="eyebrow">${esc(greeting())}</div><h1>${esc(scr[1])}</h1><p>${esc(scr[3])}</p></div>
        ${tools()}
        <span class="demo-badge">${esc(T('Demonstration data', 'بيانات تجريبية'))}</span>
      </header>
      <div class="content ${entering ? 'enter' : ''}">
        ${S.toast ? `<div class="toast ${S.toastTone}" role="status"><div class="toast-ic">${icon(S.toastTone === 'warn' ? 'warn' : 'check', 18)}</div><div class="toast-body">${esc(S.toast)}</div><button class="icon-btn" style="width:32px;height:32px;border:0" data-act="closeToast" aria-label="${esc(T('Dismiss', 'إغلاق'))}">${icon('close', 16)}</button></div>` : ''}
        ${views[S.screen](v)}${typeof SCREEN_EXTRA !== 'undefined' && SCREEN_EXTRA[S.screen] ? SCREEN_EXTRA[S.screen](v) : ''}
      </div>
    </div>
    <nav class="tabbar">${tabs.map(([k, , short]) => `<button class="tab" data-act="go" data-arg="${k}" ${S.screen === k ? 'aria-current="page"' : ''}>${icon(k, 22)}<span>${esc(short)}</span>${badge(k) ? `<span class="badge">${badge(k)}</span>` : ''}</button>`).join('')}
      ${rest.length ? `<button class="tab" data-act="more" ${rest.some(s => s[0] === S.screen) ? 'aria-current="page"' : ''}>${icon('more', 22)}<span>${esc(T('More', 'المزيد'))}</span></button>` : ''}</nav>
    ${S.moreOpen ? `<div class="sheet">${rest.map(([k, , short]) => `<button data-act="go" data-arg="${k}" ${S.screen === k ? 'aria-current="page"' : ''}>${icon(k, 22)}<span>${esc(short)}</span></button>`).join('')}</div>` : ''}
  </div>
  ${S.receipt ? receiptModal() : ''}`;
  restoreFocus(focus);
  onScroll();
  chime(v);
}

/* A short sound when a new order reaches the barista screen. */
let lastNew = null, lastQ = null;
function chime(v) { const n = v.tickets.filter(t => t.status === 'new').length, q = v.qwait.length;
  const ring = (lastNew !== null && n > lastNew && S.screen === 'bar') || (lastQ !== null && q > lastQ && S.screen === 'orders'); lastQ = q;
  if (ring) { try { const a = new (window.AudioContext || window.webkitAudioContext)(); [880, 1175].forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(.15, a.currentTime + i * .18); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + i * .18 + .3); o.start(a.currentTime + i * .18); o.stop(a.currentTime + i * .18 + .32); }); } catch (e) {} }
  lastNew = n; }

/* ------------------------------------------------------- customer page */
/* ?tour=1 (the printed demo card): one phone shows the whole story, so the customer page can play the cafe's side too. */
const TOUR = !!params.get('tour');
function tourPanel(step) {
  const L = (en, ar) => esc(T(en, ar));
  const next = [[T('Cashier takes the payment', 'الكاشير يستلم الدفع'), T('Normally the customer walks to the cashier and pays; the cashier taps Cash on the Table orders screen.', 'عادةً يذهب العميل للكاشير ويدفع، فيضغط الكاشير "نقدًا" في شاشة طلبات الطاولات.')],
    [T('Barista starts the drinks', 'الباريستا يبدأ التحضير'), T('The paid order appeared on the barista screen with a sound. The barista taps Start.', 'ظهر الطلب المدفوع على شاشة الباريستا مع صوت تنبيه. يضغط الباريستا "ابدأ".')],
    [T('Barista marks it ready', 'الباريستا يجهّز الطلب'), T('When the drinks are done the barista taps Ready, and this page tells the customer.', 'عند الانتهاء يضغط الباريستا "جاهز" فتخبر هذه الصفحة العميل.')],
    [T('Customer picks it up', 'العميل يستلم الطلب'), T('The barista taps Picked up and the order leaves the screen.', 'يضغط الباريستا "تم الاستلام" فيختفي الطلب من الشاشة.')]][step];
  return `<section class="card tour">${next ? (LIVE && live.state === 'on'
      ? `<div class="tour-k">${icon('spark', 14, 2.2)} ${L('Demo · live', 'عرض تجريبي · مباشر')}</div><p>${esc(next[1])} ${L('This page updates by itself when the cafe screen does it.', 'تتحدّث هذه الصفحة تلقائيًا عندما يتم ذلك من شاشة الكافيه.')}</p>
      <button class="btn btn-outline btn-block" data-act="tourNext">${L('No cafe screen open? Do it from here:', 'لا توجد شاشة كافيه مفتوحة؟ نفّذها من هنا:')} ${esc(next[0])}</button>`
      : `<div class="tour-k">${icon('spark', 14, 2.2)} ${L("Demo · play the cafe's part", 'عرض تجريبي · قم بدور الكافيه')}</div><p>${esc(next[1])}</p>
      <button class="btn btn-dark btn-lg btn-block" data-act="tourNext">${esc(next[0])} →</button>`)
    : `<div class="tour-k">${icon('check', 14, 2.4)} ${L('Order complete', 'اكتمل الطلب')}</div><p>${L('The sale is in the books: stock was deducted by the recipe, the cost was saved with the order, and profit updated. See it from the cafe\'s side:', 'تم تسجيل البيع: خُصم المخزون حسب الوصفة، وحُفظت التكلفة مع الطلب، وتحدّث الربح. شاهده من جهة الكافيه:')}</p>
      <div class="tour-links"><a class="btn btn-dark" href="./?screen=dash&role=Owner">${icon('dash', 18)} ${L("Owner's dashboard", 'لوحة المالك')}</a><a class="btn btn-outline" href="./?screen=bar&role=Barista">${icon('bar', 18)} ${L('Barista screen', 'شاشة الباريستا')}</a><a class="btn btn-outline" href="./?screen=inv&role=Owner">${icon('inv', 18)} ${L('Stock', 'المخزون')}</a></div>`}</section>`;
}
function renderCustomer() {
  const L = (en, ar) => esc(T(en, ar));
  const st = S.myOrder ? qorderStatus(S.d, S.myOrder) : null;
  const count = S.cart.reduce((a, c) => a + c.count, 0), total = cartTotalOf(S.cart, S.d), pr = (pid, oat) => priceOf(S.d, pid, oat);
  const head = `<div class="cust-h"><div class="brand-mark">${icon('pos', 18, 2)}</div><div class="brand-name">BrewLedger</div><span class="spacer"></span>${livePill()}
    <button class="icon-btn lang-btn" data-act="lang">${theme.lang === 'ar' ? 'EN' : 'ع'}</button><span class="table-chip">${icon('qr', 14)} ${L('Table', 'طاولة')} ${TABLE}</span></div>`;
  let body;
  if (st) {
    const steps = [[T('Order sent', 'تم إرسال الطلب'), T('The cafe has your order.', 'الكافيه استلم طلبك.')], [T('Pay at the cashier', 'ادفع عند الكاشير'), T('Tell them table ', 'أخبرهم برقم الطاولة ') + st.o.table + T(' or show this screen.', ' أو اعرض هذه الشاشة.')],
      [T('Being prepared', 'قيد التحضير'), T('Your drinks are being made.', 'مشروباتك قيد التحضير.')], [T('Ready!', 'جاهز!'), T('Pick up your order at the counter.', 'استلم طلبك من الكاونتر.')]];
    const at = st.step < 0 ? -1 : [1, 2, 2, 3, 4][st.step]; // which of the four steps is happening now
    if (st.step === 1) steps[2] = [T('In the queue', 'في الانتظار'), T('Paid. The barista will start your drinks shortly.', 'تم الدفع. سيبدأ الباريستا تحضير مشروباتك قريبًا.')];
    const o = st.o;
    body = `${head}
      <section class="cust-hero"><h1>${st.step === -1 ? L('Order cancelled', 'تم إلغاء الطلب') : st.step === -2 ? L('Order expired', 'انتهت صلاحية الطلب') : st.step >= 3 ? L('Your order is ready', 'طلبك جاهز') : L('Thanks! Order', 'شكرًا! الطلب') + ' ' + esc(o.id)}</h1>
        <p>${st.step < 0 ? L('Nothing was charged. You can order again.', 'لم يُحصَّل أي مبلغ. يمكنك الطلب مرة أخرى.') : esc(o.cart.map(itemLabel).join(' · ')) + ' · ' + esc(money(o.total))}</p></section>
      ${st.step >= 0 ? `<section class="card"><div class="steps">${steps.map((s, i) => `<div class="step ${i < at ? 'done' : i === at ? 'now' : ''}"><span class="sdot">${i < at ? '✓' : i + 1}</span><div><b>${esc(s[0])}</b><span>${esc(s[1])}</span></div></div>`).join('')}</div></section>` : ''}
      ${TOUR && st.step >= 0 ? tourPanel(st.step) : ''}
      <button class="btn btn-outline btn-lg" data-act="custNew">${L('Order something else', 'اطلب شيئًا آخر')}</button>
      <p class="demo-note">${TOUR ? L('On a real day this page updates by itself as the cafe staff work on the order.', 'في الواقع تتحدث هذه الصفحة تلقائيًا أثناء عمل الكافيه على الطلب.') : L('This page updates by itself. Demo: orders reach the cafe screen when it is open in the same browser.', 'هذه الصفحة تتحدث تلقائيًا. في العرض: يصل الطلب لشاشة الكافيه إذا كانت مفتوحة في نفس المتصفح.')}</p>`;
  } else {
    body = `${head}
      <section class="cust-hero"><h1>${L('What would you like?', 'ماذا تحب أن تطلب؟')}</h1><p>${L('Order from your phone, then pay at the cashier. No app needed.', 'اطلب من هاتفك ثم ادفع عند الكاشير. بدون تطبيق.')}</p></section>
      <label class="toggle"><input type="checkbox" data-act="toggleOat" ${S.oat ? 'checked' : ''}><span><b>${L('Oat milk', 'حليب الشوفان')}</b> <span class="muted">+${esc(money(10))}</span></span></label>
      <div class="field">${L('Add to the next item', 'أضف للصنف التالي')}<div class="chips">${Object.keys(EXTRAS).map(k => `<button class="chip" data-act="xs" data-arg="${k}" aria-pressed="${S.xs.includes(k)}">${esc(nm(EXTRAS[k].name))}${EXTRAS[k].price ? ` <span class="cnt">+${EXTRAS[k].price}</span>` : ''}</button>`).join('')}</div></div>
      <div class="menu-grid">${PRODUCTS.map(p => { const [bg, ic] = ART[p.id], n = S.cart.filter(c => c.pid === p.id).reduce((a, c) => a + c.count, 0); const out = typeof soldOut === 'function' && soldOut(S.d, p.id); return `<button class="menu-item${out ? ' sold' : ''}" data-act="add" data-arg="${p.id}" ${out ? 'disabled' : ''}>${out ? `<span class="offer-tag on-art sold-tag">${esc(T('Finished', 'نفد'))}</span>` : ''}
        ${n ? `<span class="in-cart">${n}</span>` : ''}<span class="menu-art" style="--art:${bg}">${icon(ic, 42, 1.6)}</span><span class="name">${esc(nm(p.name))}</span><span class="meta">${esc(nm(SIZES[p.size]))}</span>
        ${(() => { const q = pr(p.id, S.oat && p.st === 'bar' && p.id !== 'espresso'); return `${q.cut ? `<span class="offer-tag on-art">${esc(offerTag(q.offer))}</span>` : ''}
        <span class="foot"><span class="price">${q.cut ? `<s class="was">${esc(money(q.list))}</s> ` : ''}${esc(money(q.unit))}</span><span class="plus">${icon('plus', 18, 2.4)}</span></span>`; })()}</button>`; }).join('')}</div>
      <p class="demo-note">${L('Demonstration menu. In the real app this is the cafe\'s own menu with photos.', 'قائمة تجريبية. في التطبيق الحقيقي تكون قائمة الكافيه بالصور.')}</p>
      ${count ? `<div class="cust-bar"><button class="btn btn-primary btn-lg" data-act="custOpen"><span>${L('View order', 'عرض الطلب')} (${count})</span><span>${esc(money(total))}</span></button></div>` : ''}
      ${S.custOpen && count ? `<div class="overlay" data-act="custClose" style="place-items:end center;padding:0"></div><div class="cust-sheet"><div class="card-h" style="margin:0"><h2>${L('Your order', 'طلبك')} · ${L('Table', 'طاولة')} ${TABLE}</h2><button class="icon-btn" data-act="custClose">${icon('close', 16)}</button></div>
        ${S.cart.map((c, ix) => `<div class="cart-line"><div class="n">${esc(itemLabel(c))}</div><div class="num" style="font-weight:700">${esc(money(priceOf(S.d, c.pid, c.oat, null, c.x).unit * c.count))}</div><button class="icon-btn" data-act="remove" data-arg="${ix}">${icon('minus', 16)}</button></div>`).join('')}
        <div class="total"><span>${L('Total', 'الإجمالي')}</span><b>${esc(money(total))}</b></div>
        <button class="btn btn-primary btn-lg btn-block" data-act="custSend">${icon('send', 18, 2.2)} ${L('Send order · pay at the cashier', 'إرسال الطلب · الدفع عند الكاشير')}</button></div>` : ''}`;
  }
  if (typeof custExtra === 'function') { const ex = (S.toast ? `<section class="card cust-promise">${esc(S.toast)}</section>` : '') + custExtra(st), i = body.indexOf('</section>') + 10; body = body.slice(0, i) + ex + body.slice(i); }
  const tourTip = TOUR && !st ? `<div class="demo-bar">${icon('qr', 16)}<span>${L('Demo: you are the customer at table ', 'عرض تجريبي: أنت العميل على طاولة ')}${TABLE}${L('. Tap drinks, then send the order.', '. اختر المشروبات ثم أرسل الطلب.')}</span></div>` : '';
  const demoBar = tourTip || (params.get('demo') ? `<div class="demo-bar">${icon('qr', 16)}<span>${L('Demo: this is what a customer sees on their phone after scanning the table QR code.', 'عرض تجريبي: هذا ما يراه العميل على هاتفه بعد مسح رمز QR على الطاولة.')}</span><a class="btn btn-sm btn-primary" href="${esc(location.pathname + '?screen=orders')}">${theme.lang === 'ar' ? '→' : '←'} ${L('Back to the cafe screen', 'العودة لشاشة الكافيه')}</a></div>` : '');
  document.getElementById('app').innerHTML = `${demoBar}<div class="cust">${body}</div>`;
}

/* Keep the cursor in a text field while the screen re-renders. */
function captureFocus() { const el = document.activeElement; if (!el || !el.dataset || !el.dataset.bind || el.tagName === 'SELECT') return null;
  let start = null, end = null; try { start = el.selectionStart; end = el.selectionEnd; } catch (e) {} return { bind: el.dataset.bind, arg: el.dataset.arg, start, end }; }
function restoreFocus(f) { if (!f) return; const sel = `[data-bind="${f.bind}"]` + (f.arg != null ? `[data-arg="${f.arg}"]` : '');
  const el = [...document.querySelectorAll(sel)].find(e => e.offsetParent !== null); if (!el) return; el.focus({ preventScroll: true }); try { if (f.start != null) el.setSelectionRange(f.start, f.end); } catch (e) {} }

/* ------------------------------------------------------- camera scanner */
let camStream = null, camTimer = null;
async function openCamera() {
  if (!('BarcodeDetector' in window) || !navigator.mediaDevices) { S.toast = T('Camera scanning works in Chrome on Android (and most laptops). On iPhone the real app uses a scanning library. You can type or tap a code meanwhile.', 'المسح بالكاميرا يعمل على كروم في أندرويد ومعظم الحواسيب. على الآيفون يستخدم التطبيق الحقيقي مكتبة مسح. يمكنك كتابة الرمز أو الضغط عليه الآن.'); S.toastTone = 'warn'; render(); return; }
  const cam = document.getElementById('cam'); cam.classList.add('on');
  cam.querySelector('span').textContent = T('Point the camera at a barcode', 'وجّه الكاميرا نحو الباركود');
  try {
    camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    const video = cam.querySelector('video'); video.srcObject = camStream; await video.play();
    const det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'qr_code'] });
    camTimer = setInterval(async () => { try { const r = await det.detect(video); if (r.length) { const code = r[0].rawValue; closeCamera(); if (navigator.vibrate) navigator.vibrate(60); set({ scan: code, scanPacks: '1' }); } } catch (e) {} }, 250);
  } catch (e) { closeCamera(); S.toast = T('The camera could not be opened (permission refused or no camera).', 'تعذر فتح الكاميرا (تم رفض الإذن أو لا توجد كاميرا).'); S.toastTone = 'warn'; render(); }
}
function closeCamera() { clearInterval(camTimer); camTimer = null; if (camStream) camStream.getTracks().forEach(t => t.stop()); camStream = null; document.getElementById('cam').classList.remove('on'); }

/* ------------------------------------------------------- export & print */
function exportCsv() {
  const v = compute(S), q = s => '"' + String(s).replace(/"/g, '""') + '"';
  const rows = [[T('Date', 'التاريخ'), T('Orders', 'الطلبات'), T('Gross sales', 'إجمالي المبيعات'), T('Refunds', 'المرتجعات'), T('COGS', 'تكلفة المكونات'), T('Waste', 'الهالك'), T('Expenses', 'المصروفات'), T('Net profit', 'صافي الربح')]];
  v.daily.forEach(x => rows.push([new Date(x.ts).toISOString().slice(0, 10), x.orders, x.gross.toFixed(2), x.refunds.toFixed(2), x.cogs.toFixed(2), x.waste.toFixed(2), x.opex.toFixed(2), x.np.toFixed(2)]));
  rows.push([]); rows.push([T('Profit and loss', 'الأرباح والخسائر') + ' · ' + v.rangeName]); v.pl.forEach(r => rows.push([r.label, r.value]));
  const blob = new Blob(['﻿' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'brewledger-report-' + (S.range === 1 ? 'today' : S.range + '-days') + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function printAs(cls) { document.body.classList.add(cls); setTimeout(() => { window.print(); }, 50); }
window.addEventListener('afterprint', () => document.body.classList.remove('p-receipt', 'p-qr', 'p-report'));

/* ----------------------------------------------------------------- events */
const ACT = {
  go: k => { set({ screen: k, toast: '', themeOpen: false, moreOpen: false }); window.scrollTo({ top: 0 }); },
  more: () => set({ moreOpen: !S.moreOpen }),
  goFilter: k => { set({ screen: 'inv', filter: k, toast: '' }); window.scrollTo({ top: 0 }); },
  lang: () => { theme.lang = theme.lang === 'ar' ? 'en' : 'ar'; applyTheme(); shownScreen = null; render(); },
  reset: () => { if (confirm(LIVE ? T('Reset the demo to the start of the day? This clears all demo orders and changes on every connected phone and screen.', 'إعادة العرض لبداية اليوم؟ ستُمسح كل الطلبات والتغييرات على كل الهواتف والشاشات المتصلة.') : T('Reset the demo to the start of the day? All demo changes on this device will be cleared.', 'إعادة العرض لبداية اليوم؟ ستُمسح كل التغييرات على هذا الجهاز.'))) { localStorage.removeItem(STORE); sessionStorage.removeItem('bl-my-order'); S = defaults(); S.myOrder = null; S.role = theme.role; persist();
      if (LIVE) { S.d.epoch = Date.now(); persist(); const fresh = S.d; liveSend(d => { Object.keys(d).forEach(k => delete d[k]); Object.assign(d, clone(fresh)); return ''; }); } S.toast = T('Demo data reset to the start of the day.', 'تمت إعادة البيانات لبداية اليوم.'); shownScreen = null; render(); } },
  closeToast: () => set({ toast: '' }),
  themeToggle: () => set({ themeOpen: !S.themeOpen }),
  mode: m => { theme.mode = m; applyTheme(); render(); },
  accent: a => { theme.accent = a; applyTheme(); render(); },
  toggleOat: () => set({ oat: !S.oat }),
  add: pid => { if (typeof soldOut === 'function' && soldOut(S.d, pid)) { S.toast = T('Not available now: an ingredient is finished.', 'غير متاح الآن: أحد المكونات نفد.'); S.toastTone = 'warn'; return render(); } const oat = S.oat && pid !== 'espresso' && prod(pid).st === 'bar', x = extrasOf(prod(pid), S.xs), key = x.slice().sort().join(); const cart = S.cart.map(c => ({ ...c }));
    const f = cart.find(c => c.pid === pid && c.oat === oat && (c.x || []).slice().sort().join() === key); if (f) f.count++; else cart.push(x.length ? { pid, count: 1, oat, x } : { pid, count: 1, oat }); set({ cart, xs: [], toast: '' }); },
  xs: k => set({ xs: S.xs.includes(k) ? S.xs.filter(x => x !== k) : S.xs.filter(x => !(k === 'cheese' && x === 'nocheese') && !(k === 'nocheese' && x === 'cheese')).concat(k) }),
  src: k => set({ src: k }),
  station: k => set({ station: k }),
  discOpen: () => set({ discOpen: !S.discOpen, pin: '' }),
  dKind: k => set({ dKind: k }), dStaff: r => set({ dStaff: r }),
  clearDisc: () => set({ mdisc: null }),
  applyDisc: () => { const what = T('discount', 'خصم'), pm = perm(S.d, S.role, S.dKind === 'staff' ? 'staffMeal' : 'disc');
    if (pm === 'no') return;
    if (pm === 'pin' && S.pin !== MGR_PIN) { run('pinFail', what); S.pin = ''; S.toast = T('Wrong manager PIN. The attempt was recorded in the activity log.', 'رمز المدير غير صحيح. سُجّلت المحاولة في سجل النشاط.'); S.toastTone = 'warn'; return render(); }
    const t0 = dayStart(Date.now()), k = S.dKind;
    if (k === 'staff' && S.d.orders.some(o => o.ts >= t0 && o.mdisc && o.mdisc.kind === 'staff' && o.mdisc.staff === S.dStaff)) { S.toast = userName(S.dStaff) + T(' already had a staff meal today (limit: one per day).', ' حصل على وجبة موظف اليوم (الحد: وجبة واحدة يوميًا).'); S.toastTone = 'warn'; return render(); }
    if (k === 'free' && S.role !== 'Owner' && cartTotalOf(S.cart, S.d) > freeLeft(S.d)) { S.toast = T('Free items today would go over the daily limit (', 'الأصناف المجانية اليوم ستتجاوز السقف اليومي (') + money((S.d.limits || {}).free || 300) + T('; ', '؛ المتبقي ') + money(freeLeft(S.d)) + T(' left). Only the owner can approve more.', '). المالك فقط يمكنه الموافقة على المزيد.'); S.toastTone = 'warn'; return render(); }
    set({ mdisc: { kind: k.startsWith('pct') ? 'pct' : k, value: k === 'pct10' ? 10 : k === 'pct20' ? 20 : 0, reason: k === 'staff' ? 'staff' : S.dReason, by: pm === 'yes' ? S.role : 'Manager', staff: k === 'staff' ? S.dStaff : null }, discOpen: false, pin: '' }); },
  openShift: () => { if (run('openShift') == null) { S.toast = T('Enter the starting cash (0 or more).', 'أدخل المبلغ الافتتاحي (صفر أو أكثر).'); S.toastTone = 'warn'; } render(); },
  shClose: () => set({ shClosing: !S.shClosing, shCount: '' }),
  closeShift: () => { if (run('closeShift') == null) { S.toast = T('Enter the cash you counted.', 'أدخل النقد الذي عددته.'); S.toastTone = 'warn'; } else S.shClosing = false; render(); },
  refundPin: arg => { const [no, made] = arg.split('|'), pm = perm(S.d, S.role, 'refund'); if (pm === 'no') return;
    if (pm === 'pin' && S.pin !== MGR_PIN) { run('pinFail', T('refund ', 'استرداد ') + no); S.pin = ''; S.toast = T('Wrong manager PIN. The attempt was recorded in the activity log.', 'رمز المدير غير صحيح. سُجّلت المحاولة في سجل النشاط.'); S.toastTone = 'warn'; S.receipt = null; return render(); }
    run('refund', no, made === '1'); S.pin = ''; S.receipt = null; render(); },
  remove: ix => { const cart = S.cart.map(c => ({ ...c })); cart[ix].count--; set({ cart: cart.filter(c => c.count > 0) }); },
  clearCart: () => set({ cart: [] }),
  pay: p => set({ pay: p }),
  checkout: () => { if (!S.cart.length || !S.d.shift) return; if (run('checkout') == null) { S.toast = T('Free items would go over today\'s limit. Only the owner can approve more.', 'الأصناف المجانية ستتجاوز سقف اليوم. المالك فقط يوافق على المزيد.'); S.toastTone = 'warn'; return render(); } Object.assign(S, { cart: [], mdisc: null, tip: '', src: 'counter', xs: [], discOpen: false }); render(); },
  qpay: arg => { const [id, p] = arg.split('|'); run('qpay', id, p); render(); },
  qcancel: id => { run('qcancel', id); render(); },
  qsimulate: () => { run('qsimulate'); render(); },
  bar: arg => { const [no, st] = arg.split('|'); run('bar', no, st); render(); },
  printQr: () => printAs('p-qr'),
  receiptOf: no => set({ receipt: no }),
  closeReceipt: () => set({ receipt: null }),
  printReceipt: () => printAs('p-receipt'),
  filter: k => set({ filter: k }),
  wPick: id => set({ wIng: id }),
  cPick: id => set({ cIng: id, cQty: '' }),
  addWaste: () => { if (denied('waste')) return; if (run('addWaste') == null) { S.toast = T('Enter a waste quantity above zero.', 'أدخل كمية هالك أكبر من صفر.'); S.toastTone = 'warn'; } render(); },
  addCount: () => { if (denied('count')) return; if (run('addCount') != null) S.cQty = ''; else { S.toast = T('Enter the counted quantity.', 'أدخل الكمية المعدودة.'); S.toastTone = 'warn'; } render(); },
  recPick: pid => set({ recPid: pid, draft: null }),
  recWhen: w => set({ recWhen: w }),
  saveVersion: () => { if (!S.draft) return; run('saveVersion', S.recWhen); S.draft = null; render(); },
  decide: arg => { const [ok, when] = arg.split('|'); run('decide', ok === '1', when); S.draft = null; render(); },
  scan: code => set({ scan: code, scanPacks: '1' }),
  camera: () => openCamera(),
  scanReceive: () => { if (denied('receive')) return; if (run('scanReceive') == null) { S.toast = T('Enter how many packs arrived.', 'أدخل عدد العبوات المستلمة.'); S.toastTone = 'warn'; } else S.scan = ''; render(); },
  receive: () => { if (denied('receive')) return; run('receive'); render(); },
  payInvoice: ix => { if (denied('payInv')) return; run('payInvoice', Number(ix)); render(); },
  closeDay: () => { run('closeDay'); render(); },
  exportJournal: () => exportJournal(), exportAudit: () => exportAudit(),
  tamper: () => set({ tamper: !S.tamper }),
  wRole: k => set({ wRole: k }),
  addStaff: () => { if (run('addStaff') == null) { S.toast = T('Enter a name and a monthly salary.', 'أدخل الاسم والراتب الشهري.'); S.toastTone = 'warn'; } else Object.assign(S, { wName: '', wPhone: '' }); render(); },
  addSupplier: () => { if (run('addSupplier') == null) { S.toast = T('Enter the supplier name, payment days (0 = cash on delivery) and delivery days.', 'أدخل اسم المورد وأيام الدفع (0 = الدفع عند الاستلام) وأيام التوريد.'); S.toastTone = 'warn'; } else Object.assign(S, { sName: '', sPhone: '', sItems: '' }); render(); },
  insTab: k => set({ insTab: k }),
  lvl: k => { localStorage.setItem('bl-lvl', k); set({ lvl: k }); },
  mTrace: k => set({ mTrace: S.mTrace === k ? null : k, mHelp: null }),
  mHelp: k => set({ mHelp: S.mHelp === k ? null : k, mTrace: null }),
  mQ: i => set({ mQ: S.mQ === i ? null : i }),
  ask: () => set({ askQ: S.askIn.trim() }),
  askS: q => set({ askQ: q, askIn: q }),
  signOpen: () => set({ signOpen: true, toast: '' }),
  custSignIn: () => { const m = run('custSignIn'); if (m == null) { S.toast = T('Check the phone number and the code (demo code 0000).', 'تحقق من رقم الهاتف والكود (الكود التجريبي 0000).'); return render(); } localStorage.setItem('bl-me', S.me); Object.assign(S, { signOpen: false, cCode: '' }); render(); },
  signOut: () => { localStorage.removeItem('bl-me'); set({ me: null, toast: '' }); },
  usual: () => { const c = custOf(S.d, S.me); if (c && c.usual) set({ cart: clone(c.usual).map(x => Object.assign({ x: [] }, x)), custOpen: true, toast: '' }); },
  redeem: id => { run('redeem', id); render(); },
  vote: pid => { if (run('vote', pid) != null) { localStorage.setItem('bl-voted', pid); S.voted = pid; } render(); },
  fbStar: n => set({ fbStars: n }),
  rate: id => { if (run('rate', id) == null) S.toast = T('Tap the stars first.', 'اضغط على النجوم أولًا.'); else Object.assign(S, { fbStars: 0, fbText: '' }); render(); },
  payOnline: id => { run('qpayOnline', id); render(); },
  fbReply: arg => { const [id, p] = arg.split('|'); run('fbReply', id, p === '1'); S.fbReply = ''; render(); },
  winback: () => { run('winback'); render(); },
  dotw: () => { run('dotw'); render(); },
  setFinished: id => { run('setFinished', id); render(); },
  wasteLot: id => { if (denied('waste')) return; run('wasteLot', id); render(); },
  addReq: () => { if (run('addReq') == null) { S.toast = T('Enter the amount you need.', 'أدخل الكمية المطلوبة.'); S.toastTone = 'warn'; } else Object.assign(S, { rqQty: '', rqNote: '' }); render(); },
  decideReq: arg => { const [id, ok] = arg.split('|'); run('decideReq', id, ok === '1'); render(); },
  receivePartial: () => { if (denied('receive')) return; const r = Object.assign({}, S.rcv); PO.forEach(l => { if (r[l.ing] === '' || r[l.ing] == null) r[l.ing] = String(l.packs); }); S.rcv = r;
    if (run('receivePartial') == null) { S.toast = T('Each amount must be between 0 and what was ordered.', 'كل كمية يجب أن تكون بين 0 والمطلوب.'); S.toastTone = 'warn'; } else S.rcv = {}; render(); },
  clockIn: () => { run('clockIn'); render(); },
  clockOut: () => { run('clockOut'); render(); },
  paKind: k => set({ paKind: k }),
  addPayAdj: () => { if (run('addPayAdj') == null) { S.toast = T('Enter an amount.', 'أدخل مبلغًا.'); S.toastTone = 'warn'; } else Object.assign(S, { paAmt: '', paNote: '' }); render(); },
  caseOpen: id => set({ caseOpen: S.caseOpen === id ? null : id, rvNote: '' }),
  reviewCase: arg => { const i = arg.lastIndexOf('|'); run('reviewCase', arg.slice(0, i), arg.slice(i + 1)); S.caseOpen = null; S.rvNote = ''; render(); },
  dvPick: id => set({ dvIng: id }),
  addDev: ing => { S.dvIng = ing; if (run('addDev') == null) { S.toast = T('Enter the extra amount used.', 'أدخل الكمية الإضافية المستخدمة.'); S.toastTone = 'warn'; } else Object.assign(S, { dvQty: '', dvRef: '' }); render(); },
  decideDev: arg => { const [id, ok] = arg.split('|'); run('decideDev', id, ok === '1'); render(); },
  setLimit: () => { if (run('setLimit') == null) { S.toast = T('Enter a daily amount (0 or more).', 'أدخل مبلغًا يوميًا (صفر أو أكثر).'); S.toastTone = 'warn'; } else S.limFree = ''; render(); },
  setPerm: arg => { const [a, r] = arg.split('|'); run('setPerm', a, r); render(); },
  refund: arg => { const [no, made] = arg.split('|'); run('refund', no, made === '1'); render(); },
  range: n => set({ range: Number(n) }),
  exportCsv: () => exportCsv(),
  printReport: () => printAs('p-report'),
  adminTab: k => set({ adminTab: k }),
  ofPid: k => set({ ofPid: k }), ofType: k => set({ ofType: k, ofVal: k === 'pct' ? '20' : k === 'off' ? '10' : String(k === 'price' && S.ofPid !== 'all' ? Math.round(prod(S.ofPid).price * 0.8) : 30) }),
  ofDays: k => set({ ofDays: k }), ofHours: k => set({ ofHours: k }),
  addOffer: () => { if (run('addOffer') == null) { S.toast = T('Enter a discount above zero (at most 100%, and not more than the price).', 'أدخل خصمًا أكبر من صفر (بحد أقصى 100% ولا يتجاوز السعر).'); S.toastTone = 'warn'; } render(); },
  stopOffer: id => { run('stopOffer', id); render(); },
  eFreq: k => set({ eFreq: k }),
  addExpense: () => { if (run('addExpense') == null) { S.toast = T('Enter a name and an amount above zero.', 'أدخل اسمًا ومبلغًا أكبر من صفر.'); S.toastTone = 'warn'; } else { S.eName = ''; S.eAmt = ''; } render(); },
  tPick: id => set({ tIng: id }),
  transfer: () => { if (run('transfer') == null) { S.toast = T('Enter a quantity above zero.', 'أدخل كمية أكبر من صفر.'); S.toastTone = 'warn'; } render(); },
  /* customer page */
  custOpen: () => set({ custOpen: true }), custClose: () => set({ custOpen: false }),
  custSend: () => { const id = run('qorder', TABLE, S.cart); if (id) { sessionStorage.setItem('bl-my-order', id); sessionStorage.setItem('bl-my-epoch', String(S.d.epoch || 0)); set({ cart: [], custOpen: false, myOrder: id }); window.scrollTo({ top: 0 }); } },
  tourNext: () => { const id = S.myOrder, step = d => { const st = qorderStatus(d, id); if (!st || st.step < 0 || st.step > 3) return null;
      return st.step === 0 ? Actions.qpay(d, S, 'Cashier', id, 'Cash') : Actions.bar(d, S, 'Barista', st.o.no, ['', 'preparing', 'ready', 'collected'][st.step]); };
    const d = clone(loadD() || S.d), st0 = qorderStatus(d, id); if (step(d) == null) return; const want = st0.step + 1;
    liveSend((d2, s2) => { const st = qorderStatus(d2, id); return st && st.step === want - 1 ? (step(d2), '') : null; });
    S.receipt = null; S.d = d; persist(); render(); },
  custNew: () => { sessionStorage.removeItem('bl-my-order'); set({ myOrder: null }); }
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b) { if (S.themeOpen && !e.target.closest('.popover')) set({ themeOpen: false }); else if (S.moreOpen && !e.target.closest('.sheet')) set({ moreOpen: false }); return; }
  if (b.disabled || b.type === 'checkbox') return;
  if (b.classList.contains('overlay') && e.target !== b) return; // a click inside the window, not on the dimmed background
  if (S.role === 'Auditor' && !TABLE && !READ_ONLY_OK.includes(b.dataset.act)) { S.toast = T('Read-only: the auditor can see and export everything but cannot change anything.', 'للقراءة فقط: المراجع يرى ويصدّر كل شيء لكن لا يمكنه تغيير أي شيء.'); S.toastTone = 'warn'; return render(); }
  const fn = ACT[b.dataset.act]; if (fn) fn(b.dataset.arg);
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.act === 'toggleOat') return ACT.toggleOat();
  if (t.dataset.bind === 'wReason') return set({ wReason: t.value });
  if (t.dataset.bind === 'dReason' || t.dataset.bind === 'rfReason' || t.dataset.bind === 'dvReason' || t.dataset.bind === 'dvRef') return set({ [t.dataset.bind]: t.value });
  if (t.tagName === 'SELECT' && t.dataset.bind && t.dataset.bind !== 'role') return set({ [t.dataset.bind]: t.value });
  if (t.dataset.bind === 'role') { S.role = t.value; theme.role = t.value; applyTheme(); run('login'); S.toast = ''; S.draft = null; shownScreen = null; return render(); }
});
document.addEventListener('input', e => {
  const t = e.target, k = t.dataset.bind; if (!k || k === 'wReason' || k === 'role' || k === 'dReason' || k === 'rfReason' || k === 'dvReason' || k === 'dvRef' || t.tagName === 'SELECT') return;
  if (k.startsWith('rcv.')) return set({ rcv: Object.assign({}, S.rcv, { [k.slice(4)]: t.value }) });
  if (k === 'recQty') { const vs = S.d.recipes[S.recPid], base = vs.find(x => x.status === 'pending') || vs.find(x => x.status === 'approved' && x.eff > Date.now()) || latest(S.d, S.recPid);
    const qtys = (S.draft && S.draft.pid === S.recPid) ? S.draft.qtys.slice() : base.lines.map(l => String(l[1])); qtys[Number(t.dataset.arg)] = t.value; return set({ draft: { pid: S.recPid, qtys } }); }
  set({ [k]: t.value });
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (camStream) closeCamera(); else if (S.receipt) set({ receipt: null }); else if (S.themeOpen) set({ themeOpen: false }); } });
function onScroll() { const top = document.getElementById('top'); if (top) top.classList.toggle('scrolled', window.scrollY > 4); }
window.addEventListener('scroll', onScroll, { passive: true });
/* Another tab (e.g. the customer page) changed the data: show it at once. */
window.addEventListener('storage', e => { if (e.key === STORE) { const d = loadD(); if (d) { S.d = d; render(); } } });
/* Keep "minutes ago" and the customer's order status fresh. */
setInterval(() => { if (TABLE || ['orders', 'bar'].includes(S.screen)) { if (!document.activeElement || !document.activeElement.dataset || !document.activeElement.dataset.bind) render(); } }, 20000);

const startScreen = params.get('screen');
if (startScreen) S.screen = startScreen;
document.body.insertAdjacentHTML('beforeend', '<div class="cam" id="cam"><video playsinline muted></video><div class="cam-frame"></div><div class="cam-bar"><span></span><button class="btn btn-outline" onclick="closeCamera()">✕</button></div></div>');
applyTheme();
render();
liveConnect();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
