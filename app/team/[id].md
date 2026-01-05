import { Image } from 'expo-image';
import { useLocalSearchParams, router } from 'expo-router';
import { ArrowLeft, Users, Info, Target, Home, BarChart3 } from 'lucide-react-native';
import React, { useState, useEffect } from 'react';
import {
View,
Text,
ScrollView,
TouchableOpacity,
ActivityIndicator,
StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Delegate tabs to modules (alias imports before relatives)
import { IdealFormationsTabScreen } from '@/src/modules/team/formations';
import { TeamOverviewTabScreen } from '@/src/modules/team/overview';
import { RosterTabScreen } from '@/src/modules/team/roster';
import { TeamStatisticsTabScreen } from '@/src/modules/team/statistics';
import { UI } from '@/src/modules/team/statistics/constants/ui';
import { translateCountryName } from '@/src/shared/i18n/country';

import { supabase } from '@/core/supabase';

// Types
type Team = {
id?: number | string;
name?: string;
logo?: string | null;
founded?: string | number | null;
venue_name?: string | null;
venue_capacity?: number | null;
country?: { name?: string | null; flag_image?: string | null } | null;
};

export default function TeamDetailPage() {
const insets = useSafeAreaInsets();
const paramsRaw = useLocalSearchParams() as unknown as { id?: string | string[] };
const idParam: string | undefined = Array.isArray(paramsRaw.id)
? paramsRaw.id?.[0]
: paramsRaw.id;
const [activeTab, setActiveTab] = useState<'panoramica' | 'statistiche' | 'rosa' | 'formazione'>(
'panoramica',
);
const [teamData, setTeamData] = useState<Team | null>(null);
const [loading, setLoading] = useState<boolean>(true);
const [error, setError] = useState<string | null>(null);

// Fetch team data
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

      // Fetch team details with country information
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
    } catch (err) {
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

const renderTabContent = () => {
switch (activeTab) {
case 'panoramica':
return (
<TeamOverviewTabScreen
teamId={String(idParam ?? '')}
teamData={{ name: teamData?.name }}
/>
);
case 'statistiche':
return <TeamStatisticsTabScreen teamId={String(idParam ?? '')} />;
case 'rosa': {
return <RosterTabScreen teamId={String(idParam ?? '')} teamData={teamData ?? {}} />;
}
case 'formazione':
return <IdealFormationsTabScreen teamId={String(idParam ?? '')} />;
default:
return null;
}
};

const isRoster = activeTab === 'rosa';

if (isRoster) {
// Build header for the list so the whole page scrolls as one VirtualList
const listHeader = (
<View>
{teamData ? (
<View style={styles.teamHeader}>
{/_ ...existing static header markup (logo, name, country, info) ... _/}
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
        ) : null}

        {/* Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.tabs}
          contentContainerStyle={styles.tabsContent}
        >
          {(() => {
            const isPan = false;
            const isStat = false;
            const isForm = false;
            const isRosa = true;
            return (
              <>
                <TouchableOpacity
                  style={[styles.tab, isPan && styles.tabActive]}
                  onPress={() => setActiveTab('panoramica')}
                >
                  <View style={styles.rowCenter}>
                    <Info size={16} color={isPan ? UI.colors.highlight : UI.colors.textMuted} />
                    <Text style={[styles.tabText, isPan && styles.tabTextActive]}>Panoramica</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.tab, isStat && styles.tabActive]}
                  onPress={() => setActiveTab('statistiche')}
                >
                  <View style={styles.rowCenter}>
                    <BarChart3
                      size={16}
                      color={isStat ? UI.colors.highlight : UI.colors.textMuted}
                    />
                    <Text style={[styles.tabText, isStat && styles.tabTextActive]}>
                      Statistiche
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.tab, isRosa && styles.tabActive]}
                  onPress={() => setActiveTab('rosa')}
                >
                  <View style={styles.rowCenter}>
                    <Users size={16} color={isRosa ? UI.colors.highlight : UI.colors.textMuted} />
                    <Text style={[styles.tabText, isRosa && styles.tabTextActive]}>Rosa</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.tab, isForm && styles.tabActive]}
                  onPress={() => setActiveTab('formazione')}
                >
                  <View style={styles.rowCenter}>
                    <Target size={16} color={isForm ? UI.colors.highlight : UI.colors.textMuted} />
                    <Text style={[styles.tabText, isForm && styles.tabTextActive]}>Formazione</Text>
                  </View>
                </TouchableOpacity>
              </>
            );
          })()}
        </ScrollView>
      </View>
    );

    return (
      <View style={styles.root}>
        <View style={styles.safeArea}>
          {/* Header */}
          <View style={[styles.header, { paddingTop: insets.top }]}>
            <View style={styles.rowCenter}>
              <TouchableOpacity onPress={() => router.back()}>
                <ArrowLeft size={24} color={UI.colors.text} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity onPress={() => router.push('/')}>
              <Home size={24} color={UI.colors.text} />
            </TouchableOpacity>
          </View>

          {/* List that scrolls whole page */}
          <View style={[styles.tabContent, styles.tabContentFlex]}>
            {loading ? (
              <View style={styles.centered}>
                <ActivityIndicator size="large" color={UI.colors.info} />
                <Text style={styles.loadingText}>Caricamento squadra...</Text>
              </View>
            ) : error ? (
              <View style={styles.centered}>
                <Text style={styles.errorText}>{error}</Text>
                <TouchableOpacity style={styles.primaryBtn} onPress={() => fetchTeamData()}>
                  <Text style={styles.primaryBtnText}>Riprova</Text>
                </TouchableOpacity>
              </View>
            ) : !teamData ? (
              <View style={styles.centered}>
                <Text style={styles.mutedText}>Nessun dato disponibile per questa squadra</Text>
                <TouchableOpacity style={styles.primaryBtn} onPress={() => router.back()}>
                  <Text style={styles.primaryBtnText}>Torna Indietro</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <RosterTabScreen
                teamId={String(idParam ?? '')}
                teamData={teamData ?? {}}
                header={listHeader}
              />
            )}
          </View>
        </View>
      </View>
    );

}

// Default (non-roster) path keeps ScrollView
return (
<View style={styles.root}>
<View style={styles.safeArea}>
{/_ Header with back button and home button (padded by safe area) _/}
<View style={[styles.header, { paddingTop: insets.top }]}>
<View style={styles.rowCenter}>
<TouchableOpacity onPress={() => router.back()}>
<ArrowLeft size={24} color={UI.colors.text} />
</TouchableOpacity>
</View>
<TouchableOpacity onPress={() => router.push('/')}>
<Home size={24} color={UI.colors.text} />
</TouchableOpacity>
</View>

        {/* Main scrollable content */}
        <ScrollView
          style={styles.scrollFlex}
          contentContainerStyle={[styles.contentInset, { paddingBottom: insets.bottom + 24 }]}
        >
          {/* Team header (render only if data available) */}
          {teamData ? (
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

              {/* Team info */}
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
          ) : null}

          {/* Tab navigation */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.tabs}
            contentContainerStyle={styles.tabsContent}
          >
            {(() => {
              const isPan = activeTab === 'panoramica';
              const isStat = activeTab === 'statistiche';
              const isForm = activeTab === 'formazione';
              const isRosa = false;
              return (
                <>
                  <TouchableOpacity
                    style={[styles.tab, isPan && styles.tabActive]}
                    onPress={() => setActiveTab('panoramica')}
                  >
                    <View style={styles.rowCenter}>
                      <Info size={16} color={isPan ? UI.colors.highlight : UI.colors.textMuted} />
                      <Text style={[styles.tabText, isPan && styles.tabTextActive]}>
                        Panoramica
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.tab, isStat && styles.tabActive]}
                    onPress={() => setActiveTab('statistiche')}
                  >
                    <View style={styles.rowCenter}>
                      <BarChart3
                        size={16}
                        color={isStat ? UI.colors.highlight : UI.colors.textMuted}
                      />
                      <Text style={[styles.tabText, isStat && styles.tabTextActive]}>
                        Statistiche
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.tab, isRosa && styles.tabActive]}
                    onPress={() => setActiveTab('rosa')}
                  >
                    <View style={styles.rowCenter}>
                      <Users size={16} color={isRosa ? UI.colors.highlight : UI.colors.textMuted} />
                      <Text style={[styles.tabText, isRosa && styles.tabTextActive]}>Rosa</Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.tab, isForm && styles.tabActive]}
                    onPress={() => setActiveTab('formazione')}
                  >
                    <View style={styles.rowCenter}>
                      <Target
                        size={16}
                        color={isForm ? UI.colors.highlight : UI.colors.textMuted}
                      />
                      <Text style={[styles.tabText, isForm && styles.tabTextActive]}>
                        Formazione
                      </Text>
                    </View>
                  </TouchableOpacity>
                </>
              );
            })()}
          </ScrollView>

          {/* Tab content area */}
          <View style={styles.tabContent}>
            {loading ? (
              <View style={styles.centered}>
                <ActivityIndicator size="large" color={UI.colors.info} />
                <Text style={styles.loadingText}>Caricamento squadra...</Text>
              </View>
            ) : error ? (
              <View style={styles.centered}>
                <Text style={styles.errorText}>{error}</Text>
                <TouchableOpacity style={styles.primaryBtn} onPress={() => fetchTeamData()}>
                  <Text style={styles.primaryBtnText}>Riprova</Text>
                </TouchableOpacity>
              </View>
            ) : !teamData ? (
              <View style={styles.centered}>
                <Text style={styles.mutedText}>Nessun dato disponibile per questa squadra</Text>
                <TouchableOpacity style={styles.primaryBtn} onPress={() => router.back()}>
                  <Text style={styles.primaryBtnText}>Torna Indietro</Text>
                </TouchableOpacity>
              </View>
            ) : (
              renderTabContent()
            )}
          </View>
        </ScrollView>
      </View>
    </View>

);
}

const styles = StyleSheet.create({
alignCenter: { alignItems: 'center' },
centered: { alignItems: 'center', flex: 1, justifyContent: 'center' },
contentInset: { paddingBottom: 24 },
countryFlag: { borderRadius: 10, height: 20, marginRight: 8, width: 20 },
countryRow: { alignItems: 'center', flexDirection: 'row' },
countryText: { color: UI.colors.textMuted },
errorText: { color: UI.colors.error },
flex1: { flex: 1 },
header: {
alignItems: 'center',
backgroundColor: UI.colors.background,
flexDirection: 'row',
justifyContent: 'space-between',
padding: 16,
},
loadingText: { color: UI.colors.textMuted, marginTop: 8 },
mutedText: { color: UI.colors.textMuted },
mutedTextSmall: { color: UI.colors.textMuted, fontSize: 12 },
primaryBtn: {
backgroundColor: UI.colors.info,
borderRadius: 8,
marginTop: 16,
paddingHorizontal: 16,
paddingVertical: 8,
},
primaryBtnText: { color: UI.colors.text },
root: { backgroundColor: UI.colors.background, flex: 1 },
rowCenter: { alignItems: 'center', flexDirection: 'row' },
safeArea: { flex: 1 },
scrollFlex: { flex: 1 },
tab: { paddingHorizontal: 16, paddingVertical: 4 },
tabActive: { borderBottomColor: UI.colors.highlight, borderBottomWidth: 2 },
tabContent: { backgroundColor: UI.colors.background, minHeight: 400 },
tabContentFlex: { flex: 1 },
tabText: { color: UI.colors.textMuted, marginLeft: 4 },
tabTextActive: { color: UI.colors.highlight, fontWeight: '500' },
tabs: {
backgroundColor: UI.colors.background,
borderBottomColor: UI.colors.divider,
borderBottomWidth: 1,
height: 30,
maxHeight: 30,
},
tabsContent: { alignItems: 'center' },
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
