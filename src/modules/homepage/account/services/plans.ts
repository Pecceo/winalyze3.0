// File: src/modules/homepage/account/services/plans.ts
// Descrizione: Fetch nome piano da Supabase.

import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { getSupabaseClient } from '@/core/supabase';

import { accountKeys } from './queryKeys';

const planSchema = z.object({
  id: z.string(),
  name: z.string(),
});

export type PlanName = z.infer<typeof planSchema>;

export function usePlanName(planId?: string | null) {
  return useQuery<PlanName | null>({
    queryKey: accountKeys.plan(planId ?? null),
    enabled: Boolean(planId),
    queryFn: async () => {
      if (!planId) return null;
      const supabase = getSupabaseClient();
      if (!supabase) return null;
      const { data, error } = await supabase
        .from('plans')
        .select('id,name')
        .eq('id', planId)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return planSchema.parse(data);
    },
    staleTime: 1000 * 60 * 10,
  });
}
