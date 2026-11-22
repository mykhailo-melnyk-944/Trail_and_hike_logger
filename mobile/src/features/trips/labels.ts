import type { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

import type { ActivityType } from '@/shared/types';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

// 'hike' is what the "Pěšky" choice before Start records, so it is named the same way.
export const activityLabels: Record<ActivityType, string> = {
  hike: 'Pěšky',
  walk: 'Procházka',
  run: 'Běh',
  bike: 'Kolo',
  car: 'Auto',
  other: 'Jiné',
};

export const activityIcons: Record<ActivityType, IconName> = {
  hike: 'walk',
  walk: 'walk',
  run: 'run',
  bike: 'bike',
  car: 'car',
  other: 'map-marker-path',
};
