export function normalizeSpeech(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Banded Levenshtein; work and storage are capped by the phrase limit. */
export function boundedDistance(left: string, right: string, limit: number): number {
  if (Math.abs(left.length - right.length) > limit || left.length > 180 || right.length > 180) return limit + 1;
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let row = 1; row <= left.length; row++) {
    const current = Array<number>(right.length + 1).fill(limit + 1); current[0] = row;
    let minimum = limit + 1;
    for (let column = Math.max(1, row - limit); column <= Math.min(right.length, row + limit); column++) {
      current[column] = Math.min(previous[column]! + 1, current[column - 1]! + 1, previous[column - 1]! + (left[row - 1] === right[column - 1] ? 0 : 1));
      minimum = Math.min(minimum, current[column]!);
    }
    if (minimum > limit) return limit + 1;
    previous = current;
  }
  return previous[right.length]!;
}

export interface LyricCandidate { id: string; lyrics: string }
export interface LyricIndex { id: string; words: readonly string[] }
export function buildLyricIndex(candidates: readonly LyricCandidate[]): LyricIndex[] {
  // Avoid unbounded stage work even for unusually large imported repertoires.
  return candidates.slice(0, 200).map((item) => ({ id: item.id, words: normalizeSpeech(item.lyrics).split(' ').slice(0, 1500) }));
}

export function matchLyrics(transcript: string, index: readonly LyricIndex[]): string | null {
  const words = normalizeSpeech(transcript).split(' ').filter(Boolean).slice(-12);
  if (words.length < 5) return null;
  const phrase = words.join(' ').slice(0, 160);
  if (phrase.length < 24) return null;
  const limit = Math.floor(phrase.length * 0.16);
  const ranked = index.map((candidate) => {
    let best = limit + 1;
    for (let start = 0; start < candidate.words.length; start++) {
      for (const delta of [-1, 0, 1]) {
        const windowWords = candidate.words.slice(start, start + words.length + delta);
        if (words.filter((word) => windowWords.includes(word)).length < Math.max(2, Math.floor(words.length / 2))) continue;
        const window = windowWords.join(' ');
        best = Math.min(best, boundedDistance(phrase, window, limit));
      }
      if (best === 0) break;
    }
    return { id: candidate.id, distance: best };
  }).sort((a, b) => a.distance - b.distance);
  const best = ranked[0]; const second = ranked[1];
  if (!best || best.distance > limit || second && second.distance - best.distance < Math.max(3, Math.floor(phrase.length * 0.05))) return null;
  return best.id;
}

export interface VoiceTransition { targetId: string; deadline: number }
export function createConfirmationGate() {
  let candidate: string | null = null; let hits = 0; let previous = -Infinity;
  return {
    reset() { candidate = null; hits = 0; previous = -Infinity; },
    observe(match: string | null, timestamp: number): boolean {
      if (timestamp <= previous) return false;
      previous = timestamp;
      if (!match) { candidate = null; hits = 0; return false; }
      hits = candidate === match ? hits + 1 : 1; candidate = match;
      return hits >= 2;
    },
  };
}
export function transitionReady(transition: VoiceTransition | null, now: number, nextId: string | undefined): boolean {
  return transition !== null && transition.targetId === nextId && now >= transition.deadline;
}
