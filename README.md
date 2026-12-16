# BrewLedger – installable client demo

A clickable demo of the cafe management system that installs to a phone or
computer home screen. **All data is demonstration data**, calculated live in
the browser and saved only on the device that uses it ("Reset" in the header
starts the day again). It is not the real app: there is no server, login or
database yet.

## What's in this folder

| File | What it does |
|---|---|
| `index.html` | The page; links the install files |
| `logic.js` | All calculations (stock, recipes, sales, profit, insights). No screen code |
| `app.js` | The screens and buttons, the customer ordering page (`?table=N`) |
| `qr.js` | Makes the table QR codes (no outside service) |
| `styles.css` | The look. **All colours, fonts, corners and spacing are the variables at the top** |
| `manifest.webmanifest` | Name, icon and colours used when it's added to the home screen |
| `sw.js` | Offline support: after the first visit it opens without internet |
| `icons/` | App icons; regenerate with `node tools/make-icons.js` |

## What to show the owner

- **Signed in as** (top of the screen): switch between Owner, Manager, Cashier
  and Barista. Each sees only their screens. Cashiers and baristas never see
  costs or profit; only the owner sees reports and Management.
- **Table orders:** the printable QR card for each table opens the customer
  menu (`?table=N`). The customer orders and pays at the cashier, and payment
  sends the drinks to the **Barista screen** (New → Preparing → Ready). Unpaid
  orders expire after 15 minutes.
- **Receipts** after every sale, **reports** for today / 7 / 30 days with Excel
  (CSV) and PDF/print, **recipe approval** (the manager proposes, the owner
  approves now or from tomorrow), **pack conversion** when receiving (a box of
  12 × 1 L adds 12 L), **camera scanning** (Chrome on Android and laptops),
  expenses, a second branch with stock transfers, staff permissions and an
  activity log.
- **ع / EN** switches the whole app to Arabic (right to left) and back.

**Live mode:** `live-config.js` holds the address of a Firebase Realtime
Database made only for this demo (a separate Firebase project, never the
Spotter one). When it is set, every phone and laptop shares one copy of the
data: a phone order appears on the cashier and barista screens within a second,
and the phone's status moves when they tap. A **Live** badge shows the
connection. **Reset demo data** (palette menu) clears it for every device, so
press it before a meeting. Add `?offline=1` to a link to use local data only.

Database rules to paste in Firebase (Realtime Database → Rules):

```json
{ "rules": { ".read": false, ".write": false,
  "demo": { ".read": true, ".write": true,
    ".validate": "newData.child('s').isString() && newData.child('s').val().length < 500000" } } }
```

When `live-config.js` is empty, a QR order reaches the cashier only when both
are open in the same browser (two tabs or windows).

## Try it on this PC

```powershell
npx --yes serve . -l 5178
```

Then open http://localhost:5178 in Chrome or Edge.

## Put it online for the client (free options)

Any static host works; there is nothing to build.

- **Netlify Drop:** sign in at app.netlify.com/drop and drag the `demo-pwa`
  folder onto the page. You get a link like `https://<name>.netlify.app`.
- **GitHub Pages:** push this folder to a repository, then Settings → Pages →
  deploy from the branch. Works from a sub-path too, as all links are relative.

The site must be **https** (both options are) for installing and offline mode.

## How the client adds it to the home screen

- **iPhone / iPad (Safari):** open the link → Share → *Add to Home Screen*.
- **Android (Chrome):** open the link → *Install app* prompt, or ⋮ → *Add to Home screen*.
- **Windows / Mac (Chrome or Edge):** the install icon at the right of the address bar.

It then opens full screen with its own icon, like a normal app. Long-pressing
the icon on Android shows shortcuts for *New sale* and *Stock*.

## Restyling it when the client chooses a design

1. **Colours, fonts, corners, spacing:** edit the variables at the top of
   `styles.css` (`--accent`, `--accent-2`, `--hero-bg`, `--bg`, `--font`,
   `--radius`…). Dark mode has its own block under `[data-theme="dark"]`.
   The font (Plus Jakarta Sans) loads from Google Fonts in `index.html`;
   without internet the system font is used. Drink tile colours are in `ART`
   at the top of `app.js` and can be swapped for product photos.
2. **Logo and app icon:** replace the PNGs in `icons/` (same names and sizes),
   and the cup symbol in the sidebar (`brand-mark` in `app.js`).
3. **Name:** "BrewLedger" is a placeholder; change it in `index.html`,
   `manifest.webmanifest` and `app.js`.
4. After any change, bump `VERSION` in `sw.js` so installed copies update.

The calculations in `logic.js` don't change when the look changes.

## Checked so far

- Every action (sale, recipe version, delivery, invoice payment, waste, count,
  both refund types) was run through `logic.js`; gross profit reconciles.
- Phone (375 px) and desktop (1280 px) layouts, light and dark mode, and the
  recipe editor were tested in a browser.
- Every screen opened for all four roles in English and Arabic with no errors;
  the counter sale → receipt, table order → payment → barista → customer status,
  recipe proposal → approval, scan-receive, expense, transfer and 30-day report
  flows were run in a browser at phone and desktop sizes.
- **Not yet verified:** camera scanning on a real phone, installing to a home screen and offline mode. The
  browser used for testing does not allow offline workers. Check both on a real
  phone once the demo is online.
