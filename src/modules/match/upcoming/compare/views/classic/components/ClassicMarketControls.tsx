import { ChevronDown, ChevronUp } from 'lucide-react-native';
import React from 'react';
import { Pressable, View } from 'react-native';

import { Text, type AppTheme } from '@/core/theme';
import type { TeamSide } from '@/modules/match/upcoming/classic';
import { mc } from '@/modules/match/upcoming/compare/i18n/register';
import type {
  ClassicMarketKey,
  ClassicMatchLinePreset,
  ClassicMultigolPreset,
  ClassicTeamLinePreset,
} from '@/shared/markets/types';

import { MATCH_LINES_FULL, MULTIGOL_LINES, TEAM_LINES_FULL } from '../constants';
import type { ClassicCompareStyles } from '../styles';
import type {
  ComboChanceMarketKey,
  ComboChanceOption,
  ComboMarketKey,
  ComboOption,
  UoPeriod,
} from '../types';

type ComboMenuOption = ComboOption | ComboChanceOption;

type Props = {
  styles: ClassicCompareStyles;
  theme: AppTheme;
  selectedMarket: ClassicMarketKey;
  isComboMarket: boolean;
  uoPeriod: UoPeriod;
  setUoPeriod: (period: UoPeriod) => void;
  activeMatchLines: ClassicMatchLinePreset[];
  activeTeamLines: ClassicTeamLinePreset[];
  matchLine: ClassicMatchLinePreset;
  setMatchLine: (line: ClassicMatchLinePreset) => void;
  teamLine: ClassicTeamLinePreset;
  setTeamLine: (line: ClassicTeamLinePreset) => void;
  multigolLine: ClassicMultigolPreset;
  setMultigolLine: (line: ClassicMultigolPreset) => void;
  isComboMenuOpen: boolean;
  setIsComboMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  comboMenuOptions: ComboMenuOption[];
  selectedComboMenuLabel: string;
  comboKey: ComboMarketKey;
  setComboKey: (key: ComboMarketKey) => void;
  comboChanceKey: ComboChanceMarketKey;
  setComboChanceKey: (key: ComboChanceMarketKey) => void;
  comboOption: ComboOption;
  comboChanceOption: ComboChanceOption;
  comboUoLines: ClassicMatchLinePreset[];
  comboSegnaSide: TeamSide;
  setComboSegnaSide: (side: TeamSide) => void;
  homeTeamName: string;
  awayTeamName: string;
};

export function ClassicMarketControls({
  styles,
  theme,
  selectedMarket,
  isComboMarket,
  uoPeriod,
  setUoPeriod,
  activeMatchLines,
  activeTeamLines,
  matchLine,
  setMatchLine,
  teamLine,
  setTeamLine,
  multigolLine,
  setMultigolLine,
  isComboMenuOpen,
  setIsComboMenuOpen,
  comboMenuOptions,
  selectedComboMenuLabel,
  comboKey,
  setComboKey,
  comboChanceKey,
  setComboChanceKey,
  comboOption,
  comboChanceOption,
  comboUoLines,
  comboSegnaSide,
  setComboSegnaSide,
  homeTeamName,
  awayTeamName,
}: Props) {
  return (
    <>
      {selectedMarket === 'uo_match' || selectedMarket === 'uo_team' ? (
        <View style={styles.periodToggleRow}>
          <Text style={styles.periodToggleLabel}>{mc('classic.controls.period', 'Periodo')}</Text>
          <View style={styles.periodToggleWrap}>
            <Pressable
              onPress={() => setUoPeriod('full')}
              accessibilityRole="button"
              accessibilityLabel={mc('classic.controls.uo_match_label', 'Partita intera')}
              accessibilityState={{ selected: uoPeriod === 'full' }}
              style={({ pressed }) => [
                styles.periodToggleChip,
                uoPeriod === 'full' && styles.periodToggleChipActive,
                pressed && styles.lineChipPressed,
              ]}
            >
              <Text
                style={[
                  styles.periodToggleChipLabel,
                  uoPeriod === 'full' && styles.periodToggleChipLabelActive,
                ]}
              >
                {mc('classic.controls.uo_full_label', 'Match')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setUoPeriod('first_half')}
              accessibilityRole="button"
              accessibilityLabel={mc('classic.controls.uo_first_half_label', 'Primo tempo')}
              accessibilityState={{ selected: uoPeriod === 'first_half' }}
              style={({ pressed }) => [
                styles.periodToggleChip,
                uoPeriod === 'first_half' && styles.periodToggleChipActive,
                pressed && styles.lineChipPressed,
              ]}
            >
              <Text
                style={[
                  styles.periodToggleChipLabel,
                  uoPeriod === 'first_half' && styles.periodToggleChipLabelActive,
                ]}
              >
                {mc('classic.controls.uo_1t_label', '1T')}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {selectedMarket === 'uo_match' ? (
        <View style={styles.linesRow}>
          {activeMatchLines.map((line) => {
            const selected = line === matchLine;
            return (
              <Pressable
                key={`match-line-${line}`}
                onPress={() => setMatchLine(line)}
                accessibilityRole="button"
                accessibilityLabel={mc('classic.controls.line_match', 'Linea {{line}}', { line })}
                accessibilityState={{ selected }}
                style={({ pressed }) => [
                  styles.lineChip,
                  selected && styles.lineChipActive,
                  pressed && styles.lineChipPressed,
                ]}
              >
                <Text style={[styles.lineChipLabel, selected && styles.lineChipLabelActive]}>
                  {line}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {selectedMarket === 'uo_team' ? (
        <View style={styles.linesRow}>
          {activeTeamLines.map((line) => {
            const selected = line === teamLine;
            return (
              <Pressable
                key={`team-line-${line}`}
                onPress={() => setTeamLine(line)}
                accessibilityRole="button"
                accessibilityLabel={mc('classic.controls.line_team', 'Linea squadra {{line}}', {
                  line,
                })}
                accessibilityState={{ selected }}
                style={({ pressed }) => [
                  styles.lineChip,
                  selected && styles.lineChipActive,
                  pressed && styles.lineChipPressed,
                ]}
              >
                <Text style={[styles.lineChipLabel, selected && styles.lineChipLabelActive]}>
                  {line}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {selectedMarket === 'multigol_match' || selectedMarket === 'multigol_team' ? (
        <View style={[styles.linesRow, styles.multigolLinesRow]}>
          {MULTIGOL_LINES.map((line) => {
            const selected = line === multigolLine;
            return (
              <Pressable
                key={`multigol-line-${line}`}
                onPress={() => setMultigolLine(line)}
                accessibilityRole="button"
                accessibilityLabel={mc(
                  'classic.controls.line_multigol',
                  'Linea multigol {{line}}',
                  {
                    line,
                  },
                )}
                accessibilityState={{ selected }}
                style={({ pressed }) => [
                  styles.lineChip,
                  selected && styles.lineChipActive,
                  pressed && styles.lineChipPressed,
                ]}
              >
                <Text style={[styles.lineChipLabel, selected && styles.lineChipLabelActive]}>
                  {line}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {isComboMarket ? (
        <View style={styles.comboDropdownWrap}>
          <Pressable
            onPress={() => setIsComboMenuOpen((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel={
              selectedMarket === 'combo_chance'
                ? mc('classic.comboChance.selector', 'Seleziona combo chance')
                : mc('classic.combo.selector', 'Seleziona combo')
            }
            style={({ pressed }) => [
              styles.comboDropdownTrigger,
              pressed && styles.comboDropdownPressed,
            ]}
          >
            <Text style={styles.comboDropdownLabel} numberOfLines={1} adjustsFontSizeToFit>
              {selectedComboMenuLabel}
            </Text>
            {isComboMenuOpen ? (
              <ChevronUp size={16} color={theme.colors.textSecondary} />
            ) : (
              <ChevronDown size={16} color={theme.colors.textSecondary} />
            )}
          </Pressable>

          {isComboMenuOpen ? (
            <View style={styles.comboDropdownMenu}>
              {comboMenuOptions.map((option) => {
                const selected =
                  selectedMarket === 'combo_chance'
                    ? option.key === comboChanceKey
                    : option.key === comboKey;

                return (
                  <Pressable
                    key={option.key}
                    onPress={() => {
                      if (selectedMarket === 'combo_chance') {
                        setComboChanceKey(option.key as ComboChanceMarketKey);
                      } else {
                        setComboKey(option.key as ComboMarketKey);
                      }
                      setIsComboMenuOpen(false);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={({ pressed }) => [
                      styles.comboDropdownItem,
                      selected && styles.comboDropdownItemActive,
                      pressed && styles.comboDropdownPressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.comboDropdownItemLabel,
                        selected && styles.comboDropdownItemLabelActive,
                      ]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {selectedMarket === 'combo_base' && comboOption.requiresSegnaSide ? (
            <View style={styles.comboSegnaToggleWrap}>
              <Pressable
                onPress={() => setComboSegnaSide('home')}
                accessibilityRole="button"
                accessibilityLabel={homeTeamName}
                accessibilityState={{ selected: comboSegnaSide === 'home' }}
                style={({ pressed }) => [
                  styles.comboSegnaToggleChip,
                  comboSegnaSide === 'home' && styles.comboSegnaToggleChipActive,
                  pressed && styles.lineChipPressed,
                ]}
              >
                <Text
                  style={[
                    styles.comboSegnaToggleLabel,
                    comboSegnaSide === 'home' && styles.comboSegnaToggleLabelActive,
                  ]}
                  numberOfLines={1}
                >
                  {homeTeamName}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setComboSegnaSide('away')}
                accessibilityRole="button"
                accessibilityLabel={awayTeamName}
                accessibilityState={{ selected: comboSegnaSide === 'away' }}
                style={({ pressed }) => [
                  styles.comboSegnaToggleChip,
                  comboSegnaSide === 'away' && styles.comboSegnaToggleChipActive,
                  pressed && styles.lineChipPressed,
                ]}
              >
                <Text
                  style={[
                    styles.comboSegnaToggleLabel,
                    comboSegnaSide === 'away' && styles.comboSegnaToggleLabelActive,
                  ]}
                  numberOfLines={1}
                >
                  {awayTeamName}
                </Text>
              </Pressable>
            </View>
          ) : null}

          {selectedMarket === 'combo_base' && comboOption.requiresUoLine ? (
            <View style={styles.linesRow}>
              {(comboOption.requiresUoLine === 'team' ? TEAM_LINES_FULL : comboUoLines).map(
                (line) => {
                  const selected =
                    comboOption.requiresUoLine === 'team' ? line === teamLine : line === matchLine;
                  return (
                    <Pressable
                      key={`combo-line-${line}`}
                      onPress={() => {
                        if (comboOption.requiresUoLine === 'team') {
                          setTeamLine(line as ClassicTeamLinePreset);
                        } else {
                          setMatchLine(line as ClassicMatchLinePreset);
                        }
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Linea combo ${line}`}
                      accessibilityState={{ selected }}
                      style={({ pressed }) => [
                        styles.lineChip,
                        selected && styles.lineChipActive,
                        pressed && styles.lineChipPressed,
                      ]}
                    >
                      <Text style={[styles.lineChipLabel, selected && styles.lineChipLabelActive]}>
                        {line}
                      </Text>
                    </Pressable>
                  );
                },
              )}
            </View>
          ) : null}

          {selectedMarket === 'combo_chance' && comboChanceOption.requiresUoLine ? (
            <View style={styles.linesRow}>
              {MATCH_LINES_FULL.map((line) => {
                const selected = line === matchLine;
                return (
                  <Pressable
                    key={`combo-chance-line-${line}`}
                    onPress={() => setMatchLine(line)}
                    accessibilityRole="button"
                    accessibilityLabel={`Linea combo chance ${line}`}
                    accessibilityState={{ selected }}
                    style={({ pressed }) => [
                      styles.lineChip,
                      selected && styles.lineChipActive,
                      pressed && styles.lineChipPressed,
                    ]}
                  >
                    <Text style={[styles.lineChipLabel, selected && styles.lineChipLabelActive]}>
                      {line}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {selectedMarket === 'combo_base' && comboOption.requiresMultigolLine ? (
            <View style={[styles.linesRow, styles.multigolLinesRow]}>
              {MULTIGOL_LINES.map((line) => {
                const selected = line === multigolLine;
                return (
                  <Pressable
                    key={`combo-multigol-${line}`}
                    onPress={() => setMultigolLine(line)}
                    accessibilityRole="button"
                    accessibilityLabel={`Linea multigol ${line}`}
                    accessibilityState={{ selected }}
                    style={({ pressed }) => [
                      styles.lineChip,
                      selected && styles.lineChipActive,
                      pressed && styles.lineChipPressed,
                    ]}
                  >
                    <Text style={[styles.lineChipLabel, selected && styles.lineChipLabelActive]}>
                      {line}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>
      ) : null}
    </>
  );
}
