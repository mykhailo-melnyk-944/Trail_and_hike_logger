// MapLibre draws with native code, which Jest can't run. Each component becomes a plain View with
// its props kept, so tests can check what a screen asks the map to show. Camera methods are shared
// jest.fn()s, so a test can check e.g. that the screen zoomed to the route.
import { type ReactNode, type Ref, useImperativeHandle } from 'react';
import { View } from 'react-native';

type MockProps = { children?: ReactNode; testID?: string; [key: string]: unknown };

function mockComponent(name: string) {
  function Component({ children, testID, ...props }: MockProps) {
    return (
      <View testID={testID ?? name} {...props}>
        {children}
      </View>
    );
  }
  Component.displayName = name;
  return Component;
}

export const cameraMethods = {
  jumpTo: jest.fn(),
  easeTo: jest.fn(),
  flyTo: jest.fn(),
  fitBounds: jest.fn(),
  zoomTo: jest.fn(),
  setStop: jest.fn(() => Promise.resolve()),
};

type CameraMockProps = MockProps & { ref?: Ref<typeof cameraMethods> };

export function Camera({ ref, ...props }: CameraMockProps) {
  useImperativeHandle(ref, () => cameraMethods);
  return <View testID="camera" {...props} />;
}

// The map draws nothing in Jest, so by default nothing is on the screen; a test sets what is.
export const mapMethods = {
  queryRenderedFeatures: jest.fn(() => Promise.resolve([])),
};

type MapMockProps = MockProps & { ref?: Ref<typeof mapMethods> };

export function Map({ ref, children, testID, ...props }: MapMockProps) {
  useImperativeHandle(ref, () => mapMethods);
  return (
    <View testID={testID ?? 'map'} {...props}>
      {children}
    </View>
  );
}

export const sourceMethods = {
  getClusterExpansionZoom: jest.fn(),
  getClusterLeaves: jest.fn(),
};

type SourceMockProps = MockProps & { ref?: Ref<typeof sourceMethods> };

export function GeoJSONSource({ ref, children, testID, ...props }: SourceMockProps) {
  useImperativeHandle(ref, () => sourceMethods);
  return (
    <View testID={testID ?? 'geojson-source'} {...props}>
      {children}
    </View>
  );
}

export const Layer = mockComponent('layer');
export const UserLocation = mockComponent('user-location');
export const Marker = mockComponent('marker');
