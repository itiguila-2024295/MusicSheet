# Compact stage controls and selection

Version 0.4.3 reduces the library selection hold to one second. Song rows use
theme-colored rounded checkboxes with vector check marks, independent of system
font glyphs. Selection replaces the library heading with a compact contextual
bar: Cancel, count, select/deselect visible results, and Delete. The deletion
confirmation and transactional persistence behavior remain unchanged.

Stage Mode opens with reading controls collapsed on installations without a
saved preference. The old bottom card is replaced by a single row containing
Previous, a one-line next-song preview (or Last song), Add song, Next and Minimize.
It sits outside the lyric scroll area and respects safe-area insets. Buttons
retain 44-point touch targets. The minimized state removes the entire bottom
row; a panel icon in the header restores it. Tuning and navigation visibility
are persisted as scalar SQLite preferences, independently of song data.

Pedal instructions live in the header Help dialog. Operational pedal and
orientation failures still appear inline. The position counter stays in the
header. The same unplanned-song picker and unsaved-session confirmation remain
available. Scroll viewport measurements continue to update when controls open
or close so pedal page navigation uses the available reading area.

Offline voice remains paused. Stage Mode no longer mounts or imports VoiceDock,
so opening a session does not build its lyric recognition index, subscribe to
voice state or offer microphone activation. The voice engine and model data
remain available in the project for later work; this change does not retune the
recognizer. No runtime latency improvement has been benchmarked.

## Verification

An integration test round-trips both visibility flags through SQLite and checks
defaults when upgrading a database that lacks those keys. Existing domain,
database, transposition, deletion and session tests remain applicable.

TypeScript, lint, all 104 tests and the 60 domain tests pass. Android emulator
checks verified one-second selection, select/deselect visible results, themed
checkbox rendering, the compact stage row, next/previous limits, Help, tuning
controls and adding an unplanned song. Roca Mía's final section remains above
the navigation row on the original emulator display. A smaller 360-point-wide
display also retained accessible header/restore buttons. A development-client
warning banner interfered with footer taps during that smaller-screen check;
next/previous and last-song behavior were verified on the original display.
After closing and reopening the app, both hidden panels were restored from
SQLite and the microphone activation control remained absent. The supplied
song sources were unchanged. Native iOS behavior remains unverified here.

The universal release build succeeded for Android 0.4.3 (version code 10).
Signature verification passed using the same certificate as 0.4.2, with both
ARM architectures and minimum API 24. The release source map matches the final
selection, stage, reading-state and preference sources, and excludes VoiceDock.
Artifact: `outputs/apk/cancionero-0.4.3-universal.apk`.
