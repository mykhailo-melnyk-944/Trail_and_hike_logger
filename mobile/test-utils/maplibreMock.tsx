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

export const Map = mockComponent('map');
export const GeoJSONSource = mockComponent('geojson-source');
export const Layer = mockComponent('layer');
export const UserLocation = mockComponent('user-location');
export const Marker = mockComponent('marker');
