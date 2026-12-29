import { useLocalSearchParams } from 'expo-router';
import { RemovePhoneScreen } from '@/features/sync/RemovePhoneScreen';

export default function RemovePhoneRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RemovePhoneScreen id={id} />;
}
