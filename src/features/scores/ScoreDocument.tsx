import { useState } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import Pdf from 'react-native-pdf';
import { scoreFile, type Score } from '@/data/repositories/score-repository';
import { ActionButton } from '@/shared/components/ActionButton';

export function ScoreDocument({ score, onClose }: { score: Score; onClose: () => void }) {
  const [zoom, setZoom] = useState(1); const [failed, setFailed] = useState(false);
  const first = score.pages[0];
  return <View className="flex-1 bg-bg">
    <View className="gap-2 p-4"><ActionButton label="Volver a partituras" secondary onPress={onClose} />
      <Text className="font-newsreader-semibold text-xl text-ink">{score.title} · {score.instrument}</Text>
      {failed && <Text className="text-ink">No se pudo leer el documento. Revisa el archivo original.</Text>}
    </View>
    {first?.mimeType === 'application/pdf' ? <Pdf source={{ uri: scoreFile(first.fileName).uri }} style={{ flex: 1 }} trustAllCerts={false} onError={() => setFailed(true)} /> : <>
      <View className="flex-row justify-center gap-3"><ActionButton label="−" disabled={zoom <= 1} onPress={() => setZoom((value) => Math.max(1, value - 0.5))} /><ActionButton label="+" disabled={zoom >= 3} onPress={() => setZoom((value) => Math.min(3, value + 0.5))} /></View>
      <ScrollView horizontal><ScrollView>{score.pages.map((page, index) => <View key={page.id}>
        <Text className="p-2 text-mute">Página {index + 1}</Text>
        <Image accessibilityLabel={`Página ${index + 1}`} source={{ uri: scoreFile(page.fileName).uri }} resizeMode="contain" style={{ width: 360 * zoom, height: 510 * zoom, backgroundColor: 'white' }} onError={() => setFailed(true)} />
      </View>)}</ScrollView></ScrollView>
    </>}
  </View>;
}
