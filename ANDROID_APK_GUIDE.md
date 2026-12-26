# Android APK Build Guide — Recovera

Recovera is configured as an installable **Progressive Web App (PWA)** (`manifest.json`, `sw.js`, `assets/icon.svg`) so it can be installed directly on Android Chrome or wrapped into a signed Android `.apk`.

## Environment Status (Checked on This Machine)
- `C:\flutter\bin\flutter.bat` — **Present**
- `%LOCALAPPDATA%\Android\Sdk` — **Present** (`build-tools`, `cmdline-tools`, `ndk`, `platform-tools`, `platforms`)
- `java` / `javac` / `gradle` — **Not found on `PATH`** (required to compile an Android `.apk` locally)

## Option A — Build a Native APK with Capacitor (Recommended for this Web App)
1. Install JDK 17+ (e.g., Eclipse Temurin) and add it to `PATH`.
2. Initialize Capacitor and add Android:
   ```powershell
   npm install @capacitor/core @capacitor/cli @capacitor/android
   npx cap init Recovera com.recovera.legal --web-dir .
   npx cap add android
   npx cap copy android
   ```
3. Build the release APK:
   ```powershell
   cd android
   .\gradlew.bat assembleRelease
   ```
   Output: `android/app/build/outputs/apk/release/app-release-unsigned.apk`

## Option B — Build an Android APK with Bubblewrap (Trusted Web Activity)
Once deployed to an HTTPS URL:
```powershell
npm install -g @bubblewrap/cli
bubblewrap init --manifest https://<your-domain>/manifest.json
bubblewrap build
```

## Option C — Instant Install on Android (No APK Build Required)
1. Serve Recovera over HTTPS (or localhost port-forwarded).
2. Open it in Chrome on Android and tap **Add to Home screen / Install app**.
