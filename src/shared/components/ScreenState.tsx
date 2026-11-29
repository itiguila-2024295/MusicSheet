import { ActivityIndicator, Pressable, Text, View, type LayoutChangeEvent } from 'react-native';

interface ScreenStateProps {
  message: string;
  loading?: boolean;
  onRetry?: () => void;
  onLayout?: (event: LayoutChangeEvent) => void;
}

export function ScreenState({ message, loading = false, onRetry, onLayout }: ScreenStateProps) {
  return <View onLayout={onLayout} className="flex-1 items-center justify-center gap-4 bg-bg p-8">
    {loading && <ActivityIndicator accessibilityLabel="Cargando" />}
    <Text className="text-center font-figtree text-base text-mute" accessibilityLiveRegion="polite">{message}</Text>
    {onRetry && <Pressable accessibilityRole="button" onPress={onRetry} className="rounded-xl bg-acc px-5 py-3">
      <Text className="font-figtree-semibold text-onacc">Reintentar</Text>
    </Pressable>}
  </View>;
}
