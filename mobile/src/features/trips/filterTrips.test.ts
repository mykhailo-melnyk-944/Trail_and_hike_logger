import { makeTrip } from '../../../test-utils/fixtures';
import { filterTrips } from './filterTrips';

const hike = makeTrip({ id: 'hike', activityType: 'hike' });
const walk = makeTrip({ id: 'walk', activityType: 'walk' });
const bike = makeTrip({ id: 'bike', activityType: 'bike' });
const car = makeTrip({ id: 'car', activityType: 'car' });
const trips = [car, hike, bike, walk];

function ids(filtered: typeof trips) {
  return filtered.map((trip) => trip.id);
}

test('shows every trip without a filter', () => {
  expect(filterTrips(trips, 'all')).toBe(trips);
});

test('keeps only the chosen activity, in the original order', () => {
  expect(ids(filterTrips(trips, 'car'))).toEqual(['car']);
  expect(ids(filterTrips(trips, 'bike'))).toEqual(['bike']);
});

test('shows older trips on foot under Pěšky', () => {
  expect(ids(filterTrips(trips, 'hike'))).toEqual(['hike', 'walk']);
});
