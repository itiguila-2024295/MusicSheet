import { describe, expect, it } from 'vitest';
import { moveSession, validateOrder } from '../session';
import { createPedalGate, pageDestination } from '../pedal';
import type { ActiveSession } from '../types';

function session(): ActiveSession {
  return { setlistId: 'list', name: 'Viernes', activeItemId: 'a', entries: ['a', 'b', 'c'].map((id, position) => ({
    item: { id, setlistId: 'list', songId: 'song', position, soundingKey: null, capoOffset: 0 },
    song: { id: 'song', title: 'Canción', artist: '', chordPro: '[G]Luz', originalKey: { tonic: 'G', mode: 'major' },
      isFavorite: false, createdAt: 0, updatedAt: 0, lastOpenedAt: null },
  })) };
}

describe('setlist session navigation', () => {
  it('pages with overlap and changes songs only at an edge, after layout is measured', () => {
    expect(pageDestination(0, 0, 0, 1)).toEqual({ type: 'wait' });
    expect(pageDestination(0, 500, 1800, 1)).toEqual({ type: 'scroll', offset: 425 });
    expect(pageDestination(1200, 500, 1800, 1)).toEqual({ type: 'scroll', offset: 1300 });
    expect(pageDestination(1300, 500, 1800, 1)).toEqual({ type: 'song', direction: 1 });
    expect(pageDestination(425, 500, 1800, -1)).toEqual({ type: 'scroll', offset: 0 });
    expect(pageDestination(0, 500, 1800, -1)).toEqual({ type: 'song', direction: -1 });
  });
  it('navigates duplicate songs by unique item ID and never wraps at the boundaries', () => {
    const original = session();
    expect(moveSession(original, -1)).toBe(original);
    const second = moveSession(original, 1);
    expect(second.activeItemId).toBe('b');
    const last = moveSession(second, 1);
    expect(last.activeItemId).toBe('c');
    expect(moveSession(last, 1)).toBe(last);
    expect(moveSession(second, -1).activeItemId).toBe('a');
    expect(original.activeItemId).toBe('a');
  });
  it('rejects missing, foreign and duplicate reorder IDs', () => {
    expect(() => validateOrder(['a', 'b'], ['b', 'a'])).not.toThrow();
    for (const order of [['a'], ['a', 'a'], ['a', 'c']]) expect(() => validateOrder(['a', 'b'], order)).toThrow();
  });
  it('normalizes HID and media keys, suppresses repeats and debounces duplicate events', () => {
    const gate = createPedalGate();
    expect(gate('PageDown', 0, false)).toBe('page-down');
    expect(gate('MediaNextTrack', 10, false)).toBeNull();
    expect(gate('ArrowRight', 500, true)).toBeNull();
    expect(gate('PageUp', 501, false)).toBe('page-up');
    expect(gate('Escape', 1000, false)).toBeNull();
    expect(gate(' ', 1000, false)).toBe('page-down');
  });
});
