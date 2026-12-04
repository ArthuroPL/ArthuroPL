export type Status = 'idle' | 'listening' | 'thinking' | 'speaking' | 'error';
export const STATES: [Status, string, string][] = [
  ['idle', 'Bezczynny', 'GOTOWY'],
  ['listening', 'Słucha', 'SŁUCHAM'],
  ['thinking', 'Myśli', 'ANALIZUJĘ'],
  ['speaking', 'Mówi', 'MÓWIĘ'],
  ['error', 'Alarm', 'BŁĄD'],
];
export interface Turn { q: string; a: string }
