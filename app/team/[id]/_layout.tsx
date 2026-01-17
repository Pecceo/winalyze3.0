import { router, Slot, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { TeamProvider } from '@/app-lib/team/TeamContext';
import { TeamHeader } from '@/app-lib/team/TeamHeader';
import { supabase } from '@/core/supabase';
import { useAppTheme } from '@/core/theme';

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

export default function TeamDetailLayout() {
  const theme = useAppTheme();
  const paramsRaw = useLocalSearchParams() as unknown as { id?: string | string[] };
  const idParam: string | undefined = Array.isArray(paramsRaw.id)
    ? paramsRaw.id?.[0]
    : paramsRaw.id;
  const [teamData, setTeamData] = useState<Team | null>(null);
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
        setError('ID squadra non valido');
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
        setError('Si è verificato un errore durante il caricamento della squadra');
        setTeamData(null);
        return;
      }

      const baseTeam = (data ?? null) as Team | null;
      if (!baseTeam) {
        setTeamData(null);
        return;
      }

      const leagueId = baseTeam.league_id ?? null;
      let leagueName: string | null = null;
      let leaguePosition: number | null = null;

      if (typeof leagueId === 'number' && Number.isFinite(leagueId)) {
        const { data: leagueRow } = await supabase
          .from('leagues')
          .select('name')
          .eq('id', leagueId)
          .maybeSingle();
        leagueName = leagueRow?.name ?? null;

        const { data: standingsRows } = await supabase
          .from('standings')
          .select('team_id, points, goals_for, goals_against, team:teams ( id, name )')
          .eq('league_id', leagueId);

        if (Array.isArray(standingsRows)) {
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
          const idx = ranked.findIndex((row) => row.teamId === String(baseTeam.id));
          leaguePosition = idx >= 0 ? idx + 1 : null;
        }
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

      setTeamData({
        ...baseTeam,
        leagueName,
        leaguePosition,
        primaryColor: colors?.primary_color ?? null,
        secondaryColor: colors?.secondary_color ?? null,
        textColor: colors?.text_color ?? null,
      });
    } catch {
      setError('Si è verificato un errore durante il caricamento dei dati');
      setTeamData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeamData();
  }, [idParam]);

  if (loading) {
    return (
      <View style={[styles.root, styles.centered]}>
        <ActivityIndicator size="large" color={theme.colors.info} />
        <Text style={styles.loadingText}>Caricamento squadra...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.root, styles.centered]}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => fetchTeamData()}>
          <Text style={styles.primaryBtnText}>Riprova</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!teamData) {
    return (
      <View style={[styles.root, styles.centered]}>
        <Text style={styles.mutedText}>Nessun dato disponibile per questa squadra</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => router.back()}>
          <Text style={styles.primaryBtnText}>Torna Indietro</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <TeamProvider
        value={{
          teamId: String(idParam ?? ''),
          leagueId: teamData.league_id ?? null,
          teamName: teamData.name,
          teamData,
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
