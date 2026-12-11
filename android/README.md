# FormReady for Android

The FormReady website as an Android app. It opens the live site,
https://getformready.in, so dates, fees and sizes are always current. When the
phone has no internet it shows the copy bundled inside the app
(`app/src/main/assets/www/`), so it still works offline.

## Get an APK — pick one

**A. Android Studio (on your computer)**
1. Open Android Studio → *Open* → choose this `FormReady-Android` folder.
2. Wait for "Gradle sync" to finish (first time downloads ~1 GB of tools).
3. *Build → Build App Bundle(s) / APK(s) → Build APK(s)*.
4. The APK is in `app/build/outputs/apk/debug/app-debug.apk`.
   Or plug in your phone with USB debugging on and press ▶ Run.

**B. GitHub, no Android tools needed**
1. Create a new private repository on GitHub and upload this folder's contents.
2. Open the *Actions* tab → *Build APK* → it runs on every push (or press *Run workflow*).
3. When it finishes (~5 min), download **FormReady-apk** from the run page.

To install on a phone: copy the APK over, open it, and allow "Install unknown apps"
for your file manager when Android asks.

## Updating the app after the website changes

You don't need to: the app shows the live site whenever it is online. Only the
offline copy ages. To refresh it now and then:

    python3 tools/make_app_html.py <path to website index.html> app/src/main/assets/www/index.html

then raise `versionCode` (and `versionName`) in `app/build.gradle` and build again.

## What the app adds on top of the website
- Save: files go to *Downloads/FormReady* (photos, PDFs, declarations).
- Share: the photo or PDF itself goes to WhatsApp or any app through Android's share sheet.
- Camera: the photo picker offers "take a photo" as well as the gallery.
- Reminders: "Remind me" opens the dates straight in the phone's calendar app.
- WhatsApp, email and official-site links open in their own apps.
- Android back button moves back through the app's pages.

## Publishing on Google Play (later)
The APK built above is a *debug* build: fine for testing and sharing directly.
For Play Store you need a signed release bundle: in Android Studio use
*Build → Generate Signed App Bundle*, create an upload key (keep it safe — it
can't be replaced easily), and upload the `.aab` in the Play Console
(one-time US$25 developer fee).
