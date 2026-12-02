export type InitializationState = 'loading' | 'ready' | 'error';

export function canRevealStartup(fontsReady: boolean, state: InitializationState, animationComplete: boolean): boolean {
  return fontsReady && (state === 'error' || (state === 'ready' && animationComplete));
}
