import { router, Slot, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { supabase } from '@/core/supabase';
import { UI } from '@/modules/team/statistics/constants/ui';

import { TeamProvider } from '@/app-lib/team/TeamContext';
import { TeamHeader } from '@/app-lib/team/TeamHeader';

type Team = {
  id?: number | string;
  name?: string;
  logo?: string | null;
  founded?: string | number | null;
  venue_name?: string | null;
  venue_capacity?: number | null;
  league_id?: number | null;
  country?: { name?: string | null; flag_image?: string | null } | null;
};

export default function TeamDetailLayout() {
  const paramsRaw = useLocalSearchParams() as unknown as { id?: string | string[] };
  const idParam: string | undefined = Array.isArray(paramsRaw.id)
    ? paramsRaw.id?.[0]
    : paramsRaw.id;
  const [teamData, setTeamData] = useState<Team | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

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

      setTeamData((data ?? null) as Team);
    } catch (_err) {
      setError('Si è verificato un errore durante il caricamento dei dati');
      setTeamData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeamData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idParam]);

  if (loading) {
    return (
      <View style={[styles.root, styles.centered]}>
        <ActivityIndicator size="large" color={UI.colors.info} />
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

const styles = StyleSheet.create({
  centered: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  content: { flex: 1 },
  errorText: { color: UI.colors.error },
  loadingText: { color: UI.colors.textMuted, marginTop: 8 },
  mutedText: { color: UI.colors.textMuted },
  primaryBtn: {
    backgroundColor: UI.colors.info,
    borderRadius: 8,
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  primaryBtnText: { color: UI.colors.text },
  root: { backgroundColor: UI.colors.background, flex: 1 },
});
