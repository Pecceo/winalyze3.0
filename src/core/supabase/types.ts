import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '@/types/supabase';

export type { PostgrestSingleResponse } from '@supabase/supabase-js';

export type {
  CompositeTypes,
  Database,
  Enums,
  Json,
  Tables,
  TablesInsert,
  TablesUpdate,
} from '@/types/supabase';

export type SupabaseClientType = SupabaseClient<Database>;
