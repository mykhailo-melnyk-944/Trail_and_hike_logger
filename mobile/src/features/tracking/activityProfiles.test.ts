import {
  ACTIVITY_PROFILES,
  activityGroup,
  activityProfile,
  RECORDED_ACTIVITIES,
} from './activityProfiles';

test('offers walking, cycling and driving', () => {
  expect(RECORDED_ACTIVITIES.map((type) => ACTIVITY_PROFILES[type].label)).toEqual([
    'Pěšky',
    'Kolo',
    'Auto',
  ]);
});

test('lets faster activities move faster before a fix counts as a GPS jump', () => {
  const { hike, bike, car } = ACTIVITY_PROFILES;

  expect(hike.maxSpeedMps).toBeLessThan(bike.maxSpeedMps);
  expect(bike.maxSpeedMps).toBeLessThan(car.maxSpeedMps);
  // 180 km/h, the limit used before activities could be chosen.
  expect(car.maxSpeedMps).toBeCloseTo(50);
});

test('records a car more often in time but less often in space', () => {
  const { hike, car } = ACTIVITY_PROFILES;

  expect(car.timeIntervalMs).toBeLessThan(hike.timeIntervalMs);
  expect(car.distanceIntervalMeters).toBeGreaterThan(hike.distanceIntervalMeters);
});

test('measures a bike and a car in km/h and walking in min/km', () => {
  expect(ACTIVITY_PROFILES.car.measure).toBe('speed');
  expect(ACTIVITY_PROFILES.bike.measure).toBe('speed');
  expect(ACTIVITY_PROFILES.hike.measure).toBe('pace');
});

test('groups older activity types with walking', () => {
  expect(activityGroup('walk')).toBe('hike');
  expect(activityGroup('other')).toBe('hike');
  expect(activityGroup('bike')).toBe('bike');
  expect(activityGroup('car')).toBe('car');
});

test('uses the profile of the activity', () => {
  expect(activityProfile('bike')).toBe(ACTIVITY_PROFILES.bike);
  expect(activityProfile('car')).toBe(ACTIVITY_PROFILES.car);
});

test('treats older activity types without a profile as a hike', () => {
  expect(activityProfile('walk')).toBe(ACTIVITY_PROFILES.hike);
  expect(activityProfile('run')).toBe(ACTIVITY_PROFILES.hike);
  expect(activityProfile('other')).toBe(ACTIVITY_PROFILES.hike);
});
