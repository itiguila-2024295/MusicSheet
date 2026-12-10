export type PitchClass = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;
export type CapoOffset = PitchClass;
export type NotationSystem = 'american' | 'latin';
export type NoteLetter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';
export type NoteName = `${NoteLetter}${'' | '#' | 'b'}`;

export interface MusicalKey {
  readonly tonic: NoteName;
  readonly mode: 'major' | 'minor';
}

export interface ChordSegment {
  readonly chord: string | null;
  readonly lyric: string;
  readonly beats?: number;
  readonly hits?: number;
  readonly annotation?: string;
  readonly alternative?: string;
}

export type SongMetadataField = 'time' | 'tempo' | 'year';
export type SongMetadata = Readonly<Partial<Record<SongMetadataField, string>>>;

export type ParsedChordLine =
  | { readonly type: 'section'; readonly sectionTitle: string; readonly segments: readonly []; readonly repeatDepth?: number; readonly repeatBoundary?: { readonly type: 'start'; readonly count: number } | { readonly type: 'end' }; readonly metadata?: { readonly field: SongMetadataField; readonly value: string } }
  | { readonly type: 'lyric'; readonly segments: readonly ChordSegment[]; readonly repeatDepth?: number };

export type ParsedLine = ParsedChordLine;

export interface ParseIssue {
  readonly line: number;
  readonly message: string;
}

export interface ParsedSong {
  readonly lines: readonly ParsedChordLine[];
  readonly issues: readonly ParseIssue[];
}

export interface TranspositionContext {
  readonly originalKey: MusicalKey;
  readonly soundingKey: MusicalKey;
  readonly capoOffset: CapoOffset;
  readonly notation: NotationSystem;
}
