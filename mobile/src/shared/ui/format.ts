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
