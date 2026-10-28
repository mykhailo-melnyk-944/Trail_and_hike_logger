import { formatDate, formatDistance, formatDuration, formatTime } from './format';

describe('formatDistance', () => {
  test.each([
    [0, '0 m'],
    [849.6, '850 m'],
    [999.4, '999 m'],
    [1000, '1,0 km'],
    [5432, '5,4 km'],
    [99_940, '99,9 km'],
    [123_456, '123 km'],
  ])('%d m → %s', (meters, expected) => {
    expect(formatDistance(meters)).toBe(expected);
  });
});

describe('formatDuration', () => {
  test.each([
    [0, '0 min'],
    [59_999, '0 min'],
    [45 * 60_000, '45 min'],
    [60 * 60_000, '1 h 00 min'],
    [(2 * 60 + 5) * 60_000 + 30_000, '2 h 05 min'],
  ])('%d ms → %s', (ms, expected) => {
    expect(formatDuration(ms)).toBe(expected);
  });
});

test('formatDate uses the Czech date format', () => {
  // Built from local time, so the test passes in any time zone.
  const timestamp = new Date(2026, 9, 28, 14, 30).getTime();

  expect(formatDate(timestamp)).toBe('28. 10. 2026');
});

test.each([
  [new Date(2026, 9, 28, 14, 5), '14:05'],
  [new Date(2026, 9, 28, 7, 30), '7:30'],
  [new Date(2026, 9, 28, 0, 0), '0:00'],
])('formatTime(%s) → %s', (date, expected) => {
  expect(formatTime(date.getTime())).toBe(expected);
});
