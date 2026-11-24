import type { TrackPoint, Trip } from '@/shared/types';

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function pointToGpx(point: TrackPoint): string {
  const ele = point.altitude === null ? '' : `<ele>${point.altitude}</ele>`;
  const time = `<time>${new Date(point.timestamp).toISOString()}</time>`;
  return `      <trkpt lat="${point.latitude}" lon="${point.longitude}">${ele}${time}</trkpt>`;
}

// GPX 1.1, opens in Mapy.cz, Strava, Garmin and others.
export function toGpx(trip: Trip, points: TrackPoint[]): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="Stopa" xmlns="http://www.topografix.com/GPX/1/1">',
    '  <trk>',
    `    <name>${escapeXml(trip.name)}</name>`,
    '    <trkseg>',
    ...points.map(pointToGpx),
    '    </trkseg>',
    '  </trk>',
    '</gpx>',
    '',
  ].join('\n');
}

// "Sněžka / Pec" -> "Sněžka-Pec.gpx"
export function gpxFileName(trip: Trip): string {
  const name = trip.name
    .trim()
    .replace(/[\\/:*?"<>|\s]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${name || 'vylet'}.gpx`;
}
