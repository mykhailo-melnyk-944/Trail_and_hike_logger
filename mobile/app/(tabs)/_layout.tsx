import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';

import { OfflineBadge } from '@/features/map/components/OfflineBadge';
import { useInterruptedRecording } from '@/features/tracking/useInterruptedRecording';
import { colors } from '@/shared/ui/theme';

type TabIconProps = {
  name: ComponentProps<typeof MaterialCommunityIcons>['name'];
  focused: boolean;
  size: number;
};

// The color the tab bar passes is typed as ColorValue, which the icon doesn't accept,
// so the icon picks the same theme colors itself.
function TabIcon({ name, focused, size }: TabIconProps) {
  return (
    <MaterialCommunityIcons
      name={name}
      size={size}
      color={focused ? colors.primary : colors.textMuted}
    />
  );
}

export default function TabsLayout() {
  // The tabs are what the app shows first after it starts.
  useInterruptedRecording();

  return (
    <Tabs
      screenOptions={{
        headerTintColor: colors.text,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        headerRight: () => <OfflineBadge />,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Výlety',
          tabBarIcon: ({ focused, size }) => (
            <TabIcon name="map-marker-path" focused={focused} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="record"
        options={{
          title: 'Nahrávání',
          tabBarIcon: ({ focused, size }) => (
            <TabIcon name="record-circle-outline" focused={focused} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: 'Statistiky',
          tabBarIcon: ({ focused, size }) => (
            <TabIcon name="chart-line" focused={focused} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Nastavení',
          tabBarIcon: ({ focused, size }) => (
            <TabIcon name="cog-outline" focused={focused} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
