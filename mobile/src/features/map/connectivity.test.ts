import { isMapServerReachable } from './connectivity';

function respond(ok: boolean): typeof fetch {
  return jest.fn(() => Promise.resolve({ ok } as Response));
}

test('is online when the map server answers', async () => {
  const fetchImpl = respond(true);

  expect(await isMapServerReachable(fetchImpl)).toBe(true);
  expect(fetchImpl).toHaveBeenCalledWith(
    'https://tiles.openfreemap.org/styles/liberty',
    expect.objectContaining({ method: 'HEAD' }),
  );
});

test('is offline when the server answers with an error', async () => {
  expect(await isMapServerReachable(respond(false))).toBe(false);
});

test('is offline when there is no network', async () => {
  const fetchImpl: typeof fetch = jest.fn(() => Promise.reject(new TypeError('Network failed')));

  expect(await isMapServerReachable(fetchImpl)).toBe(false);
});

test('is offline when the server does not answer in time', async () => {
  // Never answers, only gives up when the request is aborted.
  const fetchImpl: typeof fetch = jest.fn(
    (_url, init) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      }),
  );

  expect(await isMapServerReachable(fetchImpl, 10)).toBe(false);
});
