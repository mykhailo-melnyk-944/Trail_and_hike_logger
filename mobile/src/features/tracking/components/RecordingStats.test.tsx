import { render, screen } from '@testing-library/react-native';

import { RecordingStats } from './RecordingStats';

const RUNNING = {
  elapsedMs: (1 * 3600 + 2 * 60 + 3) * 1000,
  distanceMeters: 5400,
  paceSecondsPerKm: 365,
  averageSpeedMps: 12.5,
  maxSpeedMps: 25,
  altitude: 412.4,
};

test('shows time, distance, pace and height while walking', async () => {
  await render(<RecordingStats measure="pace" {...RUNNING} />);

  expect(screen.getByText('1:02:03')).toBeOnTheScreen();
  expect(screen.getByText('5,4 km')).toBeOnTheScreen();
  expect(screen.getByText('Tempo')).toBeOnTheScreen();
  expect(screen.getByText('6:05 min/km')).toBeOnTheScreen();
  expect(screen.getByText('412 m')).toBeOnTheScreen();
  expect(screen.queryByText(/km\/h/)).toBeNull();
});

test('shows average and highest speed instead of pace and height in a car', async () => {
  await render(<RecordingStats measure="speed" {...RUNNING} />);

  expect(screen.getByText('Ø rychlost')).toBeOnTheScreen();
  expect(screen.getByText('45 km/h')).toBeOnTheScreen();
  expect(screen.getByText('Max. rychlost')).toBeOnTheScreen();
  expect(screen.getByText('90 km/h')).toBeOnTheScreen();
  expect(screen.queryByText('Tempo')).toBeNull();
  expect(screen.queryByText('Výška')).toBeNull();
});

test('shows dashes right after Start, before the GPS has reported anything', async () => {
  await render(
    <RecordingStats
      measure="pace"
      elapsedMs={0}
      distanceMeters={0}
      paceSecondsPerKm={null}
      averageSpeedMps={null}
      maxSpeedMps={null}
      altitude={null}
    />,
  );

  expect(screen.getByText('0:00:00')).toBeOnTheScreen();
  expect(screen.getByText('0 m')).toBeOnTheScreen();
  expect(screen.getAllByText('–')).toHaveLength(2);
});
