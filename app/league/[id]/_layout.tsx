import { Slot, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { z } from 'zod';

import { LeagueBackground } from '@/app-lib/league/LeagueBackground';
import {
  LeagueProvider,
  type LeagueData,
  type LeagueSeasonOption,
} from '@/app-lib/league/LeagueContext';
import { LeagueHeader } from '@/app-lib/league/LeagueHeader';
import { supabase } from '@/core/supabase';
import { useAppTheme } from '@/core/theme';
import { getLeagueHeaderReadModel } from '@/modules/route-headers/services';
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
  const [leagueData, setLeagueData] = useState<LeagueData>({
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
  const [seasonLoading, setSeasonLoading] = useState(false);
  const [seasonOptions, setSeasonOptions] = useState<LeagueSeasonOption[]>([]);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const statusBarStyle = useMemo(() => {
    const candidate = normalizeHexColor(leagueData.backgroundColor);
    if (!candidate) {
      return theme.mode === 'dark' ? 'light' : 'dark';
    }
    const brightness = getBrightness(candidate);
    return brightness >= 160 ? 'dark' : 'light';
  }, [leagueData.backgroundColor, theme.mode]);

  const loadLeague = useCallback(
    async (selectedSeasonId: number | null, initialLoad: boolean) => {
      if (!leagueId || hiddenLeague || !supabase) {
        setIsLoading(false);
        return;
      }

      const leagueIdNum = Number(leagueId);
      if (!Number.isInteger(leagueIdNum) || leagueIdNum <= 0) {
        setFetchError('ID lega non valido');
        setIsLoading(false);
        return;
      }

      const requestId = ++requestIdRef.current;
      if (initialLoad) {
        setIsLoading(true);
        setSeasonLoading(false);
        setSeasonOptions([]);
      } else {
        setSeasonLoading(true);
      }
      setFetchError(null);

      try {
        const readModel = await getLeagueHeaderReadModel(
          leagueIdNum,
          undefined,
          supabase,
          selectedSeasonId,
        );
        if (requestId !== requestIdRef.current) return;

        if (!readModel) {
          setFetchError('Errore durante il caricamento della lega');
          return;
        }

        setLeagueData(readModel.leagueData);
        setSeasonOptions(readModel.seasonOptions);
      } catch {
        if (requestId === requestIdRef.current) {
          setFetchError('Errore durante il caricamento dei dati');
        }
      } finally {
        if (requestId === requestIdRef.current) {
          const finishLoading = initialLoad ? setIsLoading : setSeasonLoading;
          finishLoading(false);
        }
      }
    },
    [hiddenLeague, leagueId],
  );

  useEffect(() => {
    void loadLeague(null, true);
    return () => {
      requestIdRef.current += 1;
    };
  }, [loadLeague]);

  const selectSeason = useCallback(
    (seasonId: number) => {
      if (seasonLoading || seasonId === leagueData.season) return;
      void loadLeague(seasonId, false);
    },
    [leagueData.season, loadLeague, seasonLoading],
  );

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
        <View style={styles.root} testID="screen.league.unavailable">
          <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
          <AppEmptyState
            title="Lega non disponibile"
            subtitle="Questo campionato non è disponibile nell'app."
            testID="league.unavailable.empty"
          />
        </View>
      </LeagueBackground>
    );
  }

  return (
    <LeagueBackground>
      <View style={styles.root} testID="screen.league">
        <LeagueProvider
          value={{
            leagueId: leagueId ?? '',
            leagueData,
            loading: isLoading,
            error: fetchError,
            seasonOptions,
            seasonLoading,
            selectSeason,
          }}
        >
          <StatusBar style={statusBarStyle} />
          <LeagueHeader />
          <View style={styles.content} testID="screen.league.content">
            <Slot />
          </View>
        </LeagueProvider>
      </View>
    </LeagueBackground>
  );
}
