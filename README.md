# Cancionero

An offline-first Android and iOS chord sheet library built with Expo SDK 58,
React Native, strict TypeScript, Expo Router, NativeWind, Zustand, and SQLite
through Drizzle ORM.

## Current scope

Stage 1 includes the local library, full-text title/artist/lyrics search,
favorites, recently opened songs, three saved appearance themes, and a song
viewer with a twelve-key piano selector, capo offsets, American/Latin notation,
and adjustable auto-scroll. The ten bundled demonstration songs are seeded
once into SQLite. The first song reproduces the prototype; the remaining
lyrics are demonstration content.

Setlists, tactile editing, scanning, Stage Mode, and offline voice recognition
remain assigned to later stages. Their existing navigation affordances explain
availability without creating premature feature screens.

## Development

Use Node.js 24 LTS and npm. The lockfile pins the dependency graph. Expo's native
module versions follow its SDK 58 compatibility map. React DOM is explicitly
pinned to the same version as React to prevent optional peer drift.

```sh
npm ci
npm start
```

Open the project with an SDK 58 compatible Expo Go installation on Android or
iOS, or use a compatible development build. Android emulation requires the
Android SDK. iOS simulator execution and native iOS builds require macOS/Xcode.
The initial Metro connection is a development requirement; saved content,
fonts, themes, search, and playback controls do not require a network in a
standalone application.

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
normalized modulo twelve; flats follow the prototype's indices 1, 3, 5, 8, 10.
Capo offsets are integers between zero and eleven.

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
features in a later stage; Drizzle's generated metadata is tooling data.

## Verification boundaries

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
