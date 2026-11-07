import { useEffect, useState } from 'react';

import { fetchWeather, type Weather } from './weather';

export function useWeather(latitude: number, longitude: number) {
  const [weather, setWeather] = useState<Weather | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchWeather(latitude, longitude)
      .then(setWeather)
      .catch((e) => {
        console.warn('Loading weather failed', e);
        setError('Počasí se nepodařilo načíst.');
      });
  }, [latitude, longitude]);

  return { weather, error };
}
