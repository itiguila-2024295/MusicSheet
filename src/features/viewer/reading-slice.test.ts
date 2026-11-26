import { createStore } from 'zustand/vanilla';
import { expect, it } from 'vitest';
import { createReadingSlice } from './reading-slice';
it('keeps independent readable limits for viewer and stage', () => {
  const store = createStore(createReadingSlice);
  store.getState().setReadingZoom('stage', 9);
  expect(store.getState().stageZoom).toBe(2); expect(store.getState().viewerZoom).toBe(1);
  store.getState().setReadingZoom('viewer', -2);
  expect(store.getState().viewerZoom).toBe(0.65);
  store.getState().setReadingZoom('viewer', NaN);
  expect(store.getState().viewerZoom).toBe(0.65);
  store.getState().setReadingZoom('stage', 1);
  expect(store.getState().stageZoom).toBe(1);
});
