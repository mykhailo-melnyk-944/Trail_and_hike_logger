import {
  createGroup,
  loadAccount,
  loadServerUrl,
  logout,
  saveServerUrl,
  sendPosition,
  sendSync,
  signIn,
} from './api';

function answer(status: number, body: unknown = null) {
  return jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue({ ok: status === 200, status, json: async () => body } as Response);
}

beforeEach(() => {
  saveServerUrl('http://192.168.1.10:3000/');
  logout();
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('saves the server address without the trailing slash', () => {
  expect(loadServerUrl()).toBe('http://192.168.1.10:3000');
});

test('logs in and remembers the account', async () => {
  const fetch = answer(200, { token: 'abc' });

  await signIn('login', ' David@Example.com', 'heslo1234');

  expect(fetch).toHaveBeenCalledWith('http://192.168.1.10:3000/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ' David@Example.com', password: 'heslo1234' }),
  });
  expect(loadAccount()).toEqual({ email: 'david@example.com', token: 'abc' });

  logout();
  expect(loadAccount()).toBeNull();
});

test.each([
  [401, 'Špatný e-mail nebo heslo.'],
  [409, 'Účet s tímto e-mailem už existuje.'],
  [500, 'Server odpověděl chybou 500.'],
])('status %i shows a readable error', async (status, message) => {
  answer(status);

  await expect(signIn('register', 'david@example.com', 'heslo1234')).rejects.toThrow(message);
  expect(loadAccount()).toBeNull();
});

test('reports an unreachable server', async () => {
  jest.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Network request failed'));

  await expect(signIn('login', 'david@example.com', 'heslo1234')).rejects.toThrow(
    'Server není dostupný',
  );
});

test('needs a server address', async () => {
  saveServerUrl('');

  await expect(signIn('login', 'david@example.com', 'heslo1234')).rejects.toThrow('adresu serveru');
});

test('sync sends the token', async () => {
  const fetch = answer(200, { trips: [], now: 5 });

  await expect(sendSync('abc', 0, [])).resolves.toEqual({ trips: [], now: 5 });
  expect(fetch.mock.lastCall?.[1]?.headers).toEqual({
    'Content-Type': 'application/json',
    Authorization: 'Bearer abc',
  });
});

test('creates a group and sends a position', async () => {
  answer(200, { code: 'ABC234' });
  await expect(createGroup('abc')).resolves.toBe('ABC234');

  const fetch = answer(200, []);
  await expect(sendPosition('abc', 'ABC234', 50, 15)).resolves.toEqual([]);
  expect(fetch).toHaveBeenLastCalledWith(
    'http://192.168.1.10:3000/groups/ABC234/position',
    expect.objectContaining({ body: JSON.stringify({ latitude: 50, longitude: 15 }) }),
  );
});

test('an unknown group code shows a readable error', async () => {
  answer(404);

  await expect(sendPosition('abc', 'XXXXXX', 50, 15)).rejects.toThrow('neexistuje');
});
