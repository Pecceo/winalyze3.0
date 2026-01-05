// File: src/core/supabase/index.d.ts
// Descrizione: Stub typing per getSupabaseClient per typecheck modulare.
// Responsabilità: Fornire un tipo minimale del client Supabase per evitare errori nel typecheck isolato.

export type SupabaseErrorLike = {
  code?: string | null;
  message?: string | null;
  status?: number | null;
  name?: string | null;
} | null;

export type SupabaseErrorCode =
  | 'no-rows'
  | 'relation-missing'
  | 'auth'
  | 'timeout'
  | 'network'
  | 'unknown';
export type SupabaseResponseLike<T> = { data: T | null; error: SupabaseErrorLike };
export type PostgrestSingleResponse<T> = { data: T | null; error: SupabaseErrorLike };
export type Database = { public: { Tables: Record<string, { Row: unknown }> } };

export interface SupabaseQueryBuilderLike<T = unknown> {
	select(columns?: string): SupabaseQueryBuilderLike<T>;
	eq(column: string, value: string): SupabaseQueryBuilderLike<T>;
	limit(count: number): SupabaseQueryBuilderLike<T>;
	order(column: string, opts?: { ascending?: boolean }): SupabaseQueryBuilderLike<T>;
}

export interface SupabaseClientLike {
	from<T = unknown>(table: string): SupabaseQueryBuilderLike<T> & Promise<SupabaseResponseLike<T[]>>;
}

export function initSupabaseClient(): SupabaseClientLike | null;
export function getSupabaseClient(): SupabaseClientLike | null;
export function resetSupabaseClient(): void;
export const supabase: SupabaseClientLike | null;
export type SupabaseClientType = SupabaseClientLike;

export function mapSupabaseError(error: unknown): {
  code: SupabaseErrorCode;
  supabaseCode?: string;
  status?: number;
  message?: string;
};

export const SUPABASE_NO_ROWS: string;
export const SUPABASE_RELATION_MISSING: string;
export const SUPABASE_PERMISSION_DENIED: string;
