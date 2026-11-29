import { AppModal as Modal } from '@/shared/components/AppDialog';
import { useState } from 'react';
import { Image, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/shared/components/ActionButton';

export function ScanPhotoReference({ uri, width, height }: { uri: string; width: number; height: number }) {
  const [visible, setVisible] = useState(false); const [zoom, setZoom] = useState(1);
  const screen = useWindowDimensions(); const imageWidth = Math.max(200, screen.width - 24) * zoom;
  return <View className="mb-4 gap-2"><ActionButton label="Ver foto original para comparar" secondary onPress={() => setVisible(true)} />
    <Modal visible={visible} onRequestClose={() => setVisible(false)} animationType="slide"><SafeAreaView className="flex-1 bg-bg">
      <View className="flex-row flex-wrap items-center gap-2 p-3"><ActionButton label="Cerrar foto" secondary onPress={() => setVisible(false)} /><ActionButton label="−" secondary disabled={zoom <= 1} onPress={() => setZoom((value) => Math.max(1, value - 0.5))} /><Text className="font-figtree text-ink">{Math.round(zoom * 100)} %</Text><ActionButton label="+" secondary disabled={zoom >= 4} onPress={() => setZoom((value) => Math.min(4, value + 0.5))} /></View>
      <ScrollView><ScrollView horizontal><Image accessibilityLabel="Foto original de la canción" source={{ uri }} resizeMode="contain" style={{ width: imageWidth, height: imageWidth * height / Math.max(1, width) }} /></ScrollView></ScrollView>
    </SafeAreaView></Modal>
  </View>;
}
