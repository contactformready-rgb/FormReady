# FormReady — getformready.in

Free help for Indian exam and government forms: eligibility, dates, fees,
photo and signature resizing, certificate PDFs and document checklists.
Everything runs in the visitor's browser; nothing is uploaded.

Live site: https://getformready.in (served by GitHub Pages from this branch).

- `index.html` — the whole site (one file)
- `sw.js`, `manifest.webmanifest` — offline use and "install app"
- `og.png` — link preview image for WhatsApp and social media
- `CNAME` — tells GitHub Pages to serve getformready.in
- `tools/make_site.py` — rebuilds `index.html` from the FormReady source page

## Android app

`android/` holds the Android app. Every change there makes GitHub build a new
APK: open the **Actions** tab → latest **Build APK** run → download
**FormReady-apk**. The app opens the live site and falls back to its built-in
copy offline.
