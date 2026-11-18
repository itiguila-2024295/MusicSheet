# Stage 1 validation

## Delivered scope

Expo SDK 58.0.25 with React 19.3.0, React Native 0.88.1, Expo Router 58,
NativeWind 4.2.7, Reanimated 4.7.1, and Worklets 0.13.0. Native versions
match the installed SDK compatibility map and the dependency graph is locked.

The implementation includes the pure TypeScript music engine, relational
SQLite persistence through Drizzle, FTS5 search, seeded sample repertoire,
favorites/recent filters, Guitarra/Piano/Violonchelo palettes, saved theme and
notation preferences, floating tab navigation, and the song viewer with
transposition, capo, notation, and adjustable auto-scroll.

No Stage 2–4 feature implementations or source scaffolds were created.

## Automated checks

| Check | Result |
| --- | --- |
| `npm run typecheck` (`tsc --noEmit`) | Passed |
| `npm run test:domain` | 8 tests passed |
| `npm test` | 13 tests passed across 2 files |
| `npm run lint` | Passed |
| `npx drizzle-kit check` | Passed |
| `npx expo install --check` | Installed versions match the SDK's local compatibility map; remote endpoint unavailable in the sandbox |
| Android Hermes export | Passed |
| iOS Hermes export | Passed |

The music tests include all 1,728 original/target/capo combinations, independent
slash bass transposition, extension preservation, Latin notation, malformed
source preservation, and capo boundaries. SQLite integration tests execute
the actual migrations and verify accent-insensitive title/artist/lyrics
search, transactional FTS trigger maintenance and rollback, query escaping,
and Zod validation.

## Android runtime review

Verified in Expo Go SDK 58 on the Pixel 8 Android emulator:

- Library startup, ten seeded songs, bundled fonts, and floating navigation.
- Song navigation and aligned chord-over-lyric rendering.
- Sounding key F, capo 2, Latin notation: header shows `Tono Fa · cejilla 2`,
  metadata shows `Tocar en Mib con cejilla 2`, and the first line shows Mib/Sib.
- Adding a favorite and filtering the library to that song.
- Searching `cafe` finds both sample songs containing the lyric `café`.
- Guitarra, Piano, and Violonchelo colors and native status bar appearance.
- Theme and Latin notation restoration after restarting the Expo Go process.
- No application JavaScript errors or Android runtime crashes in the reviewed logs.

Local review captures are in the ignored `outputs/qa/` directory:
`library.png`, `viewer.png`, `transposed.png`, `piano.png`, and `chelo.png`.
They are development artifacts, not production application assets.

## Remaining verification boundaries

iOS was bundled on Windows and has not been executed on an iOS device or
simulator. Native release builds, standalone offline cold launch, a broader
device/font-scaling matrix, and extended auto-scroll interaction testing
remain device QA work. Bundling and unit tests do not substitute for these
checks.

Expo Go emits an upstream ImageBackground deprecation warning. Vitest emits
a configuration-loader forward-compatibility warning; neither blocks the
checks above.

Stage 2 requires explicit user approval before implementation begins.
