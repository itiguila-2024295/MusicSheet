# ChartBook identity and keyboard handling

ChartBook replaces the visible Cancionero name in the installed application,
startup wordmark, Settings, sharing filenames, export footers and messages.
The Android application ID, SQLite filename, SecureStore credential identifier,
existing URL scheme and song-package discriminator remain unchanged. The
chartbook URL scheme is added alongside the original scheme. This keeps updates,
saved credentials and earlier JSON files compatible.

Version 0.4.7 uses Android versionCode 14. It remains a pre-1.0 testing release.

The retired voice feature, model downloader, audio adapters, related tests and
native dependencies are removed. Android blocks microphone/audio-settings
permissions, and camera/gallery plugins no longer request microphone access.
An idle cleanup deletes only the two named files owned by the old downloader;
it never deletes a directory or touches the repertoire or user exports.

Keyboard Controller 1.22.7 is pinned to Expo SDK 58's bundled compatibility map.
The editor, chord keypad and Settings use a shared KeyboardAwareScrollView with
24 logical pixels between the keyboard and caret. It tracks native selection
and multiline layout changes. The old outer KeyboardAvoidingView is removed so
the same keyboard height is not compensated twice. Native modal windows have
their own keyboard provider; keyboard preloading is disabled during startup.
Android explicitly retains resize mode.

Validation includes TypeScript, ESLint, retained music/database/import tests and
a cleanup regression test proving that the legacy database and unrelated files
survive removal of retired model files. Keyboard behavior requires release-build
checks with long lyrics, caret movement, deletion and modal annotation fields.

The 106 retained tests, TypeScript and ESLint pass. Android release QA verified
visible trailing text while typing/deleting with the software keyboard open,
portrait/landscape editing, document-end editing in advanced mode and the chord
indication field inside its native modal. A 1,238-character test lyric matched
exactly after save/reopen. The test song was deleted afterward. Existing songs
and setlists remained available after installing over version 0.4.6. Settings
shows ChartBook without voice controls, and the test APK has no microphone or
audio-settings permission. The physical Android 11 tablet and iOS still require
device validation; these checks used the local Android emulator.

The ARM32/ARM64 APK is outputs/apk/chartbook-0.4.7-universal.apk. Its application
ID and signing certificate match earlier releases. Native verification confirms
versionCode 14, the ChartBook label, both ARM architectures and the absence of
the retired audio permissions and Whisper native library.
