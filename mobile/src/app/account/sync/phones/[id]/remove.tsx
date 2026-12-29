import { useLocalSearchParams } from 'expo-router';
import { RemovePhoneScreen } from '@/features/sync/RemovePhoneScreen';

export default function RemovePhoneRoute() {
  const { id } = useLocalSearchParams<'/account/sync/phones/[id]/remove'>();
  return <RemovePhoneScreen id={id} />;
}
