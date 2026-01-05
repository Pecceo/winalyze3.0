// File: src/modules/homepage/account/utils/toast.ts
// Descrizione: Utility semplice per feedback utente (fallback a Alert).
// Responsabilità: Esporre una funzione minimale per mostrare messaggi non bloccanti.
// Utilizzo: `showToast('Messaggio')` nelle modali/azioni del modulo Account.

import { Alert } from 'react-native';

// Implementazione minimal: Alert come fallback universale.
// Nota: se servirà un vero toast non bloccante, si potrà sostituire con una lib o un banner interno.
export function showToast(message: string) {
  if (!message) return;
  Alert.alert('', message);
}
