# Stage 2 validation

## Delivered scope

Tactile ChordPro editing and song deletion; ordered setlists with independent
per-item key/capo settings; OLED Stage Mode with wake lock, orientation lock,
manual navigation and a local native keyboard/media pedal bridge; validated,
transactional JSON backup import/export. Scanner and voice features remain
outside this stage.

## Automated checks

- TypeScript: `npm run typecheck` passed.
- Domain tests: `npm run test:domain`, 26 passed.
- Complete suite: `npm test`, 36 passed, including actual SQLite migrations, constraints,
  transactional reorder, cascading membership deletes and backup validation.
- ESLint: `npm run lint` passed. Generated native/build/QA output is excluded.
- Migration metadata consistency: `npx drizzle-kit check` passed.
- Android and iOS Metro/Hermes exports passed.

## Native Android verification

The SDK 58 development application was built with Gradle and installed on the
Pixel 8 x86_64 emulator. The local Kotlin pedal module compiled successfully.
Windows native build paths are shortened through the checked-in Expo config
plugin; generated native projects and CMake output remain ignored.

Verified through the actual application UI:

- Library startup, bundled migrations and font loading.
- Creating a song, pasting lyrics, selecting a word/character, applying a C
  chord with the tactile keypad, saving, and reading the persisted source.
- Creating a setlist and adding two distinct songs.
- Saving F with capo 2 for an originally G song. Stage Mode displayed Eb/Bb
  shapes, without changing the source key.
- OLED layout, next-song preview, progress and list boundaries.
- Simulated native media-next and left-arrow events changed the active song.
- Exiting Stage Mode restored the normal interface and removed its native
  media session.
- Export opened the Android share chooser and produced valid JSON containing
  11 songs, one setlist and two ordered membership rows in the test database.
- Selecting that exported JSON through Android's document picker presented
  the import summary and successfully appended 11 songs and one setlist.
- No React Native or Android runtime errors were reported for these flows.

Screenshots and UI hierarchy captures are local ignored artifacts under
`outputs/stage-2/`. The debug APK is generated under
`android/app/build/outputs/apk/debug/`; the verified artifact targets x86_64.
Use `npm run android` to build for the connected Android device.

## Remaining verification boundaries

iOS JavaScript/Hermes export passed, but Swift compilation and native iOS UI
testing require macOS/Xcode and were not performed on Windows. Simulated
keyboard/media events do not replace testing a physical Bluetooth pedal;
OS media routing depends on pedal mode and competing applications. Full
font-scaling/device-size coverage and a release-build offline cold launch
remain device QA tasks. A debug development build requires Metro initially.

Stage 3 must wait for explicit user approval.
