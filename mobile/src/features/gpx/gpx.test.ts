import { makePoint, makeTrip } from '../../../test-utils/fixtures';
import { gpxFileName, toGpx } from './gpx';

test('writes the trip as a GPX track', () => {
  const trip = makeTrip({ name: 'Sněžka & Luční bouda' });
  const points = [
    makePoint({ latitude: 50.7359, longitude: 15.7399, altitude: 1603, timestamp: 0 }),
    makePoint({ latitude: 50.73, longitude: 15.74, altitude: null, timestamp: 60_000 }),
  ];

  const gpx = toGpx(trip, points);

  expect(gpx).toContain('<name>Sněžka &amp; Luční bouda</name>');
  expect(gpx).toContain(
    '<trkpt lat="50.7359" lon="15.7399"><ele>1603</ele><time>1970-01-01T00:00:00.000Z</time></trkpt>',
  );
  expect(gpx).toContain(
    '<trkpt lat="50.73" lon="15.74"><time>1970-01-01T00:01:00.000Z</time></trkpt>',
  );
  expect(gpx.startsWith('<?xml')).toBe(true);
  expect(gpx.trim().endsWith('</gpx>')).toBe(true);
});

test.each([
  ['Sněžka', 'Sněžka.gpx'],
  ['Sněžka / Pec pod Sněžkou', 'Sněžka-Pec-pod-Sněžkou.gpx'],
  ['  ', 'vylet.gpx'],
])('file name of "%s" is %s', (name, fileName) => {
  expect(gpxFileName(makeTrip({ name }))).toBe(fileName);
});
