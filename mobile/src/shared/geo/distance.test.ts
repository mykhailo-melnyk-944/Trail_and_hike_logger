import { distanceBetween, pathDistance } from './distance';

describe('distanceBetween', () => {
  test('is zero for the same point', () => {
    const point = { latitude: 50.0875, longitude: 14.4213 };

    expect(distanceBetween(point, point)).toBe(0);
  });

  test('one degree of latitude is about 111.2 km', () => {
    const distance = distanceBetween(
      { latitude: 50, longitude: 14 },
      { latitude: 51, longitude: 14 },
    );

    expect(distance).toBeCloseTo(111_194.9, 0);
  });

  test('one degree of longitude at 60° north is about half as long', () => {
    const distance = distanceBetween(
      { latitude: 60, longitude: 14 },
      { latitude: 60, longitude: 15 },
    );

    expect(distance).toBeCloseTo(55_596.9, 0);
  });

  test('gives the same result in both directions', () => {
    const prague = { latitude: 50.0875, longitude: 14.4213 };
    const brno = { latitude: 49.1951, longitude: 16.6068 };

    expect(distanceBetween(prague, brno)).toBeCloseTo(186_032, 0);
    expect(distanceBetween(brno, prague)).toBeCloseTo(distanceBetween(prague, brno), 6);
  });

  test('handles opposite sides of the Earth without returning NaN', () => {
    const distance = distanceBetween(
      { latitude: 0, longitude: 0 },
      { latitude: 0, longitude: 180 },
    );

    expect(distance).toBeCloseTo(Math.PI * 6_371_000, 0);
  });
});

describe('pathDistance', () => {
  test('is zero for no points or a single point', () => {
    expect(pathDistance([])).toBe(0);
    expect(pathDistance([{ latitude: 50, longitude: 14 }])).toBe(0);
  });

  test('adds up the distances between consecutive points', () => {
    const a = { latitude: 50, longitude: 14 };
    const b = { latitude: 50.001, longitude: 14 };
    const c = { latitude: 50.001, longitude: 14.001 };

    expect(pathDistance([a, b, c])).toBeCloseTo(distanceBetween(a, b) + distanceBetween(b, c), 6);
  });

  test('counts a walk there and back twice', () => {
    const start = { latitude: 50, longitude: 14 };
    const turn = { latitude: 50.01, longitude: 14 };

    expect(pathDistance([start, turn, start])).toBeCloseTo(2 * distanceBetween(start, turn), 6);
  });
});

describe('edge cases', () => {
  test('takes the short way across the 180° meridian', () => {
    // 0.2° of longitude on the equator, not almost the whole way round.
    expect(
      distanceBetween({ latitude: 0, longitude: 179.9 }, { latitude: 0, longitude: -179.9 }),
    ).toBeCloseTo(22_239, -1);
  });

  test('is zero at a pole whatever the longitude', () => {
    expect(
      distanceBetween({ latitude: 90, longitude: 0 }, { latitude: 90, longitude: 120 }),
    ).toBeCloseTo(0, 6);
  });

  test('measures a few centimeters without rounding them to zero', () => {
    // 1e-7° of latitude is about 1.1 cm.
    const meters = distanceBetween(
      { latitude: 50, longitude: 14 },
      { latitude: 50.0000001, longitude: 14 },
    );
    expect(meters).toBeGreaterThan(0.01);
    expect(meters).toBeLessThan(0.012);
  });
});
