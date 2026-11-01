import { useRouter } from 'expo-router';
import { ArrowLeftRight, ArrowRight, Info, Play, RotateCw } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';

import { getLocale } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';
import { HomeBackground } from '@/modules/homepage/home/components/HomeBackground';
import { HomeHeader } from '@/modules/homepage/home/components/HomeHeader';
import { useHomepagePerfOpen } from '@/modules/homepage/shared/hooks/useHomepagePerfOpen';
import { matchEntryHref } from '@/shared/navigation/detailRoutes';

import { DuelTeamPicker } from '../components/DuelTeamPicker';
import { DuelTeamSlot, reasonText } from '../components/DuelTeamSlot';
import { useDuelPreparation } from '../hooks/useDuelPreparation';
import { hd, registerHomepageDuelsI18n } from '../i18n/register';
import { fetchOfficialFixture, type OfficialFixture, type Side } from '../services/preparation';

import { preparationStyles } from './preparationStyles';

export function DuelsTeamsScreen() {
  registerHomepageDuelsI18n();
  const theme = useAppTheme();
  const router = useRouter();
  const design = useMemo(() => preparationStyles(theme), [theme]);
  const pickerDesign = useMemo(() => preparationStyles(theme, 'picker'), [theme]);
  const { styles: s, colors: c } = design;
  const { state, session, ready } = useDuelPreparation();
  const [side, setSide] = useState<Side | null>(null);
  const [fixture, setFixture] = useState<{ key: string; data: OfficialFixture } | null>(null);
  const home = state.home.team,
    away = state.away.team;
  const pairKey =
    ready && home && away
      ? `${state.revision}:${home.teamId}:${away.teamId}:${home.leagueId}:${away.leagueId}:${home.seasonId}:${away.seasonId}`
      : '';
  const official = fixture?.key === pairKey ? fixture.data : null;
  const complete = !!home && !!away;
  useHomepagePerfOpen({
    analyticsEvent: 'Homepage.Duels.Perf.Open',
    loading: false,
    scope: 'homepage.duels',
    status: 'success',
    metrics: { selectedCount: Number(!!home) + Number(!!away) },
  });
  useEffect(() => {
    if (!pairKey || !home || !away) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    void fetchOfficialFixture(home, away, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted && data) setFixture({ key: pairKey, data });
      })
      .catch(() => {
        /* Optional evidence cannot block the free duel. */
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      controller.abort();
      clearTimeout(timeout);
    };
  }, [pairKey, home, away]);
  const feedback =
    state.feedback === 'failed'
      ? hd(
          'preparation.failed',
          'Preparazione non riuscita. La coppia è conservata: riprova o modifica la selezione.',
        )
      : state.feedback === 'unavailable'
        ? hd(
            'preparation.unavailable',
            'Coppia verificata e preparata. L’apertura del confronto non è ancora disponibile.',
          )
        : state.feedback === 'prepared'
          ? hd('preparation.prepared', 'Duello preparato.')
          : '';
  return (
    <View style={s.root} testID="screen.home.duels">
      <HomeBackground />
      <ScrollView
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
        testID="duelsTeams.scroll"
      >
        <HomeHeader />
        <View style={s.introRow}>
          <Text style={s.subtitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {hd('preparation.subtitle', 'Seleziona due squadre per confrontarle')}
          </Text>
        </View>
        <View style={s.pair}>
          <DuelTeamSlot
            side="home"
            slot={state.home}
            design={design}
            disabled={state.busy}
            onEdit={() => setSide('home')}
            onRemove={() => session.remove('home')}
            onRetry={() => void session.refresh()}
          />
          <View style={s.middle}>
            <Pressable
              style={[s.iconButton, s.swap, (!complete || state.busy) && s.swapDisabled]}
              disabled={!complete || state.busy}
              onPress={session.swap}
              accessibilityRole="button"
              accessibilityLabel={hd('preparation.swap', 'Inverti Casa e Trasferta')}
              accessibilityState={{ disabled: !complete || state.busy }}
              testID="duel.swap"
            >
              <ArrowLeftRight size={23} color={complete ? c.accent : c.disabled} />
            </Pressable>
          </View>
          <DuelTeamSlot
            side="away"
            slot={state.away}
            design={design}
            disabled={state.busy}
            onEdit={() => setSide('away')}
            onRemove={() => session.remove('away')}
            onRetry={() => void session.refresh()}
          />
        </View>
        {complete && (
          <View style={s.hint}>
            <Info size={16} color={c.muted} />
            <Text style={s.hintText}>
              {hd('preparation.editHint', 'Tocca una squadra per modificarla')}
            </Text>
          </View>
        )}
        {official && home && away && (
          <View testID="duel.official">
            <Pressable
              style={[s.cta, s.officialButton]}
              accessibilityRole="link"
              onPress={() => router.push(matchEntryHref(official.id, { status: official.status }))}
              testID="duel.official.open"
            >
              <View style={s.officialCopy}>
                <Text style={[s.ctaText, s.officialText]} numberOfLines={1} adjustsFontSizeToFit>
                  {hd('preparation.official', 'Partita ufficiale')}
                </Text>
                <Text style={s.officialDate} numberOfLines={1} adjustsFontSizeToFit>
                  {new Date(official.date).toLocaleString(getLocale(), {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </View>
              <ArrowRight size={25} color={c.officialAccent} />
            </Pressable>
          </View>
        )}
        <Pressable
          style={[s.cta, !ready && s.ctaDisabled]}
          disabled={!ready}
          onPress={() => void session.prepare()}
          accessibilityRole="button"
          accessibilityState={{ disabled: !ready, busy: state.busy }}
          testID="duel.start"
        >
          {state.busy ? (
            <ActivityIndicator color={c.accent} />
          ) : !ready ? (
            <Play size={22} color={c.disabled} />
          ) : null}
          <Text style={[s.ctaText, !ready && s.disabledText]}>
            {state.busy
              ? hd('preparation.preparing', 'Preparazione…')
              : hd('preparation.start', 'Avvia Duello')}
          </Text>
          {ready && <ArrowRight size={25} color={c.accent} />}
        </Pressable>
        {(home || away) && (
          <Pressable
            style={s.reset}
            onPress={session.reset}
            disabled={state.busy}
            accessibilityRole="button"
            testID="duel.reset"
          >
            <RotateCw size={15} color={c.muted} />
            <Text style={s.resetText}>{hd('preparation.reset', 'Ricomincia')}</Text>
          </Pressable>
        )}
        {!!feedback && (
          <Text style={s.status} accessibilityLiveRegion="polite" testID="duel.feedback">
            {feedback}
          </Text>
        )}
      </ScrollView>
      {side && (
        <DuelTeamPicker
          key={side}
          side={side}
          context={state.browsing[side]}
          oppositeId={state[side === 'home' ? 'away' : 'home'].team?.teamId}
          design={pickerDesign}
          onClose={() => setSide(null)}
          onBrowse={(context) => session.browse(side, context)}
          onChoose={async (candidate) => {
            const result = await session.choose(side, candidate);
            const slot = session.getSnapshot()[side];
            if (slot.status === 'valid' && slot.team?.teamId === candidate.teamId) {
              setSide(null);
              return null;
            }
            return reasonText(result?.reason);
          }}
        />
      )}
    </View>
  );
}
