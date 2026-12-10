# Natural lyric layout

This document records the 0.4.1 layout. The subsequent
[horizontal chord flow](horizontal-chords-and-library-selection.md) replaces
vertical collision lanes with horizontal placement and minimal visual spacing.

Version 0.4.1 removes artificial gaps caused by sharing a cell width between
lyrics and chord labels. The viewer concatenates lyric fragments exactly as
stored, measures native text wrapping, and locates each chord using its source
offset and the native width of its lyric prefix. A token inside a word, such as
`l[C|beats=2]ugar`, does not insert whitespace or split the visible word.

Chord labels have independent geometry. Overlapping labels occupy additional
vertical lanes, and labels constrained by the right edge retain an anchor
indicator. Strike counts up to eight appear directly after the chord (`Dxxx`);
larger counts use a compact written count. Optional beat durations, alternatives
and directions remain available. No lyric, token, musical note or stored source
is rewritten by this presentation change.

The normal viewer and OLED Stage Mode share the native renderer. Portable PDF
and PNG exports share monospaced wrapping and collision placement, counting all
label lanes in pagination. Oversized blocks are rejected rather than clipped.
The tactile editor retains its movement behavior and uses the compact strike
label format.

## Validation

TypeScript compilation, ESLint, all 97 tests and the 56-test domain subset pass.
Regression coverage includes natural whitespace, internal syllable anchors,
colliding labels, preserved directions, page capacity, native wrap mapping and
combining characters.

Android emulator checks used the user's exported song without changing its
stored ChordPro. The viewer was checked with durations enabled and disabled,
and at 200% reading size. Words remained continuous across chord anchors and
wrapped rows. Native PDF and PNG generation were checked visually: compact
strike labels, natural spacing, repeat blocks, trailing chords in additional
lanes, and page footer placement were retained. No external sharing was sent.
The same imported song was opened as an unplanned song in OLED Stage Mode;
compact strikes and continuous lyric rows remained correct there as well.
Native iOS rendering has not been verified on this Windows host. Audio and
scanner/provider behavior are unchanged.

The Android release build completed successfully. The universal APK reports
version 0.4.1, version code 8, minimum Android API 24, and both `armeabi-v7a`
and `arm64-v8a`. Signature verification passed with the same certificate as
0.4.0, allowing an in-place update. Artifact:
`outputs/apk/cancionero-0.4.1-universal.apk`.
