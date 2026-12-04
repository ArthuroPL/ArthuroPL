// Kody WMO → opis po polsku (Open-Meteo)
export function describe(code: number): string {
  if (code === 0) return 'Bezchmurnie';
  if (code <= 2) return 'Częściowe zachmurzenie';
  if (code === 3) return 'Zachmurzenie';
  if (code === 45 || code === 48) return 'Mgła';
  if (code >= 51 && code <= 57) return 'Mżawka';
  if (code >= 61 && code <= 67) return 'Deszcz';
  if (code >= 71 && code <= 77) return 'Śnieg';
  if (code >= 80 && code <= 82) return 'Przelotny deszcz';
  if (code === 85 || code === 86) return 'Przelotny śnieg';
  if (code >= 95) return 'Burza';
  return 'Zmienna pogoda';
}
