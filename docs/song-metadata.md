# Compact song metadata

ChordPro supports `{time: 4/4}`, `{tempo: 155}` and `{year: 1989}` as header data. These values remain inside the saved ChordPro string, so portable backup schemas and song identities do not change.

The viewer, stage and shared PDF/image export render header data below the author/key information using the same muted typography. The tactile editor displays Spanish labels for these directives. Legacy numeric `Tiempo:` and `Año:` comments are recognized without rewriting existing songs.

Only data before the first sung line and outside repeat blocks moves to the header. Musical directions, conflicting values and later tempo changes remain in the sheet. Missing values are never inferred. Parsing, transposition and presentation do not mutate saved lyrics or chords.

The refreshed import package contains the same 57 songs and preserves musical content. Import it using the existing conflict review and choose replacement for matching songs. The original package remains available unchanged.

This presentation ships in 0.4.13 (Android version code 20). `time` accepts a
numerator from 1 to 32 and a denominator of 2, 4, 8, 16 or 32; `year` requires four
digits. `tempo` preserves bounded text such as numeric ranges and a printed speed
description. Invalid metadata produces parser issues and remains visible rather
than silently disappearing. Header values must precede instrumental sequences
when generating import packages, even though presentation can recognize eligible
metadata before the first sung line.

The subsequent collection imports use these same directives. Their source
inventories, key decisions and exclusions are documented separately in
[sheet digitization](sheet-digitization.md); no portable schema change is needed.
