const env = import.meta.env;
export const CITY = (env.VITE_CITY as string) || 'Warszawa';
export const LAT = Number(env.VITE_LAT ?? 52.23);
export const LON = Number(env.VITE_LON ?? 21.01);
