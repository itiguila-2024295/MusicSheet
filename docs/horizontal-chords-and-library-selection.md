# Horizontal chords and library selection

The selection presentation described here was introduced in 0.4.2.
[Version 0.4.3](compact-stage-and-selection-ux.md) shortens the hold to one
second and replaces the selection toolbar and text glyphs with themed controls.

Chord rows now flow from left to right rather than placing colliding chords in
vertical lanes. Whole words remain together when space permits. A collision
adds only the visual space required before the next chord and its associated
lyric fragment; source text is never padded or rewritten. Empty lyric fragments
retain their chord tokens and source order, including trailing runs such as
`ti[Em][D]`. Sequences continue on another row when the available width requires
it. Exceptionally long labels may wrap their own annotation text inside a cell.
This is separate from stacking different chords above each other.

The native viewer and Stage Mode share the measured flow renderer. PDF and PNG
use the same domain placement algorithm with monospaced measurements. Repeat
markers, optional durations and compact strike labels remain available. Scanner
accuracy and audio behavior are unchanged.

In the library, a 1,500 ms hold selects a song and opens selection mode. Subsequent
taps toggle selection without navigating. Selection mode shows a count, an action
to select all current search/filter results, Cancel, and Delete. Changing search
or filter clears selection, preventing hidden selections from being deleted by
surprise. Android Back cancels selection. Accessibility actions provide selection
without requiring a timed hold.

Delete always requires a confirmation that states its effect: selected songs
and all their setlist entries are removed, while the setlists themselves and
unselected songs remain. Empty setlists are retained. The repository validates
all IDs before work and performs bounded batches in one SQLite transaction;
foreign-key cascades remove entries and FTS triggers update search. Failure
rolls back the entire selection. The UI prevents concurrent submissions and
retains selection after a failure so the user can retry.

## Verification

Regression tests cover trailing chords with whitespace or empty lyrics,
horizontal order, word wrapping with internal anchors, minimal collision
spacing, and export placement. Real repository integration tests exercise
multiple deletion, repeated setlist entries, empty setlist preservation, search
index maintenance, and rollback after a deletion trigger fails.

The supplied backup is a reference only and is not committed to the repository.

Android emulator checks imported the user's new songs through the validated
song-only workflow and kept the identical existing song. The real `Aquí Estoy`
source displayed trailing `C D` and `C Em D` horizontally, including wrapped
reading at 170%. A 1.5-second hold entered selection mode; a second song could
be selected without navigation. Cancelling confirmation retained both songs
and their selection. Confirming deletion of two demonstration fixtures removed
their repeated references while retaining every setlist. A SQLite comparison
confirmed that all ten supplied songs still had their original ChordPro.

TypeScript compilation, lint, all 103 tests and the 60 domain tests pass.
Native iOS rendering and gestures remain unverified on this Windows host.

The universal Android 0.4.2 release (version code 9) compiled successfully. Its
embedded source map matches the final flow, viewer, library, repository and
export code. Artifact: `outputs/apk/cancionero-0.4.2-universal.apk`.
