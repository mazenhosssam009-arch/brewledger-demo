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
| `app.js` | The screens and buttons |
| `styles.css` | The look. **All colours, fonts, corners and spacing are the variables at the top** |
| `manifest.webmanifest` | Name, icon and colours used when it's added to the home screen |
| `sw.js` | Offline support: after the first visit it opens without internet |
| `icons/` | App icons; regenerate with `node tools/make-icons.js` |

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
   `styles.css` (`--accent`, `--bg`, `--surface`, `--font`, `--radius`…).
   Dark mode has its own block under `[data-theme="dark"]`.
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
- **Not yet verified:** installing to a home screen and offline mode. The
  browser used for testing does not allow offline workers. Check both on a real
  phone once the demo is online.
