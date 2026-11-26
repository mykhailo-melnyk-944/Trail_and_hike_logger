import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from './Button';

test('a screen reader hears the longer label when one is given', async () => {
  await render(<Button title="Stop" onPress={jest.fn()} accessibilityLabel="Zastavit nahrávání" />);

  expect(screen.getByRole('button', { name: 'Zastavit nahrávání' })).toBeOnTheScreen();
  expect(screen.getByText('Stop')).toBeOnTheScreen();
});

test('a disabled button ignores taps and says so', async () => {
  const onPress = jest.fn();
  await render(<Button title="Uložit" onPress={onPress} disabled />);

  await fireEvent.press(screen.getByRole('button', { name: 'Uložit' }));

  expect(onPress).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
});

test('a large button keeps its title on one line', async () => {
  await render(<Button title="Pokračovat" size="large" onPress={jest.fn()} />);

  expect(screen.getByText('Pokračovat').props.numberOfLines).toBe(1);
});
