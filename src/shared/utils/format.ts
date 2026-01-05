// File: src/shared/utils/format.ts
// Descrizione: Utilità di formattazione condivise (nomi, data, ecc.).
// Responsabilità: Esporre funzioni pure riusabili cross-modulo senza dipendere da app/.
// Utilizzo: import { formatPlayerName } from '@/src/shared/utils/format'

export function formatPlayerName(fullName: string | null | undefined): string {
  if (!fullName) return '';
  const nameParts = fullName.split(' ').filter(Boolean);
  if (nameParts.length <= 1) return fullName;
  const [firstName = '', ...rest] = nameParts;
  return `${firstName.charAt(0)}. ${rest.join(' ')}`;
}

export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function formatTime(dateString: string | null | undefined): string {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
}
