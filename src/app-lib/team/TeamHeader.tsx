import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ArrowLeft, Home } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { IconButton } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { UI } from '@/src/modules/team/statistics/constants/ui';
import { translateCountryName } from '@/src/shared/i18n/country';

import { useTeamContext } from './TeamContext';

export function TeamHeader() {
  const team = useTeamContext();
  const teamData = team?.teamData;
  const insets = useSafeAreaInsets();

  if (!teamData) {
    return null;
  }

  return (
    <View>
      <View style={[styles.header, { paddingTop: 16 + insets.top }]}>
        <IconButton
          icon={({ size, color }) => <ArrowLeft size={size} color={color} />}
          size={24}
          iconColor={UI.colors.text}
          onPress={() => router.back()}
          accessibilityLabel="Indietro"
          style={styles.iconButton}
        />
        <IconButton
          icon={({ size, color }) => <Home size={size} color={color} />}
          size={24}
          iconColor={UI.colors.text}
          onPress={() => router.push('/')}
          accessibilityLabel="Home"
          style={styles.iconButton}
        />
      </View>

      <View style={styles.teamHeader}>
        <View style={styles.teamHeaderRow}>
          {teamData.logo ? (
            <Image
              source={{ uri: String(teamData.logo) }}
              style={styles.teamLogo}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
          ) : null}
          <View style={styles.flex1}>
            <View style={styles.teamTitleRow}>
              <Text style={styles.teamName}>{teamData.name}</Text>
              <Text style={styles.teamFounded}>{teamData.founded || 'N/A'}</Text>
            </View>
            <View style={styles.countryRow}>
              {teamData.country?.flag_image ? (
                <Image
                  source={{ uri: String(teamData.country.flag_image) }}
                  style={styles.countryFlag}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                />
              ) : null}
              <Text style={styles.countryText}>
                {translateCountryName(teamData.country?.name ?? '')}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.teamInfoRow}>
          <View style={styles.alignCenter}>
            <Text style={styles.mutedTextSmall}>STADIO</Text>
            <Text style={styles.teamInfoValue}>{teamData.venue_name || 'N/A'}</Text>
          </View>

          <View style={styles.alignCenter}>
            <Text style={styles.mutedTextSmall}>CAPIENZA</Text>
            <Text style={styles.teamInfoValue}>
              {typeof teamData.venue_capacity === 'number'
                ? teamData.venue_capacity.toLocaleString()
                : teamData.venue_capacity
                ? String(teamData.venue_capacity)
                : 'N/A'}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  alignCenter: { alignItems: 'center' },
  countryFlag: { borderRadius: 10, height: 20, marginRight: 8, width: 20 },
  countryRow: { alignItems: 'center', flexDirection: 'row' },
  countryText: { color: UI.colors.textMuted },
  flex1: { flex: 1 },
  header: {
    alignItems: 'center',
    backgroundColor: UI.colors.background,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
  },
  iconButton: { margin: 0 },
  mutedTextSmall: { color: UI.colors.textMuted, fontSize: 12 },
  teamFounded: { color: UI.colors.textMuted, fontSize: 16, fontWeight: '500' },
  teamHeader: { backgroundColor: UI.colors.background, marginBottom: 8, padding: 16 },
  teamHeaderRow: { alignItems: 'flex-start', flexDirection: 'row', marginBottom: 16 },
  teamInfoRow: {
    borderTopColor: UI.colors.divider,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
  },
  teamInfoValue: { color: UI.colors.text, fontWeight: '500', marginTop: 4 },
  teamLogo: { height: 60, marginRight: 16, width: 60 },
  teamName: { color: UI.colors.text, flex: 1, fontSize: 24, fontWeight: 'bold' },
  teamTitleRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
});
