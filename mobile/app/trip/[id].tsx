import { useLocalSearchParams } from 'expo-router';

import { PlaceholderScreen } from '@/shared/ui/PlaceholderScreen';

export default function TripDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return <PlaceholderScreen description={`Tady bude mapa a fotky výletu ${id}.`} />;
}
