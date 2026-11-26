import type { LngLat } from '@maplibre/maplibre-react-native';
import type { Feature } from 'geojson';
import { createContext, useContext } from 'react';

// What things drawn inside a map (e.g. photo clusters) can ask of the map around them.
export type MapControls = {
  // Moves the camera on behalf of the user, e.g. to open a cluster.
  easeTo: (center: LngLat, zoom: number) => void;
  // Features of a layer that are now drawn on the screen.
  renderedFeatures: (layerId: string) => Promise<Feature[]>;
  // Grows each time the map has finished drawing, so its content can check what is visible now.
  renderCount: number;
};

export const MapControlsContext = createContext<MapControls | null>(null);

export function useMapControls(): MapControls {
  const controls = useContext(MapControlsContext);
  if (!controls) {
    throw new Error('useMapControls must be used inside TripMap');
  }
  return controls;
}
