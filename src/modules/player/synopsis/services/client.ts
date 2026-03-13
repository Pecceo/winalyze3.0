import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

type SupabaseLike = { from?: unknown } | null | undefined;

function isSupabaseClientLike(value: SupabaseLike): value is SupabaseClientType {
  return Boolean(value && typeof value === 'object' && typeof value.from === 'function');
}

export function resolveSynopsisSupabaseClient(client?: SupabaseLike): SupabaseClientType | null {
  if (isSupabaseClientLike(client)) {
    return client;
  }

  const fallback = getSupabaseClient();
  if (!isSupabaseClientLike(fallback)) {
    return null;
  }

  return fallback;
}
