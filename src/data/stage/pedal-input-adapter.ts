import { requireOptionalNativeModule, type EventEmitter } from 'expo';
import { createPedalGate } from '@/domain/setlists/pedal';
import type { PedalAction } from '@/domain/setlists/pedal';

interface PedalEvent { key: string; repeat: boolean }
type PedalEvents = { onPedal: (event: PedalEvent) => void };
interface PedalModule extends EventEmitter<PedalEvents> { start(): Promise<void>; stop(): Promise<void> }
const pedalModule = requireOptionalNativeModule<PedalModule>('StagePedal');
export const nativePedalAvailable = pedalModule !== null;
let operations: Promise<void> = Promise.resolve();

export function subscribeToPedal(onAction: (action: PedalAction) => void, onFailure: () => void): () => void {
  if (!pedalModule) return () => undefined;
  const gate = createPedalGate();
  const subscription = pedalModule.addListener('onPedal', (event) => {
    if (typeof event.key !== 'string' || typeof event.repeat !== 'boolean') return;
    const action = gate(event.key, performance.now(), event.repeat);
    if (action) onAction(action);
  });
  let active = true;
  operations = operations.then(() => pedalModule.start()).catch(() => { if (active) onFailure(); });
  return () => {
    active = false;
    subscription.remove();
    operations = operations.then(() => pedalModule.stop()).catch(() => undefined);
  };
}
