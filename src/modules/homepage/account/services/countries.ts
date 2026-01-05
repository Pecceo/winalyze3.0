import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { getSupabaseClient } from '@/core/supabase';

import { accountKeys } from './queryKeys';

const countrySchema = z.object({
  id: z.number(),
  name: z.string(),
  flag_image: z.string().nullable(),
});

const flagsSchema = z.array(countrySchema);

export type CountryFlag = {
  id: number;
  name: string;
  flagImage: string | null;
};

const FLAG_IDS = [251, 462, 11, 17, 20, 32] as const;

export function useCountryFlagsQuery() {
  return useQuery<CountryFlag[]>({
    queryKey: accountKeys.flags(),
    queryFn: async () => {
      const supabase = getSupabaseClient();
      if (!supabase) return [];
      const { data, error } = await supabase
        .from('countries')
        .select('id,name,flag_image')
        .in('id', [...FLAG_IDS]);
      if (error) throw error;
      const parsed = flagsSchema.parse(data ?? []);
      return parsed.map((row) => ({
        id: row.id,
        name: row.name,
        flagImage: row.flag_image,
      }));
    },
    staleTime: 1000 * 60 * 60,
  });
}
