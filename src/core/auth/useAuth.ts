// File: src/core/auth/useAuth.ts
// Descrizione: Hook pubblico per Auth (alias del provider Supabase).
// Responsabilità: Centralizzare l'accesso al contesto auth.

import { useSupabaseAuth } from './SupabaseAuthProvider';

export const useAuth = useSupabaseAuth;
