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
