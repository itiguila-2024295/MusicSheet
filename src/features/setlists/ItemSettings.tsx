import { AppModal as Modal } from '@/shared/components/AppDialog';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { SessionEntry, SetlistItem } from '@/domain/setlists/types';
import { KeySettings } from '@/shared/components/KeySettings';
import { ActionButton } from '@/shared/components/ActionButton';
import { validateCapo } from '@/domain/music/capo';

export function ItemSettings({ entry, busy, onSave, onClose }: {
  entry: SessionEntry; busy: boolean; onSave: (value: Pick<SetlistItem, 'soundingKey' | 'capoOffset'>) => void; onClose: () => void;
}) {
  const [key, setKey] = useState(entry.item.soundingKey);
  const [capo, setCapo] = useState(entry.item.capoOffset);
  return <Modal visible animationType="slide" onRequestClose={() => { if (!busy) onClose(); }}>
    <SafeAreaView className="flex-1 bg-bg"><ScrollView contentContainerStyle={{ padding: 18, gap: 16 }}>
      <Text className="font-newsreader-semibold text-[24px] text-ink">{entry.song.title}</Text>
      <Text className="font-figtree text-[13px] text-mute">Este tono y esta cejilla se guardan solo en este lugar del setlist. La canción original se conserva.</Text>
      <KeySettings value={key ?? entry.song.originalKey} onChange={(value) => { if (!busy) setKey(value); }} />
      <ActionButton label={key === null ? 'Usando tono original' : 'Usar tono original'} secondary disabled={busy} onPress={() => setKey(null)} />
      <Text className="font-figtree-semibold text-[15px] text-ink">Cejilla: {capo}</Text>
      <View className="flex-row gap-3">
        <ActionButton label="−" secondary disabled={busy || capo === 0} onPress={() => setCapo((value) => validateCapo(Math.max(0, value - 1)))} />
        <ActionButton label="+" secondary disabled={busy || capo === 11} onPress={() => setCapo((value) => validateCapo(Math.min(11, value + 1)))} />
      </View>
      <ActionButton label={busy ? 'Guardando…' : 'Guardar para este setlist'} disabled={busy} onPress={() => onSave({ soundingKey: key, capoOffset: capo })} />
      <ActionButton label="Cancelar" secondary disabled={busy} onPress={onClose} />
    </ScrollView></SafeAreaView>
  </Modal>;
}
