export interface Theme { id: string; name: string; a: string; b: string }
export const THEMES: Theme[] = [
  { id: 'cyan', name: 'Cyjan', a: '#62e3ff', b: '#2f6bff' },
  { id: 'amber', name: 'Bursztyn', a: '#ffc46b', b: '#ff5a2e' },
  { id: 'ice', name: 'Lód', a: '#eef2ff', b: '#7c88ff' },
  { id: 'neon', name: 'Neon', a: '#3ff0ff', b: '#ff3fb4' },
  { id: 'jade', name: 'Jadeit', a: '#7dffb8', b: '#1f9fa3' },
];
export const ERROR_THEME = { a: '#ff4d5e', b: '#ff9a3c' };
export const mix = (c: string, p: number) => `color-mix(in oklch, ${c} ${p}%, transparent)`;
