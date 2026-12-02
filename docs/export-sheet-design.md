# Export sheet design and centered branding

Sharing selection reuses SongRow's theme-aware checkbox, selected background,
title, artist and key layout. Selection remains ordered and capped at 50 songs;
unselected rows are disabled at the limit while selected rows can be removed.

PDF and PNG exports share page dimensions, row heights, typography sizes, colors,
header/footer labels and pagination. The printable sheet uses white paper with
a small ChartBook mark, a warm accent rule, Newsreader titles, Figtree metadata,
subtle section bands and page numbering. Chord/lyric tracks retain monospaced
alignment. PDF font files are bundled and embedded locally, without a font CDN.

The parser now identifies repeat boundaries semantically, retaining its existing
Spanish section labels for normal reading. Export-only formatting replaces those
boundaries with opening brackets and closing brackets/counts. Nested counts and
chord anchors are preserved. User comments that happen to say Repetir are not
mistaken for repeat instructions. Raw ChordPro and JSON formats are unchanged.

Pagination reserves room for brackets/counts and uses the actual height of every
rendered row. Repeat blocks that fit on a page stay together; oversized blocks
carry explicit continuation labels. A section heading moves with its block when
possible. The existing 50-song / 100-page limits remain enforced.

The supplied piano geometry occupied x=18..98 and y=20..94 in a 120-unit canvas,
so its bounds were centered at (58,57). Colored assets and runtime SVGs translate
it by (2,3), centering it at (60,60). The monochrome silhouette omits the black
keys and has different visible bounds, so it uses (2,0). Originals remain unchanged.
The regenerated adaptive foreground has pixel bounds centered at (512,512).

Validation includes wrapping/alignment, nested repetitions, count placement,
empty repeats, unchanged input data, pagination heights and continuation tests.
The generated HTML was printed locally with Chromium and all resulting PDF pages
were rasterized with Poppler and visually inspected. This verifies the export
layout independently of the application's native sharing chooser.

Android release QA verified the checked/checkable state of the shared SongRow,
the styled native sheet with a real repeated chorus, PDF generation with local
fonts, the Android print preview, single-image generation and a two-song/two-image
batch. All sharing choosers were dismissed without sending files or printing.
The visible song content was not edited. TypeScript, ESLint and all 110 tests pass.
