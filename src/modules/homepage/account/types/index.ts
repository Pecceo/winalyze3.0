// File: src/modules/homepage/account/types/index.ts
// Descrizione: Tipi pubblici del modulo Account.
// Responsabilità: Definire le shape delle props e dei modelli usati dal modulo.

export type { Profile } from '../services/schemas';

export type PlanType = 'Free' | 'Pro' | 'Premium';

export type AccountMenuItem = {
  id:
    | 'profile'
    | 'change-password'
    | 'change-email'
    | 'backup-codes'
    | 'delete-account'
    | 'notifications'
    | 'theme'
    | 'support'
    | 'app-settings';
  title: string;
  subtitle?: string;
  onPress: () => void;
};
