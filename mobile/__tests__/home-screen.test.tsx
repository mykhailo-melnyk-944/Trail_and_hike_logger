import { render, screen } from '@testing-library/react-native';

import HomeScreen from '../app/index';

test('home screen shows the app tagline', async () => {
  await render(<HomeScreen />);

  expect(screen.getByText('Deník výletů a túr')).toBeOnTheScreen();
});
