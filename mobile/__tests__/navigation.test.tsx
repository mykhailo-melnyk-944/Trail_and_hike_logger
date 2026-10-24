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

test('opens the trip detail from the trips tab', async () => {
  await renderRouter('./app', { initialUrl: '/' });

  await fireEvent.press(screen.getByText('Ukázkový detail výletu'));

  expect(screen).toHavePathname('/trip/demo');
  expect(screen.getByText('Tady bude mapa a fotky výletu demo.')).toBeOnTheScreen();
});
