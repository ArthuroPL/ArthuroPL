// Kalendarz i dom: dane przykładowe. Podmień na prawdziwych dostawców
// (np. Google Calendar, Home Assistant) zachowując te kształty danych.
export interface Light { id: string; name: string; on: boolean; v: number }
export interface Task { time: string; name: string; done: boolean }
export const INITIAL_LIGHTS: Light[] = [
  { id: 'salon', name: 'Salon', on: true, v: 60 },
  { id: 'kuchnia', name: 'Kuchnia', on: false, v: 80 },
  { id: 'sypialnia', name: 'Sypialnia', on: true, v: 25 },
  { id: 'biuro', name: 'Biuro', on: true, v: 90 },
];
export const INITIAL_TASKS: Task[] = [
  { time: '09:30', name: 'Przegląd projektu z Kasią', done: false },
  { time: '13:00', name: 'Lunch z Markiem', done: false },
  { time: '15:00', name: 'Odnowić domenę', done: true },
  { time: '17:30', name: 'Siłownia', done: false },
];
export const SCENES: { id: string; name: string; vals: number[] }[] = [
  { id: 'wieczor', name: 'Wieczór', vals: [40, 0, 20, 0] },
  { id: 'kino', name: 'Kino', vals: [8, 0, 0, 0] },
  { id: 'wyjscie', name: 'Wyjście', vals: [0, 0, 0, 0] },
];
