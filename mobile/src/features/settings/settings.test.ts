import { loadShowWeather, saveShowWeather } from './settings';

test('weather is on by default and remembers the choice', () => {
  expect(loadShowWeather()).toBe(true);

  saveShowWeather(false);
  expect(loadShowWeather()).toBe(false);

  saveShowWeather(true);
  expect(loadShowWeather()).toBe(true);
});
