import { useState } from 'react';
import { Alert } from 'react-native';

import type { TrackPoint, Trip } from '@/shared/types';
import { Button } from '@/shared/ui/Button';

import { exportGpx } from '../exportGpx';

type Props = {
  trip: Trip;
  points: TrackPoint[];
};

export function ExportGpxButton({ trip, points }: Props) {
  const [busy, setBusy] = useState(false);

  const onExport = async () => {
    setBusy(true);
    try {
      await exportGpx(trip, points);
    } catch (e) {
      console.warn('GPX export failed', e);
      Alert.alert('Export se nepodařil', 'Zkuste to prosím znovu.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      title="Exportovat GPX"
      variant="secondary"
      onPress={() => void onExport()}
      disabled={busy || points.length === 0}
    />
  );
}
