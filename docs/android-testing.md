# Standalone Android test APK

The universal ARM release APK includes both `armeabi-v7a` (32-bit) and
`arm64-v8a` (64-bit), along with the Hermes JavaScript bundle. It runs without
Metro, Expo Go or a development server and supports tablets with a 32-bit
Android operating system as well as 64-bit phones. Android 7.0 or newer is required.
The app version is defined in `app.config.ts` and shown at the bottom of Settings.

Build from the repository root using PowerShell, Android SDK and a compatible JDK:

```powershell
npm ci
npx expo prebuild --platform android --no-install --no-clean
# Prebuild can cache the template namespace before applying the app package.
Remove-Item -LiteralPath 'android/build/generated/autolinking/autolinking.json' -ErrorAction SilentlyContinue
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

Saved repertoire and imported score documents work offline. OCR needs internet
and a Gemini key configured inside the app.

## Current artifact: 0.4.13

The current named artifact is `outputs/apk/chartbook-0.4.13-universal.apk`, with
Android version code 20. This release includes compact song metadata, mode-aware
enharmonic display, and printed chord separators. It retains the native PDF/image
score viewer and complete-song ZIP transfers introduced in 0.4.10.

The pending changes were revalidated before committing: TypeScript, ESLint and
all 129 tests pass. Inspection of the existing APK with `aapt` confirms package
`com.cancionero.app`, version 0.4.13, version code 20, minimum API 24, target API
36, and both `armeabi-v7a` and `arm64-v8a`. The APK SHA-256 is
`52b0cdfaba2547868cf52ffb72457ff0fa3a763c68944473b5249a58f93923bd`.

This documentation/commit pass does not rebuild or replace that artifact. Local
JSON collection updates require import, not a new APK. Device-specific rendering
and input behavior still require hardware testing.

## Historical artifact: 0.4.10

Version 0.4.10 (Android version code 17) adds read-only PDF/image scores per
instrument and complete-song ZIP transfers. Rebuild the native app to include
the PDF viewer; an older APK cannot load the new native modules. The piano,
transposition, and capo controls retain their existing behavior.

The named test artifact is `outputs/apk/chartbook-0.4.10-universal.apk`.
See [score storage and transfer](scores.md) for file limits and JSON/ZIP scope.

Validation for this artifact: TypeScript passes, all 117 automated tests pass,
and `assembleRelease` succeeds for both ARM architectures. `apksigner` verifies
the APK with the same signing certificate as version 0.4.9; `aapt` confirms
`com.cancionero.app`, version code 17, version 0.4.10, and Android API 24 minimum.
No device was connected during this build, so PDF rendering and gestures still
need on-device verification.
