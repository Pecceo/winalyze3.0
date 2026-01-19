// File: src/modules/team/formations/constants/texts.ts
// Descrizione: Testi e placeholder locali per il modulo Formazioni squadra.
// Responsabilità: Centralizzare fallback testuali con i18n.
// Utilizzo: import { getFallbackPlayerName } from './constants/texts';

import { tf } from '../i18n/register';

export const getFallbackPlayerName = () => tf('fallback.playerName', 'Sconosciuto');
export const getFallbackJerseyNumber = () => tf('fallback.jerseyNumber', '?');
