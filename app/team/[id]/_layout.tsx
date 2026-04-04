import { router, Slot, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { registerTeamDetailI18n, td } from '@/app-lib/team/i18n/register';
import { TeamProvider } from '@/app-lib/team/TeamContext';
import { TeamHeader } from '@/app-lib/team/TeamHeader';
import { supabase } from '@/core/supabase';
import { useAppTheme } from '@/core/theme';
import {
  buildTeamCompetitionScope,
  type TeamCompetitionOption,
} from '@/modules/team/common/competitionScope';
import { isHiddenLeagueId } from '@/shared/utils/hiddenLeagues';

type Team = {
  id?: number | string;
  name?: string;
  logo?: string | null;
  founded?: string | number | null;
  city?: string | null;
  venue_name?: string | null;
  venue_capacity?: number | null;
  league_id?: number | null;
  leagueName?: string | null;
  leaguePosition?: number | null;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  textColor?: string | null;
  country?: { name?: string | null; flag_image?: string | null } | null;
};

type LeagueRow = {
  id: number;
  name: string;
  current_season_id?: number | null;
  current_season_name?: string | null;
  sub_type?: string | null;
};

type LeagueTeamRow = {
  league_id?: number | null;
  season_id?: number | null;
  league?: LeagueRow | LeagueRow[] | null;
};

type LeagueMeta = {
  leagueName: string | null;
  leaguePosition: number | null;
};

function normalizeLeagueJoin(league: LeagueTeamRow['league']): LeagueRow | null {
  if (!league) return null;
  if (Array.isArray(league)) return league[0] ?? null;
  return league;
}

function buildCompetitionOptions(rows: LeagueTeamRow[]): TeamCompetitionOption[] {
  const grouped = new Map<number, Array<TeamCompetitionOption & { isCurrentSeason: boolean }>>();

  for (const rawRow of rows) {
    const leagueId = Number(rawRow.league_id);
    if (!Number.isFinite(leagueId) || leagueId <= 0) continue;
    if (isHiddenLeagueId(leagueId)) continue;
    const league = normalizeLeagueJoin(rawRow.league);
    const seasonIdRaw = Number(rawRow.season_id);
    const seasonId = Number.isFinite(seasonIdRaw) && seasonIdRaw > 0 ? seasonIdRaw : undefined;
    const currentSeasonRaw = Number(league?.current_season_id);
    const currentSeasonId =
      Number.isFinite(currentSeasonRaw) && currentSeasonRaw > 0 ? currentSeasonRaw : undefined;
    const isCurrentSeason = Boolean(currentSeasonId && seasonId && seasonId === currentSeasonId);

    const option: TeamCompetitionOption & { isCurrentSeason: boolean } = {
      leagueId,
      leagueName: league?.name?.trim() || `League ${leagueId}`,
      seasonId,
      seasonName: league?.current_season_name ?? null,
      subType: league?.sub_type ?? null,
      isCurrentSeason,
    };

    const bucket = grouped.get(leagueId) ?? [];
    bucket.push(option);
    grouped.set(leagueId, bucket);
  }

  const out: TeamCompetitionOption[] = [];
  for (const [, bucket] of grouped) {
    const sorted = [...bucket].sort((a, b) => {
      if (a.isCurrentSeason !== b.isCurrentSeason) return a.isCurrentSeason ? -1 : 1;
      const aSeason = a.seasonId ?? Number.NEGATIVE_INFINITY;
      const bSeason = b.seasonId ?? Number.NEGATIVE_INFINITY;
      return bSeason - aSeason;
    });
    const winner = sorted[0];
    if (!winner) continue;
    out.push({
      leagueId: winner.leagueId,
      leagueName: winner.leagueName,
      seasonId: winner.seasonId,
      seasonName: winner.seasonName,
      subType: winner.subType,
    });
  }

  const getPriority = (subType?: string | null): number => {
    const normalized = (subType ?? '').toLowerCase();
    if (normalized === 'domestic') return 0;
    if (normalized === 'domestic_cup') return 1;
    return 2;
  };

  return out.sort((a, b) => {
    const pa = getPriority(a.subType);
    const pb = getPriority(b.subType);
    if (pa !== pb) return pa - pb;
    return a.leagueName.localeCompare(b.leagueName);
  });
}

export default function TeamDetailLayout() {
  registerTeamDetailI18n();
  const theme = useAppTheme();
  const paramsRaw = useLocalSearchParams() as unknown as { id?: string | string[] };
  const idParam: string | undefined = Array.isArray(paramsRaw.id)
    ? paramsRaw.id?.[0]
    : paramsRaw.id;
  const [teamData, setTeamData] = useState<Team | null>(null);
  const [competitionOptions, setCompetitionOptions] = useState<TeamCompetitionOption[]>([]);
  const [selectedCompetitionId, setSelectedCompetitionId] = useState<number | null>(null);
  const [leagueMeta, setLeagueMeta] = useState<LeagueMeta>({
    leagueName: null,
    leaguePosition: null,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const styles = useMemo(
    () =>
      StyleSheet.create({
        centered: { alignItems: 'center', flex: 1, justifyContent: 'center' },
        content: { flex: 1 },
        errorText: { color: theme.colors.danger },
        loadingText: { color: theme.colors.textMuted, marginTop: theme.spacing.sm },
        mutedText: { color: theme.colors.textMuted },
        primaryBtn: {
          backgroundColor: theme.colors.info,
          borderRadius: theme.radius.sm,
          marginTop: theme.spacing.lg,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.sm,
        },
        primaryBtnText: { color: theme.colors.white },
        root: { backgroundColor: theme.colors.background, flex: 1 },
      }),
    [theme],
  );

  const fetchTeamData = async () => {
    if (!supabase || !idParam) {
      setTeamData(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const numericId = Number(idParam);
      if (!Number.isFinite(numericId)) {
        setError(td('layout.invalidId', 'ID squadra non valido'));
        setTeamData(null);
        return;
      }

      const { data, error } = await supabase
        .from('teams')
        .select(
          `
            *,
            country:countries(id, name, flag_image)
          `,
        )
        .eq('id', numericId)
        .single();

      if (error) {
        setError(
          td(
            'layout.loadTeamError',
            'Si è verificato un errore durante il caricamento della squadra',
          ),
        );
        setTeamData(null);
        return;
      }

      const baseTeam = (data ?? null) as Team | null;
      if (!baseTeam) {
        setTeamData(null);
        return;
      }

      const { data: colorsRaw } = await supabase
        .from('team_colors')
        .select('primary_color, secondary_color, text_color')
        .eq('id', numericId)
        .maybeSingle();
      const colors = colorsRaw as {
        primary_color?: string | null;
        secondary_color?: string | null;
        text_color?: string | null;
      } | null;

      const { data: leagueTeamsRaw } = await supabase
        .from('league_teams')
        .select(
          `
            league_id,
            season_id,
            league:leagues!league_teams_league_id_fkey(
              id,
              name,
              sub_type,
              current_season_id,
              current_season_name
            )
          `,
        )
        .eq('team_id', numericId);

      let options = buildCompetitionOptions((leagueTeamsRaw ?? []) as LeagueTeamRow[]);

      if (!options.length) {
        const fallbackLeagueId = Number(baseTeam.league_id);
        if (
          Number.isFinite(fallbackLeagueId) &&
          fallbackLeagueId > 0 &&
          !isHiddenLeagueId(fallbackLeagueId)
        ) {
          const { data: fallbackLeague } = await supabase
            .from('leagues')
            .select('id, name, sub_type, current_season_id, current_season_name')
            .eq('id', fallbackLeagueId)
            .maybeSingle();

          if (fallbackLeague?.id && fallbackLeague?.name) {
            const seasonId = Number(fallbackLeague.current_season_id);
            options = [
              {
                leagueId: fallbackLeague.id,
                leagueName: fallbackLeague.name,
                seasonId: Number.isFinite(seasonId) && seasonId > 0 ? seasonId : undefined,
                seasonName: fallbackLeague.current_season_name ?? null,
                subType: fallbackLeague.sub_type ?? null,
              },
            ];
          }
        }
      }

      setTeamData({
        ...baseTeam,
        leagueName: null,
        leaguePosition: null,
        primaryColor: colors?.primary_color ?? null,
        secondaryColor: colors?.secondary_color ?? null,
        textColor: colors?.text_color ?? null,
      });
      setCompetitionOptions(options);
      setLeagueMeta({ leagueName: null, leaguePosition: null });
    } catch {
      setError(
        td('layout.loadDataError', 'Si è verificato un errore durante il caricamento dei dati'),
      );
      setTeamData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeamData();
  }, [idParam]);

  useEffect(() => {
    if (selectedCompetitionId === null) return;
    if (!competitionOptions.some((option) => option.leagueId === selectedCompetitionId)) {
      setSelectedCompetitionId(null);
    }
  }, [competitionOptions, selectedCompetitionId]);

  const selectedOption = useMemo(() => {
    if (selectedCompetitionId === null) return null;
    return competitionOptions.find((option) => option.leagueId === selectedCompetitionId) ?? null;
  }, [competitionOptions, selectedCompetitionId]);

  useEffect(() => {
    const loadLeagueMeta = async () => {
      if (!supabase || !teamData?.id || !selectedOption) {
        setLeagueMeta({ leagueName: null, leaguePosition: null });
        return;
      }

      const baseLeagueName = selectedOption.leagueName ?? null;
      const leagueId = selectedOption.leagueId;
      const seasonId = selectedOption.seasonId;

      const standingsQuery = supabase
        .from('standings')
        .select('team_id, points, goals_for, goals_against, team:teams ( id, name )')
        .eq('league_id', leagueId);

      const hasSeason = Number.isFinite(Number(seasonId));
      const query = hasSeason ? standingsQuery.eq('season_id', Number(seasonId)) : standingsQuery;
      const { data: standingsRows } = await query;

      if (!Array.isArray(standingsRows)) {
        setLeagueMeta({ leagueName: baseLeagueName, leaguePosition: null });
        return;
      }

      const ranked = standingsRows
        .map((row) => ({
          teamId: String(row?.team_id ?? row?.team?.id ?? ''),
          points: Number(row?.points ?? 0),
          goalDifference: Number(row?.goals_for ?? 0) - Number(row?.goals_against ?? 0),
          name: String(row?.team?.name ?? ''),
        }))
        .sort((a, b) => {
          if (a.points !== b.points) return b.points - a.points;
          if (a.goalDifference !== b.goalDifference) return b.goalDifference - a.goalDifference;
          return a.name.localeCompare(b.name);
        });

      const idx = ranked.findIndex((row) => row.teamId === String(teamData.id));
      setLeagueMeta({
        leagueName: baseLeagueName,
        leaguePosition: idx >= 0 ? idx + 1 : null,
      });
    };

    void loadLeagueMeta();
  }, [selectedOption, teamData?.id]);

  const competitionScope = useMemo(
    () =>
      buildTeamCompetitionScope({
        selectedCompetitionId,
        options: competitionOptions,
      }),
    [competitionOptions, selectedCompetitionId],
  );

  const teamDataWithCompetition = useMemo(() => {
    if (!teamData) return null;
    return {
      ...teamData,
      leagueName: leagueMeta.leagueName,
      leaguePosition: leagueMeta.leaguePosition,
    };
  }, [leagueMeta.leagueName, leagueMeta.leaguePosition, teamData]);

  if (loading) {
    return (
      <View style={[styles.root, styles.centered]}>
        <ActivityIndicator size="large" color={theme.colors.info} />
        <Text style={styles.loadingText}>{td('layout.loadingTeam', 'Caricamento squadra...')}</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.root, styles.centered]}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => fetchTeamData()}>
          <Text style={styles.primaryBtnText}>{td('layout.retry', 'Riprova')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!teamData) {
    return (
      <View style={[styles.root, styles.centered]}>
        <Text style={styles.mutedText}>
          {td('layout.noData', 'Nessun dato disponibile per questa squadra')}
        </Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => router.back()}>
          <Text style={styles.primaryBtnText}>{td('layout.goBack', 'Torna indietro')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <TeamProvider
        value={{
          teamId: String(idParam ?? ''),
          teamName: teamData.name,
          teamData: teamDataWithCompetition,
          competitionOptions,
          selectedCompetitionId,
          setSelectedCompetitionId,
          competitionScope,
        }}
      >
        <TeamHeader />
        <View style={styles.content}>
          <Slot />
        </View>
      </TeamProvider>
    </View>
  );
}
