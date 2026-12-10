export type PedalAction = 'next' | 'previous' | 'page-down' | 'page-up';

export type PageDestination = { readonly type: 'scroll'; readonly offset: number }
  | { readonly type: 'song'; readonly direction: -1 | 1 }
  | { readonly type: 'wait' };

export function pageDestination(offset: number, height: number, content: number, direction: -1 | 1): PageDestination {
  if (![offset, height, content].every(Number.isFinite) || height <= 0 || content <= 0) return { type: 'wait' };
  const end = Math.max(0, content - height);
  const current = Math.max(0, Math.min(end, offset));
  if (direction === 1 && current >= end - 2 || direction === -1 && current <= 2) return { type: 'song', direction };
  return { type: 'scroll', offset: Math.max(0, Math.min(end, current + direction * height * 0.85)) };
}

export function normalizePedalKey(key: string): PedalAction | null {
  if (['ArrowRight', 'MediaNextTrack'].includes(key)) return 'next';
  if (['ArrowLeft', 'MediaPreviousTrack'].includes(key)) return 'previous';
  if (['ArrowDown', 'PageDown', ' ', 'Enter'].includes(key)) return 'page-down';
  if (['ArrowUp', 'PageUp'].includes(key)) return 'page-up';
  return null;
}

/** Reject auto-repeat and duplicate media/key events for a single pedal press. */
export function createPedalGate(intervalMs = 300) {
  let last = -Infinity;
  return (key: string, timestamp: number, repeat: boolean): PedalAction | null => {
    const action = normalizePedalKey(key);
    if (!action || repeat || timestamp - last < intervalMs) return null;
    last = timestamp;
    return action;
  };
}
