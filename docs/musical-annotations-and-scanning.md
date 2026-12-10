# Musical annotations and structured scanning

Songs remain stored as ChordPro strings. Existing unannotated songs and version-1
JSON files continue to load without a SQLite migration. The application extends
chord tokens with validated optional fields:

```text
{comment: Intro}
[A] [D] [A] [E]
{start_of_repeat: 2}
[G|beats=8]Libre yo soy [Em|beats=8]libre
[D|beats=4|hits=4|note=corte|alt=D7]
{end_of_repeat}
```

`beats` is duration in beats, not part of the chord symbol. `hits` is the total
number of strikes: four means `xxxx`, not five strikes. Counts must be 1–64;
repeat blocks require 2–64 iterations and support up to four nesting levels.
`alt` is a real alternative chord and transposes alongside the primary chord.
`note` is bounded plain text, preserved during transposition. Markup characters
and unknown fields are rejected. Stray handwritten numbers are not musical data.

The reading preference **Mostrar tiempos de los acordes** defaults to off and
is persisted independently in SQLite. Hiding duration does not remove it from
the song or JSON. Viewers, Stage Mode and sharing previews use the preference.
Strike counts and directions remain visible. Sections and repeat boundaries
remain visible in Stage Mode; repeat lines carry a visual left boundary.
PDF/PNG exports retain sections and execution annotations, and print repeat
brackets with counts instead of the reader's start/end repetition labels.
Lyrics extracted for search/listening exclude annotation metadata and headings.

Printed separator annotations such as `note=-` render beside the chord without
the middle-dot divider used for written directions. Commas are supported for
compatibility but are omitted from the manually digitized collection at the
user's request. Meter, tempo and year use the compact header presentation
described in [song metadata](song-metadata.md).

## Tactile editing

Select a line to open its musical tools. Quick headings insert before that line.
Instrumental chords append to a chord-only line; otherwise they insert a separate
line. Chord chips edit individual tokens, including silent instrumental chords.
Arrows reorder instrumental chords without changing their spacing or metadata.
Move selects an existing chord and then a destination word, preserving its
annotations and other chords. Syllable editing moves the adjacent chord rather
than leaving a second copy behind. Only the immediately adjacent chord is
replaced; earlier consecutive instrumental changes are preserved.

To repeat a passage, select its first line, mark the repeat start, select its last
line, then close the repetition. The selection survives changing selected lines.
Raw-text mode remains available to edit or remove paired directives. Invalid or
unclosed blocks prevent saving. Line removal requires confirmation.

## Scanner changes

The existing provider/model remains in use. Each photo still makes one request;
the batch limit of five and concurrency limit of two are unchanged. Capture uses
full JPEG quality before compression, and processing preserves up to 2600 pixels
on the longest side with JPEG quality 0.92. A separate single-photo gallery entry
opens the native crop editor; batch selection remains available.

The response schema requests ordered structural rows rather than a finished
ChordPro guess. Lyric chords reference an exact visible anchor and a zero-based
occurrence. Conversion validates every anchor before generating source offsets.
Standalone sequences, sections, notes and repeat boundaries are separate row
types. Durations and strikes are separate numeric fields. Explicit empty lyric
anchors represent trailing instrumental chords. Missing/ambiguous anchors keep
the recognized chord on a separate review line. Invalid symbols are retained as
plain annotations, printed markup is escaped to literal full-width characters,
and incomplete repeats become review notes rather than invented boundaries.
Malformed envelopes and oversized inputs are still rejected before editing.

The prompt asks for explicit warnings instead of silently guessing ambiguous
symbols or harmonic corrections. Warnings appear in the queue and editor; the
original image can be opened and enlarged 1–4× for comparison. Warnings are review
information, not calibrated confidence scores or proof that other symbols are
correct. Drafts still require user review and explicit saving.

No live provider calls, credential reads or image uploads are required by the
automated tests. OCR accuracy and latency must be measured on representative
real photos before claiming improvement. More input detail can increase latency
or cost; no speed improvement or perfect recognition is guaranteed. A provider
comparison and geometric OCR integration remain future measured alternatives.

Older application versions cannot interpret these annotation extensions; update
receiving devices before sharing annotated JSON. Existing plain ChordPro remains
compatible. Voice recognition itself remains unchanged and paused.

## Verification

Strict TypeScript, lint and all 77 tests passed (44 domain tests). Tests cover
metadata parsing, numeric and markup rejection, transposition of primary and
alternative chords, duration visibility, repeat boundaries, instrumental edits,
source-preserving moves, bounded export rows, scanner anchor validation and
review warnings. Preference persistence is exercised against SQLite.

Android development-client checks imported an annotated fixture, edited its
instrumental D from eight beats to eight beats plus four strikes, saved and
reopened it. Durations stayed hidden by default; enabling the Settings switch
showed 8/4-beat labels without changing the source. Stage Mode displayed Intro,
Verso, the repeat boundary, standalone chords and execution directions. Raising
G to Ab changed D/D7 to Eb/Eb7 while preserving strikes and directions.

A real Android-generated A4 PDF was rendered with Poppler and visually reviewed;
the PNG capture was also inspected at 1190 × 1684. Both retained chord spacing,
lyrics, duration labels, repeat markers, directions and the footer. Native iOS
UI/printing and real-provider OCR accuracy/latency remain unverified. No photo
was uploaded to Gemini and no voice recording was activated during these tests.

The universal Android release compiled successfully as
`outputs/apk/cancionero-0.3.0-universal.apk` (version code 5), including
armeabi-v7a and arm64-v8a. Signature verification passed with the same certificate
as 0.2.2, permitting an in-place update that preserves local songs and settings.

## 0.3.1 scanner recovery

The initial 0.3.0 converter rejected the entire draft for a single printed `[` or
`]x2`, a missing exact lyric anchor, a prefixed symbol such as `4Dxxx`, optional
empty/null metadata, or an unclosed repeat. Those conditions can occur even with
legible source photos. The generic error incorrectly suggested retaking the
photo; the actual provider payload for the reported failure was not available.

Recovery now validates the outer structure and processes individual chords
independently. Numeric duration prefixes and trailing x counts are separated
mechanically, never inferred from harmony. Unique case/spacing/NFC anchor
normalization preserves original lyric offsets and emits a warning. Repeated
ambiguous words are not guessed. Missing anchors preserve chords separately for
manual placement. Contradictory durations are omitted with a warning. Printed
delimiters and instructions remain literal text, not executable ChordPro.
Unbalanced repeat markers become review comments; unmatched boundaries are not
invented. Nesting recovery never pairs an invalid inner repeat's end to its
valid outer block. The final generated source is still parsed and validated.

Regression tests reproduce these response patterns and exercise the request
adapter with mocked provider responses. They do not claim a successful live
rescan of the user's photo or reveal credentials/provider payloads.

Validation for this correction passed strict TypeScript, lint, 85 total tests
and 44 domain tests. Both exact valid responses and recovered drafts pass the
ChordPro parser; structurally broken envelopes still fail with a format error
that does not attribute the failure to image clarity.

The 0.3.1 universal APK (version code 6) compiled successfully and passed signing
verification, retaining both ARM architectures and the signing certificate of
0.3.0. Artifact: `outputs/apk/cancionero-0.3.1-universal.apk`.
