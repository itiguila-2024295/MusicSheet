# Standalone Android test APK

The universal ARM release APK includes both `armeabi-v7a` (32-bit) and
`arm64-v8a` (64-bit), along with the Hermes JavaScript bundle. It runs without
Metro, Expo Go or a development server and supports tablets with a 32-bit
Android operating system as well as 64-bit phones. Android 7.0 or newer is required.
The app version is defined in `app.config.ts` and shown at the bottom of Settings.

Build from the repository root using PowerShell, Android SDK and a compatible JDK:

```powershell
npm ci
npx expo prebuild --platform android --no-install
Push-Location android
try {
  .\gradlew.bat :app:assembleRelease '-PreactNativeArchitectures=armeabi-v7a,arm64-v8a' --max-workers=2 --console=plain
  if ($LASTEXITCODE -ne 0) { throw 'Android build failed' }
} finally { Pop-Location }
```

The output is `android/app/build/outputs/apk/release/app-release.apk`. Generated
native projects and APK artifacts are ignored by Git. The checked-in Expo plugin
shortens CMake staging/object paths for both the app and native libraries on Windows.

Transfer the APK to the phone and allow installation from that source when Android
asks. Existing app data is retained on compatible signed updates; back up the
repertoire before uninstalling an older build if signatures differ.

This test artifact uses Expo's generated debug signing configuration, including
for the release variant. It is suitable for direct testing, not Play Store
publication. Production distribution requires a separately managed release key.
Keep the same signing key for subsequent updates to these test installations.

Saved repertoire works offline. OCR needs internet and a Gemini key configured
inside the app. Offline voice needs a one-time model download from Settings and
microphone permission; the model is not included in the APK.
