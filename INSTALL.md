# Xyron Sinhala Keyboard – Install guide

**Developer:** Xyron Labs by Inuka Sanjula  
Type Singlish → get **Sinhala Unicode**, **Legacy (FM Abhaya family)** and **ISI font** text.  
Example: `mokada karanne` → `මොකද කරන්නේ`

There are three ways to get the app. Pick the easiest for you.

| Way | Windows | Android | Needs |
| --- | --- | --- | --- |
| **A. Install from the browser (PWA)** | ✅ | ✅ | just the website link |
| **B. Real `.exe` installer** | ✅ | – | GitHub *or* Node.js |
| **C. Real `.apk` file** | – | ✅ | GitHub *or* Node.js + Android Studio |

---

## A. Install from the browser (fastest, no build)

Host the app (any Node host, or run `npm run build && npm start` on a PC) and open the link.

### Windows 10 / 11
1. Open the site in **Microsoft Edge** or **Google Chrome**.
2. Click the **install icon** at the right of the address bar (or `⋯` → *Apps* → *Install this site as an app*).
3. Click **Install**. Pin it to Start / taskbar. It opens in its own window and **works offline**.

### Android
1. Open the site in **Chrome**.
2. Tap `⋮` → **Install app** (or **Add to Home screen**).
3. Open **Xyron Sinhala** from the home screen. Works offline.

### iPhone / iPad
Safari → **Share** → **Add to Home Screen**.

---

## B. Windows `.exe` (installer + portable)

### B1. Automatic – GitHub Actions (no tools needed on your PC)
1. Create a GitHub repository and upload this project.
2. Open **Actions → "Build Windows EXE and Android APK" → Run workflow**.
3. After ~5–10 minutes download the artifact **windows-exe**. It contains
   - `Xyron-Sinhala-Setup-1.0.0.exe` – normal installer (Start menu + desktop shortcut)
   - `Xyron-Sinhala-Portable-1.0.0.exe` – single file, runs without installing

### B2. Build on your own PC
Install **Node.js 20 or 22** from nodejs.org, then in a terminal inside the project folder:

```bat
npm install
cd desktop
npm install
npm run build:windows
```

The files appear in `desktop\dist\`. Double-click `Xyron-Sinhala-Setup-1.0.0.exe`.

> Windows SmartScreen may say *"unknown publisher"* because the file is not code-signed. Click **More info → Run anyway**.

To just test it without building an installer:

```bat
cd desktop
npm run build:web
npm start
```

---

## C. Android `.apk`

### C1. Automatic – GitHub Actions
1. Upload the project to GitHub, run **Actions → Build Windows EXE and Android APK → Run workflow**.
2. Download the artifact **android-apk** → `xyron-sinhala.apk`.
3. Copy it to the phone (USB / Telegram / Drive).
4. On the phone open the file → allow **Install unknown apps** for your file manager/browser → **Install**.

### C2. Build on your own PC
Requirements: **Node.js 20/22**, **JDK 17**, **Android Studio** (it installs the Android SDK).

```bash
npm install
cd mobile
npm install
npm run build:web            # builds the offline web app into mobile/www
npx cap add android          # creates mobile/android  (first time only)
npm run android:assets       # app icon + splash screen
npm run android:sync
```

Then either

* **Android Studio:** `npm run android:open` → *Build → Build Bundle(s) / APK(s) → Build APK(s)*, or
* **Command line:** `cd android` → `gradlew assembleDebug` (Windows) / `./gradlew assembleDebug` (Mac/Linux)

The APK is at `mobile/android/app/build/outputs/apk/debug/app-debug.apk`.

Set the `ANDROID_HOME` / `ANDROID_SDK_ROOT` environment variable to your SDK folder if Gradle cannot find it
(Windows default: `C:\Users\<you>\AppData\Local\Android\Sdk`).

### Release / Play Store build
Create a keystore (`keytool -genkey -v -keystore xyron.jks -keyalg RSA -keysize 2048 -validity 10000 -alias xyron`),
then in Android Studio use **Build → Generate Signed Bundle / APK**.

---

## Using Legacy and ISI text

Legacy (FM Abhaya, FM Derana …) and ISI (Agni, Alakamanda, Gurulugomi …) fonts are old "ASCII" Sinhala fonts.
The converter produces the exact characters those fonts expect.

1. Install the font on the computer where you will use the text (ISI fonts: **font.akasa.lk**, FM fonts: any FM font pack).
2. In the app choose the **Legacy font** or **ISI font** tab and press **Copy**.
3. Paste into Photoshop / Word / CorelDRAW and choose the *same* font name.

The app shows **"font detected"** when the font is installed. If it isn't, use **Load font file…** to preview the result with a `.ttf` file,
or just copy – the copied text is always correct. The *Preview (Unicode)* box shows what the text means.

## Typing quick reference

| Type | Get | | Type | Get |
| --- | --- | --- | --- | --- |
| `a aa ae aae` | අ ආ ඇ ඈ | | `d D` | ද ඩ |
| `i ii u uu` | ඉ ඊ උ ඌ | | `t th` | ට ත |
| `e ee o oo ai au` | එ ඒ ඔ ඕ ඓ ඖ | | `dh Dh` | ද ධ |
| `x H` | ං ඃ | | `sh Sh` | ශ ෂ |
| `zg zd zD zb` | ඟ ඳ ඬ ඹ | | `kriyaa vidyaa` | ක්‍රියා විද්‍යා |

More in the app → **Guide**.

## Troubleshooting

* **Sinhala letters look like boxes** – the device has no Sinhala font. The app bundles *Noto Sans Sinhala*, so this only happens for the *System default* font choice; pick *Noto Sans Sinhala*.
* **"Copy" does nothing in a browser over plain http** – use https or localhost (clipboard needs a secure context). The app falls back to the old copy method automatically.
* **PWA install button missing** – it needs https (or localhost). Use the browser menu instead.
* **Update the offline app** – open it once while online; the new version is picked up on the next start.
