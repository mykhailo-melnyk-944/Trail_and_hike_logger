import { MAP_STYLE_URL } from './mapStyle';

export const PROBE_TIMEOUT_MS = 5000;
// Often enough to notice airplane mode soon, rare enough to cost nothing.
export const PROBE_INTERVAL_MS = 30_000;

// Whether the map server answers. That is what "online" means for this app: without it there are
// no new map tiles, while trips, photos and downloaded areas work either way. A HEAD request
// transfers no body, so a check costs a few hundred bytes.
export async function isMapServerReachable(
  fetchImpl: typeof fetch = fetch,
  timeoutMs: number = PROBE_TIMEOUT_MS,
): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(MAP_STYLE_URL, {
      method: 'HEAD',
      cache: 'no-store',
      signal: controller.signal,
    });
    return response.ok;
  } catch {
    // No network, no answer in time, or the request was refused: all mean offline here.
    return false;
  } finally {
    clearTimeout(timer);
  }
}
