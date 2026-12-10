import { expect, it } from 'vitest';
import { createTextMetricsCache, textMetricsKey } from './text-metrics-cache';

it('reuses measurements only for the same font, scale, width and chord styling', () => {
  const context = { width: 320, fontScale: 1, fontSize: 15, lineHeight: 20.25, chord: false };
  const cache = createTextMetricsCache();
  cache.set(textMetricsKey(context, 'lugar'), { width: 33, height: 20.25 });
  expect(cache.get(textMetricsKey(context, 'lugar'))?.width).toBe(33);
  for (const variant of [{ width: 280 }, { fontScale: 1.5 }, { fontSize: 20 }, { lineHeight: 27 }, { chord: true }]) {
    expect(cache.get(textMetricsKey({ ...context, ...variant }, 'lugar'))).toBeUndefined();
  }
});
it('evicts old measurements by entry count and retained text size', () => {
  const cache = createTextMetricsCache(2, 10);
  const metric = { width: 10, height: 18 };
  cache.set('one', metric); cache.set('two', metric); cache.get('one'); cache.set('three', metric);
  expect(cache.get('two')).toBeUndefined(); expect(cache.get('one')).toEqual(metric);
  cache.set('longerkey', metric);
  expect(cache.size).toBe(1); expect(cache.get('one')).toBeUndefined();
  cache.set('this key cannot fit', metric); cache.set('bad', { width: NaN, height: 0 });
  expect(cache.size).toBe(1);
});
