import { useEffect, useState } from 'react';

import { fetchWeather, type Weather } from './weather';

export function useWeather(latitude: number, longitude: number, enabled: boolean) {
  const [weather, setWeather] = useState<Weather | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    fetchWeather(latitude, longitude)
      .then(setWeather)
      .catch((e) => {
        console.warn('Loading weather failed', e);
        setError('Počasí se nepodařilo načíst.');
      });
  }, [latitude, longitude, enabled]);

  return { weather, error };
}
