import { useRouter } from 'expo-router';
import { ScreenState } from '@/shared/components/ScreenState';

export default function NotFoundScreen() {
  const router = useRouter();
  return <ScreenState message="Esta página no existe." onRetry={() => router.replace('/')} />;
}
