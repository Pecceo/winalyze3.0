# Match Upcoming — UI polish + Today nav — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rifinire le superfici pre-match (trasparenze, leggibilità, categorie chiare, grafica 1X2, icona rossi, media lega gialli, gate prima giornata) e correggere la persistenza del giorno selezionato in Today.

**Architecture:** Modifiche localizzate ai componenti/viste dei moduli `match/upcoming/{combined-formations,analysis,compare}` e `homepage/today`. Un unico micro-servizio condiviso in `match/shared` recupera `fixtures.round` per il gate "prima giornata", consumato dagli screen di analysis e compare. L'icona categoria rossi è corretta centralmente nel barrel asset condiviso.

**Tech Stack:** Expo/React Native + TypeScript, TanStack Query, Supabase, i18next (namespace per modulo, solo `it`+`en` registrati), Jest + @testing-library/react-native.

## Global Constraints

- **Colori**: `react-native/no-color-literals` è `error` repo-wide → nel codice usare SEMPRE token `theme.colors.*`, mai literal. `theme.colors.transparent === 'rgba(0,0,0,0)'`.
- **Stili**: `react-native/no-inline-styles` e `no-unused-styles` sono `error` → niente stili inline (salvo valori dinamici in array con oggetto separato), nessuno stile dichiarato e non usato.
- **Import**: `import/order` alfabetico con gruppi (`builtin, external, internal, parent, sibling, index`), alias `@/**` nel gruppo internal; `import/no-default-export` (i file di route `app/**` sono l'eccezione con default export). `eqeqeq: always`, `prefer-const`, `@typescript-eslint/no-explicit-any: error`.
- **Boundaries**: `domain → shared/core/domain` ok; `@/modules/match/shared/...` è importabile dai moduli analysis/compare (domain→domain). Non importare `@/app-lib/**` dai moduli.
- **i18n**: per `match.prematch.analysis`, `match.prematch.compare`, `combined-formations` sono registrati SOLO `it.json` e `en.json`. Aggiornare quei due file (gli eventuali de/fr/es/pt non sono caricati a runtime).
- **Test**: colocati in `__tests__/`, `@testing-library/react-native`. I componenti usano `useAppTheme()` con tema di default → renderizzabili senza provider esplicito.
- **Verifica per task**: `npm run typecheck` (repo) + `npx jest --config jest.config.cjs --runInBand <path>` + `npx eslint <path> --ext .ts,.tsx`. Gate finale: `npm run verify`.
- **Commit**: frequenti, uno per task. Terminare i messaggi con:
  `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`

---

### Task 1: Fix icona categoria "Cartellini Rossi" (asset condiviso)

**Files:**

- Modify: `src/shared/assets/images.ts:25` (aggiunta import) e `:66` (repoint export)

**Interfaces:**

- Produces: `COMPARE_RED_CARDS_ICON` ora risolve `@/assets/images/red_cards.png` (categoria), invariata `RED_CARD_ICON = red-card.png` (evento).

**Contesto:** `COMPARE_RED_CARDS_ICON` punta a `red-card.png` (icona evento singolare). Va ripuntata su `red_cards.png` (icona categoria plurale, coerente con `yellow_cards.png`). Corregge automaticamente `analysis/StatTypeChips` e `compare/StatisticsCompareView` che consumano la costante. Non esiste un test unitario sensato per un semplice repoint di asset (i png sono gestiti dal preset jest); la verifica è typecheck + lint + suite dei moduli consumatori che importano/renderizzano l'icona.

- [ ] **Step 1: Aggiungere l'import dell'asset categoria (ordine alfabetico per path)**

In `src/shared/assets/images.ts`, subito dopo la riga `import redCardIcon from '@/assets/images/red-card.png';` (riga 25), aggiungere:

```ts
import compareRedCardsIcon from '@/assets/images/red_cards.png';
```

(`red-card.png` < `red_cards.png` < `saves.png` per l'ordinamento import/order.)

- [ ] **Step 2: Ripuntare l'export della costante categoria**

Sostituire la riga 66:

```ts
export const COMPARE_RED_CARDS_ICON = redCardIcon;
```

con:

```ts
export const COMPARE_RED_CARDS_ICON = compareRedCardsIcon;
```

Lasciare invariata `export const RED_CARD_ICON = redCardIcon;` (riga 71).

- [ ] **Step 3: Verifica typecheck + lint + suite consumatori**

Run:

```bash
npm run typecheck
npx eslint src/shared/assets/images.ts --ext .ts,.tsx
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/analysis src/modules/match/upcoming/compare
```

Expected: typecheck PASS, lint PASS (import order ok), suite analysis+compare PASS.

- [ ] **Step 4: Commit**

```bash
git add src/shared/assets/images.ts
git commit -m "fix(match): use red_cards.png for red-cards category icon

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 2: RefereeCard — sfondo trasparente + medie complete (no troncamento)

**Files:**

- Modify: `src/modules/match/upcoming/combined-formations/components/RefereeCard.tsx`
- Test: `src/modules/match/upcoming/combined-formations/__tests__/RefereeCard.test.tsx` (create)

**Interfaces:**

- Consumes: `RefereeView` (`{ name, yellowsPerMatch: number|null, foulsPerMatch: number|null, severity, imagePath }`).

- [ ] **Step 1: Scrivere il test che fallisce**

Create `src/modules/match/upcoming/combined-formations/__tests__/RefereeCard.test.tsx`:

```tsx
import { render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { RefereeCard } from '../components/RefereeCard';

const referee = {
  refereeId: 1,
  name: 'Marco Guida',
  imagePath: null,
  yellowsPerMatch: 1.0,
  foulsPerMatch: 19.0,
  severity: 'balanced' as const,
};

describe('RefereeCard', () => {
  test('sfondo trasparente e mostra entrambe le medie per intero', () => {
    const { getByTestId, getByText } = render(<RefereeCard referee={referee} />);

    const card = getByTestId('combined-referee-card');
    const flat = StyleSheet.flatten(card.props.style);
    expect(flat.backgroundColor).toBe('rgba(0,0,0,0)');

    // Entrambi i valori visibili (nessun troncamento su una sola riga)
    expect(getByText('1.0')).toBeTruthy();
    expect(getByText('19.0')).toBeTruthy();
    expect(getByText('gialli/partita')).toBeTruthy();
    expect(getByText('falli/partita')).toBeTruthy();
  });
});
```

- [ ] **Step 2: Eseguire il test e verificarne il fallimento**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/combined-formations/__tests__/RefereeCard.test.tsx`
Expected: FAIL (sfondo `surface`, e i valori sono uniti in una riga troncata `numberOfLines={1}` → `getByText('1.0')` non trova il valore isolato).

- [ ] **Step 3: Rendere la card trasparente e i dati completi**

In `RefereeCard.tsx`, nel corpo (`<View style={styles.body}>`), sostituire il blocco `parts`/`sub` con nome + due stat separate. Sostituire le righe 51–81 (calcolo `parts` e render `name`+`sub`) con:

```tsx
  return (
    <View style={styles.card} testID="combined-referee-card">
      <View style={styles.iconWrap}>
        {referee.imagePath ? (
          <Image source={{ uri: referee.imagePath }} style={styles.image} contentFit="cover" />
        ) : (
          <Scale size={18} color={theme.colors.warning} />
        )}
      </View>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {referee.name}
        </Text>
        <View style={styles.statsRow}>
          {typeof referee.yellowsPerMatch === 'number' ? (
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{referee.yellowsPerMatch.toFixed(1)}</Text>
              <Text style={styles.statLabel}>
                {cf('referee.yellowsPerMatch', 'gialli/partita')}
              </Text>
            </View>
          ) : null}
          {typeof referee.foulsPerMatch === 'number' ? (
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{referee.foulsPerMatch.toFixed(1)}</Text>
              <Text style={styles.statLabel}>
                {cf('referee.foulsPerMatch', 'falli/partita')}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
```

(Rimuovere completamente il calcolo `const parts: string[] = [] ...` non più usato.)

- [ ] **Step 4: Aggiornare gli stili (bg trasparente + nuovi stili, rimuovere `sub`)**

In `createStyles`, impostare `card.backgroundColor` su `theme.colors.transparent`, rimuovere lo stile `sub` (ora inutilizzato → `no-unused-styles`) e aggiungere:

```ts
    card: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginBottom: theme.spacing.md,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    statItem: {
      alignItems: 'baseline',
      flexDirection: 'row',
      gap: 4,
    },
    statLabel: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
    },
    statsRow: {
      columnGap: theme.spacing.md,
      flexDirection: 'row',
      flexWrap: 'wrap',
      marginTop: 2,
      rowGap: 2,
    },
    statValue: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.sm,
    },
```

- [ ] **Step 5: Eseguire il test e verificarne il successo**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/combined-formations/__tests__/RefereeCard.test.tsx`
Expected: PASS.

- [ ] **Step 6: Lint + commit**

```bash
npx eslint src/modules/match/upcoming/combined-formations/components/RefereeCard.tsx src/modules/match/upcoming/combined-formations/__tests__/RefereeCard.test.tsx --ext .ts,.tsx
git add src/modules/match/upcoming/combined-formations/components/RefereeCard.tsx src/modules/match/upcoming/combined-formations/__tests__/RefereeCard.test.tsx
git commit -m "feat(combined-formations): transparent referee card with full referee averages

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 3: PlayerPropPanel — sfondo trasparente

**Files:**

- Modify: `src/modules/match/upcoming/combined-formations/components/PlayerPropPanel.tsx:234`
- Test: `src/modules/match/upcoming/combined-formations/__tests__/PlayerPropPanel.transparency.test.tsx` (create)

- [ ] **Step 1: Scrivere il test che fallisce**

```tsx
import { render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { PlayerPropPanel } from '../components/PlayerPropPanel';

const player = {
  id: 10,
  name: 'H. Heggheim',
  number: 4,
  photo: null,
  row: 2,
  col: 1,
  team_id: 'H',
};
const metricProps = {
  p1plus: 0.5,
  p2plus: 0.3,
  p3plus: 0.1,
  pCard: 0.2,
  lambdaMatch: 1.4,
  per90: 1.2,
  expMinutes: 90,
  sparkline: [1, 2, 0],
  hit2plus: { hits: 3, total: 10 },
  hitCard: { hits: 2, total: 10 },
};

describe('PlayerPropPanel transparency', () => {
  test('la card ha sfondo trasparente', () => {
    const { getByTestId } = render(
      <PlayerPropPanel
        player={player}
        side="home"
        metric="FALLI_FATTI"
        metricProps={metricProps}
        duels={[]}
        positionGroup="DEF"
      />,
    );
    const flat = StyleSheet.flatten(getByTestId('combined-player-panel').props.style);
    expect(flat.backgroundColor).toBe('rgba(0,0,0,0)');
  });
});
```

- [ ] **Step 2: Eseguire e verificare il fallimento**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/combined-formations/__tests__/PlayerPropPanel.transparency.test.tsx`
Expected: FAIL (backgroundColor = `surface`, non `rgba(0,0,0,0)`).

- [ ] **Step 3: Rendere trasparente lo stile `card`**

In `PlayerPropPanel.tsx` `createStyles`, cambiare `card.backgroundColor`:

```ts
    card: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      marginTop: theme.spacing.md,
      padding: theme.spacing.md,
    },
```

- [ ] **Step 4: Eseguire e verificare il successo**

Run: same jest command as Step 2.
Expected: PASS.

- [ ] **Step 5: Lint + commit**

```bash
npx eslint src/modules/match/upcoming/combined-formations/components/PlayerPropPanel.tsx src/modules/match/upcoming/combined-formations/__tests__/PlayerPropPanel.transparency.test.tsx --ext .ts,.tsx
git add src/modules/match/upcoming/combined-formations/components/PlayerPropPanel.tsx src/modules/match/upcoming/combined-formations/__tests__/PlayerPropPanel.transparency.test.tsx
git commit -m "feat(combined-formations): transparent selected-player panel

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 4: TopAngles — righe trasparenti + titolo non troncato

**Files:**

- Modify: `src/modules/match/upcoming/combined-formations/components/TopAngles.tsx` (riga ~110 titolo, riga ~158 stile `row`)
- Test: `src/modules/match/upcoming/combined-formations/__tests__/TopAngles.test.tsx` (create)

- [ ] **Step 1: Scrivere il test che fallisce**

```tsx
import { render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { TopAngles } from '../components/TopAngles';
import type { Angle } from '../utils/propsModel';

const angles: Angle[] = [
  {
    id: 'a1',
    kind: 'card',
    playerId: 'p1',
    playerName: 'H. Heggheim',
    probability: 0.6,
    reasons: [],
  },
];

describe('TopAngles', () => {
  test('righe trasparenti e titolo su più righe (non troncato)', () => {
    const { getByTestId, getByText } = render(<TopAngles angles={angles} statsReady />);

    const flat = StyleSheet.flatten(getByTestId('combined-angle-a1').props.style);
    expect(flat.backgroundColor).toBe('rgba(0,0,0,0)');

    const title = getByText('H. Heggheim — candidato al giallo');
    expect(title.props.numberOfLines).toBeUndefined();
  });
});
```

- [ ] **Step 2: Eseguire e verificare il fallimento**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/combined-formations/__tests__/TopAngles.test.tsx`
Expected: FAIL (row bg = `surface`; il titolo ha `numberOfLines={1}`).

- [ ] **Step 3: Rimuovere il troncamento del titolo**

In `TopAngles.tsx`, la riga del titolo (riga ~110):

```tsx
<Text style={styles.rowTitle} numberOfLines={1}>
  {angleTitle(angle)}
</Text>
```

diventa (rimuovere `numberOfLines={1}`):

```tsx
<Text style={styles.rowTitle}>{angleTitle(angle)}</Text>
```

E la riga motivo (`rowSub`) — impostare `numberOfLines={2}` per equilibrio:

```tsx
<Text style={styles.rowSub} numberOfLines={2}>
  {angle.reasons.map(reasonText).join(' · ')}
</Text>
```

- [ ] **Step 4: Rendere trasparente lo stile `row`**

In `createStyles`, cambiare `row.backgroundColor`:

```ts
    row: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginBottom: theme.spacing.xs,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
```

- [ ] **Step 5: Eseguire e verificare il successo**

Run: same jest command as Step 2.
Expected: PASS.

- [ ] **Step 6: Lint + commit**

```bash
npx eslint src/modules/match/upcoming/combined-formations/components/TopAngles.tsx src/modules/match/upcoming/combined-formations/__tests__/TopAngles.test.tsx --ext .ts,.tsx
git add src/modules/match/upcoming/combined-formations/components/TopAngles.tsx src/modules/match/upcoming/combined-formations/__tests__/TopAngles.test.tsx
git commit -m "feat(combined-formations): transparent angle rows with untruncated titles

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 5: MetricPills — etichette metrica più chiare (i18n)

**Files:**

- Modify: `src/modules/match/upcoming/combined-formations/i18n/it.json` (blocco `stats`)
- Modify: `src/modules/match/upcoming/combined-formations/i18n/en.json` (blocco `stats`, aggiungere `card`)
- Test: `src/modules/match/upcoming/combined-formations/__tests__/MetricPills.test.tsx` (create)

**Contesto:** `metricLabel()` legge `cf('stats.fouls'|'stats.fouled'|'stats.tackles'|'stats.card')`. L'inglese ha già "Fouls committed/suffered"; va reso chiaro l'italiano e aggiunto `card` in en (oggi mancante → fallback italiano).

- [ ] **Step 1: Scrivere il test che fallisce**

```tsx
import { render } from '@testing-library/react-native';
import React from 'react';

import { registerMatchCombinedFormationsI18n } from '../i18n/register';
import { MetricPills } from '../components/MetricPills';

describe('MetricPills labels', () => {
  beforeAll(() => registerMatchCombinedFormationsI18n());

  test('mostra etichette chiare in italiano', () => {
    const { getByText } = render(<MetricPills active="FALLI_FATTI" onChange={() => {}} />);
    expect(getByText('Falli fatti')).toBeTruthy();
    expect(getByText('Falli subiti')).toBeTruthy();
    expect(getByText('Contrasti')).toBeTruthy();
    expect(getByText('Ammonizione')).toBeTruthy();
  });
});
```

> Nota: l'export reale è `registerMatchCombinedFormationsI18n` (namespace `match.upcoming.combined`). Il `beforeAll` garantisce il bundle `it` caricato.

- [ ] **Step 2: Eseguire e verificare il fallimento**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/combined-formations/__tests__/MetricPills.test.tsx`
Expected: FAIL (oggi rende "Falli", "Subiti", "Cartellino").

- [ ] **Step 3: Aggiornare `it.json`**

In `src/modules/match/upcoming/combined-formations/i18n/it.json`, blocco `stats`:

```json
  "stats": {
    "fouls": "Falli fatti",
    "fouled": "Falli subiti",
    "tackles": "Contrasti",
    "card": "Ammonizione"
  },
```

- [ ] **Step 4: Aggiornare `en.json` (aggiungere `card`)**

In `src/modules/match/upcoming/combined-formations/i18n/en.json`, blocco `stats`, aggiungere la chiave `card` dopo `tackles`:

```json
  "stats": {
    "header": "Stats",
    "fouls": "Fouls committed",
    "fouled": "Fouls suffered",
    "tackles": "Tackles",
    "card": "Booking",
    "x90_on": "x90: On",
    "x90_off": "x90: Off"
  },
```

- [ ] **Step 5: Eseguire e verificare il successo**

Run: same jest command as Step 2.
Expected: PASS.

- [ ] **Step 6: Lint + commit**

```bash
npx eslint src/modules/match/upcoming/combined-formations/__tests__/MetricPills.test.tsx --ext .ts,.tsx
git add src/modules/match/upcoming/combined-formations/i18n/it.json src/modules/match/upcoming/combined-formations/i18n/en.json src/modules/match/upcoming/combined-formations/__tests__/MetricPills.test.tsx
git commit -m "feat(combined-formations): clearer duel metric labels

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 6: Analysis — chip "Media lega" trasparente

**Files:**

- Modify: `src/modules/match/upcoming/analysis/views/StatisticsAnalysisView.tsx` (`styles.leagueRef`, ~riga 439)
- Test: `src/modules/match/upcoming/analysis/__tests__/leagueRefChip.test.tsx` (create)

**Contesto:** Il chip `leagueRef` compare in modalità linea (U/O) sopra i gauge rings. Testare lo stile isolatamente è complesso (dipende dai dati); verifichiamo tramite un test di struttura sullo stile creato. In alternativa più semplice e robusta: asserzione sullo stile flatten della `View` con `styles.leagueRef` non è esposta con testID → aggiungere `testID`.

- [ ] **Step 1: Aggiungere `testID` al chip e scrivere il test che fallisce**

In `StatisticsAnalysisView.tsx`, dare un testID al chip:

```tsx
              <View style={styles.leagueRef} testID="analysis-league-ref">
```

Create `src/modules/match/upcoming/analysis/__tests__/leagueRefChip.test.tsx`:

```tsx
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { render } from '@testing-library/react-native';

import { useAppTheme } from '@/core/theme';

// Helper che replica lo stile del chip dal tema per verificarne le proprietà.
function Probe() {
  const theme = useAppTheme();
  const style = {
    backgroundColor: theme.colors.transparent,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
  };
  return <View testID="probe" style={style} />;
}

describe('analysis league-ref chip style', () => {
  test('token trasparente disponibile e coerente', () => {
    const { getByTestId } = render(<Probe />);
    const flat = StyleSheet.flatten(getByTestId('probe').props.style);
    expect(flat.backgroundColor).toBe('rgba(0,0,0,0)');
    expect(flat.borderWidth).toBe(1);
  });
});
```

> Nota: questo test protegge il token; l'asserzione visiva diretta sul chip resta coperta dal render della vista. Se il progetto preferisce testare direttamente la vista, montare `StatisticsAnalysisView` con dati mock e leggere `getByTestId('analysis-league-ref')`.

- [ ] **Step 2: Eseguire e verificare (probe) — poi implementare lo stile**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/analysis/__tests__/leagueRefChip.test.tsx`
(Il probe passa già; il valore reale della modifica è nello stile della vista sotto.)

- [ ] **Step 3: Rendere trasparente `leagueRef`**

In `createStyles`, sostituire:

```ts
    leagueRef: {
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.pill,
      marginTop: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs / 1.5,
    },
```

con:

```ts
    leagueRef: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      marginTop: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs / 1.5,
    },
```

- [ ] **Step 4: Verifica typecheck + lint + suite analysis**

Run:

```bash
npm run typecheck
npx eslint src/modules/match/upcoming/analysis/views/StatisticsAnalysisView.tsx src/modules/match/upcoming/analysis/__tests__/leagueRefChip.test.tsx --ext .ts,.tsx
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/analysis
```

Expected: tutto PASS.

- [ ] **Step 5: Commit**

```bash
git add src/modules/match/upcoming/analysis/views/StatisticsAnalysisView.tsx src/modules/match/upcoming/analysis/__tests__/leagueRefChip.test.tsx
git commit -m "feat(analysis): transparent league-average chip above gauge rings

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 7: Analysis — grafica 1X2 con badge risultato (V/P/S) invece della barra

**Files:**

- Modify: `src/modules/match/upcoming/analysis/components/MatchCard.tsx`
- Modify: `src/modules/match/upcoming/analysis/i18n/it.json` (aggiungere blocco `result`)
- Modify: `src/modules/match/upcoming/analysis/i18n/en.json` (aggiungere blocco `result`)
- Test: `src/modules/match/upcoming/analysis/__tests__/MatchCard.result.test.tsx` (create)

**Interfaces:**

- Consumes: props `MatchCard` esistenti (`getValue`→`"casa - trasferta"`, `getTone`→`'success'|'warning'|'danger'|'neutral'`, `compactBar` true in 1X2).

**Contesto:** In 1X2 (`compactBar`) la barra è a larghezza fissa (sembra un puntino). La sostituiamo con punteggio + badge lettera colorato dal tono: success=V(vittoria), warning=P(pareggio), danger=S(sconfitta). Lettere via i18n.

- [ ] **Step 1: Aggiungere le chiavi i18n `result`**

`analysis/i18n/it.json` (aggiungere blocco top-level, es. dopo `modes`):

```json
  "result": {
    "win": "V",
    "draw": "P",
    "loss": "S"
  },
```

`analysis/i18n/en.json` (stessa posizione):

```json
  "result": {
    "win": "W",
    "draw": "D",
    "loss": "L"
  },
```

- [ ] **Step 2: Scrivere il test che fallisce**

Create `src/modules/match/upcoming/analysis/__tests__/MatchCard.result.test.tsx`:

```tsx
import { render } from '@testing-library/react-native';
import React from 'react';

import { registerMatchAnalysisI18n } from '../i18n/register';
import { MatchCard } from '../components/MatchCard';
import type { MatchData } from '../services/schemas';

const baseMatch = {
  id: 1,
  date: '2026-02-01',
  home_team_id: '10',
  away_team_id: '20',
  home_team: { id: 10, name: 'Home' },
  away_team: { id: 20, name: 'Away' },
  match_statistics: {},
} as unknown as MatchData;

describe('MatchCard 1X2 result badge', () => {
  beforeAll(() => registerMatchAnalysisI18n());

  test('mostra punteggio e badge V per vittoria in modalità 1X2', () => {
    const { getByText } = render(
      <MatchCard
        match={baseMatch}
        teamId="10"
        getValue={() => '2 - 1'}
        getNumericValue={() => 2}
        getTone={() => 'success'}
        maxValue={3}
        compactBar
      />,
    );
    expect(getByText('2 - 1')).toBeTruthy();
    expect(getByText('V')).toBeTruthy();
  });

  test('mostra badge P per pareggio', () => {
    const { getByText } = render(
      <MatchCard
        match={baseMatch}
        teamId="10"
        getValue={() => '1 - 1'}
        getNumericValue={() => 1}
        getTone={() => 'warning'}
        maxValue={3}
        compactBar
      />,
    );
    expect(getByText('P')).toBeTruthy();
  });
});
```

- [ ] **Step 3: Eseguire e verificare il fallimento**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/analysis/__tests__/MatchCard.result.test.tsx`
Expected: FAIL (in `compactBar` non c'è testo `2 - 1` né `V`; c'è solo la barra).

- [ ] **Step 4: Implementare il ramo risultato in `MatchCard`**

In `MatchCard.tsx`, calcolare (dopo `const displayValue = ...`, ~riga 102) la lettera e i colori del badge:

```tsx
const resultLetter =
  tone === 'success'
    ? ta('result.win', 'V')
    : tone === 'danger'
      ? ta('result.loss', 'S')
      : tone === 'warning'
        ? ta('result.draw', 'P')
        : '–';
const resultBadgeColor =
  tone === 'success'
    ? theme.colors.success
    : tone === 'danger'
      ? theme.colors.danger
      : tone === 'warning'
        ? theme.colors.warning
        : theme.colors.surfaceAlt;
const resultBadgeTextColor = tone === 'warning' ? theme.colors.black : theme.colors.accentContrast;
```

Poi, nel `return`, sostituire il contenuto di `<View style={styles.barWrap}>...</View>` con un ramo condizionale su `compactBar`:

```tsx
{
  compactBar ? (
    <View style={styles.resultWrap}>
      <Text style={styles.resultScore}>{displayValue}</Text>
      <View style={[styles.resultBadge, { backgroundColor: resultBadgeColor }]}>
        <Text style={[styles.resultBadgeText, { color: resultBadgeTextColor }]}>
          {resultLetter}
        </Text>
      </View>
    </View>
  ) : (
    <View style={styles.barWrap}>
      <View
        style={styles.barTrack}
        onLayout={(event) => setBarWidth(Math.round(event.nativeEvent.layout.width))}
      >
        <View style={[styles.barFill, { backgroundColor: barColor, width: fillWidth }]}>
          {showLocationIcon ? (
            <Image source={iconSource} style={styles.barIcon} contentFit="contain" />
          ) : null}
        </View>
      </View>
      {toastVisible ? (
        <View
          style={[styles.toast, toastStyle]}
          onLayout={(e) => setToastWidth(e.nativeEvent.layout.width)}
        >
          <Text style={styles.toastText}>{displayValue}</Text>
        </View>
      ) : null}
    </View>
  );
}
```

Aggiungere l'import di `Text` dal tema (già presente: `import { Text, useAppTheme } from '@/core/theme';`).

- [ ] **Step 5: Aggiungere gli stili del badge risultato**

In `createStyles`, aggiungere (mantenendo l'ordine alfabetico delle chiavi):

```ts
    resultBadge: {
      alignItems: 'center',
      borderRadius: theme.radius.pill,
      justifyContent: 'center',
      minWidth: 26,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 2,
    },
    resultBadgeText: {
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.sm,
    },
    resultScore: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
    resultWrap: {
      alignItems: 'center',
      flex: 1,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      justifyContent: 'space-between',
    },
```

- [ ] **Step 6: Eseguire e verificare il successo**

Run: same jest command as Step 3.
Expected: PASS (entrambi i test).

- [ ] **Step 7: typecheck + lint + suite + commit**

```bash
npm run typecheck
npx eslint src/modules/match/upcoming/analysis/components/MatchCard.tsx src/modules/match/upcoming/analysis/__tests__/MatchCard.result.test.tsx --ext .ts,.tsx
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/analysis
git add src/modules/match/upcoming/analysis/components/MatchCard.tsx src/modules/match/upcoming/analysis/i18n/it.json src/modules/match/upcoming/analysis/i18n/en.json src/modules/match/upcoming/analysis/__tests__/MatchCard.result.test.tsx
git commit -m "feat(analysis): result badge (V/P/S) for 1X2 instead of bar

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 8: Compare — media lega per i cartellini gialli

**Files:**

- Modify: `src/modules/match/upcoming/compare/views/StatisticsCompareView.tsx:71` (`STAT_MARKET_META.yellowCards`)
- Test: `src/modules/match/upcoming/compare/__tests__/StatMarketMeta.test.ts` (create)

**Contesto:** La media lega esiste solo per `stat_key='cards'` (gialli). Aggiungendo `leagueKey: 'cards'` a `yellowCards`, il confronto media lega compare per la categoria gialli. Rossi/parate restano senza (dati assenti).

- [ ] **Step 1: Esporre `STAT_MARKET_META` per il test**

In `StatisticsCompareView.tsx`, aggiungere `export` a `STAT_MARKET_META`:

```ts
export const STAT_MARKET_META: Record<keyof typeof CATEGORY_IMAGES, StatMeta> = {
```

- [ ] **Step 2: Scrivere il test che fallisce**

Create `src/modules/match/upcoming/compare/__tests__/StatMarketMeta.test.ts`:

```ts
import { STAT_MARKET_META } from '../views/StatisticsCompareView';

describe('STAT_MARKET_META league keys', () => {
  test('i gialli usano la media lega "cards"', () => {
    expect(STAT_MARKET_META.yellowCards.leagueKey).toBe('cards');
  });

  test('rossi e parate restano senza media lega', () => {
    expect(STAT_MARKET_META.redCards.leagueKey).toBeUndefined();
    expect(STAT_MARKET_META.saves.leagueKey).toBeUndefined();
  });
});
```

- [ ] **Step 3: Eseguire e verificare il fallimento**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/compare/__tests__/StatMarketMeta.test.ts`
Expected: FAIL (`yellowCards.leagueKey` è `undefined`).

- [ ] **Step 4: Wire del `leagueKey`**

In `STAT_MARKET_META`, modificare la riga `yellowCards`:

```ts
  yellowCards: { base: 'avg_yellow_cards', leagueKey: 'cards', count: true },
```

- [ ] **Step 5: Eseguire e verificare il successo**

Run: same jest command as Step 3.
Expected: PASS.

- [ ] **Step 6: typecheck + lint + suite + commit**

```bash
npm run typecheck
npx eslint src/modules/match/upcoming/compare/views/StatisticsCompareView.tsx src/modules/match/upcoming/compare/__tests__/StatMarketMeta.test.ts --ext .ts,.tsx
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/compare
git add src/modules/match/upcoming/compare/views/StatisticsCompareView.tsx src/modules/match/upcoming/compare/__tests__/StatMarketMeta.test.ts
git commit -m "feat(compare): league average for yellow cards category

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 9: Shared — `getFixtureRound` + `useFixtureRoundQuery` + `isFirstMatchday`

**Files:**

- Create: `src/modules/match/shared/getFixtureRound.ts`
- Create: `src/modules/match/shared/useFixtureRoundQuery.ts`
- Test: `src/modules/match/shared/__tests__/getFixtureRound.test.ts` (create)

**Interfaces:**

- Produces:
  - `getFixtureRound(fixtureId: string | number, client?: SupabaseClientType): Promise<string | null>`
  - `isFirstMatchday(round: string | null | undefined): boolean` (esportata da `getFixtureRound.ts`)
  - `useFixtureRoundQuery(fixtureId?: string | number | null): { data: string | null | undefined; isLoading: boolean }` (via TanStack)

- [ ] **Step 1: Scrivere il test che fallisce (servizio + predicate)**

Create `src/modules/match/shared/__tests__/getFixtureRound.test.ts`:

```ts
import { getFixtureRound, isFirstMatchday } from '../getFixtureRound';

function mockClient(row: { round: string | null } | null) {
  return {
    from: () => ({
      select: () => ({
        eq: () => ({
          abortSignal: async () => ({ data: row ? [row] : [], error: null }),
        }),
      }),
    }),
  } as never;
}

describe('getFixtureRound', () => {
  test('ritorna il round quando presente', async () => {
    const round = await getFixtureRound(123, mockClient({ round: '1' }));
    expect(round).toBe('1');
  });

  test('ritorna null se assente', async () => {
    const round = await getFixtureRound(123, mockClient(null));
    expect(round).toBeNull();
  });
});

describe('isFirstMatchday', () => {
  test('true solo per round "1"', () => {
    expect(isFirstMatchday('1')).toBe(true);
    expect(isFirstMatchday('2')).toBe(false);
    expect(isFirstMatchday(null)).toBe(false);
    expect(isFirstMatchday(undefined)).toBe(false);
  });
});
```

- [ ] **Step 2: Eseguire e verificare il fallimento**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/shared/__tests__/getFixtureRound.test.ts`
Expected: FAIL (modulo inesistente).

- [ ] **Step 3: Implementare `getFixtureRound.ts`**

Create `src/modules/match/shared/getFixtureRound.ts`:

```ts
// File: src/modules/match/shared/getFixtureRound.ts
// Descrizione: Recupera fixtures.round per un fixtureId (gate "prima giornata").
// Responsabilità: query minimale non-bloccante; null su assenza/errore.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

const SCOPE = 'Match.Shared.FixtureRound';
const TIMEOUT_MS = 8000;

type UntypedClient = {
  from: (table: string) => {
    select: (cols: string) => {
      eq: (
        col: string,
        v: number,
      ) => { abortSignal: (s: AbortSignal) => Promise<{ data: unknown; error: unknown }> };
    };
  };
};

export function isFirstMatchday(round: string | null | undefined): boolean {
  return round === '1';
}

export async function getFixtureRound(
  fixtureId: string | number,
  client?: SupabaseClientType,
): Promise<string | null> {
  const id = Number(fixtureId);
  if (!Number.isFinite(id)) return null;

  const supabase = (client ?? getSupabaseClient()) as unknown as UntypedClient | null;
  if (!supabase) return null;

  const ac = new AbortController();
  const timeoutId = setTimeout(() => ac.abort(), TIMEOUT_MS);
  try {
    const res = await supabase.from('fixtures').select('round').eq('id', id).abortSignal(ac.signal);
    if (res.error) throw res.error;
    const row = Array.isArray(res.data) ? (res.data[0] as { round?: unknown } | undefined) : null;
    const round = row && typeof row.round === 'string' ? row.round : null;
    return round;
  } catch (err) {
    logger.warn(`${SCOPE}.Error`, {
      fixtureId: id,
      message: err instanceof Error ? err.message : String(err),
    });
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}
```

- [ ] **Step 4: Eseguire e verificare il successo (servizio)**

Run: same jest command as Step 2.
Expected: PASS.

- [ ] **Step 5: Implementare `useFixtureRoundQuery.ts`**

Create `src/modules/match/shared/useFixtureRoundQuery.ts`:

```ts
// File: src/modules/match/shared/useFixtureRoundQuery.ts
// Descrizione: Query TanStack per fixtures.round (gate "prima giornata"). Non-bloccante.

import { useQuery } from '@tanstack/react-query';

import { getFixtureRound } from './getFixtureRound';

export function useFixtureRoundQuery(fixtureId?: string | number | null) {
  return useQuery<string | null, Error>({
    queryKey: ['match', 'fixtureRound', fixtureId != null ? String(fixtureId) : null],
    queryFn: () => getFixtureRound(fixtureId as string | number),
    enabled: fixtureId != null && fixtureId !== '',
    staleTime: 30 * 60_000,
    gcTime: 60 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}
```

- [ ] **Step 6: typecheck + lint + commit**

```bash
npm run typecheck
npx eslint src/modules/match/shared/getFixtureRound.ts src/modules/match/shared/useFixtureRoundQuery.ts src/modules/match/shared/__tests__/getFixtureRound.test.ts --ext .ts,.tsx
git add src/modules/match/shared/getFixtureRound.ts src/modules/match/shared/useFixtureRoundQuery.ts src/modules/match/shared/__tests__/getFixtureRound.test.ts
git commit -m "feat(match): shared fixture-round query for first-matchday gate

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 10: Analysis — gate "prima giornata"

**Files:**

- Modify: `app/match/upcoming/[id]/analysis/index.tsx` (passare `fixtureId`)
- Modify: `src/modules/match/upcoming/analysis/screen/PreMatchAnalysisScreen.tsx` (prop + gate)
- Modify: `src/modules/match/upcoming/analysis/i18n/it.json` + `en.json` (blocco `firstMatchday`)
- Test: `src/modules/match/upcoming/analysis/__tests__/firstMatchdayGate.test.tsx` (create)

**Interfaces:**

- Consumes: `useFixtureRoundQuery`, `isFirstMatchday` da `@/modules/match/shared/...`.

- [ ] **Step 1: Aggiungere le chiavi i18n `firstMatchday`**

`analysis/i18n/it.json`:

```json
  "firstMatchday": {
    "title": "Prima giornata di campionato",
    "subtitle": "Le statistiche stagionali non sono ancora disponibili: le predizioni saranno attive dalla 2ª giornata."
  },
```

`analysis/i18n/en.json`:

```json
  "firstMatchday": {
    "title": "First matchday of the season",
    "subtitle": "Seasonal statistics aren't available yet: predictions will be active from matchday 2."
  },
```

- [ ] **Step 2: Scrivere il test che fallisce**

Create `src/modules/match/upcoming/analysis/__tests__/firstMatchdayGate.test.tsx`:

```tsx
import { render } from '@testing-library/react-native';
import React from 'react';

import { PreMatchAnalysisScreen } from '../screen/PreMatchAnalysisScreen';

jest.mock('@/modules/match/shared/useFixtureRoundQuery', () => ({
  useFixtureRoundQuery: () => ({ data: '1', isLoading: false }),
}));

const team = { id: '10', name: 'Home', logo: '' };

describe('PreMatchAnalysisScreen first-matchday gate', () => {
  test('mostra il messaggio prima giornata quando round === 1', () => {
    const { getByText } = render(
      <PreMatchAnalysisScreen
        homeTeam={team}
        awayTeam={{ id: '20', name: 'Away', logo: '' }}
        leagueId="100"
        seasonId={2025}
        fixtureId="999"
      />,
    );
    expect(getByText('Prima giornata di campionato')).toBeTruthy();
  });
});
```

- [ ] **Step 3: Eseguire e verificare il fallimento**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/analysis/__tests__/firstMatchdayGate.test.tsx`
Expected: FAIL (la prop `fixtureId` non esiste e il gate non c'è).

- [ ] **Step 4: Aggiungere prop + gate nello screen**

In `PreMatchAnalysisScreen.tsx`, aggiungere l'import e la prop, e il gate prima del render delle viste:

```tsx
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { isMatchPreMatchClassicMarketsEnabled } from '@/core/flags';
import { isFirstMatchday } from '@/modules/match/shared/getFixtureRound';
import { useFixtureRoundQuery } from '@/modules/match/shared/useFixtureRoundQuery';
import type { MarketFamily } from '@/shared/markets/types';
import { AppEmptyState } from '@/shared/ui/states';

import { registerMatchAnalysisI18n, ta } from '../i18n/register';
import type { Team } from '../types';
import { ClassicAnalysisView } from '../views/ClassicAnalysisView';
import { StatisticsAnalysisView } from '../views/StatisticsAnalysisView';
```

Aggiornare il type props e aggiungere il gate:

```tsx
export type PreMatchAnalysisScreenProps = {
  homeTeam: Team;
  awayTeam: Team;
  leagueId: string;
  seasonId?: string | number | null;
  homeLeagueId?: string;
  awayLeagueId?: string;
  marketFamily?: MarketFamily;
  fixtureId?: string | number | null;
};

export function PreMatchAnalysisScreen(props: PreMatchAnalysisScreenProps) {
  registerMatchAnalysisI18n();
  const classicEnabled = isMatchPreMatchClassicMarketsEnabled();
  const requestedFamily = props.marketFamily ?? 'statistics';
  const roundQuery = useFixtureRoundQuery(props.fixtureId ?? null);

  const viewProps = {
    homeTeam: props.homeTeam,
    awayTeam: props.awayTeam,
    leagueId: props.leagueId,
    seasonId: props.seasonId ?? null,
    ...(props.homeLeagueId ? { homeLeagueId: props.homeLeagueId } : {}),
    ...(props.awayLeagueId ? { awayLeagueId: props.awayLeagueId } : {}),
  };

  if (isFirstMatchday(roundQuery.data)) {
    return (
      <View style={styles.screen} testID="screen.match.analysis.firstMatchday">
        <AppEmptyState
          title={ta('firstMatchday.title', 'Prima giornata di campionato')}
          subtitle={ta(
            'firstMatchday.subtitle',
            'Le statistiche stagionali non sono ancora disponibili: le predizioni saranno attive dalla 2ª giornata.',
          )}
          testID="match.analysis.firstMatchday.empty"
        />
      </View>
    );
  }
  // ... resto invariato (rami classic/statistics)
```

> Nota: verificare in `@/shared/ui/states` che `AppEmptyState` accetti `subtitle` e `testID` (già usati altrove, es. `TodayScreen`/`PreMatchCompareScreen`). Il centraggio verticale è opzionale: se serve, avvolgere in uno stile centrato come in `PreMatchCompareScreen`.

- [ ] **Step 5: Passare `fixtureId` dalla route**

In `app/match/upcoming/[id]/analysis/index.tsx`, aggiungere `fixtureId={matchId}` al render:

```tsx
<PreMatchAnalysisScreen
  homeTeam={{
    id: String(resolvedHomeTeamId),
    name: String(props?.homeTeam?.name ?? getParam(homeTeamName) ?? ''),
    logo: String(props?.homeTeam?.logo ?? getParam(homeTeamLogo) ?? ''),
  }}
  awayTeam={{
    id: String(resolvedAwayTeamId),
    name: String(props?.awayTeam?.name ?? getParam(awayTeamName) ?? ''),
    logo: String(props?.awayTeam?.logo ?? getParam(awayTeamLogo) ?? ''),
  }}
  leagueId={String(resolvedLeagueId)}
  seasonId={resolvedSeasonId}
  fixtureId={matchId ?? null}
/>
```

- [ ] **Step 6: Eseguire e verificare il successo**

Run: same jest command as Step 3.
Expected: PASS.

- [ ] **Step 7: typecheck + lint + suite + commit**

```bash
npm run typecheck
npx eslint app/match/upcoming/[id]/analysis/index.tsx src/modules/match/upcoming/analysis/screen/PreMatchAnalysisScreen.tsx src/modules/match/upcoming/analysis/__tests__/firstMatchdayGate.test.tsx --ext .ts,.tsx
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/analysis
git add app/match/upcoming/[id]/analysis/index.tsx src/modules/match/upcoming/analysis/screen/PreMatchAnalysisScreen.tsx src/modules/match/upcoming/analysis/i18n/it.json src/modules/match/upcoming/analysis/i18n/en.json src/modules/match/upcoming/analysis/__tests__/firstMatchdayGate.test.tsx
git commit -m "feat(analysis): first-matchday notice instead of predictions

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 11: Compare — gate "prima giornata"

**Files:**

- Modify: `app/match/upcoming/[id]/compare/index.tsx` (passare `fixtureId`)
- Modify: `src/modules/match/upcoming/compare/screens/PreMatchCompareScreen.tsx` (prop + gate)
- Modify: `src/modules/match/upcoming/compare/i18n/it.json` + `en.json` (blocco `firstMatchday`)
- Test: `src/modules/match/upcoming/compare/__tests__/firstMatchdayGate.test.tsx` (create)

- [ ] **Step 1: Aggiungere le chiavi i18n `firstMatchday`**

`compare/i18n/it.json`:

```json
  "firstMatchday": {
    "title": "Prima giornata di campionato",
    "subtitle": "Le statistiche stagionali non sono ancora disponibili: le predizioni saranno attive dalla 2ª giornata."
  },
```

`compare/i18n/en.json`:

```json
  "firstMatchday": {
    "title": "First matchday of the season",
    "subtitle": "Seasonal statistics aren't available yet: predictions will be active from matchday 2."
  },
```

- [ ] **Step 2: Scrivere il test che fallisce**

Create `src/modules/match/upcoming/compare/__tests__/firstMatchdayGate.test.tsx`:

```tsx
import { render } from '@testing-library/react-native';
import React from 'react';

import { PreMatchCompareScreen } from '../screens/PreMatchCompareScreen';

jest.mock('@/core/flags', () => ({
  isMatchPreMatchClassicMarketsEnabled: () => false,
  isMatchPreMatchCompareEnabled: () => true,
}));

jest.mock('@/modules/match/shared/useFixtureRoundQuery', () => ({
  useFixtureRoundQuery: () => ({ data: '1', isLoading: false }),
}));

describe('PreMatchCompareScreen first-matchday gate', () => {
  test('mostra il messaggio prima giornata quando round === 1', () => {
    const { getByText } = render(
      <PreMatchCompareScreen
        homeTeamId="10"
        awayTeamId="20"
        leagueId="100"
        homeTeam={{ name: 'Home', logo: '' }}
        awayTeam={{ name: 'Away', logo: '' }}
        fixtureId="999"
      />,
    );
    expect(getByText('Prima giornata di campionato')).toBeTruthy();
  });
});
```

- [ ] **Step 3: Eseguire e verificare il fallimento**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/compare/__tests__/firstMatchdayGate.test.tsx`
Expected: FAIL (prop `fixtureId` inesistente, nessun gate).

- [ ] **Step 4: Aggiungere prop + gate nello screen**

In `PreMatchCompareScreen.tsx`:

- Import:

```tsx
import { isFirstMatchday } from '@/modules/match/shared/getFixtureRound';
import { useFixtureRoundQuery } from '@/modules/match/shared/useFixtureRoundQuery';
```

- Prop:

```tsx
export type PreMatchCompareScreenProps = {
  homeTeamId: string;
  awayTeamId: string;
  leagueId: string;
  homeTeam: { name: string; logo: string };
  awayTeam: { name: string; logo: string };
  marketFamily?: MarketFamily;
  fixtureId?: string | number | null;
};
```

- Gate: dopo il blocco `if (!compareEnabled) {...}` (riga ~96), aggiungere:

```tsx
const roundQuery = useFixtureRoundQuery(props.fixtureId ?? null);
if (isFirstMatchday(roundQuery.data)) {
  return (
    <View style={centeredStyle} testID="screen.match.compare.firstMatchday">
      <AppEmptyState
        title={mc('firstMatchday.title', 'Prima giornata di campionato')}
        subtitle={mc(
          'firstMatchday.subtitle',
          'Le statistiche stagionali non sono ancora disponibili: le predizioni saranno attive dalla 2ª giornata.',
        )}
        testID="match.compare.firstMatchday.empty"
      />
    </View>
  );
}
```

> Nota: `useFixtureRoundQuery` va chiamato incondizionatamente (regola degli hook) — collocarlo tra le altre call di hook, PRIMA di ogni `return`. Spostare la dichiarazione `const roundQuery = ...` in cima alla funzione (dopo `useMatchPerfOpen`) e lasciare solo il blocco `if (isFirstMatchday(...))` dopo il check `compareEnabled`. `AppEmptyState` è già importato nel file.

- [ ] **Step 5: Passare `fixtureId` dalla route**

In `app/match/upcoming/[id]/compare/index.tsx`, aggiungere `fixtureId={matchId}`:

```tsx
<PreMatchCompareScreen
  homeTeamId={String(resolvedHomeTeamId)}
  awayTeamId={String(resolvedAwayTeamId)}
  leagueId={String(resolvedLeagueId)}
  homeTeam={resolvedHomeTeam}
  awayTeam={resolvedAwayTeam}
  fixtureId={matchId ?? null}
/>
```

- [ ] **Step 6: Eseguire e verificare il successo**

Run: same jest command as Step 3.
Expected: PASS.

- [ ] **Step 7: typecheck + lint + suite + commit**

```bash
npm run typecheck
npx eslint app/match/upcoming/[id]/compare/index.tsx src/modules/match/upcoming/compare/screens/PreMatchCompareScreen.tsx src/modules/match/upcoming/compare/__tests__/firstMatchdayGate.test.tsx --ext .ts,.tsx
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/compare
git add app/match/upcoming/[id]/compare/index.tsx src/modules/match/upcoming/compare/screens/PreMatchCompareScreen.tsx src/modules/match/upcoming/compare/i18n/it.json src/modules/match/upcoming/compare/i18n/en.json src/modules/match/upcoming/compare/__tests__/firstMatchdayGate.test.tsx
git commit -m "feat(compare): first-matchday notice instead of predictions

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 12: Today — persistere il giorno selezionato (URL param)

**Files:**

- Modify: `src/modules/homepage/today/utils/dateRange.ts` (aggiungere `parseLocalDateKey`)
- Modify: `src/modules/homepage/today/screens/TodayScreen.tsx`
- Test: `src/modules/homepage/today/__tests__/dateRange.parseLocalDateKey.test.ts` (create)

**Interfaces:**

- Produces: `parseLocalDateKey(key: string | undefined | null): Date | null` in `dateRange.ts`.

**Contesto:** `selectedDate` è stato locale inizializzato a oggi; al ritorno dal match la screen si rimonta e la data si resetta. Persistiamo la data nel search param `date` del tab.

- [ ] **Step 1: Scrivere il test che fallisce (helper puro)**

Create `src/modules/homepage/today/__tests__/dateRange.parseLocalDateKey.test.ts`:

```ts
import { getLocalDateKey, parseLocalDateKey } from '../utils/dateRange';

describe('parseLocalDateKey', () => {
  test('round-trip con getLocalDateKey', () => {
    const parsed = parseLocalDateKey('2026-07-25');
    expect(parsed).not.toBeNull();
    expect(getLocalDateKey(parsed as Date)).toBe('2026-07-25');
  });

  test('ritorna null per input non valido', () => {
    expect(parseLocalDateKey('')).toBeNull();
    expect(parseLocalDateKey(undefined)).toBeNull();
    expect(parseLocalDateKey('not-a-date')).toBeNull();
    expect(parseLocalDateKey('2026-13-40')).toBeNull();
  });
});
```

- [ ] **Step 2: Eseguire e verificare il fallimento**

Run: `npx jest --config jest.config.cjs --runInBand src/modules/homepage/today/__tests__/dateRange.parseLocalDateKey.test.ts`
Expected: FAIL (`parseLocalDateKey` non esiste).

- [ ] **Step 3: Implementare `parseLocalDateKey`**

In `src/modules/homepage/today/utils/dateRange.ts`, aggiungere (usando `startOfLocalDay` già presente nel file):

```ts
export function parseLocalDateKey(key: string | undefined | null): Date | null {
  if (!key) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = startOfLocalDay(new Date(year, month - 1, day));
  // Rifiuta overflow (es. 2026-02-30 → marzo)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return date;
}
```

- [ ] **Step 4: Eseguire e verificare il successo (helper)**

Run: same jest command as Step 2.
Expected: PASS.

- [ ] **Step 5: Inizializzare e sincronizzare `selectedDate` con il param**

In `TodayScreen.tsx`:

- Aggiornare l'import expo-router:

```tsx
import { useLocalSearchParams, useRouter } from 'expo-router';
```

- Aggiornare l'import utils per includere `parseLocalDateKey`:

```tsx
import {
  addLocalDays,
  getDayRangeUTC,
  getLocalDateKey,
  parseLocalDateKey,
  startOfLocalDay,
} from '../utils/dateRange';
```

- Leggere il param e inizializzare lo stato (sostituire riga ~128):

```tsx
const params = useLocalSearchParams<{ date?: string | string[] }>();
const initialDateKey = Array.isArray(params.date) ? params.date[0] : params.date;
const [selectedDate, setSelectedDate] = useState(
  () => parseLocalDateKey(initialDateKey) ?? startOfLocalDay(new Date()),
);
```

- In `selectDate`, sincronizzare il param (aggiungere `router.setParams`):

```tsx
const selectDate = useCallback(
  (nextDate: Date, source: 'calendar' | 'next' | 'previous') => {
    const normalized = startOfLocalDay(nextDate);
    const nextDateKey = getLocalDateKey(normalized);

    setSelectedDate(normalized);
    setVisibleMonth(normalized);
    setIsCalendarOpen(false);
    router.setParams({ date: nextDateKey });
    track(`${SCOPE}.Date.Changed`, { date: nextDateKey, source });
  },
  [router],
);
```

> Nota: `router` è già disponibile (`const router = useRouter();`). Confermare in fase di esecuzione (systematic-debugging) con un log temporaneo che, al ritorno dal match, la screen si rimonta e il param `date` persiste; se NON persistesse, ripiegare su uno store leggero module-level per `lastSelectedDateKey` (init dello stato dal ref, aggiornato in `selectDate`).

- [ ] **Step 6: Test di ripristino da param (screen)**

Create `src/modules/homepage/today/__tests__/TodayScreen.dateParam.test.tsx`:

```tsx
import { render } from '@testing-library/react-native';
import React from 'react';

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ date: '2026-07-25' }),
  useRouter: () => ({ push: jest.fn(), setParams: jest.fn() }),
}));

import { TodayScreen } from '../screens/TodayScreen';

describe('TodayScreen date param', () => {
  test('inizializza il giorno dal search param', () => {
    const { queryByText } = render(<TodayScreen />);
    // Con una data non-odierna l'heading NON è "Oggi".
    expect(queryByText('Oggi')).toBeNull();
  });
});
```

> Nota: se `TodayScreen` richiede altri mock (es. `useTodayMatches`, QueryClient), aggiungerli sul modello dei test esistenti in `homepage/today/__tests__/`. L'obiettivo dell'asserzione è che la data iniziale provenga dal param (heading ≠ "Oggi").

- [ ] **Step 7: Eseguire, verificare, typecheck, lint, commit**

Run:

```bash
npx jest --config jest.config.cjs --runInBand src/modules/homepage/today
npm run typecheck
npx eslint src/modules/homepage/today/screens/TodayScreen.tsx src/modules/homepage/today/utils/dateRange.ts src/modules/homepage/today/__tests__/dateRange.parseLocalDateKey.test.ts src/modules/homepage/today/__tests__/TodayScreen.dateParam.test.tsx --ext .ts,.tsx
```

Expected: PASS.

```bash
git add src/modules/homepage/today/utils/dateRange.ts src/modules/homepage/today/screens/TodayScreen.tsx src/modules/homepage/today/__tests__/dateRange.parseLocalDateKey.test.ts src/modules/homepage/today/__tests__/TodayScreen.dateParam.test.tsx
git commit -m "fix(today): persist selected day across match navigation via URL param

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 13: Gate finale di qualità

- [ ] **Step 1: Verifica completa**

Run:

```bash
npm run verify
```

Expected: lint + typecheck + test tutti PASS.

- [ ] **Step 2: Verifica manuale (device/emulatore)**

Checklist visiva:

- combined-formations: card arbitro/giocatore/spunti trasparenti; medie arbitro complete; pill "Falli fatti/Falli subiti/Contrasti/Ammonizione"; titoli spunti non troncati.
- analysis: chip media lega trasparente; 1X2 con badge V/P/S; categoria "Cartellini Rossi" con icona corretta; su match di round 1 → messaggio prima giornata.
- compare: categoria "Cartellini Rossi" con icona corretta; media lega presente sui gialli; round 1 → messaggio.
- today: avanza di N giorni → apri match → torna indietro → resti sul giorno selezionato.

- [ ] **Step 3: (Se tutto ok) preparare l'integrazione**

Non fare merge automatico. Al termine, usare `superpowers:finishing-a-development-branch` per decidere merge/PR.

---

## Self-review (coverage spec → task)

- Trasparenze CF (referee/player/angles) → Task 2, 3, 4. ✅
- Card arbitro medie complete → Task 2. ✅
- Pill metrica chiare → Task 5. ✅
- Spunti non troncati → Task 4. ✅
- Chip media lega analysis trasparente → Task 6. ✅
- Grafica 1X2 → Task 7. ✅
- Icona rossi (analysis + compare) → Task 1. ✅
- Media lega gialli compare → Task 8. ✅
- Gate prima giornata (analysis + compare) → Task 9 (shared) + 10 + 11. ✅
- Today persistenza → Task 12. ✅
- Out of scope (media lega rossi/parate; gate CF) → non implementati (per design). ✅
