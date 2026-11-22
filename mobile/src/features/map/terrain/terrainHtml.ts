import { routeBounds } from '@/shared/geo/bounds';
import type { Coordinates } from '@/shared/geo/distance';
import { simplifyLine } from '@/shared/geo/simplify';
import { colors } from '@/shared/ui/theme';

import { MAP_STYLE_URL } from '../mapStyle';
import { toLngLat, toLngLatBounds } from '../geoJson';

// Native MapLibre can only shade relief, so the 3D view is a web page with MapLibre GL JS in a
// WebView. Exact version, so a new release can't change the page without us knowing.
const MAPLIBRE_GL_URL = 'https://unpkg.com/maplibre-gl@5.24.0/dist';

// AWS Terrain Tiles: elevation in the RGB of PNG tiles ("terrarium" encoding), no API key.
// Highest zoom is 15; above it MapLibre stretches the z15 tiles.
export const TERRAIN_TILES_URL =
  'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
const TERRAIN_MAX_ZOOM = 15;
// The data sources require credit (EU-DEM for Europe, USGS SRTM worldwide).
export const TERRAIN_ATTRIBUTION = 'Terrain Tiles (AWS) · EU-DEM Copernicus · USGS';

// Hills look flatter on a phone screen than in reality, a bit of exaggeration makes them readable.
const EXAGGERATION = 1.5;
const PITCH = 60;
const SPOT_ZOOM = 15;
const PADDING = 48;
// The 3D view is seen from farther than the 2D map, so a coarser line looks the same.
const LINE_TOLERANCE_METERS = 5;

// What the page tells the app: the map is drawn, or it couldn't be (no internet, no WebGL).
export type TerrainMessage = { type: 'loaded' } | { type: 'error'; reason: string };

export type PageConfig = {
  line: [number, number][];
  bounds: [number, number, number, number] | null;
  center: [number, number];
};

export function terrainPageConfig(points: Coordinates[]): PageConfig | null {
  const bounds = routeBounds(points);
  if (!bounds) {
    return null;
  }
  const isSpot = bounds.north === bounds.south && bounds.east === bounds.west;
  return {
    line: simplifyLine(points, LINE_TOLERANCE_METERS).map(toLngLat),
    bounds: isSpot ? null : toLngLatBounds(bounds),
    center: toLngLat(points[0]),
  };
}

// JSON inside <script>: "<" is escaped so no value can close the script tag early.
function toScriptJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

// The whole page as one HTML string. Null without points: there is nothing to show.
export function terrainHtml(points: Coordinates[]): string | null {
  const config = terrainPageConfig(points);
  if (!config) {
    return null;
  }
  const settings = {
    ...config,
    styleUrl: MAP_STYLE_URL,
    terrainTiles: TERRAIN_TILES_URL,
    terrainMaxZoom: TERRAIN_MAX_ZOOM,
    attribution: TERRAIN_ATTRIBUTION,
    exaggeration: EXAGGERATION,
    pitch: PITCH,
    spotZoom: SPOT_ZOOM,
    padding: PADDING,
    lineColor: colors.primary,
    startColor: colors.primary,
    finishColor: colors.accent,
    outlineColor: colors.surface,
  };

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="${MAPLIBRE_GL_URL}/maplibre-gl.css">
<style>html, body, #map { margin: 0; height: 100%; }</style>
</head>
<body>
<div id="map"></div>
<script>
var settings = ${toScriptJson(settings)};
var reported = false;
function send(message) {
  window.ReactNativeWebView.postMessage(JSON.stringify(message));
}
// Only the first error: one missing tile after another would otherwise flood the app.
function fail(reason) {
  if (!reported) {
    reported = true;
    send({ type: 'error', reason: String(reason) });
  }
}
</script>
<script src="${MAPLIBRE_GL_URL}/maplibre-gl.js" onerror="fail('script')"></script>
<script>
(function () {
  if (typeof maplibregl === 'undefined') {
    return;
  }
  var map;
  try {
    map = new maplibregl.Map({
      container: 'map',
      style: settings.styleUrl,
      bounds: settings.bounds || undefined,
      fitBoundsOptions: { padding: settings.padding },
      center: settings.bounds ? undefined : settings.center,
      zoom: settings.bounds ? undefined : settings.spotZoom,
      pitch: settings.pitch,
      maxPitch: 85,
      attributionControl: { customAttribution: settings.attribution },
    });
  } catch (error) {
    fail(error && error.message ? error.message : 'webgl');
    return;
  }
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }));
  map.on('error', function (event) {
    fail(event.error && event.error.message ? event.error.message : 'map');
  });
  map.on('load', function () {
    var dem = {
      type: 'raster-dem',
      tiles: [settings.terrainTiles],
      encoding: 'terrarium',
      tileSize: 256,
      maxzoom: settings.terrainMaxZoom,
    };
    // Separate sources for the 3D surface and the shading, as MapLibre recommends.
    map.addSource('terrain', dem);
    map.addSource('hillshade', dem);
    map.setTerrain({ source: 'terrain', exaggeration: settings.exaggeration });
    // Shading under the labels, so names stay readable.
    var firstSymbol = map.getStyle().layers.find(function (layer) {
      return layer.type === 'symbol';
    });
    map.addLayer(
      { id: 'hillshade', type: 'hillshade', source: 'hillshade', paint: { 'hillshade-exaggeration': 0.4 } },
      firstSymbol ? firstSymbol.id : undefined
    );
    var line = settings.line;
    if (line.length > 1) {
      map.addSource('route', {
        type: 'geojson',
        data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: line } },
      });
      map.addLayer({
        id: 'route-outline',
        type: 'line',
        source: 'route',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': settings.outlineColor, 'line-width': 8 },
      });
      map.addLayer({
        id: 'route-line',
        type: 'line',
        source: 'route',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': settings.lineColor, 'line-width': 5 },
      });
    }
    var ends = [{ coordinates: line[0], color: settings.startColor }];
    if (line.length > 1) {
      ends.push({ coordinates: line[line.length - 1], color: settings.finishColor });
    }
    map.addSource('ends', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: ends.map(function (end) {
          return {
            type: 'Feature',
            properties: { color: end.color },
            geometry: { type: 'Point', coordinates: end.coordinates },
          };
        }),
      },
    });
    map.addLayer({
      id: 'ends',
      type: 'circle',
      source: 'ends',
      paint: {
        'circle-radius': 8,
        'circle-color': ['get', 'color'],
        'circle-stroke-color': settings.outlineColor,
        'circle-stroke-width': 3,
      },
    });
    send({ type: 'loaded' });
  });
})();
</script>
</body>
</html>`;
}

// Messages come as text from the page; anything else (or broken JSON) is ignored.
export function parseTerrainMessage(data: string): TerrainMessage | null {
  let message: unknown;
  try {
    message = JSON.parse(data);
  } catch {
    return null;
  }
  if (typeof message !== 'object' || message === null || !('type' in message)) {
    return null;
  }
  if (message.type === 'loaded') {
    return { type: 'loaded' };
  }
  if (message.type === 'error') {
    const reason = 'reason' in message && typeof message.reason === 'string' ? message.reason : '';
    return { type: 'error', reason };
  }
  return null;
}
