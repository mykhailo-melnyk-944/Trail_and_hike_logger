import { renderRouter, screen } from 'expo-router/testing-library';

test('shows Offline in the header when the map server does not answer', async () => {
  jest.mocked(fetch).mockRejectedValue(new TypeError('Network request failed'));

  await renderRouter('./app', { initialUrl: '/' });

  // Each tab has its own header.
  expect((await screen.findAllByText('Offline')).length).toBeGreaterThan(0);
});

test('shows nothing while the map server answers', async () => {
  jest.mocked(fetch).mockResolvedValue({ ok: true } as Response);

  await renderRouter('./app', { initialUrl: '/' });

  await screen.findByText('Zatím žádné výlety');
  expect(screen.queryByText('Offline')).toBeNull();
});
