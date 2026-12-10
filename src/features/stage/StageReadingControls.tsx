import { Pressable, Text, View } from 'react-native';
import type { ReactNode } from 'react';
import { noteIndex, prefersFlats, spellNote } from '@/domain/music/key-spelling';
import { formatKey } from '@/domain/music/notation';
import type { MusicalKey } from '@/domain/music/types';
import { useAppStore } from '@/state/app-store';

function ControlButton({ label, children, onPress, disabled = false, selected }: {
  label: string; children: ReactNode; onPress: () => void; disabled?: boolean; selected?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label}
    accessibilityState={{ disabled, ...(selected === undefined ? {} : { selected }) }}
    disabled={disabled} onPress={onPress}
    className={`min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border px-2 ${selected ? 'border-acc bg-accsoft' : 'border-line bg-surf'} ${disabled ? 'opacity-40' : ''}`}>
    <Text className="font-figtree-semibold text-[13px] text-ink">{children}</Text>
  </Pressable>;
}

export function StageReadingControls() {
  const session = useAppStore((state) => state.session);
  const keys = useAppStore((state) => state.sessionKeys);
  const zoom = useAppStore((state) => state.stageZoom);
  const notation = useAppStore((state) => state.notation);
  const entry = session?.entries.find((value) => value.item.id === session.activeItemId);
  if (!entry) return null;
  const baseline = entry.item.soundingKey ?? entry.song.originalKey;
  const key = keys[entry.item.id] ?? baseline;
  const changed = key.tonic !== baseline.tonic || key.mode !== baseline.mode;
  const setKey = (value: MusicalKey) => useAppStore.getState().setLiveKey(value);
  const shift = (direction: -1 | 1) => {
    const target = noteIndex(key.tonic) + direction;
    // Preserve the saved spelling when stepping back to the baseline pitch.
    const tonic = noteIndex(baseline.tonic) === ((target % 12 + 12) % 12)
      ? baseline.tonic : spellNote(target, prefersFlats(target, key.mode));
    setKey({ ...key, tonic });
  };
  const resize = (delta: number) => {
    const state = useAppStore.getState();
    state.setReadingZoom('stage', state.stageZoom + delta);
  };
  return <View className="gap-2 border-b border-line px-[18px] pb-2">
    <View className="flex-row flex-wrap items-center justify-between gap-2">
      <View className="flex-row items-center gap-1">
        <ControlButton label="Bajar tono un semitono" onPress={() => shift(-1)}>−</ControlButton>
        <Text accessibilityLiveRegion="polite" className="min-w-[54px] text-center font-newsreader-semibold text-[21px] text-acc">{formatKey(key, notation)}</Text>
        <ControlButton label="Subir tono un semitono" onPress={() => shift(1)}>+</ControlButton>
      </View>
      <View className="flex-row items-center gap-1">
        <ControlButton label="Reducir tamaño de letra" disabled={zoom <= 0.65} onPress={() => resize(-0.1)}>A−</ControlButton>
        <ControlButton label="Restablecer tamaño de letra al 100 %" disabled={zoom === 1}
          onPress={() => useAppStore.getState().setReadingZoom('stage', 1)}>{Math.round(zoom * 100)} %</ControlButton>
        <ControlButton label="Aumentar tamaño de letra" disabled={zoom >= 2} onPress={() => resize(0.1)}>A+</ControlButton>
      </View>
    </View>
    <View className="flex-row flex-wrap items-center gap-2">
      {(['major', 'minor'] as const).map((mode) => <ControlButton key={mode}
        label={mode === 'major' ? 'Tonalidad mayor' : 'Tonalidad menor'} selected={key.mode === mode}
        onPress={() => setKey({ ...key, mode })}>{mode === 'major' ? 'Mayor' : 'Menor'}</ControlButton>)}
      {changed && <ControlButton label="Restaurar tono del setlist" onPress={() => useAppStore.getState().setLiveKey(null)}>Restaurar tono</ControlButton>}
    </View>
  </View>;
}
