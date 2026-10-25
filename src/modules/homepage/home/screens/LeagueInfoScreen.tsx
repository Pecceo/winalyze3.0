/* eslint-disable react-native/no-color-literals -- Fixed reference palette scoped to the approved neon info screen. */
import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  CalendarDays,
  ChevronRight,
  Globe,
  LayoutList,
  Star,
  Trophy,
  Users,
} from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Defs, LinearGradient as SvgGradient, Polygon, Stop, Svg } from 'react-native-svg';

import { Text } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { leagueEntryHref } from '@/shared/navigation/detailRoutes';
import { getLocale } from '@/src/core/i18n';
import { translateCountryNameByLocale } from '@/src/shared/i18n/country';

import { HomeBackground } from '../components/HomeBackground';
import { useLeagueFavorites } from '../hooks/useLeagueFavorites';
import { hh } from '../i18n/register';
import { getLeagueInfo } from '../services/leagueInfo';

const SPECIAL_FORMAT_LEAGUES = new Set([
  'mls',
  'major league soccer',
  'liga mx',
  'liga profesional de fútbol',
]);

export function LeagueInfoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['home', 'league-info', id],
    queryFn: () => getLeagueInfo(Number(id)),
  });
  const { hydrated, isFavorite, toggleFavorite } = useLeagueFavorites([]);
  const locale = getLocale();
  const country = data ? translateCountryNameByLocale(data.country, locale) : '';
  const roundTripDays =
    data?.progress?.totalRounds ??
    (data?.teamsCount && data.teamsCount > 1 ? data.teamsCount * 2 - 2 : null);
  const hasSpecialFormat = data
    ? SPECIAL_FORMAT_LEAGUES.has(data.name.trim().toLocaleLowerCase())
    : false;
  const format = data
    ? data.subType === 'domestic_cup'
      ? hh('leagueInfo.formats.cup')
      : data.subType === 'domestic' && roundTripDays && !hasSpecialFormat
        ? hh('leagueInfo.formats.roundTrip', undefined, { days: roundTripDays })
        : hh('leagueInfo.formats.unavailable')
    : '';
  const rows = data
    ? [
        { label: hh('leagueInfo.rows.country'), value: country, Icon: Globe },
        {
          label: hh('leagueInfo.rows.champion'),
          value: data.champion ? data.champion.name : hh('leagueInfo.unavailable'),
          logo: data.champion?.logo ?? null,
          Icon: Trophy,
        },
        {
          label: hh('leagueInfo.rows.teams'),
          value: data.teamsCount ? String(data.teamsCount) : hh('leagueInfo.unavailable'),
          Icon: Users,
        },
        {
          label: hh('leagueInfo.rows.format'),
          value: format,
          Icon: LayoutList,
        },
      ]
    : [];
  return (
    <View style={s.root}>
      <HomeBackground />
      <View style={s.shade} />
      <View style={[s.header, { paddingTop: insets.top + 4 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={hh('leagueInfo.back')}
          onPress={() => router.back()}
          style={s.icon}
        >
          <ArrowLeft color="white" size={23} />
        </Pressable>
        <Text numberOfLines={1} style={s.heading}>
          {data?.name ?? hh('leagueInfo.title')}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={hh('leagueInfo.favorite')}
          accessibilityState={{ selected: isFavorite(id), disabled: !hydrated || !data }}
          disabled={!hydrated || !data}
          onPress={() => toggleFavorite(id)}
          style={s.icon}
        >
          <Star
            size={23}
            color={isFavorite(id) ? '#00EFAD' : 'white'}
            fill={isFavorite(id) ? '#00EFAD' : 'transparent'}
          />
        </Pressable>
      </View>
      {isPending ? (
        <ActivityIndicator color="#00EFAD" />
      ) : error ? (
        <Pressable onPress={() => void refetch()}>
          <Text style={s.message}>{hh('leagueInfo.retry')}</Text>
        </Pressable>
      ) : !data ? (
        <Text style={s.message}>{hh('leagueInfo.unavailable')}</Text>
      ) : (
        <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 24 }]}>
          <LinearGradient colors={['#F3F4FC', '#CCD0E2']} style={s.hero}>
            <Svg
              width="100%"
              height={146}
              viewBox="0 0 320 146"
              preserveAspectRatio="none"
              style={s.geometry}
              pointerEvents="none"
              accessible={false}
            >
              <Defs>
                <SvgGradient id="leagueInfoRibbon" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor="#350647" />
                  <Stop offset="0.6" stopColor="#69158D" />
                  <Stop offset="1" stopColor="#A750C6" stopOpacity={0.2} />
                </SvgGradient>
              </Defs>
              <Polygon
                points="222,0 320,0 320,146 273,80 300,87 253,26 240,30"
                fill="url(#leagueInfoRibbon)"
              />
              <Polygon points="246,0 270,0 320,65 320,102" fill="#8B35B1" opacity={0.34} />
              <Polygon points="274,0 291,0 320,35 320,58" fill="#35104F" opacity={0.6} />
            </Svg>
            <View style={s.identity}>
              {data.logo ? (
                <Image source={{ uri: data.logo }} contentFit="contain" style={s.logo} />
              ) : (
                <Trophy size={72} color="#380848" />
              )}
              <View style={s.nameWrap}>
                <Text style={s.name}>{data.name}</Text>
                <View style={s.country}>
                  {data.countryFlag ? (
                    <Image source={{ uri: data.countryFlag }} style={s.flag} />
                  ) : null}
                  <Text style={s.countryText}>{country}</Text>
                </View>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(leagueEntryHref(id))}
              style={({ pressed }) => [s.cta, { opacity: pressed ? 0.75 : 1 }]}
            >
              <Text style={s.ctaText}>{hh('leagueInfo.cta')}</Text>
              <ChevronRight color="#00EFAD" size={18} />
            </Pressable>
          </LinearGradient>
          <View style={s.stats}>
            <View style={s.stat}>
              <CalendarDays color="#BCD8F8" size={25} />
              <View style={s.statText}>
                <Text numberOfLines={1} adjustsFontSizeToFit style={s.label}>
                  {hh('leagueInfo.currentSeason')}
                </Text>
                <Text numberOfLines={1} adjustsFontSizeToFit style={s.value}>
                  {data.currentSeasonName ?? hh('leagueInfo.unavailable')}
                </Text>
              </View>
            </View>
            <View style={s.stat}>
              <Users color="#BCD8F8" size={27} />
              <View style={s.statText}>
                <Text style={s.label}>{hh('leagueInfo.rows.teams')}</Text>
                <Text style={s.value}>{data.teamsCount ?? hh('leagueInfo.unavailable')}</Text>
              </View>
            </View>
          </View>
          <Text style={s.section}>{hh('leagueInfo.section')}</Text>
          <Text style={s.description}>
            {hh(
              `leagueInfo.editorial.${Number(id)}`,
              hh('leagueInfo.editorialFallback', undefined, { league: data.name }),
            )}
          </Text>
          <View style={s.table}>
            {rows.map(({ label, value, Icon, logo }, index) => (
              <View key={label} style={[s.row, index > 0 && s.divider]}>
                <Icon color="#BCD8F8" size={20} />
                <Text style={s.rowLabel}>{label}</Text>
                <View style={s.rowValueWrap}>
                  {logo ? (
                    <Image source={{ uri: logo }} contentFit="contain" style={s.championLogo} />
                  ) : null}
                  <Text style={s.rowValue}>{value}</Text>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  championLogo: { height: 25, marginRight: 7, width: 25 },
  content: { gap: 10, paddingHorizontal: 16 },
  country: { alignItems: 'center', flexDirection: 'row', gap: 8, marginTop: 7 },
  countryText: { color: '#102035', fontSize: 12 },
  cta: {
    alignItems: 'center',
    backgroundColor: '#00232C',
    borderColor: '#00EFAD',
    borderRadius: 25,
    borderWidth: 1.5,
    elevation: 6,
    flexDirection: 'row',
    gap: 4,
    justifyContent: 'center',
    marginTop: 8,
    minHeight: 40,
    shadowColor: '#00EFAD',
    shadowOpacity: 0.8,
    shadowRadius: 12,
  },
  ctaText: { color: '#00EFAD', fontSize: 13, fontWeight: '600' },
  description: { color: '#B7C9E2', fontSize: 12, lineHeight: 18 },
  divider: { borderTopColor: '#143044', borderTopWidth: StyleSheet.hairlineWidth },
  flag: { height: 16, width: 23 },
  geometry: {
    position: 'absolute',
    right: 0,
    top: 0,
  },
  header: { alignItems: 'center', flexDirection: 'row', paddingBottom: 10, paddingHorizontal: 12 },
  heading: { color: '#F4F6FF', flex: 1, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  hero: {
    borderColor: '#9774AB',
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    padding: 12,
  },
  icon: { alignItems: 'center', height: 44, justifyContent: 'center', width: 44 },
  identity: { alignItems: 'center', flexDirection: 'row', gap: 14, minHeight: 90 },
  label: { color: '#ABC1DA', fontSize: 10 },
  logo: { height: 82, width: 78 },
  message: { color: 'white', padding: 24 },
  name: { color: '#081020', fontSize: 17, fontWeight: '700' },
  nameWrap: { flex: 1, paddingRight: 24 },
  root: { backgroundColor: '#020B15', flex: 1 },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  rowLabel: { color: '#D5DFEE', flex: 1, fontSize: 11 },
  rowValue: { color: '#F4F6FF', fontSize: 12, textAlign: 'right' },
  rowValueWrap: {
    alignItems: 'center',
    flex: 1.25,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  section: { color: '#F4F6FF', fontSize: 14, fontWeight: '600', marginTop: 1 },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,8,18,0.84)' },
  stat: {
    alignItems: 'center',
    backgroundColor: '#041422',
    borderColor: '#16455D',
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    minHeight: 58,
    paddingHorizontal: 10,
  },
  statText: { flex: 1 },
  stats: { flexDirection: 'row', gap: 12 },
  table: {
    backgroundColor: '#031320',
    borderColor: '#123349',
    borderRadius: 15,
    borderWidth: 1,
    overflow: 'hidden',
  },
  value: { color: '#F2F5FF', fontSize: 15, fontWeight: '600', marginTop: 4 },
});
