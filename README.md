# Xyron Sinhala Keyboard

Singlish → **Sinhala Unicode**, **Legacy (FM Abhaya family)** and **ISI fonts** (Agni, Alakamanda, Arundathe, Davasa, Dharanee, Disapamok, Gurulugomi, Indeevaree, Isiwara, Abhaya, Derana, Gamunu, Ganga, Imanee, Malithi, Rajantha, Rashmi, Samantha, Sandyanee).

`mokada karanne` → `මොකද කරන්නේ`

Dark + red design · installable on **Windows** and **Android** · works **offline** · no data leaves the device.

**Developer:** Xyron Labs by Inuka Sanjula

## Run

```bash
npm install
npm run dev          # http://localhost:3000
npm run build && npm start
```

How to install on Windows / Android (PWA, `.exe`, `.apk`): see **[INSTALL.md](./INSTALL.md)**.

## How it works

| File | Purpose |
| --- | --- |
| `src/lib/sinhala/singlish.ts` | Singlish → Unicode (tokenizer, conjuncts, rakaransaya, yansaya, repaya, smart endings) |
| `src/lib/sinhala/legacy.ts` | Unicode → legacy engine (syllable clusters, kombuva placement, ligatures) |
| `src/lib/sinhala/legacy-data.ts` | Generated, verified glyph tables for FM and ISI encodings |
| `src/components/Studio.tsx` | The app UI |
| `public/sw.js`, `public/manifest.webmanifest` | PWA / offline |
| `scripts/build-static.mjs` | Offline bundle for the desktop and Android wrappers |
| `desktop/` | Electron wrapper → Windows installer + portable `.exe` |
| `mobile/` | Capacitor wrapper → Android `.apk` |
| `.github/workflows/build-apps.yml` | Builds the `.exe` and `.apk` in the cloud |

The legacy converter composes every syllable from glyph tables instead of long regex chains, so combinations such as
`ශ්‍රේ`, `ක්‍රෛ`, `ද්‍රෙ`, `ඛෝ` or `ධර්මය` are always complete.
