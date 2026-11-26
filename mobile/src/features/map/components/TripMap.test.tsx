import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { makePoint } from '../../../../test-utils/fixtures';
import { mapMethods } from '../../../../test-utils/maplibreMock';
import { RouteLine } from './RouteLine';
import { initialRouteView } from './TripRouteMap';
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

  test('reports the visible part once the map has loaded', async () => {
    const onViewChange = jest.fn();
    await render(<TripMap onViewChange={onViewChange} />);

    await act(() => screen.getByTestId('trip-map').props.onDidFinishLoadingMap());

    expect(onViewChange).toHaveBeenCalledWith([15.7, 50.71, 15.77, 50.75]);
  });

  test('does not report the visible part after the screen has closed', async () => {
    let resolveBounds: (bounds: number[]) => void = () => {};
    mapMethods.getBounds.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveBounds = resolve;
      }) as never,
    );
    const onViewChange = jest.fn();
    const { unmount } = await render(<TripMap onViewChange={onViewChange} />);

    await act(() => screen.getByTestId('trip-map').props.onDidFinishLoadingMap());
    await unmount();
    await act(async () => resolveBounds([15.7, 50.71, 15.77, 50.75]));

    expect(onViewChange).not.toHaveBeenCalled();
  });
});

describe('initialRouteView', () => {
  test('is undefined without a route', () => {
    expect(initialRouteView([])).toBeUndefined();
  });

  test('centers on a route that is a single spot', () => {
    const spot = makePoint({ latitude: 50, longitude: 14 });

    expect(initialRouteView([spot, { ...spot, timestamp: spot.timestamp + 1 }])).toEqual({
      center: [14, 50],
      zoom: 16,
    });
  });

  test('fits the bounds of the route with padding', () => {
    const view = initialRouteView([
      makePoint({ latitude: 50, longitude: 14 }),
      makePoint({ latitude: 50.1, longitude: 14.2 }),
    ]);

    expect(view).toEqual({
      bounds: [14, 50, 14.2, 50.1],
      padding: { top: 48, right: 48, bottom: 48, left: 48 },
    });
  });
});

describe('RouteLine', () => {
  test('simplifies a long straight route before drawing it', async () => {
    const points = Array.from({ length: 500 }, (_, i) => ({
      latitude: 50 + i * 0.0001,
      longitude: 14,
    }));

    await render(<RouteLine points={points} />);

    expect(screen.getByTestId('geojson-source').props.data.geometry.coordinates).toEqual([
      [14, 50],
      [14, points[499].latitude],
    ]);
  });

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
