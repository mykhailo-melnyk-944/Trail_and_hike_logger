import { Marker } from '@maplibre/maplibre-react-native';
import { StyleSheet, Text, View } from 'react-native';

import type { Member } from '@/features/sync/api';
import { colors, radius, spacing, typography } from '@/shared/ui/theme';

import { memberName } from '../group';

type Props = {
  members: Member[];
};

// Other members of the group trip on the map, a dot with a name.
export function FriendMarkers({ members }: Props) {
  return (
    <>
      {members.map((member) => (
        <Marker
          key={member.email}
          id={`friend-${member.email}`}
          lngLat={[member.longitude, member.latitude]}
          accessibilityLabel={memberName(member.email)}
        >
          <View style={styles.marker}>
            <View style={styles.dot} />
            <Text style={styles.name}>{memberName(member.email)}</Text>
          </View>
        </Marker>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  marker: {
    alignItems: 'center',
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.surface,
    backgroundColor: colors.accent,
  },
  name: {
    ...typography.caption,
    color: colors.text,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
  },
});
