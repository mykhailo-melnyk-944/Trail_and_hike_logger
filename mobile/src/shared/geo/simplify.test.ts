import { pathDistance } from './distance';
import { simplifyLine } from './simplify';

// About 1.1 m per 0.00001° of latitude.
const STEP = 0.00001;

describe('simplifyLine', () => {
  test('returns routes of up to two points unchanged', () => {
    const a = { latitude: 50, longitude: 14 };
    const b = { latitude: 50.001, longitude: 14 };

    expect(simplifyLine([], 5)).toEqual([]);
    expect(simplifyLine([a], 5)).toEqual([a]);
    expect(simplifyLine([a, b], 5)).toEqual([a, b]);
  });

  test('reduces a straight line to its two ends', () => {
    const line = Array.from({ length: 100 }, (_, i) => ({
      latitude: 50 + i * STEP * 10,
      longitude: 14,
    }));

    expect(simplifyLine(line, 5)).toEqual([line[0], line[99]]);
  });

  test('drops GPS wobble smaller than the tolerance', () => {
    const wobbly = Array.from({ length: 50 }, (_, i) => ({
      latitude: 50 + i * STEP * 10,
      // ±1 m sideways.
      longitude: 14 + (i % 2 === 0 ? 1 : -1) * STEP * 1.5,
    }));

    expect(simplifyLine(wobbly, 5)).toHaveLength(2);
  });

  test('keeps a corner larger than the tolerance', () => {
    const start = { latitude: 50, longitude: 14 };
    const corner = { latitude: 50.001, longitude: 14 };
    const end = { latitude: 50.001, longitude: 14.0015 };
    const line = [start, { latitude: 50.0005, longitude: 14 }, corner, end];

    expect(simplifyLine(line, 5)).toEqual([start, corner, end]);
  });

  test('keeps the turning point of a walk there and back', () => {
    const start = { latitude: 50, longitude: 14 };
    const turn = { latitude: 50.01, longitude: 14 };

    // On the infinite line through start and end the turn would be at distance 0.
    expect(simplifyLine([start, turn, start], 5)).toEqual([start, turn, start]);
  });

  test('keeps the original objects and their order', () => {
    const points = [
      { latitude: 50, longitude: 14, timestamp: 1 },
      { latitude: 50.001, longitude: 14.001, timestamp: 2 },
      { latitude: 50, longitude: 14.002, timestamp: 3 },
    ];

    const simplified = simplifyLine(points, 5);

    expect(simplified.map((p) => p.timestamp)).toEqual([1, 2, 3]);
    expect(simplified[1]).toBe(points[1]);
  });

  test('handles a long winding route without changing its length much', () => {
    const route = Array.from({ length: 20_000 }, (_, i) => ({
      latitude: 50 + i * STEP * 5,
      longitude: 14 + Math.sin(i / 200) * 0.005,
    }));

    const simplified = simplifyLine(route, 5);

    expect(simplified.length).toBeLessThan(route.length / 10);
    expect(pathDistance(simplified) / pathDistance(route)).toBeGreaterThan(0.99);
  });
});

describe('edge cases', () => {
  test('keeps only the ends of a route recorded standing still', () => {
    const spot = { latitude: 50, longitude: 14 };
    const points = Array.from({ length: 50 }, () => ({ ...spot }));

    const simplified = simplifyLine(points, 3);

    expect(simplified).toEqual([points[0], points[49]]);
    expect(simplified[0]).toBe(points[0]);
    expect(simplified[1]).toBe(points[49]);
  });

  test('keeps every corner with a zero tolerance', () => {
    const zigzag = [0, 1, 2, 3, 4].map((i) => ({
      latitude: 50 + (i % 2) * STEP,
      longitude: 14 + i * STEP,
    }));

    expect(simplifyLine(zigzag, 0)).toEqual(zigzag);
  });

  test('handles a loop that ends where it started', () => {
    const loop = [
      { latitude: 50, longitude: 14 },
      { latitude: 50, longitude: 14 + 100 * STEP },
      { latitude: 50 + 100 * STEP, longitude: 14 + 100 * STEP },
      { latitude: 50, longitude: 14 },
    ];

    expect(simplifyLine(loop, 3)).toEqual(loop);
  });
});
