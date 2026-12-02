import { describe, expect, it } from 'vitest';
import { canRevealStartup } from './startup-policy';

describe('startup reveal', () => {
  it('waits for both initialization and animation instead of stacking delays', () => {
    expect(canRevealStartup(true, 'loading', true)).toBe(false);
    expect(canRevealStartup(true, 'ready', false)).toBe(false);
    expect(canRevealStartup(false, 'ready', true)).toBe(false);
    expect(canRevealStartup(true, 'ready', true)).toBe(true);
  });
  it('reveals initialization errors without waiting for the animation', () => {
    expect(canRevealStartup(true, 'error', false)).toBe(true);
    expect(canRevealStartup(false, 'error', false)).toBe(false);
  });
});
