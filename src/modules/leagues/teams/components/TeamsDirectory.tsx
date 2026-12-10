import { Shield } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import { Image } from '@/shared/components/SafeImage';
import { isRemoteImageSourceAllowed } from '@/shared/media/rightsSafeRemoteMedia';

import type { TeamDirectoryRow } from '../hooks/useTeamsDirectory';
import { lt } from '../i18n/register';

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase();

function Logo({ uri }: { uri: string | null }) {
  const [failed, setFailed] = useState(false);
  return uri && !failed && isRemoteImageSourceAllowed({ uri }) ? (
    <Image
      source={{ uri }}
      testID="team.logo.image"
      style={styles.logo}
      contentFit="contain"
      onError={() => setFailed(true)}
    />
  ) : (
    <View testID="team.logo.fallback">
      <Shield size={34} color="#9baebd" strokeWidth={1.3} />
    </View>
  );
}

function formItems(form: string | null) {
  return (form ?? '')
    .slice(0, 5)
    .split('')
    .reverse()
    .filter((v) => ['W', 'D', 'L'].includes(v));
}

export function TeamsDirectory({
  rows,
  onTeamPress,
  standingsLoading,
  standingsError,
  ambiguous,
  onRetry,
}: {
  rows: TeamDirectoryRow[];
  onTeamPress: (id: string) => void;
  standingsLoading?: boolean;
  standingsError?: boolean;
  ambiguous?: boolean;
  onRetry?: () => void;
}) {
  const [search, setSearch] = useState('');
  const { width, fontScale } = useWindowDimensions();
  const columns = width < 360 || fontScale > 1.3 ? 1 : 2;
  const filtered = useMemo(
    () => rows.filter((row) => fold(row.name).includes(fold(search.trim()))),
    [rows, search],
  );
  const labels = {
    W: lt('form.winShort', 'V'),
    D: lt('form.drawShort', 'N'),
    L: lt('form.lossShort', 'P'),
  };
  const descriptions = {
    W: lt('form.win', 'Vittoria'),
    D: lt('form.draw', 'Pareggio'),
    L: lt('form.loss', 'Sconfitta'),
  };
  return (
    <View style={styles.container} testID="teams.directory">
      <TextInput
        value={search}
        onChangeText={setSearch}
        style={styles.search}
        placeholder={lt('search', 'Cerca squadra...')}
        placeholderTextColor="#a7b7c5"
        accessibilityLabel={lt('search', 'Cerca squadra...')}
      />
      {standingsError ? (
        <Pressable onPress={onRetry} accessibilityRole="button">
          <Text style={styles.notice}>
            {lt('standingsError', 'Classifica non disponibile. Tocca per riprovare.')}
          </Text>
        </Pressable>
      ) : null}
      {!standingsError && ambiguous ? (
        <Text style={styles.notice}>
          {lt(
            'standingsPartial',
            'Alcune informazioni di classifica non sono disponibili per questa stagione.',
          )}
        </Text>
      ) : null}
      {standingsLoading ? (
        <Text style={styles.notice}>{lt('standingsLoading', 'Caricamento classifica...')}</Text>
      ) : null}
      <Text style={styles.count}>
        {lt('count', '{{count}} squadre', { count: filtered.length })}
      </Text>
      <FlatList
        key={columns}
        data={filtered}
        numColumns={columns}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View>
            <Text style={styles.empty}>
              {lt('noResults', 'Nessuna squadra corrisponde alla ricerca.')}
            </Text>
            <Pressable onPress={() => setSearch('')} accessibilityRole="button">
              <Text style={styles.empty}>{lt('clearSearch', 'Cancella ricerca')}</Text>
            </Pressable>
          </View>
        }
        renderItem={({ item }) => {
          const form = formItems(item.form);
          const meta = [
            item.groupName,
            item.position === null ? null : `${item.position}°`,
            item.points === null ? null : `${item.points} pt`,
          ]
            .filter(Boolean)
            .join(' · ');
          return (
            <Pressable
              onPress={() => onTeamPress(item.id)}
              accessibilityRole="button"
              accessibilityLabel={[
                item.name,
                meta,
                ...form.map((value) => descriptions[value as keyof typeof descriptions]),
              ]
                .filter(Boolean)
                .join(', ')}
              style={[styles.card, columns === 2 && styles.half]}
              testID={`team-card-${item.id}`}
            >
              <View style={styles.logoWrap}>
                <Logo key={item.logo ?? 'missing'} uri={item.logo} />
              </View>
              <View style={styles.info}>
                <Text style={styles.name}>{item.name}</Text>
                {item.groupName ? <Text style={styles.meta}>{item.groupName}</Text> : null}
                {item.position !== null || item.points !== null ? (
                  <Text style={styles.meta}>
                    {[
                      item.position === null ? null : `${item.position}°`,
                      item.points === null ? null : `${item.points} pt`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                ) : null}
                {form.length ? (
                  <View style={styles.form}>
                    {form.map((value, index) => (
                      <Text
                        key={index}
                        style={[
                          styles.chip,
                          value === 'W' ? styles.win : value === 'D' ? styles.draw : styles.loss,
                        ]}
                      >
                        {labels[value as keyof typeof labels]}
                      </Text>
                    ))}
                  </View>
                ) : null}
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const colors = {
  surface: '#112330',
  border: '#294456',
  text: '#eaf2f4',
  muted: '#b3c5d0',
  secondary: '#b4c9d7',
  primary: '#f1f5f8',
  notice: '#132c3d',
  noticeText: '#b8cbd8',
  searchBorder: '#334d5c',
  win: '#183b35',
  draw: '#443b2b',
  loss: '#442e36',
};

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    margin: 3,
    minHeight: 82,
    padding: 8,
  },
  chip: {
    borderRadius: 3,
    color: colors.text,
    fontSize: 10,
    fontWeight: '600',
    paddingHorizontal: 3,
  },
  container: { flex: 1, paddingHorizontal: 12 },
  count: { color: colors.muted, marginVertical: 8 },
  draw: { backgroundColor: colors.draw },
  empty: { color: colors.secondary, marginTop: 30, textAlign: 'center' },
  form: { flexDirection: 'row', flexWrap: 'wrap', gap: 2, marginTop: 3 },
  half: { flex: 0, width: '48%' },
  info: { flex: 1 },
  list: { paddingBottom: 20 },
  logo: { height: 42, width: 42 },
  logoWrap: { alignItems: 'center', justifyContent: 'center', marginRight: 8, width: 48 },
  loss: { backgroundColor: colors.loss },
  meta: { color: colors.secondary, fontSize: 12 },
  name: { color: colors.primary, fontSize: 15, fontWeight: '700' },
  notice: {
    backgroundColor: colors.notice,
    borderRadius: 8,
    color: colors.noticeText,
    marginTop: 8,
    padding: 10,
  },
  search: {
    backgroundColor: colors.surface,
    borderColor: colors.searchBorder,
    borderRadius: 16,
    borderWidth: 1,
    color: colors.primary,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  win: { backgroundColor: colors.win },
});
