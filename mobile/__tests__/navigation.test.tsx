import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

test('shows the four tabs and switches between them', async () => {
  await renderRouter('./app', { initialUrl: '/' });

  expect(screen).toHavePathname('/');
  for (const label of ['Výlety', 'Nahrávání', 'Statistiky', 'Nastavení']) {
    expect(screen.getByRole('button', { name: new RegExp(label) })).toBeOnTheScreen();
  }

  await fireEvent.press(screen.getByRole('button', { name: /Nahrávání/ }));
  expect(screen).toHavePathname('/record');
});
