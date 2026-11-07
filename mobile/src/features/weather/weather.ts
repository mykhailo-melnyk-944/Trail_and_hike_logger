export type Weather = {
  temperature: number; // °C
  windSpeed: number; // km/h
  description: string;
};

type OpenMeteoResponse = {
  current: {
    temperature_2m: number;
    wind_speed_10m: number;
    weather_code: number;
  };
};

// Turns the Open-Meteo weather code into a short Czech text.
export function describeWeather(code: number): string {
  if (code === 0) {
    return 'Jasno';
  }
  if (code <= 2) {
    return 'Polojasno';
  }
  if (code === 3) {
    return 'Zataženo';
  }
  if (code <= 48) {
    return 'Mlha';
  }
  if (code <= 57) {
    return 'Mrholení';
  }
  if (code <= 67 || (code >= 80 && code <= 82)) {
    return 'Déšť';
  }
  if (code <= 86) {
    return 'Sněžení';
  }
  return 'Bouřka';
}

export async function fetchWeather(latitude: number, longitude: number): Promise<Weather> {
  const url =
    'https://api.open-meteo.com/v1/forecast' +
    `?latitude=${latitude}&longitude=${longitude}` +
    '&current=temperature_2m,wind_speed_10m,weather_code';

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Open-Meteo returned ${res.status}`);
  }

  const data: OpenMeteoResponse = await res.json();
  return {
    temperature: data.current.temperature_2m,
    windSpeed: data.current.wind_speed_10m,
    description: describeWeather(data.current.weather_code),
  };
}
