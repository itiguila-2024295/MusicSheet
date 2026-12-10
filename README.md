# ChartBook

An offline-first Android and iOS chord sheet library built with Expo SDK 58,
React Native, strict TypeScript, Expo Router, NativeWind, Zustand, and SQLite
through Drizzle ORM.

The application was renamed from Cancionero to ChartBook. Existing installs and
backups remain compatible. Offline voice listening is excluded from version 1;
its UI, native audio packages and microphone permissions have been removed.
Version 0.4.7 also adds caret-aware keyboard scrolling for song editing and chord
annotations. See [ChartBook and keyboard handling](docs/chartbook-and-keyboard.md).

## Current scope

Stage 1 includes the local library, full-text title/artist/lyrics search,
favorites, recently opened songs, three saved appearance themes, and a song
viewer with a twelve-key piano selector, capo offsets, American/Latin notation,
and adjustable auto-scroll. The ten bundled demonstration songs are seeded
once into SQLite. The first song reproduces the prototype; the remaining
lyrics are demonstration content.

Stage 2 adds tactile ChordPro editing, setlists with independent per-item keys
and capo offsets, OLED Stage Mode, keyboard/media pedal navigation, and validated
portable JSON backup import/export.

Stage 3 adds camera/gallery batches (maximum five images), local compression,
two-worker Gemini 3.5 Flash-Lite processing and sequential editor review. Configure
the Gemini credential in Settings; SecureStore keeps it on the device.
Only explicit processing uploads photos, and only editor confirmation saves a
song. See [scanner validation](docs/stage-3-validation.md) for setup and testing
boundaries.

The earlier Stage 4 voice experiment was retired before version 1. Historical
findings remain in [offline listening](docs/stage-4-validation.md); those features
and their native setup are no longer part of the current application.

Recent enhancements add temporary live key controls, unplanned session songs,
independent saved reading sizes, song-only JSON transfer with duplicate review,
and paginated PDF/PNG sharing. See
[sharing and live controls](docs/repertoire-sharing-and-live-controls.md).

Version 0.3 adds instrumental sequences, bounded repeat blocks, optional beat
durations, strike counts, playing directions and alternative chords. Tactile
tools insert headings, edit/reorder standalone chords and move chord anchors.
Structured scanner drafts validate exact lyric anchors and expose review
warnings with an enlarged source-photo reference. See
[musical annotations and scanning](docs/musical-annotations-and-scanning.md).

Version 0.4 opens existing songs in tactile mode and adds hold-and-drag chord
movement with letter snapping, collision review and local undo. Advanced source
editing remains optional. See [tactile chord movement](docs/tactile-chord-movement.md).

Version 0.4.1 separates lyric flow from chord label width, preserving natural
word spacing at every reading size. Compact strike labels such as `Dxxx` and
collision lanes also apply to Stage Mode and PDF/PNG exports. See
[natural lyric layout](docs/natural-lyric-layout.md).

Further reading improvements keep consecutive chords horizontal, with minimal
spacing only at collisions and dedicated space for chords without lyrics.
Library selection supports confirmed multi-song deletion while retaining the
setlists. See [horizontal chords and selection](docs/horizontal-chords-and-library-selection.md).

Version 0.4.3 adds one-second selection with theme-colored checkboxes and a
compact contextual toolbar. Stage Mode prioritizes reading with a compact,
hideable navigation row, saved control visibility and voice activation removed
while voice work is paused. See [compact stage and selection UX](docs/compact-stage-and-selection-ux.md).

Version 0.4.4 uses ordinary Android tab containers for native-stack compatibility,
applies the saved theme to navigation surfaces, and retains a dark startup splash
until initialization completes. Bounded text-metric reuse and deferred recents
writes reduce repeated opening work. See
[navigation stability and reading performance](docs/navigation-stability-and-reading-performance.md).

Version 0.4.5 adds theme-aware application dialogs and a scanner shortcut under
Nueva canción, without changing the setlist song-picking flow. See
[themed dialogs](docs/themed-dialogs.md). The Android test APK supports ARM32 and
ARM64 and uses versionCode 12.

Version 0.4.6 adds the Guitarra launcher icon, theme-aware Settings branding and
a short silent native intro with reduced-motion support. See
[branding and startup](docs/branding-and-startup.md).

Version 0.4.8 unifies sharing checkboxes, redesigns PDF/PNG sheets, prints repeat
brackets with counts, and centers the piano geometry in generated icons and SVGs.
See [export sheet design](docs/export-sheet-design.md).

The current test release is **0.4.13**, Android version code **20**. Recent changes
preserve printed chord separators, choose enharmonic spellings using the target
key's mode, and display meter, tempo and year alongside the compact song header.
See [minor-key spelling](docs/minor-key-spelling.md),
[song metadata](docs/song-metadata.md), and [Android testing](docs/android-testing.md).

Local PDF collections can be transcribed into validated song-only JSON without
changing the app or uploading the source collection. The documented workflow
distinguishes printed keys from inferred keys, reviews chord anchors visually,
and tracks duplicates and unreadable sources. See
[sheet digitization](docs/sheet-digitization.md) and the
[reusable AI prompt](docs/sheet-digitization-prompt.md).

## Development

Use Node.js 24 LTS and npm. The lockfile pins the dependency graph. Expo's native
module versions follow its SDK 58 compatibility map. React DOM is explicitly
pinned to the same version as React to prevent optional peer drift.

```sh
npm ci
npm start
```

Use a development build for the complete application, including the custom
StagePedal module. Android emulation requires the Android SDK and a compatible
JDK. The first Gradle build may download platform/build dependencies. iOS
simulator execution and native iOS builds require macOS/Xcode.

```sh
npm run android
# On macOS:
npm run ios
```

After installing the development build, `npm start` serves subsequent JavaScript
changes. Native module changes require rebuilding the application. The local
pedal module in `modules/stage-pedal` is discovered by Expo autolinking. Native
`android/` and `ios/` projects are generated by Expo and excluded from Git; the
local module's own Kotlin/Swift sources are included in Git.

On Windows, `plugins/with-short-cmake-paths.js` places CMake intermediates in
the ignored root `.cxx/` directory and bounds generated object paths. This
avoids Ninja's path-length failure when building React Native native code.

Expo Go cannot load the custom pedal module. Its compatibility with the rest of
the SDK 58 native module graph depends on the installed client binary; use the
development build if Expo Go reports missing native modules.
The initial Metro connection is a development requirement; saved content,
fonts, themes, search, and playback controls do not require a network in a
standalone application.

## Editing and setlists

Existing songs open in the tactile editor; advanced raw ChordPro editing remains
available. Choose Nueva canción to create a song or open the scanner shortcut.
In the tactile view, tap a word, select a character/syllable start, and compose a
chord using root, accidental, quality, extension and slash bass. Source offsets
preserve lyric whitespace and existing directives. Unsaved edits prompt before
leaving. Saving validates the draft and ChordPro before repository persistence;
the viewer's temporary transposition is never written into an edited source.

Setlists permit repeated songs, ordered by unique item IDs rather than song IDs.
Each item may inherit the source key or save its own major/minor key and capo.
Reordering uses one transaction with temporary disjoint positions to satisfy
the unique index. Deleting a song or setlist cascades only its membership rows;
deleting a setlist does not delete songs.

Stage Mode snapshots the active list, displays one song at a time on pure black,
keeps the display awake, locks the current orientation, and restores the prior
orientation on exit. Native operating systems may refuse orientation requests;
the screen remains adaptive and reports lock failures. Previous/next navigation
stops at the list boundaries. No microphone is activated in Stage 2.

Pair a keyboard-compatible Bluetooth pedal through the operating system:

- Page Up/Down and up/down arrows page through lyrics. At a song boundary,
  another press moves to the adjacent song. Space/Enter page forward.
- Left/right arrows and media previous/next select adjacent songs directly.
- Repeated key events and duplicate media/key events are debounced.
- Native capture and media handlers run only while Stage Mode is foreground
  and are released on blur, backgrounding and exit. The app does not play audio
  or start a background media service. Media-button routing depends on the OS
  and pedal mode; actual hardware must be verified on each target platform.

Settings can export the complete song/setlist graph as versioned JSON. Imports
validate all references, IDs, positions and ranges before one transaction.
Each backup reviews repeated songs before saving and reuses retained songs in the
imported setlists. Setlists are still added as new copies. Files are limited to
25 MiB for import.
Credentials and transient live sessions are never included in backups.

```sh
npm run typecheck
npm run test:domain
npm test
npm run lint
npx expo install --check
npx expo export --platform android --platform ios
```

## Architecture

- `app/`: thin Expo Router routes. SDK 58 JavaScript tabs use
  `expo-router/js-tabs` and its own tab event/navigation contracts.
- `src/domain/`: pure music parsing, notation, transposition, capo calculation,
  and repository interfaces. No React, Expo, or database imports.
- `src/data/`: SQLite/Drizzle schemas, repositories, validation, and startup.
- `src/features/`: library, viewer, settings, and floating tab navigation.
- `src/theme/`: the exact prototype palettes, fonts, metrics, and CSS variables.
- `src/state/`: composed transient Zustand slices. Theme and notation choices
  are explicitly synchronized to relational SQLite preferences.

The saved ChordPro source always uses American notation and never changes when
transposing the display. Roots and slash bass notes transpose independently.
The displayed shapes are calculated as sounding pitch minus capo offset,
normalized modulo twelve. Major keys retain the prototype's flat-palette indices
1, 3, 5, 8, 10; minor keys use indices 0, 2, 3, 5, 7, 10. This palette affects
display spelling rather than the pitch interval or chord quality.
Capo offsets are integers between zero and eleven.

The viewer's Mayor/Menor selector temporarily reharmonizes diatonic triads and
seventh chords by scale degree between parallel major and natural minor.
Slash bass notes follow the same degree mapping. Every display render starts
from the saved original ChordPro and original key, never from a previously
adapted result. Selecting the original mode restores the source harmony at
the selected pitch/capo; Restaurar original also restores the original pitch
and removes the capo offset. Source chord spellings are retained when pitch
and mode match the original. The database is never updated by these controls.

Chromatic chords, non-diatonic qualities, unsupported extensions and chromatic
slash bass are only chromatically transposed and explicitly listed for
review. Harmonic/melodic minor are not inferred. Natural minor is a predictable
arrangement policy, not a guarantee of compatibility with an unchanged vocal
melody; the viewer explains that the melody may need adjustment. Triad/seventh
quality definitions follow [Open Music Theory](https://openmusictheory.github.io/triads.html).

Chord rendering keeps chord and lyric cells together and wraps at word or
chord boundaries. Explicit blank lines, spaces, chord-only segments, and
malformed source text are preserved. Auto-scroll pauses on touch drag, screen
blur, application backgrounding, and reaching the bottom.

## Database lifecycle

`cancionero.db` enables WAL and foreign keys before use. Bundled Drizzle
migrations run before any screen reads the repository. The initial schema
stores musical keys in scalar relational columns. FTS5 indexes title, artist,
and chord-stripped lyrics with accent-insensitive Unicode tokenization.
Triggers synchronize the index in the same transaction as song mutations.
Search terms are parameterized and quoted to prevent FTS operator injection.

```sh
npm run db:generate -- --name descriptive_change
```

Custom FTS SQL is tracked separately from generated table SQL. Startup seeds
samples transactionally and records a marker so deleted samples stay deleted.
Preferences are scalar SQLite rows. JSON is reserved for portable backup
import/export; Drizzle's generated metadata is tooling data.

## Verification boundaries

Read-only instrument scores support local PDFs and ordered JPEG/PNG pages,
including songs with no chord sheet yet. Complete-song ZIP packages include
the chord sheet and attachments; existing JSON exports contain no attachments.
See [score storage and transfer](docs/scores.md) for usage and native build requirements.

Domain tests cover parsing, invalid input preservation, slash bass, notation,
capo limits, the approved G-to-F/capo-2 example, and all 1,728 combinations of
original pitch, target pitch, and capo. Integration tests apply the real SQL
migrations to SQLite and check accent-insensitive search, trigger maintenance,
rollback, query escaping, and Zod validation. These tests use Node's built-in
SQLite module.

Metro exports verify Android and iOS JavaScript/Hermes bundles; they do not
replace native device testing. Native visual checks should cover both display
sizes and system font scaling, all three palettes, navigation collapse, chord
wrapping, offline relaunch, and touch/auto-scroll behavior.

See [Stage 2 validation](docs/stage-2-validation.md) for the completed native
Android checks and remaining platform/hardware verification boundaries.
