// File: src/modules/player/form/utils/date.ts
// Descrizione: Utility semplice per formattare la data in modo coerente e localizzato.
// Responsabilità: Fornire un formato dd/MM/yyyy o localizzato fallback.

export function formatMatchDate(input?: string | null): string {
  if (!input) return '';
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return '';
  // Fallback semplice: dd/MM/yyyy
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = String(d.getFullYear());
  return `${day}/${month}/${year}`;
}
