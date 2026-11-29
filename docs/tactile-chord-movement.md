# Tactile editing and direct chord movement

## Default workflow

Existing songs and scanner drafts open in the tactile editor. Raw ChordPro is
available through **Editar texto avanzado** and **Volver a edición táctil**.
An empty new song starts with a plain-lyrics entry and an explicit button to
begin placing chords, so typing does not lose focus after its first character.

Chords are displayed directly over their associated lyric fragments. Compact
handles retain strike counts and mark additional metadata with a dot. Tapping
a handle opens all metadata in the keypad; its accessibility label also retains
the full description. Only a short hold (600 ms) activates moving, preventing
ordinary taps from accidentally changing the chord's anchor.

## Movement contract

Hold and drag a chord to a letter in the same logical source line. Wrapped visual
rows are supported. While dragging, the editor temporarily disables parent
scrolling, measures native letter rectangles, highlights the nearest eligible
letter and previews the destination. Moving outside the eligible area cancels
the gesture without changing source. A hold released without movement instead
selects tap-to-place mode, in which scrolling remains enabled. The existing
**Mover** action and accessibility long-press action also enter that mode.

Destination targets are original source offsets, not arbitrary screen positions.
The movement copies the whole bracket token, including beats, hits, alternative
chord and direction. It never changes lyric spelling or applies transposition.
Insertion inside markup, splitting a combining mark/surrogate pair, stale tokens
and crossing logical lines are rejected. A line-end action supports independent
chords after the sung phrase. Invalid/outside drops leave the source untouched.

If the destination already has an adjacent chord, an explicit dialog offers
cancel, keep both, or replace only that destination token. Replacement is never
implicit. **Deshacer movimiento** restores the prior source while the tactile
editor remains mounted and no later content edit has occurred; mode switches or
leaving the editor end that local undo session. Saving still requires the normal
explicit Save action and existing parser/Zod checks.

Gesture callbacks use an imperative native controller updated after React commits,
so preview renders do not recreate or terminate a held gesture. Timers are cleared
on termination/unmount. Letter measurements are limited to the active line and
refreshed for each movement; stale asynchronous measurements are ignored.

## Alignment audit

Since 0.4.1, the viewer lays out continuous lyrics independently of chord label
width. Native text measurements locate source anchors, while colliding labels
use additional vertical lanes. See [natural lyric layout](natural-lyric-layout.md).
OCR can still choose a valid but incorrect anchor; manual correction therefore
remains available. Movement updates source offsets so corrections survive
rotation, zoom, transposition and export.

## Verification

Domain tests cover moving G from a later word to the intended earlier word,
metadata preservation, same-line constraints, internal syllables, exact source
offsets, collisions in both directions, combining marks, stale tokens and hit
testing across wrapped rows. TypeScript, all 91 tests (50 domain), and lint pass.

Android tests opened an existing fixture directly in tactile mode, held G beyond
600 ms, dragged it to the first letter of the intended word and observed the
destination preview. Release moved the token; Undo restored it. Hold-and-tap
placement also worked. Saving and reading SQLite confirmed all metadata remained
in the relocated token. Reopening the viewer showed the chord and its intended
word at the same left coordinate (249 pixels in the emulator's UI snapshot).

A collision produced the explicit three-choice dialog; choosing Keep both
preserved both annotated tokens. Those collision-only draft changes were not
saved. The user-facing editor keeps raw text optional. Real-provider OCR accuracy,
an alternative OCR/provider comparison and native iOS gesture behavior have not
been measured by these tests. Audio recognition remains unchanged and paused.

The universal Android 0.4.0 release (version code 7) compiled successfully and
passed signature verification with both ARM architectures and the same signing
certificate as 0.3.1. Artifact: `outputs/apk/cancionero-0.4.0-universal.apk`.
The Metro source map was checked against the final editor source before delivery.
