import { router, Slot, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import { getTeamRankReferenceOption } from '@/app-lib/team/competitionRank';
import { registerTeamDetailI18n, td } from '@/app-lib/team/i18n/register';
import { TeamProvider } from '@/app-lib/team/TeamContext';
import { TeamHeader } from '@/app-lib/team/TeamHeader';
import { supabase } from '@/core/supabase';
import { useAppTheme } from '@/core/theme';
import {
  getTeamHeaderReadModel,
  type TeamHeaderCompetitionOption,
} from '@/modules/route-headers/services';
import {
  buildTeamCompetitionScope,
  getTeamSeasonKey,
  resolveTeamSeasonKey,
} from '@/modules/team/common/competitionScope';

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
  showLeagueRank?: boolean;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  textColor?: string | null;
  country?: { name?: string | null; flag_image?: string | null } | null;
};

export default function TeamDetailLayout() {
  registerTeamDetailI18n();
  const theme = useAppTheme();
  const paramsRaw = useLocalSearchParams() as unknown as { id?: string | string[] };
  const idParam: string | undefined = Array.isArray(paramsRaw.id)
    ? paramsRaw.id?.[0]
    : paramsRaw.id;
  const [teamData, setTeamData] = useState<Team | null>(null);
  const [competitionOptions, setCompetitionOptions] = useState<TeamHeaderCompetitionOption[]>([]);
  const [selectedCompetitionId, setSelectedCompetitionId] = useState<number | null>(null);
  const [selectedSeasonKey, setSelectedSeasonKey] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const styles = useMemo(
    () =>
      ({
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
      }) as const,
    [theme],
  );

  useEffect(() => {
    if (!supabase || !idParam) {
      setTeamData(null);
      setCompetitionOptions([]);
      setSelectedCompetitionId(null);
      setSelectedSeasonKey(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const numericId = Number(idParam);
    if (!Number.isFinite(numericId)) {
      setError(td('layout.invalidId', 'ID squadra non valido'));
      setTeamData(null);
      setCompetitionOptions([]);
      setSelectedCompetitionId(null);
      setSelectedSeasonKey(null);
      setLoading(false);
      return;
    }

    let active = true;
    const abortController = new AbortController();

    void getTeamHeaderReadModel(numericId, abortController.signal, supabase)
      .then((readModel) => {
        if (!active) return;
        if (!readModel) {
          setError(
            td(
              'layout.loadTeamError',
              'Si è verificato un errore durante il caricamento della squadra',
            ),
          );
          setTeamData(null);
          setCompetitionOptions([]);
          setSelectedCompetitionId(null);
          setSelectedSeasonKey(null);
          return;
        }

        setTeamData(readModel.teamData);
        setCompetitionOptions(readModel.competitionOptions);
      })
      .catch(() => {
        if (!active) return;
        setError(
          td('layout.loadDataError', 'Si è verificato un errore durante il caricamento dei dati'),
        );
        setTeamData(null);
        setCompetitionOptions([]);
        setSelectedCompetitionId(null);
        setSelectedSeasonKey(null);
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
      abortController.abort();
    };
  }, [idParam, loadAttempt]);

  useEffect(() => {
    const normalizedCompetitionId =
      selectedCompetitionId !== null &&
      !competitionOptions.some((option) => option.leagueId === selectedCompetitionId)
        ? null
        : selectedCompetitionId;

    if (normalizedCompetitionId !== selectedCompetitionId) {
      setSelectedCompetitionId(null);
      return;
    }

    const resolvedSeasonKey = resolveTeamSeasonKey({
      options: competitionOptions,
      selectedCompetitionId: normalizedCompetitionId,
      selectedSeasonKey,
    });

    if (resolvedSeasonKey !== selectedSeasonKey) {
      setSelectedSeasonKey(resolvedSeasonKey);
    }
  }, [competitionOptions, selectedCompetitionId, selectedSeasonKey]);

  const effectiveSeasonKey = useMemo(
    () =>
      resolveTeamSeasonKey({
        options: competitionOptions,
        selectedCompetitionId: null,
        selectedSeasonKey,
      }),
    [competitionOptions, selectedSeasonKey],
  );

  const rankCompetitionOptions = useMemo(
    () =>
      effectiveSeasonKey
        ? competitionOptions.filter((option) => getTeamSeasonKey(option) === effectiveSeasonKey)
        : competitionOptions,
    [competitionOptions, effectiveSeasonKey],
  );

  const rankReferenceOption = useMemo(
    () => getTeamRankReferenceOption(rankCompetitionOptions, selectedCompetitionId),
    [rankCompetitionOptions, selectedCompetitionId],
  );

  const competitionScope = useMemo(
    () =>
      buildTeamCompetitionScope({
        selectedCompetitionId,
        selectedSeasonKey,
        options: competitionOptions,
      }),
    [competitionOptions, selectedCompetitionId, selectedSeasonKey],
  );

  const teamDataWithCompetition = useMemo(() => {
    if (!teamData) return null;
    return {
      ...teamData,
      leagueName: rankReferenceOption?.leagueName ?? null,
      leaguePosition: rankReferenceOption?.leaguePosition ?? null,
      showLeagueRank: rankReferenceOption !== null,
    };
  }, [rankReferenceOption, teamData]);

  if (loading) {
    return (
      <View style={[styles.root, styles.centered]} testID="screen.team.loading">
        <ActivityIndicator size="large" color={theme.colors.info} />
        <Text style={styles.loadingText}>{td('layout.loadingTeam', 'Caricamento squadra...')}</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.root, styles.centered]} testID="screen.team.error">
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => setLoadAttempt((attempt) => attempt + 1)}
          testID="team.error.retry"
        >
          <Text style={styles.primaryBtnText}>{td('layout.retry', 'Riprova')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!teamData) {
    return (
      <View style={[styles.root, styles.centered]} testID="screen.team.empty">
        <Text style={styles.mutedText}>
          {td('layout.noData', 'Nessun dato disponibile per questa squadra')}
        </Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => router.back()}
          testID="team.empty.back"
        >
          <Text style={styles.primaryBtnText}>{td('layout.goBack', 'Torna indietro')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.root} testID="screen.team">
      <TeamProvider
        value={{
          teamId: String(idParam ?? ''),
          teamName: teamData.name,
          teamData: teamDataWithCompetition,
          competitionOptions,
          selectedCompetitionId,
          setSelectedCompetitionId,
          selectedSeasonKey,
          setSelectedSeasonKey,
          competitionScope,
        }}
      >
        <TeamHeader />
        <View style={styles.content} testID="screen.team.content">
          <Slot />
        </View>
      </TeamProvider>
    </View>
  );
}
