// File: app/homepage/(tabs)/account.tsx
// Descrizione: Route file-based per la tab Account (thin route).
// Responsabilità: Delegare al modulo Account.
// Utilizzo: Navigazione tab -> Account.

import React from 'react';

import { AccountRoute } from '@/modules/homepage/account';

export default function AccountTabRoute(): React.ReactElement {
  return <AccountRoute />;
}
