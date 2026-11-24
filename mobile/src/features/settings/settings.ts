import Storage from 'expo-sqlite/kv-store';

const SHOW_WEATHER = 'showWeather';

// Weather is on until the user turns it off.
export function loadShowWeather(): boolean {
  return Storage.getItemSync(SHOW_WEATHER) !== 'false';
}

export function saveShowWeather(value: boolean): void {
  Storage.setItemSync(SHOW_WEATHER, String(value));
}
