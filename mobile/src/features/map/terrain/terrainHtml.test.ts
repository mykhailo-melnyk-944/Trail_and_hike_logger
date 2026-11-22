import { MAP_STYLE_URL } from '../mapStyle';
import {
  parseTerrainMessage,
  TERRAIN_ATTRIBUTION,
  TERRAIN_TILES_URL,
  terrainHtml,
  terrainPageConfig,
} from './terrainHtml';

const route = [
  { latitude: 50.08, longitude: 14.42 },
  { latitude: 50.09, longitude: 14.44 },
  { latitude: 50.1, longitude: 14.41 },
];

describe('terrainPageConfig', () => {
  it('has nothing to show without points', () => {
    expect(terrainPageConfig([])).toBeNull();
  });

  it('fits the camera to the route, longitude first', () => {
    const config = terrainPageConfig(route);
    expect(config?.bounds).toEqual([14.41, 50.08, 14.44, 50.1]);
    expect(config?.line).toEqual([
      [14.42, 50.08],
      [14.44, 50.09],
      [14.41, 50.1],
    ]);
    expect(config?.center).toEqual([14.42, 50.08]);
  });

  it('centers on a route that is a single spot, where there are no bounds to fit', () => {
    const spot = { latitude: 49.2, longitude: 16.6 };
    const config = terrainPageConfig([spot, spot]);
    expect(config?.bounds).toBeNull();
    expect(config?.center).toEqual([16.6, 49.2]);
  });

  it('drops points that lie on the line, so a long route stays light', () => {
    const straight = Array.from({ length: 100 }, (_, i) => ({
      latitude: 50,
      longitude: 14 + i * 0.001,
    }));
    expect(terrainPageConfig(straight)?.line).toEqual([
      [14, 50],
      [14 + 99 * 0.001, 50],
    ]);
  });
});

describe('terrainHtml', () => {
  it('has no page without points', () => {
    expect(terrainHtml([])).toBeNull();
  });

  it('loads a fixed MapLibre GL JS version and uses the app map style and terrain tiles', () => {
    const html = terrainHtml(route) ?? '';
    expect(html).toMatch(/maplibre-gl@\d+\.\d+\.\d+\/dist\/maplibre-gl\.js/);
    expect(html).toContain(MAP_STYLE_URL);
    expect(html).toContain(TERRAIN_TILES_URL);
    expect(html).toContain(TERRAIN_ATTRIBUTION);
    expect(html).toContain("encoding: 'terrarium'");
  });

  it('puts the route into the page', () => {
    expect(terrainHtml(route)).toContain('[[14.42,50.08],[14.44,50.09],[14.41,50.1]]');
  });

  it('has page scripts that are valid JavaScript', () => {
    const scripts = [...(terrainHtml(route) ?? '').matchAll(/<script>([\s\S]*?)<\/script>/g)];
    expect(scripts).toHaveLength(2);
    for (const [, code] of scripts) {
      // Only compiles the code, doesn't run it.
      expect(() => new Function(code)).not.toThrow();
    }
  });

  it('reports a failed script download to the app', () => {
    expect(terrainHtml(route)).toContain(`onerror="fail('script')"`);
  });
});

describe('parseTerrainMessage', () => {
  it('reads that the map is drawn', () => {
    expect(parseTerrainMessage('{"type":"loaded"}')).toEqual({ type: 'loaded' });
  });

  it('reads an error with its reason', () => {
    expect(parseTerrainMessage('{"type":"error","reason":"script"}')).toEqual({
      type: 'error',
      reason: 'script',
    });
  });

  it('keeps an error without a reason', () => {
    expect(parseTerrainMessage('{"type":"error"}')).toEqual({ type: 'error', reason: '' });
  });

  it.each(['not json', '42', 'null', '{"type":"other"}', '{}'])('ignores %s', (data) => {
    expect(parseTerrainMessage(data)).toBeNull();
  });
});
