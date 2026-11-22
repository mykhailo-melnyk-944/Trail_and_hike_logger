// Display formatting shared by all screens. Czech conventions: decimal comma, d. m. yyyy dates.

export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  const kilometers = meters / 1000;
  // One decimal is useful for hikes, but noise for long car or bike trips.
  const digits = kilometers < 100 ? 1 : 0;
  return `${kilometers.toFixed(digits).replace('.', ',')} km`;
}

export function formatDuration(ms: number): string {
  const totalMinutes = Math.floor(ms / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) {
    return `${minutes} min`;
  }
  return `${hours} h ${String(minutes).padStart(2, '0')} min`;
}

// Running time of a recording, "1:02:03".
export function formatClock(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

// "6:05 min/km", or a dash while there is no pace yet.
export function formatPace(secondsPerKm: number | null): string {
  if (secondsPerKm === null) {
    return '–';
  }
  // Rounded to whole seconds first, so 359.7 s gives "6:00", not "5:60".
  const totalSeconds = Math.round(secondsPerKm);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')} min/km`;
}

// "54 km/h" from meters per second, or a dash while there is no speed yet.
export function formatSpeed(metersPerSecond: number | null): string {
  return metersPerSecond === null ? '–' : `${Math.round(metersPerSecond * 3.6)} km/h`;
}

// "12,3 MB" or "850 kB" (decimal units, as phones show storage).
export function formatBytes(bytes: number): string {
  if (bytes < 1_000_000) {
    return `${Math.round(bytes / 1000)} kB`;
  }
  return `${(bytes / 1_000_000).toFixed(1).replace('.', ',')} MB`;
}

export function formatAltitude(meters: number | null): string {
  return meters === null ? '–' : `${Math.round(meters)} m`;
}

const dateFormatter = new Intl.DateTimeFormat('cs-CZ', {
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
});

export function formatDate(timestamp: number): string {
  return dateFormatter.format(new Date(timestamp));
}

// 24-hour "14:05", built by hand so it doesn't depend on the phone's locale data.
export function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${date.getHours()}:${minutes}`;
}
