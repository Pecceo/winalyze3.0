// File: src/modules/leagues/quotes/components/OddsList.tsx
// Descrizione: Container quote market-aware. Normalizza le righe in outcome coerenti tra
//   bookmaker e sceglie la presentazione: chip linea + card (standard) o lista con ricerca
//   (mercati giocatore). Neutralizza name null / sort_order con offset / linee su total|handicap.
// Responsabilità: Orchestrazione presentazionale su OddsRow[] + tipo mercato.

import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import type { Category } from '../constants/domain';
import { lq } from '../i18n/register';
import type { OddsRow } from '../services/schemas';
import { buildOutcomeView, formatLine, type OutcomeGroup } from '../utils/outcomeModel';

import { LineChips } from './LineChips';
import { OutcomeCard } from './OutcomeCard';
import { PlayerOddsList } from './PlayerOddsList';

type Props = {
  items: OddsRow[];
  marketId?: string | number | null | undefined;
  category?: Category | null | undefined;
};

function outcomeChipLabel(group: OutcomeGroup, kind: string): string {
  if (group.line === null || group.line === undefined) return group.notation;
  if (kind === 'handicap') return `${group.notation} ${formatLine(group.line, 'handicap')}`;
  if (kind === 'over_under') return `${group.notation} ${group.line}`;
  return group.notation;
}

export function OddsList({ items, marketId, category }: Props) {
  const view = useMemo(
    () => buildOutcomeView({ marketId, category, rows: items }),
    [category, items, marketId],
  );

  const [selectedLine, setSelectedLine] = useState<number | null>(view.mainLine);

  useEffect(() => {
    setSelectedLine((current) =>
      current !== null && view.lines.includes(current) ? current : view.mainLine,
    );
  }, [view.lines, view.mainLine]);

  if (view.kind === 'player') {
    return <PlayerOddsList groups={view.groups} />;
  }

  const displayedGroups = view.hasLines
    ? view.groups.filter((group) => group.line === selectedLine)
    : view.groups;

  return (
    <View testID="quotes.oddsList">
      {view.hasLines ? (
        <LineChips
          label={lq('line.label', 'Linea')}
          lines={view.lines}
          value={selectedLine}
          format={(line) => formatLine(line, view.kind)}
          onChange={setSelectedLine}
        />
      ) : null}

      {displayedGroups.map((group) => (
        <OutcomeCard
          key={group.key}
          chipLabel={outcomeChipLabel(group, view.kind)}
          tone={group.tone}
          best={group.best}
          books={group.books}
          isBestValue={group.isBestValue}
          testID={`quotes.outcome.${group.key}`}
        />
      ))}
    </View>
  );
}
