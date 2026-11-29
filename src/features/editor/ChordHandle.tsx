import { useEffect, useLayoutEffect, useState } from 'react';
import { PanResponder, Text, View } from 'react-native';

interface Callbacks {
  onEdit: () => void; onActivate: () => void; onMove: (x: number, y: number) => void;
  onDrop: (x: number, y: number) => void; onCancel: () => void; onSelect: () => void;
}
/** Native gesture lifetime stays independent of React preview renders. */
function createController() {
  let callbacks: Callbacks | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null; let armed = false; let canceled = false;
  const clear = () => { if (timer) clearTimeout(timer); timer = null; };
  const responder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => {
      clear(); armed = false; canceled = false;
      timer = setTimeout(() => { armed = true; callbacks?.onActivate(); }, 600);
    },
    onPanResponderMove: (event, gesture) => {
      if (armed) callbacks?.onMove(event.nativeEvent.pageX, event.nativeEvent.pageY);
      else if (Math.abs(gesture.dx) + Math.abs(gesture.dy) > 12) { clear(); canceled = true; }
    },
    onPanResponderRelease: (event, gesture) => {
      clear();
      if (armed && Math.abs(gesture.dx) + Math.abs(gesture.dy) < 12) callbacks?.onSelect();
      else if (armed) callbacks?.onDrop(event.nativeEvent.pageX, event.nativeEvent.pageY);
      else if (!canceled) callbacks?.onEdit();
      armed = false;
    },
    onPanResponderTerminationRequest: () => !armed,
    onPanResponderTerminate: () => { clear(); armed = false; callbacks?.onCancel(); },
  });
  return { panHandlers: responder.panHandlers, update: (value: Callbacks) => { callbacks = value; }, dispose: () => { clear(); callbacks = null; } };
}
export function ChordHandle({ label, displayLabel, active, onEdit, onActivate, onMove, onDrop, onCancel, onSelect }: Callbacks & { label: string; displayLabel: string; active: boolean }) {
  const [controller] = useState(createController);
  useLayoutEffect(() => { controller.update({ onEdit, onActivate, onMove, onDrop, onCancel, onSelect }); });
  useEffect(() => () => controller.dispose(), [controller]);
  return <View {...controller.panHandlers} accessible accessibilityRole="button" accessibilityLabel={`Acorde ${label}. Toca para editar; mantén presionado para mover.`}
    accessibilityState={{ selected: active }} accessibilityActions={[{ name: 'activate', label: 'Editar acorde' }, { name: 'longpress', label: 'Mover acorde' }]}
    onAccessibilityAction={(event) => { if (event.nativeEvent.actionName === 'longpress') onSelect(); else if (event.nativeEvent.actionName === 'activate') onEdit(); }}
    className={`min-h-[44px] min-w-[44px] justify-center rounded-lg border px-2 ${active ? 'border-acc bg-accsoft' : 'border-line bg-surf'}`}>
    <Text className="font-figtree-semibold text-[15px] text-acc">{displayLabel}</Text>
  </View>;
}
