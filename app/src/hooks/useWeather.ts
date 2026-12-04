import { useEffect, useState } from 'react';
import { LAT, LON } from '../config';
import { describe } from '../lib/weather';

export interface Weather { temp: number; feels: number; text: string; wind: number; hours: { t: string; v: number }[] }

export function useWeather() {
  const [w, setW] = useState<Weather | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const u = `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=temperature_2m&forecast_hours=9&timezone=auto`;
        const d = await (await fetch(u)).json();
        if (!alive) return;
        const c = d.current;
        setW({
          temp: Math.round(c.temperature_2m), feels: Math.round(c.apparent_temperature), text: describe(c.weather_code), wind: Math.round(c.wind_speed_10m),
          hours: [2, 4, 6, 8].map(i => ({ t: String(d.hourly.time[i]).slice(11, 16), v: Math.round(d.hourly.temperature_2m[i]) })),
        });
        setError(false);
      } catch { if (alive) setError(true); }
    };
    load();
    const t = setInterval(load, 15 * 60 * 1000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  return { w, error };
}
