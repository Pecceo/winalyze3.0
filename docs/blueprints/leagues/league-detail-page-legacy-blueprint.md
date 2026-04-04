# League Detail Route Legacy Blueprint (Archived)

Preserved from `app/league/[id].md` during `BUNDLE-30` as documentation-only legacy reference. This file is no longer part of the active route namespace.

import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import {
ArrowLeft,
BarChart3,
Calendar,
DollarSign,
Home,
Table,
User,
Users,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { z } from 'zod';

import {
isLeaguesMatchdayEnabled,
isLeaguesPerformanceEnabled,
isLeaguesStandingsEnabled,
isLeaguesStatisticsEnabled,
isLeaguesTeamsEnabled,
isLeaguesQuotesEnabled,
} from '@/src/core/flags';
import { MatchdayScreen } from '@/src/modules/leagues/matchday/screens/MatchdayScreen';
import { PerformanceScreen } from '@/src/modules/leagues/performance';
import { QuotesScreen } from '@/src/modules/leagues/quotes';
import { StandingsScreen } from '@/src/modules/leagues/standings';
import { TeamsScreen } from '@/src/modules/leagues/teams';
import { translateCountryName } from '@/src/shared/i18n/country';

import { supabase } from '@/core/supabase';

import { ArbitriTab, StatisticsTab } from './components';

const COLORS = {
background: '#272C32',
cardMuted: '#6b7280',
divider: 'rgba(255, 255, 255, 0.1)',
highlight: '#00FF88',
shadow: '#000',
text: '#E0E0E0',
textDim: 'rgba(224, 224, 224, 0.7)',
textMuted: 'rgba(224, 224, 224, 0.6)',
} as const;

const ui = StyleSheet.create({
content: { flex: 1 },
countryFlag: { borderRadius: 10, height: 20, width: 20 },
countryName: { color: COLORS.textDim, marginLeft: 4 },
countryRow: { alignItems: 'center', flexDirection: 'row', marginTop: 4 },
disabledCard: {
alignItems: 'center',
backgroundColor: COLORS.background,
borderRadius: 8,
padding: 16,
},
headerBar: {
alignItems: 'center',
backgroundColor: COLORS.background,
flexDirection: 'row',
justifyContent: 'space-between',
padding: 16,
},
leagueHeader: {
backgroundColor: COLORS.background,
elevation: 1,
padding: 16,
shadowColor: COLORS.shadow,
shadowOffset: { width: 0, height: 1 },
shadowOpacity: 0.05,
shadowRadius: 2,
},
leagueLogo: { borderRadius: 28, height: 70, width: 70 },
leagueRow: { alignItems: 'center', flexDirection: 'row' },
leagueTextWrap: { flex: 1, marginLeft: 12 },
leagueTitle: { color: COLORS.text, fontSize: 30, fontWeight: 'bold' },
root: { backgroundColor: COLORS.background, flex: 1 },
tabBtn: { paddingHorizontal: 16, paddingVertical: 4 },
tabBtnActive: { borderBottomColor: COLORS.highlight, borderBottomWidth: 2 },
tabLabel: { marginLeft: 4 },
tabs: {
backgroundColor: COLORS.background,
borderBottomColor: COLORS.divider,
borderBottomWidth: 1,
height: 30,
maxHeight: 30,
},
tabsContent: { alignItems: 'center' },
});

const LeagueParams = z.object({ id: z.string().min(1) });

export default function LeagueDetailPage() {
const { id } = useLocalSearchParams();
const parse = LeagueParams.safeParse({
id: typeof id === 'string' ? id : Array.isArray(id) ? id[0] : '',
});
const leagueId = parse.success ? parse.data.id : null;
const insets = useSafeAreaInsets();
const [activeTab, setActiveTab] = useState('giornata');
const [leagueData, setLeagueData] = useState({
id: leagueId || '1',
name: 'Caricamento...',
country: 'Caricamento...',
logo: null as string | null,
countryFlag: null as string | null,
});

const fetchLeagueData = async () => {
if (!supabase || !leagueId) return;
try {
const { data, error } = await supabase
.from('leagues')
.select(
`            *,
            country:countries(id, name, flag_image)
         `,
)
.eq('id', leagueId)
.single();

      if (error) {
        return;
      }

      if (data) {
        setLeagueData({
          id: data.id,
          name: data.name,
          country: data.country?.name || 'Unknown',
          logo: data.logo,
          countryFlag: data.country?.flag_image,
        });
      }
    } catch {
      // no-op
    }

};

useEffect(() => {
fetchLeagueData();
}, [leagueId]);

const renderTabContent = () => {
if (!leagueId) {
return (
<View style={ui.disabledCard}>
<Text style={{ color: COLORS.cardMuted }}>Parametro lega non valido</Text>
</View>
);
}

    switch (activeTab) {
      case 'giornata':
        return isLeaguesMatchdayEnabled() ? (
          <MatchdayScreen leagueId={String(leagueId)} />
        ) : (
          <View style={ui.disabledCard}>
            <Text style={{ color: COLORS.cardMuted }}>Funzione temporaneamente disabilitata</Text>
          </View>
        );
      case 'classifica':
        return isLeaguesStandingsEnabled() ? (
          <StandingsScreen
            leagueId={String(leagueId)}
            onNavigateTeam={(tid) => router.push(`/team/${tid}`)}
          />
        ) : (
          <View style={ui.disabledCard}>
            <Text style={{ color: COLORS.cardMuted }}>Funzione temporaneamente disabilitata</Text>
          </View>
        );
      case 'squadre':
        return isLeaguesTeamsEnabled() ? (
          <TeamsScreen leagueId={String(leagueId)} />
        ) : (
          <View style={ui.disabledCard}>
            <Text style={{ color: COLORS.cardMuted }}>Funzione temporaneamente disabilitata</Text>
          </View>
        );
      case 'statistiche':
        return isLeaguesStatisticsEnabled() ? (
          <StatisticsTab leagueId={String(leagueId)} />
        ) : (
          <View style={ui.disabledCard}>
            <Text style={{ color: COLORS.cardMuted }}>Funzione temporaneamente disabilitata</Text>
          </View>
        );
      case 'rendimenti':
        return isLeaguesPerformanceEnabled() ? (
          <PerformanceScreen leagueId={String(leagueId)} />
        ) : (
          <View style={ui.disabledCard}>
            <Text style={{ color: COLORS.cardMuted }}>Funzione temporaneamente disabilitata</Text>
          </View>
        );
      case 'arbitri':
        return <ArbitriTab leagueId={leagueId} />;
      case 'quote':
        return isLeaguesQuotesEnabled() ? (
          <QuotesScreen leagueId={String(leagueId)} />
        ) : (
          <View style={ui.disabledCard}>
            <Text style={{ color: COLORS.cardMuted }}>Funzione temporaneamente disabilitata</Text>
          </View>
        );
      default:
        return null;
    }

};

const tabUnderline = (key: string) => (activeTab === key ? ui.tabBtnActive : undefined);
const tabColor = (key: string) => (activeTab === key ? COLORS.highlight : COLORS.textMuted);
const tabWeight = (key: string) => (activeTab === key ? ('500' as const) : ('normal' as const));

return (
<View style={[ui.root, { paddingTop: insets.top }]}>
{/_ Header with back button and home button _/}
<View style={ui.headerBar}>
<TouchableOpacity onPress={() => router.back()}>
<ArrowLeft size={24} color={COLORS.text} />
</TouchableOpacity>
<TouchableOpacity onPress={() => router.push('/')}>
<Home size={24} color={COLORS.text} />
</TouchableOpacity>
</View>

      {/* League Header */}
      <View style={ui.leagueHeader}>
        <View style={ui.leagueRow}>
          <Image
            source={{ uri: leagueData.logo || undefined }}
            style={ui.leagueLogo}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
          <View style={ui.leagueTextWrap}>
            <Text style={ui.leagueTitle}>{leagueData.name}</Text>
            <View style={ui.countryRow}>
              <Image
                source={{ uri: leagueData.countryFlag || undefined }}
                style={ui.countryFlag}
                contentFit="cover"
                cachePolicy="memory-disk"
              />
              <Text style={ui.countryName}>{translateCountryName(leagueData.country)}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Tab Navigation */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={ui.tabs}
        contentContainerStyle={ui.tabsContent}
      >
        <TouchableOpacity
          style={[ui.tabBtn, tabUnderline('giornata')]}
          onPress={() => setActiveTab('giornata')}
        >
          <View style={ui.leagueRow}>
            <Calendar size={16} color={tabColor('giornata')} />
            <Text
              style={[
                ui.tabLabel,
                { color: tabColor('giornata'), fontWeight: tabWeight('giornata') },
              ]}
            >
              Giornata
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[ui.tabBtn, tabUnderline('classifica')]}
          onPress={() => setActiveTab('classifica')}
        >
          <View style={ui.leagueRow}>
            <Table size={16} color={tabColor('classifica')} />
            <Text
              style={[
                ui.tabLabel,
                { color: tabColor('classifica'), fontWeight: tabWeight('classifica') },
              ]}
            >
              Classifica
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[ui.tabBtn, tabUnderline('squadre')]}
          onPress={() => setActiveTab('squadre')}
        >
          <View style={ui.leagueRow}>
            <Users size={16} color={tabColor('squadre')} />
            <Text
              style={[
                ui.tabLabel,
                { color: tabColor('squadre'), fontWeight: tabWeight('squadre') },
              ]}
            >
              Squadre
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[ui.tabBtn, tabUnderline('statistiche')]}
          onPress={() => setActiveTab('statistiche')}
        >
          <View style={ui.leagueRow}>
            <BarChart3 size={16} color={tabColor('statistiche')} />
            <Text
              style={[
                ui.tabLabel,
                { color: tabColor('statistiche'), fontWeight: tabWeight('statistiche') },
              ]}
            >
              Statistiche
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[ui.tabBtn, tabUnderline('rendimenti')]}
          onPress={() => setActiveTab('rendimenti')}
        >
          <View style={ui.leagueRow}>
            <BarChart3 size={16} color={tabColor('rendimenti')} />
            <Text
              style={[
                ui.tabLabel,
                { color: tabColor('rendimenti'), fontWeight: tabWeight('rendimenti') },
              ]}
            >
              Rendimenti
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[ui.tabBtn, tabUnderline('arbitri')]}
          onPress={() => setActiveTab('arbitri')}
        >
          <View style={ui.leagueRow}>
            <User size={16} color={tabColor('arbitri')} />
            <Text
              style={[
                ui.tabLabel,
                { color: tabColor('arbitri'), fontWeight: tabWeight('arbitri') },
              ]}
            >
              Arbitri
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[ui.tabBtn, tabUnderline('quote')]}
          onPress={() => setActiveTab('quote')}
        >
          <View style={ui.leagueRow}>
            <DollarSign size={16} color={tabColor('quote')} />
            <Text
              style={[ui.tabLabel, { color: tabColor('quote'), fontWeight: tabWeight('quote') }]}
            >
              Quote
            </Text>
          </View>
        </TouchableOpacity>
      </ScrollView>

      {/* Tab Content: lasciare lo scroll ai singoli screen per evitare VirtualizedLists nested */}
      <View style={ui.content}>{renderTabContent()}</View>
    </View>

);
}
