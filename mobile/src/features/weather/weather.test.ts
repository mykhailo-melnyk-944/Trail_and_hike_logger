import { describeWeather, fetchWeather } from './weather';

describe('describeWeather', () => {
  it.each([
    [0, 'Jasno'],
    [2, 'Polojasno'],
    [3, 'Zataženo'],
    [45, 'Mlha'],
    [53, 'Mrholení'],
    [63, 'Déšť'],
    [81, 'Déšť'],
    [73, 'Sněžení'],
    [95, 'Bouřka'],
  ])('code %i is %s', (code, text) => {
    expect(describeWeather(code)).toBe(text);
  });
});

describe('fetchWeather', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns the current weather', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        current: { temperature_2m: 12.4, wind_speed_10m: 8, weather_code: 3 },
      }),
    } as Response);

    await expect(fetchWeather(50.2, 15.8)).resolves.toEqual({
      temperature: 12.4,
      windSpeed: 8,
      description: 'Zataženo',
    });
  });

  it('throws when the request fails', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: false, status: 500 } as Response);

    await expect(fetchWeather(50.2, 15.8)).rejects.toThrow('500');
  });
});
