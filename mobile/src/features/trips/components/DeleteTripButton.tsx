import type { Trip } from '@/shared/types';
import { Button } from '@/shared/ui/Button';

import { useDeleteTrip } from '../useDeleteTrip';

type Props = {
  trip: Trip;
};

export function DeleteTripButton({ trip }: Props) {
  const { confirmDelete, deleting } = useDeleteTrip(trip);

  return (
    <Button
      title={deleting ? 'Mažu…' : 'Smazat výlet'}
      variant="danger"
      onPress={confirmDelete}
      disabled={deleting}
    />
  );
}
