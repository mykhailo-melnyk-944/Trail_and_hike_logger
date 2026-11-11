import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { RouteLine } from './RouteLine';
import { TripMap } from './TripMap';

function regionEvent(userInteraction: boolean) {
  return { nativeEvent: { userInteraction } };
}

describe('TripMap', () => {
  test('uses the OpenFreeMap style', async () => {
    await render(<TripMap />);

    expect(screen.getByTestId('trip-map').props.mapStyle).toBe(
      'https://tiles.openfreemap.org/styles/liberty',
    );
  });

  test('reports only moves made by the user', async () => {
    const onUserMove = jest.fn();
    await render(<TripMap onUserMove={onUserMove} />);
    const map = screen.getByTestId('trip-map');

    await fireEvent(map, 'onRegionWillChange', regionEvent(false));
    expect(onUserMove).not.toHaveBeenCalled();

    await fireEvent(map, 'onRegionWillChange', regionEvent(true));
    expect(onUserMove).toHaveBeenCalledTimes(1);
  });

  test('explains when the map can not be loaded and hides it after a later load', async () => {
    await render(<TripMap />);
    const map = screen.getByTestId('trip-map');

    await act(() => map.props.onDidFailLoadingMap());
    expect(screen.getByText(/Mapový podklad se nepodařilo načíst/)).toBeOnTheScreen();

    await act(() => map.props.onDidFinishLoadingMap());
    expect(screen.queryByText(/Mapový podklad se nepodařilo načíst/)).not.toBeOnTheScreen();
  });
});

describe('RouteLine', () => {
  test('draws nothing for a single point', async () => {
    await render(<RouteLine points={[{ latitude: 50, longitude: 14 }]} />);

    expect(screen.queryByTestId('geojson-source')).not.toBeOnTheScreen();
  });

  test('draws the points as a line', async () => {
    await render(
      <RouteLine
        points={[
          { latitude: 50, longitude: 14 },
          { latitude: 50.1, longitude: 14.1 },
        ]}
      />,
    );

    expect(screen.getByTestId('geojson-source').props.data.geometry.coordinates).toEqual([
      [14, 50],
      [14.1, 50.1],
    ]);
  });
});
