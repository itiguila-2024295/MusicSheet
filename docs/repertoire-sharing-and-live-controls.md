# Repertoire sharing and live controls

## Live session

Stage Mode shows inline key and reading-size controls below the exit header.
The minus/plus buttons move one semitone while preserving the selected mode;
A−/A+ immediately resize the visible chords and lyrics. The percentage button
resets size to 100 percent. Major/minor selection and the conditional key reset
stay inline. Adding an unplanned song opens its picker directly from the dock.
The chevron beside Exit hides or shows the complete reading-control block,
freeing that space for the song. Collapsing preserves the active tone and size
and stays in effect when moving between songs within the same stage screen.
Android verification confirmed F → F# → F and immediate 120 → 130 percent
resizing while the song stayed visible. Returning to F hid the reset action;
switching to minor and restoring retained the saved F key and capo 2. The size
reset returned to 100 percent, and the dock opened the song picker directly.
Key overrides are indexed by unique setlist item ID. Every render starts
from the saved source, original key and saved capo; selecting the saved key or
restoring it removes the visible reset action. Neither source songs nor saved
setlist settings are updated by live key changes.

The repertoire picker can insert a song immediately after the active item and
either keep the current screen or switch to the new item. Repeated songs use
distinct item IDs. Added songs begin with their original key and no capo. On
exit after insertions, the user may discard the live changes or save the order
as a new setlist. Saving a copy preserves baseline item settings and does not
persist temporary key overrides. The original setlist is never overwritten.

Reading size ranges from 65 to 200 percent. Viewer and Stage Mode sizes are
independent scalar SQLite preferences; old preference records default to 100
percent. Lyrics and chords scale together inside their existing paired cells.

Voice recognition remains unchanged and outside this enhancement's scope.

## Gemini settings

Settings contains the scanner/AI credential section, with presence status and
save/change/delete actions. Stored keys are never populated into the text input.
The scanner reads SecureStore when processing begins and links to Settings if
the credential is absent. No key is included in JSON, PDF or PNG exports.

## Song-only JSON transfer

Library multi-selection permits up to 50 songs in selection order. A single song
can also be shared from its viewer controls. The portable format is:

```ts
interface SongPackage {
  kind: 'cancionero-songs';
  version: 1;
  exportedAt: number;
  songs: SongDraft[];
}
```

Only title, artist, original key and original ChordPro are included. IDs,
favorites, opening history, setlists and preferences are excluded. JSON always
uses original harmony, even when the PDF/PNG preview uses a displayed key.
Import supports up to 500 songs and 25 MiB. It also accepts a validated version-1
complete backup through the song-only action, extracting just its songs.

Potential duplicates use normalized title/artist comparisons (case, accents,
punctuation and whitespace), followed by exact source/key comparison. Versions
and arrangements are not silently merged. Review defaults to keeping existing
songs and skipping repeated entries within the incoming file. Users may select
a particular existing song to replace or explicitly save another version.
Another version gets a visible suffix in its title.

All chosen mutations commit in one SQLite transaction. Replacements preserve
IDs, favorites, creation dates, opening history and setlist links. FTS triggers
update within that transaction. Stale replacements or multiple replacements of
the same target reject the entire operation. Existing duplicates are presented
as separate candidates; importing does not delete them automatically.

Complete-backup imports use the same song conflict review, with no writes until
confirmation. Keeping a duplicate maps its incoming ID to the first existing
match or the first imported song of that identity; imported setlist items reuse
that ID while retaining their own key, capo and position. Within-file duplicate
IDs remain invalid, while different IDs with the same title/author are reviewed.
An explicit replacement preserves the existing ID, favorite status, creation
date and all prior memberships. Another version requires explicit selection.
Skipping a new song omits its imported setlist entries and reports that count.
Song changes and imported lists commit in one transaction; stale reviews or
replacing a target twice roll back everything. Setlists still import as new
copies, as stated in the review. **Importar solo canciones** continues to import
only songs, without any setlists.

SQLite integration coverage includes keeping normalized duplicates, within-file
deduplication, explicit alternative versions, replacement with FTS and retained
favorites/memberships, stale-review rollback, duplicate replacement rejection,
and reporting skipped list entries. All 66 tests passed after these changes.
Android UI verification imported a complete backup containing two duplicate
songs with zero songs added and two retained. Its new setlist kept both entries,
including the saved F key/capo 2 on the first and inherited G/capo 0 on the second.
The stage collapse check moved the song heading upward, preserved temporary
F#/110-percent settings, and remained collapsed across next/previous navigation.

## PDF and image export

A shared pure TypeScript page layout creates A4 pages for both the HTML/PDF
renderer and native PNG preview. Export uses a clean white background and a
fixed-width font to preserve chord columns. Chords stay with their lyric rows;
long lines wrap, and each selected song starts on a fresh page. External text
is escaped before HTML printing. Export is capped at 100 pages.

The preview offers 10/12/14/16-point text. Single-song sharing can use its
original tone or the currently displayed key/capo and notation. Mode adaptation
is explicitly indicated. Export never changes source harmony in SQLite.

PDF generation uses Expo Print. Native page captures produce 1190 × 1684 PNGs,
one page at a time. Users can share the visible page or all pages in one native
multi-file chooser. Temporary captures are released after copying; shared files
remain in OS-managed app cache because receivers may read after the chooser
closes. No export automatically sends files to a recipient or uploads them.

New dependencies require rebuilding the development client. The checked-in
view-shot patch fixes upstream optional default typing under strict TypeScript;
application compiler strictness is unchanged.

## Verification

Tests cover live insertion without source mutation, item-specific key reset,
reading bounds, duplicate planning, HTML escaping, chord-column wrapping and
multi-page layout. SQLite-backed integration tests run the actual import adapter
to verify replacement identity, retained memberships/favorites, FTS maintenance,
transaction rollback and preference round-trips.

Native Android visual/export checks and mobile Metro exports supplement unit
tests. Native iOS UI/printing still needs macOS and device verification.

Final automated checks passed: strict TypeScript compilation, lint, 59 tests
across 16 files (including 38 domain tests), and the iOS Metro/Hermes export.
The Android development client also compiled successfully.

The 0.2.0 Android release APK (version code 2) compiled successfully and passed
signature verification. It includes armeabi-v7a and arm64-v8a libraries, requires
Android 7.0 or newer, and retains the signing certificate of the previous
universal APK so an in-place update preserves local data. The artifact is
`outputs/apk/cancionero-0.2.0-universal.apk`.

The inline-control update is distributed as
`outputs/apk/cancionero-0.2.1-universal.apk` (version code 3). Its universal
release build passed with both ARM architectures and the same verified signing
certificate. TypeScript, lint and all 59 tests passed again after the UI change.

The collapsible-controls and full-backup conflict-review update is distributed
as `outputs/apk/cancionero-0.2.2-universal.apk` (version code 4). The final release
build and signature verification passed, with armeabi-v7a and arm64-v8a support
and the same signing certificate as 0.2.1. Final TypeScript and lint checks passed;
the expanded test suite passed all 66 tests across 16 files.

Completed Android checks used the rebuilt x86_64 development client:

- Multi-selection exported two songs as a two-page A4 PDF. Poppler rendered both
  pages for visual inspection; chords, lyrics, headings and page numbers were
  present and aligned.
- Both PNG pages were captured at 1190 × 1684, including content below the phone's
  viewport, and Android opened one share chooser with two images.
- Song-only JSON contained exactly the four SongDraft fields per song. Import
  detected existing copies, replaced one selected song and kept the other with
  zero new copies.
- The stage applied Am temporarily at capo 2, then restored the item's saved F
  key and removed the reset button. Stage size changed to 120 percent while the
  viewer remained at 100 percent; viewer size then changed independently.
- An unplanned song opened immediately as item 2 of 3. Saving on exit created a
  new session setlist while the original detail still contained its two items.
- The scanner contained no credential form. Processing a test image without a
  key showed the configuration notice and navigated to Settings. No Gemini
  request was made and no microphone recording was activated.
