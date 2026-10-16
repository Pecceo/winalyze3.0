import { createContext } from 'react';

import type { AuthContextValue } from './SupabaseAuthProvider';

export const SupabaseAuthContext = createContext<AuthContextValue | null>(null);
