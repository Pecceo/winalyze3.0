export type SupabaseErrorCode =
  | 'no-rows'
  | 'relation-missing'
  | 'auth'
  | 'timeout'
  | 'network'
  | 'unknown';

export type SupabaseErrorLike = {
  code?: string | null;
  message?: string | null;
  status?: number | null;
  name?: string | null;
} | null;

export const SUPABASE_NO_ROWS = 'PGRST116';
export const SUPABASE_RELATION_MISSING = 'PGRST301';
export const SUPABASE_PERMISSION_DENIED = '42501';

export function mapSupabaseError(error: unknown): {
  code: SupabaseErrorCode;
  supabaseCode?: string;
  status?: number;
  message?: string;
} {
  const err = (error as SupabaseErrorLike) ?? null;
  const code = err?.code ?? undefined;
  const status = typeof err?.status === 'number' ? err.status : undefined;
  const message = err?.message ?? undefined;
  const name = err?.name ?? undefined;
  const meta = {
    ...(typeof code === 'string' && code.length > 0 ? { supabaseCode: code } : {}),
    ...(typeof status === 'number' ? { status } : {}),
    ...(typeof message === 'string' ? { message } : {}),
  };

  if (name === 'AbortError') {
    return { code: 'timeout', ...meta };
  }

  if (code === SUPABASE_NO_ROWS) {
    return { code: 'no-rows', ...meta };
  }

  if (code === SUPABASE_RELATION_MISSING || code === '42P01') {
    return { code: 'relation-missing', ...meta };
  }

  if (code === SUPABASE_PERMISSION_DENIED || status === 401 || status === 403) {
    return { code: 'auth', ...meta };
  }

  if (status === 408 || code === 'ETIMEDOUT') {
    return { code: 'timeout', ...meta };
  }

  if (typeof message === 'string' && message.toLowerCase().includes('network')) {
    return { code: 'network', ...meta };
  }

  return { code: 'unknown', ...meta };
}
