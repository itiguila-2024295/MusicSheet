# Minor-key enharmonic display

The spelling preference now accepts a key mode, defaulting to major for existing callers. The established major-key mapping remains unchanged. Minor keys C, D, Eb, F, G and Bb use the flat palette; other minor pitch classes use the sharp palette. Eb minor is the preferred spelling at pitch class 3, preserving the existing F-minor/capo-2 shape label.

Transposition, capo subtraction and mode-adaptation intervals are unchanged. The resulting written shape key selects the display palette for roots, slash basses and alternative chords. The existing zero-offset branch still preserves original chord spelling. Mode adaptation only uses the updated palette in its existing single-accidental fallback.

The piano selector, stage semitone controls and formatted key labels use the same mode-aware preference. No database or song JSON migration is needed; saved ChordPro remains untouched.

Regression coverage includes the three distinct Cantemos juntos progressions in F minor transposed to G minor, Latin notation, capo shape labels, slash basses, alternative chords, exact source restoration and pitch/suffix invariance across both modes and every original/target/capo combination. The exhaustive same-mode checks also verify the previous major-key spellings exactly.
