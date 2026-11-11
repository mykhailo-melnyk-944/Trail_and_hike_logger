import { elevationChange } from './elevation';

test('ignores noise smaller than the threshold', () => {
  const noise = [300, 304, 297, 303, 299, 305, 296, 301];

  expect(elevationChange(noise)).toEqual({ gain: 0, loss: 0 });
});

test('counts a steady climb', () => {
  const climb = Array.from({ length: 101 }, (_, i) => 300 + i);

  expect(elevationChange(climb)).toEqual({ gain: 100, loss: 0 });
});

test('counts a climb and a descent separately', () => {
  const upAndDown = [300, 315, 330, 345, 330, 312];

  expect(elevationChange(upAndDown)).toEqual({ gain: 45, loss: 33 });
});

test('a noisy climb counts only the real height difference', () => {
  // Adding up every rise would give 6 + 9 + 11 + 8 = 34 m.
  const noisyClimb = [300, 306, 302, 311, 307, 318, 314, 322];

  expect(elevationChange(noisyClimb)).toEqual({ gain: 22, loss: 0 });
});

test('does not count the last part of a climb below the threshold', () => {
  expect(elevationChange([300, 310, 315])).toEqual({ gain: 10, loss: 0 });
});

test('skips points without an altitude', () => {
  expect(elevationChange([null, 300, null, 320, null])).toEqual({ gain: 20, loss: 0 });
});

test('returns zero for no altitudes', () => {
  expect(elevationChange([])).toEqual({ gain: 0, loss: 0 });
  expect(elevationChange([null, null])).toEqual({ gain: 0, loss: 0 });
});

test('accepts a custom threshold', () => {
  expect(elevationChange([300, 304, 308], 3)).toEqual({ gain: 8, loss: 0 });
});
