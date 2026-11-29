import { AppAlert as Alert } from '@/shared/components/app-dialog-store';
import { AppModal as Modal } from '@/shared/components/AppDialog';
import { useRef, useState } from 'react';
import { Pressable } from 'react-native';
import { Plus } from 'lucide-react-native';
import { randomUUID } from 'expo-crypto';
import { useAppStore } from '@/state/app-store';
import { songRepository } from '@/data/repositories/sqlite-song-repository';
import { ActionButton } from '@/shared/components/ActionButton';
import { SongPicker } from '../setlists/SongPicker';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { stageTokens } from '@/theme/stage-tokens';

export function StageOptions({ compact = false }: { compact?: boolean }) {
  const session = useAppStore((state) => state.session);
  const [visible, setVisible] = useState(false); const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const entry = session?.entries.find((value) => value.item.id === session.activeItemId);
  if (!session || !entry) return null;
  const choose = async (id: string) => {
    if (lock.current) return; lock.current = true; setBusy(true);
    try {
      const song = await songRepository.get(id);
      if (!song) throw new Error('Missing song');
      const insert = (playNow: boolean) => {
        if (useAppStore.getState().session?.setlistId !== session.setlistId) return;
        useAppStore.getState().insertLiveSong(song, randomUUID(), playNow); setVisible(false);
      };
      Alert.alert(song.title, 'La canción se añadirá solo a esta sesión.', [
        { text: 'Cancelar' }, { text: 'Añadir como siguiente', onPress: () => insert(false) }, { text: 'Cantar ahora', onPress: () => insert(true) },
      ]);
    } catch { Alert.alert('No se pudo añadir', 'Vuelve a buscar la canción e inténtalo otra vez.'); }
    finally { lock.current = false; setBusy(false); }
  };
  return <>
    {compact ? <Pressable accessibilityRole="button" accessibilityLabel="Añadir canción imprevista" onPress={() => setVisible(true)} className="h-11 w-11 items-center justify-center rounded-xl border border-line bg-surf"><Plus size={21} color={stageTokens.acc} /></Pressable> : <ActionButton label="Añadir canción imprevista" secondary onPress={() => setVisible(true)} />}
    <Modal visible={visible} animationType="slide" onRequestClose={() => setVisible(false)}>
      <ThemeProvider override={stageTokens}><SongPicker embedded busy={busy} onClose={() => setVisible(false)} onChoose={(id) => { void choose(id); }} /></ThemeProvider>
    </Modal>
  </>;
}
