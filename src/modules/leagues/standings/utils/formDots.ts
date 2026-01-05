// File: src/modules/leagues/standings/utils/formDots.ts
// Descrizione: Helper per generare i puntini della "forma" recente.
// Responsabilità: Mappare stringa forma (es. WWDLL) in array con risultati.
// Utilizzo: getFormDots(form)

export type FormResult = 'W' | 'D' | 'L' | 'U';

export function getFormDots(form: string | null) {
  if (!form) return [] as Array<{ key: number; result: FormResult }>;
  return form
    .split('')
    .slice(0, 5)
    .map((result, index) => {
      const normalized: FormResult = result === 'W' || result === 'D' || result === 'L' ? result : 'U';
      return { key: index, result: normalized };
    });
}
