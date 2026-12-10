import { Text, View } from 'react-native';
import { ActionButton } from '@/shared/components/ActionButton';
import { useSongImport } from '../sharing/use-song-import';
import { SongImportReview } from '../sharing/SongImportReview';
export function SongTransferControls() {
  const transfer = useSongImport();
  return <View className="mt-8 gap-3">
    <Text className="font-figtree-semibold text-[15px] text-ink">Compartir canciones</Text>
    <Text className="font-figtree text-[13px] text-mute">Exporta una selección desde Mis canciones. Aquí puedes importar solo canciones y revisar los duplicados, incluso desde una copia completa.</Text>
    <ActionButton label="Importar solo canciones" secondary disabled={transfer.busy} onPress={() => { void transfer.open(); }} />
    {transfer.rows && <SongImportReview rows={transfer.rows} onClose={transfer.close} onSaved={transfer.close} />}
  </View>;
}
