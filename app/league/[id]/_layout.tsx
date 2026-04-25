import { Slot, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { z } from 'zod';

import { LeagueBackground } from '@/app-lib/league/LeagueBackground';
import { LeagueProvider } from '@/app-lib/league/LeagueContext';
import { LeagueHeader } from '@/app-lib/league/LeagueHeader';
import { supabase } from '@/core/supabase';
import { useAppTheme } from '@/core/theme';
import { AppEmptyState } from '@/shared/ui/states';
import { isHiddenLeagueId } from '@/shared/utils/hiddenLeagues';

const LeagueParams = z.object({ id: z.string().min(1) });

const normalizeHexColor = (value?: string | null): string | undefined => {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const normalized = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(normalized)) return undefined;
  if (normalized.length === 4) {
    const [, r, g, b] = normalized;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return normalized;
};

const getBrightness = (hex: string): number => {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return 0;
  const r = parseInt(m[1], 16);
  const g = parseInt(m[2], 16);
  const b = parseInt(m[3], 16);
  return (r * 299 + g * 587 + b * 114) / 1000;
};

export default function LeagueDetailLayout() {
  const theme = useAppTheme();
  const raw = useLocalSearchParams();
  const parse = LeagueParams.safeParse({
    id: typeof raw.id === 'string' ? raw.id : Array.isArray(raw.id) ? raw.id[0] : '',
  });
  const leagueId = parse.success ? parse.data.id : null;
  const hiddenLeague = isHiddenLeagueId(leagueId);
  const [leagueData, setLeagueData] = useState({
    id: leagueId || '1',
    name: 'Caricamento...',
    country: 'Caricamento...',
    logo: null as string | null,
    countryFlag: null as string | null,
    subType: null as string | null,
    currentSeasonName: null as string | null,
    season: null as number | null,
    startingAt: null as string | null,
    endingAt: null as string | null,
    lastUpdated: null as string | null,
    backgroundColor: null as string | null,
    textColor: null as string | null,
  });
  const [isLoading, setIsLoading] = useState(() => Boolean(leagueId && !hiddenLeague));
  const [fetchError, setFetchError] = useState<string | null>(null);
  const statusBarStyle = useMemo(() => {
    const candidate = normalizeHexColor(leagueData.backgroundColor);
    if (!candidate) {
      return theme.mode === 'dark' ? 'light' : 'dark';
    }
    const brightness = getBrightness(candidate);
    return brightness >= 160 ? 'dark' : 'light';
  }, [leagueData.backgroundColor, theme.mode]);

  useEffect(() => {
    const fetchLeague = async () => {
      if (!leagueId || !supabase) {
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      setFetchError(null);

      const leagueIdNum = Number(leagueId);
      if (!Number.isFinite(leagueIdNum)) {
        setFetchError('ID lega non valido');
        setIsLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('leagues')
          .select(
            `
              id,
              name,
              logo,
              sub_type,
              season,
              current_season_name,
              starting_at,
              ending_at,
              last_updated,
              country:countries(id, name, flag_image)
            `,
          )
          .eq('id', leagueIdNum)
          .single();

        if (error) {
          setFetchError('Errore durante il caricamento della lega');
          return;
        }

        const country = Array.isArray(data?.country) ? data?.country?.[0] : data?.country;
        const { data: colorData } = await supabase
          .from('league_colors')
          .select('background_color,text_color')
          .eq('id', leagueIdNum)
          .maybeSingle();

        setLeagueData({
          id: String(data?.id ?? leagueId),
          name: data?.name ?? 'Lega',
          country: country?.name ?? 'N/A',
          logo: data?.logo ?? null,
          countryFlag: country?.flag_image ?? null,
          subType: data?.sub_type ?? null,
          currentSeasonName: data?.current_season_name ?? null,
          season: data?.season ?? null,
          startingAt: data?.starting_at ?? null,
          endingAt: data?.ending_at ?? null,
          lastUpdated: data?.last_updated ?? null,
          backgroundColor: colorData?.background_color ?? null,
          textColor: colorData?.text_color ?? null,
        });
      } catch {
        setFetchError('Errore durante il caricamento dei dati');
      } finally {
        setIsLoading(false);
      }
    };

    fetchLeague();
  }, [leagueId]);

  const styles = useMemo(
    () => ({
      content: { flex: 1 },
      root: { backgroundColor: theme.colors.transparent, flex: 1 },
    }),
    [theme],
  );

  if (hiddenLeague) {
    return (
      <LeagueBackground>
        <View style={styles.root}>
          <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
          <AppEmptyState
            title="Lega non disponibile"
            subtitle="Questo campionato non è disponibile nell'app."
          />
        </View>
      </LeagueBackground>
    );
  }

  return (
    <LeagueBackground>
      <View style={styles.root}>
        <LeagueProvider
          value={{
            leagueId: leagueId ?? '',
            leagueData,
            loading: isLoading,
            error: fetchError,
          }}
        >
          <StatusBar style={statusBarStyle} />
          <LeagueHeader />
          <View style={styles.content}>
            <Slot />
          </View>
        </LeagueProvider>
      </View>
    </LeagueBackground>
  );
}
