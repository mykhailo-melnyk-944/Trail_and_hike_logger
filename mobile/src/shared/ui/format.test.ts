import {
  formatAltitude,
  formatBytes,
  formatClock,
  formatDate,
  formatDistance,
  formatDuration,
  formatPace,
  formatSpeed,
  formatTime,
} from './format';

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

describe('formatClock', () => {
  test.each([
    [0, '0:00:00'],
    [59_999, '0:00:59'],
    [61_000, '0:01:01'],
    [(60 * 60 + 2 * 60 + 3) * 1000, '1:02:03'],
    [10 * 60 * 60_000, '10:00:00'],
  ])('%d ms → %s', (ms, expected) => {
    expect(formatClock(ms)).toBe(expected);
  });
});

describe('formatPace', () => {
  test.each([
    [null, '–'],
    [360, '6:00 min/km'],
    [365.4, '6:05 min/km'],
    [359.7, '6:00 min/km'],
    [754, '12:34 min/km'],
  ])('%s s/km → %s', (secondsPerKm, expected) => {
    expect(formatPace(secondsPerKm)).toBe(expected);
  });
});

test.each([
  [null, '–'],
  [1603.4, '1603 m'],
  [-2.6, '-3 m'],
])('formatAltitude(%s) → %s', (meters, expected) => {
  expect(formatAltitude(meters)).toBe(expected);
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

describe('formatSpeed', () => {
  test('shows meters per second as whole km/h', () => {
    expect(formatSpeed(15)).toBe('54 km/h');
    expect(formatSpeed(13.9)).toBe('50 km/h');
  });

  test('shows a dash while there is no speed', () => {
    expect(formatSpeed(null)).toBe('–');
  });
});

describe('formatBytes', () => {
  test('shows small sizes in kB', () => {
    expect(formatBytes(850_400)).toBe('850 kB');
  });

  test('shows larger sizes in MB with one decimal', () => {
    expect(formatBytes(12_345_678)).toBe('12,3 MB');
  });
});
