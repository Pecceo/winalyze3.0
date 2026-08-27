// File: src/modules/auth/services/countries.ts
// Descrizione: Fetch della lista nazionalita per il modulo Auth.

import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { getSupabaseClient } from '@/core/supabase';

const countrySchema = z.object({
  id: z.number(),
  name: z.string(),
  code: z.string().nullable(),
  flag_image: z.string().nullable(),
});

const countriesSchema = z.array(countrySchema);

export type Country = {
  id: number;
  name: string;
  code: string | null;
  flagImage: string | null;
};

export function useCountriesQuery() {
  return useQuery<Country[]>({
    queryKey: ['auth', 'countries'],
    queryFn: async () => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        throw new Error('Supabase client is not configured');
      }
      const { data, error } = await supabase
        .from('countries')
        .select('id,name,code,flag_image')
        .order('name', { ascending: true });
      if (error) throw error;
      const parsed = countriesSchema.parse(data ?? []);
      return parsed.map((row) => ({
        id: row.id,
        name: row.name,
        code: row.code,
        flagImage: row.flag_image,
      }));
    },
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 5000),
    refetchOnReconnect: true,
    staleTime: 1000 * 60 * 60,
  });
}
