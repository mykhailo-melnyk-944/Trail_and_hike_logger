import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { makeTrip } from '../../../../test-utils/fixtures';
import { TripListItem } from './TripListItem';

const trip = makeTrip({
  id: 'trip-1',
  name: 'Sněžka přes Luční boudu a zpátky do Pece pod Sněžkou',
  activityType: 'bike',
  startedAt: new Date(2026, 9, 28).getTime(),
  distanceMeters: 23_456,
  durationMs: 65 * 60_000,
});

// The item alone on a screen, with a detail route to open.
function renderItem() {
  return renderRouter({
    index: () => <TripListItem trip={trip} />,
    'trip/[id]': () => <Text>Detail výletu</Text>,
  });
}

test('shows the name, activity, date, distance and time of a trip', async () => {
  await renderItem();

  expect(screen.getByText(trip.name)).toBeOnTheScreen();
  expect(screen.getByLabelText('Kolo')).toBeOnTheScreen();
  expect(screen.getByText('28. 10. 2026')).toBeOnTheScreen();
  expect(screen.getByText('23,5 km')).toBeOnTheScreen();
  expect(screen.getByText('1 h 05 min')).toBeOnTheScreen();
});

test('keeps a long name on one line', async () => {
  await renderItem();

  expect(screen.getByText(trip.name).props.numberOfLines).toBe(1);
});

test('opens the trip detail on a tap', async () => {
  await renderItem();

  // expo-router's Link makes it a link for screen readers.
  await fireEvent.press(screen.getByRole('link'));

  expect(screen).toHavePathname('/trip/trip-1');
  expect(await screen.findByText('Detail výletu')).toBeOnTheScreen();
});
