import { render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PhotoCaptionModal } from './PhotoCaptionModal';

// The window reads the system bar sizes; in Jest there are none, so the provider gets zeros.
const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, right: 0, bottom: 0, left: 0 },
};

function renderWindow(window: ReactElement) {
  return render(<SafeAreaProvider initialMetrics={METRICS}>{window}</SafeAreaProvider>);
}

// What the Android back button does with the window.
function pressBack() {
  screen.getByTestId('photo-caption-modal').props.onRequestClose();
}

test('the back button closes the window like Zrušit', async () => {
  const onCancel = jest.fn();
  await renderWindow(
    <PhotoCaptionModal
      imageUri="file:///p.jpg"
      saving={false}
      onSave={jest.fn()}
      onCancel={onCancel}
    />,
  );

  pressBack();

  expect(onCancel).toHaveBeenCalledTimes(1);
});

test('the back button does nothing while the photo is being saved', async () => {
  const onCancel = jest.fn();
  await renderWindow(
    <PhotoCaptionModal imageUri="file:///p.jpg" saving onSave={jest.fn()} onCancel={onCancel} />,
  );

  pressBack();

  expect(onCancel).not.toHaveBeenCalled();
  expect(screen.getByText('Ukládám…')).toBeOnTheScreen();
});
