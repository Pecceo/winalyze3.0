import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import type { App11Area } from '../services/app11Catalog';
import type { App11MetricFilters, App11VenueFilter } from '../services/app11Session';

export type App11FilterOption = { id: string; label: string };

export type App11FilterPanelCopy = {
  title: string;
  activeSummary: (count: number) => string;
  roleLabel: string;
  clubLabel: string;
  venueLabel: string;
  allRoles: string;
  allClubs: string;
  clear: string;
  venueOptions: Record<App11VenueFilter, string>;
};

export type App11FilterPanelProps = {
  area: App11Area;
  expanded: boolean;
  filters: App11MetricFilters;
  roles?: readonly App11FilterOption[];
  clubs?: readonly App11FilterOption[];
  onExpandedChange: (expanded: boolean) => void;
  onChange: (changes: Partial<App11MetricFilters>) => void;
  copy: App11FilterPanelCopy;
  testID?: string;
};

export function App11FilterPanel({
  area,
  expanded,
  filters,
  roles = [],
  clubs = [],
  onExpandedChange,
  onChange,
  copy,
  testID = 'league.statistics.app11.filters',
}: App11FilterPanelProps) {
  const theme = useAppTheme();
  const activeCount =
    Number(filters.roleId !== null) +
    Number(filters.clubId !== null) +
    Number(area === 'teams' && filters.venue !== 'all') +
    Number(filters.sample !== 'all');
  const styles = useMemo(
    () => ({
      chip: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.pill,
        borderWidth: 1,
        justifyContent: 'center' as const,
        minHeight: 42,
        paddingHorizontal: theme.spacing.md,
      },
      chipActive: { backgroundColor: theme.colors.accent, borderColor: theme.colors.accent },
      chipLabel: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.xs },
      chipLabelActive: { color: theme.colors.textPrimary, fontFamily: theme.fonts.semibold },
      chips: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: theme.spacing.xs },
      content: { gap: theme.spacing.md, padding: theme.spacing.md },
      header: {
        alignItems: 'center' as const,
        flexDirection: 'row' as const,
        justifyContent: 'space-between' as const,
        minHeight: 52,
        paddingHorizontal: theme.spacing.md,
      },
      label: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
        marginBottom: theme.spacing.xs,
      },
      panel: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        marginVertical: theme.spacing.sm,
        overflow: 'hidden' as const,
      },
      summary: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.xs },
      title: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      },
    }),
    [theme],
  );

  function option(id: string | null, label: string, selected: boolean, onPress: () => void) {
    return (
      <Pressable
        key={id ?? 'all'}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={onPress}
        style={[styles.chip, selected ? styles.chipActive : null]}
        testID={`${testID}.option.${id ?? 'all'}`}
      >
        <Text style={[styles.chipLabel, selected ? styles.chipLabelActive : null]}>{label}</Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.panel} testID={testID}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => onExpandedChange(!expanded)}
        style={styles.header}
        testID={`${testID}.toggle`}
      >
        <Text style={styles.title}>{copy.title}</Text>
        <Text style={styles.summary}>{copy.activeSummary(activeCount)}</Text>
      </Pressable>
      {expanded ? (
        <View style={styles.content}>
          {area === 'players' ? (
            <View>
              <Text style={styles.label}>{copy.roleLabel}</Text>
              <View style={styles.chips}>
                {option(null, copy.allRoles, filters.roleId === null, () =>
                  onChange({ roleId: null }),
                )}
                {roles.map((role) =>
                  option(role.id, role.label, filters.roleId === role.id, () =>
                    onChange({ roleId: role.id }),
                  ),
                )}
              </View>
            </View>
          ) : null}
          {area === 'players' ? (
            <View>
              <Text style={styles.label}>{copy.clubLabel}</Text>
              <View style={styles.chips}>
                {option(null, copy.allClubs, filters.clubId === null, () =>
                  onChange({ clubId: null }),
                )}
                {clubs.map((club) =>
                  option(club.id, club.label, filters.clubId === club.id, () =>
                    onChange({ clubId: club.id }),
                  ),
                )}
              </View>
            </View>
          ) : null}
          {area === 'teams' ? (
            <View>
              <Text style={styles.label}>{copy.venueLabel}</Text>
              <View style={styles.chips}>
                {(['all', 'home', 'away'] as const).map((venue) =>
                  option(venue, copy.venueOptions[venue], filters.venue === venue, () =>
                    onChange({ venue }),
                  ),
                )}
              </View>
            </View>
          ) : null}
          {activeCount > 0 ? (
            <View style={styles.chips}>
              {option('clear', copy.clear, false, () =>
                onChange({ roleId: null, clubId: null, venue: 'all', sample: 'all' }),
              )}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
