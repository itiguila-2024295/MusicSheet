# Local sheet digitization and import provenance

This is an operator-assisted PDF-to-song workflow, separate from the app's
camera scanner. It produces portable song-only JSON and does not modify the
SQLite database, original PDFs, saved songs, API credentials or application code.

## Source handling

Keep the private source collection in the ignored `1. Cifrados/` directory and
working files, source renders, JSON deliveries and review reports in ignored
`outputs/song-import/`. Do not commit the song collection, source PDFs or APKs.
Hash sources before processing and verify the hashes afterward. Keep previous
deliveries intact and give each recovery pass a separate output directory.

Inventory each document and page before transcription. A PDF with no selectable
text may be a legible scan; render it before classifying it as empty. Read
multi-column documents in column order. Inspect complete pages, not just extracted
text. Remove publisher footers, watermarks and vertical labels such as CIFRADO
without accidentally interpreting their letters as musical chords.

## Musical decisions

- Prefer a printed key, including `Key`, `Tono`, `Tonalidad` or a standalone
  header label, after checking that it belongs to the chosen arrangement.
- When authorized, infer an absent key from the complete chord vocabulary,
  dominant/tonic resolutions, phrase endings and tonal center. The circle of
  fifths is a consistency aid; the first or most frequent chord alone is not
  sufficient. Record inferred keys separately from printed declarations.
- Preserve chromatic chords, borrowed harmony, slash basses, qualities, actual
  modulations and the source's chord spellings. Do not reharmonize the sheet to
  force every chord into the selected key. Enharmonic display is the app's job.
- Keep one of multiple parallel arrangements of the same song. Keep actual
  introductions, bridges, instrumental transitions and performance modulations.
  Separate independent songs that happen to share a PDF.
- Anchor a chord to the character/syllable under its horizontal position. Do not
  attach every chord to the first letter of a word or distribute chords evenly.
  Preserve standalone instrumental chords, including runs at a lyric line's end.
- Treat duration numbers and repeated `x` marks as annotations, not root names:
  `8G` means G held for eight beats; `Dxxxx` means four strikes of D. Ignore
  unrelated handwritten numbering. Ask about ambiguous musical shorthand.

The user confirmed that `Am7d` in Anciano de Dias means `Am7/D`; this is a
source-specific clarification, not a global replacement rule. `D/Em` in two
Cristo Vivo Esta/Cristo Vive Hoy sources remains unresolved. Do not convert it
silently to `D/E` or `Em`.

## Format and verification

Use the exact version-1 package contract in
`src/data/validation/song-package-schema.ts`, with drafts validated by
`src/data/validation/song-schema.ts`. Use separate non-importable provenance
reports for source paths/pages, key evidence, confidence, exclusions and open
questions; do not add those fields to song drafts.

Use `{time: ...}`, `{tempo: ...}` and `{year: ...}` before the musical body.
Use supported comments and bounded repeat directives for structure; never
convert a printed repetition delimiter into an invalid chord token. The
[reusable prompt](sheet-digitization-prompt.md) defines examples and limits.

Validate every song with the actual parser and package schema. Compare rendered
previews with source pages. Verify lyric retention and chord order, roots,
qualities and slash basses. Check all twelve target pitches without changing
lyrics or annotation data, and verify exact restoration from the immutable
original context. These checks establish format and transposition consistency;
they do not prove a musically inferred key or unreadable source symbol correct.

Detect exact-file duplicates and same-song arrangements against prior packages
before adding them. Do not deduplicate solely by title when the lyrics differ.
Deliver a combined package or per-folder packages, a searchable review guide,
and an explicit list of ignored documents with original paths and reasons.

## Completed local deliveries

- Initial sample: 3 songs in `outputs/song-import/sample-v3/`.
- Initial collection: 57 additional songs, refreshed for compact metadata in
  `outputs/song-import/collection/compact-metadata/`.
- Expanded collection: 224 additional songs from Cifrados 2-14 in
  `outputs/song-import/expanded-collection/delivery/`.
- Second review: 100 additional songs, including the four deferred songs from
  Cifrados 1, in `outputs/song-import/expanded-collection/second-review/delivery/`.
  The pass reviewed 134 expanded-collection documents plus those four older
  entries. Its combined package contains 100 songs after duplicate removal;
  per-folder counts are 4, 2, 3 and 91 for Cifrados 1, 11, 12 and 14.
  Seventeen documents are excluded because they are damaged, empty or contain
  unreadable/superimposed musical information. Two legible documents need the
  D/Em clarification. Reference-only documents and duplicate arrangements are
  recorded separately rather than counted as damaged.

The second review rendered 120 preview pages and validated all imported songs
against the existing parser and all twelve transposition targets. All 488 source
PDF hashes remained unchanged. These are local artifact results; the ignored
deliveries are not part of a fresh clone and must be retained separately.
