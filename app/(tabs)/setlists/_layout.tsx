import { Stack } from 'expo-router';
import { useTheme } from '@/theme/use-theme';
export default function SetlistsLayout() {
  const theme = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }} />;
}
