# Testa a testa — ridisegno visivo delle sei card — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rendere leggibile e vivo il testa a testa pre-partita: loghi, contenitori trasparenti, e ogni numero accompagnato dalla parola che dice cosa sia — senza toccare un solo calcolo.

**Architecture:** Il modulo resta com'è sotto il pelo dell'acqua. Si aggiungono due utils puri (`color`, `format`) e tre primitive visive riusabili (`TeamLogo`, `SurplusBar`, `DeltaBar`), poi si riscrivono i sei componenti presentazionali uno per task. L'unica modifica a un util di calcolo è `RepeatedScoreline.dates`. La coppia di prop `homeTeamName`/`awayTeamName` diventa `homeTeam`/`awayTeam` di tipo `H2HTeamIdentity`, così i loghi che lo screen già riceve arrivano fino in fondo.

**Tech Stack:** React Native, TypeScript strict, `expo-image`, `react-native-svg`, `react-native-paper` (`TouchableRipple`), Jest + React Native Testing Library, i18next.

## Global Constraints

Valgono per ogni task. Copiati dalla spec [2026-07-30-match-headtohead-visual-redesign-design.md](../specs/2026-07-30-match-headtohead-visual-redesign-design.md).

- **Nessun calcolo cambia.** Devono restare verdi senza modifiche i test di `constantsEngine`, `baseline`, `continuity`, `predicates`, `goalTiming`, `averages`, `orient`, `thresholds`, `statColumns`, `queryKeys`, `utilsPurity`, `useHeadToHead` e i quattro `get*.test.ts`. L'unica eccezione autorizzata è `summary.test.ts` nel Task 8. Se uno degli altri si rompe, fermarsi.
- **Contenitori senza riempimento.** `backgroundColor: theme.colors.transparent` + `borderWidth: 1` + `borderColor: theme.colors.border`. `theme.colors.transparent` vale `'rgba(0,0,0,0)'`, non la stringa `'transparent'`. Vietato `surfaceElevated` come riempimento di card.
- **Chip e badge** tengono `withAlpha(<colore semantico>, 0.18)`.
- **Palette semantica**, unica in tutto il modulo: esito pro-casa → `theme.colors.success`; esito pro-ospite → `theme.colors.danger`; pareggio/neutro → `theme.colors.textMuted`; scarto positivo → `theme.colors.accent`; scarto negativo → `theme.colors.danger`; dato descrittivo → `theme.colors.info`.
- **Zero letterali colore e zero stili inline letterali.** `react-native/no-color-literals`, `no-inline-styles` e `no-unused-styles` sono `error` a livello di repo ([.eslintrc.cjs:70-72](../../../.eslintrc.cjs)), spenti solo dentro `__tests__`. `style={[styles.fill, { width: computed }]}` è lecito: la regola flagga i valori letterali, non quelli calcolati.
- **`withAlpha` vive in `src/shared/theme/color.ts`**, non nel modulo. Il Task 1 lo aveva creato in `utils/color.ts`; la review ha fatto emergere che nel repo esistono **36 definizioni di `withAlpha` in 15 varianti diverse**, e l'utente ha deciso di mettere quella canonica in `shared` e farla consumare **solo** dal testa a testa. L'import è `import { withAlpha } from '@/shared/theme/color';` e appartiene al **gruppo `@/`**, subito dopo `@/core/theme` — non al gruppo degli import relativi, altrimenti `import/order` fallisce. Le altre 35 copie del repo non si toccano: unificarle cambierebbe il colore renderizzato fuori da questo lavoro ed è tracciato a parte.
- **`StyleSheet.create` obbligatorio** in ogni componente nuovo o riscritto, **senza `useMemo`**, nella forma `const styles = StyleSheet.create({ ... });` dentro il corpo del componente. Il modulo oggi usa un oggetto letterale `as const`, che disattiva `no-unused-styles`: passando a `StyleSheet.create` quella regola diventa portante e intercetta da sola la classe di bug "stile preparato, elemento mai renderizzato".
  **Il `useMemo` va evitato perché rompe la regola.** `getStyleSheetName` in [eslint-plugin-react-native/lib/util/stylesheet.js:125-129](../../../node_modules/eslint-plugin-react-native/lib/util/stylesheet.js) risolve il nome della stylesheet leggendo `node.parent.id.name`. Con `useMemo(() => StyleSheet.create({...}))` il genitore del `create` è una arrow function a corpo conciso, che non ha `.id`: la stylesheet viene registrata sotto la chiave letterale `undefined`, nessun `styles.x` nel JSX può corrisponderle, e **ogni** proprietà viene segnalata come inutilizzata. Misurato sul campo nel Task 2: tre falsi positivi su tre stili tutti realmente usati.
  I file del repo che sembrano usare quella forma senza problemi (`homepage/home/components/LeagueCard.tsx`) passano solo perché sono avvolti in `memo()`, che fa **saltare** il controllo invece di superarlo; altri hanno un `eslint-disable` esplicito. La forma nuda è già una convenzione del repo, per esempio [auth/components/AuthTextField.tsx](../../../src/modules/auth/components/AuthTextField.tsx), ed è l'unica in cui la regola valida davvero il file. Ricreare la stylesheet a ogni render è il costo accettato in cambio del controllo.
- **Token disponibili.** Colori: `background surface surfaceElevated surfaceAlt card textPrimary textSecondary textMuted accent accentSoft accentContrast matchBrand border borderStrong divider danger warning success info white black transparent`. **Non esiste `surfaceMuted`.** `spacing`: xs 4, sm 8, md 12, lg 16, xl 20, xxl 24. `radius`: xs 8, sm 12, md 16, lg 20, xl 28, pill 999. `fontSizes`: xs 12, sm 14, md 16, lg 18, xl 22, `2xl` 26, display 32. `fonts`: regular, medium, semibold, bold.
- **Sotto 12px non esiste un token.** Per il testo minuscolo usare `Math.max(9, theme.fontSizes.xs - N)`, come fa [MatchItem.tsx:128](../../../src/modules/team/matches/components/MatchItem.tsx).
- **Ogni numero a schermo** passa da `Math.round` o `toFixed`. Percentuali intere. Scarti sempre col segno esplicito, `+` compreso.
- **Accessibilità.** Ogni elemento interattivo nuovo o toccato prende `accessibilityRole` e `accessibilityLabel`; i toggle anche `accessibilityState`. Ogni barra o cluster di numeri senza testo adiacente prende un `accessibilityLabel` che legge la frase intera.
- **Icone:** solo asset già in [src/shared/assets/images.ts](../../../src/shared/assets/images.ts). Se un predicato o una metrica non ha corrispondenza, **nessuna icona** — mai un ripiego generico.
- **i18n:** ogni stringa nuova va in `i18n/it.json` **e** `i18n/en.json` con la stessa struttura. Niente chiavi con suffisso plurale (`_one`/`_other`): il pattern non è mai usato nel repo e non è provato.
- **Le date nelle fixture di test** usano un'ora a metà giornata (`T12:00:00Z`) così nessun fuso sposta il giorno.
- **Verifica finale:** `npm run verify`, non il solo `module:verify`. `module:typecheck` **esclude `**tests**/**`\*\* e per tredici task di fila ha lasciato passare type error nei test.
- **Commit** in italiano nel corpo dove serve, titolo in inglese secondo la convenzione del repo, e sempre con `Co-Authored-By: Claude <noreply@anthropic.com>`.

**Comando di verifica del modulo** (da usare a ogni task, in aggiunta al test puntuale):

```bash
npm run module:verify -- match-upcoming-headtohead
```

Se il nome del modulo non è registrato, elencare i nomi validi con `npm run module:list` e usare quello che scopa `src/modules/match/upcoming/headtohead`.

---

## File Structure

**Creati**

| File                                    | Responsabilità                                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------------------------------ |
| ~~`utils/color.ts`~~ **superato**       | `withAlpha` vive ora in `src/shared/theme/color.ts` (decisione utente, Task 1 fix round 1)       |
| `utils/format.ts`                       | `formatAverage`, `formatDelta`, `formatMeetingDate`, `formatMonthYear`. Puro                     |
| `components/TeamLogo.tsx`               | Logo squadra con ripiego a iniziale                                                              |
| `components/SurplusBar.tsx`             | Barra del sorpasso: traccia 0–100%, tacca sulla baseline, riempimento solo fra baseline e valore |
| `components/DeltaBar.tsx`               | Mini barra divergente ad asse centrale                                                           |
| `components/ConstantHeroCard.tsx`       | L'apertura della sezione costanti                                                                |
| `components/ConstantDeltaRow.tsx`       | I richiami della sezione costanti                                                                |
| `components/MinuteRing.tsx`             | Anello SVG per il minuto medio del primo gol                                                     |
| `components/RepeatedScorelinesCard.tsx` | Le pillole dei risultati ripetuti                                                                |

**Modificati**

| File                                   | Cosa cambia                                                                       |
| -------------------------------------- | --------------------------------------------------------------------------------- |
| `types/domain.ts`                      | `+ H2HTeamIdentity`                                                               |
| `utils/summary.ts`                     | `RepeatedScoreline` guadagna `dates: string[]`                                    |
| `views/HeadToHeadView.tsx`             | prop identità, `formatAverage` spostata via, prop `filtered` a `ConstantsSection` |
| `views/ClassicHeadToHeadView.tsx`      | prop identità, blocco scorelines estratto in componente                           |
| `views/StatisticsHeadToHeadView.tsx`   | prop identità                                                                     |
| `screens/PreMatchHeadToHeadScreen.tsx` | passa gli oggetti identità invece dei soli nomi                                   |
| `components/H2HHeaderCard.tsx`         | riscritto                                                                         |
| `components/ConstantsSection.tsx`      | riscritto                                                                         |
| `components/ConstantCard.tsx`          | **eliminato**, sostituito da hero + row                                           |
| `components/AveragesSection.tsx`       | riscritto                                                                         |
| `components/GoalTimingCard.tsx`        | riscritto                                                                         |
| `components/MeetingRow.tsx`            | riscritto                                                                         |
| `components/FirstMeetingState.tsx`     | loghi + intestazione colonna                                                      |
| `i18n/it.json`, `i18n/en.json`         | chiavi nuove                                                                      |
| `index.ts`                             | barrel aggiornato                                                                 |
| `docs/codex/e2e-selector-contract.md`  | `tab.match.headToHead` mancante                                                   |

---

## Task 1: Utils puri — colore e formattazione

**Files:**

- Create: `src/modules/match/upcoming/headtohead/utils/color.ts`
- Create: `src/modules/match/upcoming/headtohead/utils/format.ts`
- Create: `src/modules/match/upcoming/headtohead/__tests__/color.test.ts`
- Create: `src/modules/match/upcoming/headtohead/__tests__/format.test.ts`
- Modify: `src/modules/match/upcoming/headtohead/views/HeadToHeadView.tsx:29-39` (rimuove `formatAverage`, la importa)

**Interfaces:**

- Consumes: `AverageUnit` da `utils/averages.ts`
- Produces:
  - `withAlpha(color: string, alpha: number): string`
  - `formatAverage(value: number, metric: { unit: AverageUnit; decimals: number }): string`
  - `formatDelta(delta: number, metric: { unit: AverageUnit; decimals: number }): string`
  - `formatMeetingDate(iso: string): string` — `"22 mar 2025"`
  - `formatMonthYear(iso: string): string` — `"mar 2025"`

Nota: `utilsPurity.test.ts` vieta a `utils/**` di importare React o react-native. Questi due file sono puri e non violano nulla, ma il test va eseguito.

- [ ] **Step 1: Scrivi i test di `withAlpha`**

`src/modules/match/upcoming/headtohead/__tests__/color.test.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/__tests__/color.test.ts
// Descrizione: Test dell'helper alpha locale al modulo.
// Responsabilità: Coprire hex, rgb, rgba e input non riconosciuti.

import { withAlpha } from '../utils/color';

describe('withAlpha', () => {
  it('converte un hex a sei cifre in rgba', () => {
    expect(withAlpha('#18C36B', 0.18)).toBe('rgba(24, 195, 107, 0.18)');
  });

  it('accetta un hex senza cancelletto', () => {
    expect(withAlpha('EF4444', 0.5)).toBe('rgba(239, 68, 68, 0.5)');
  });

  // I token textMuted e textSecondary del tema sono stringhe rgba(), non hex:
  // se questo caso non funziona meta' delle tinte del modulo esce sbagliata.
  it('sostituisce l alpha di un rgba esistente', () => {
    expect(withAlpha('rgba(245, 247, 250, 0.5)', 0.18)).toBe('rgba(245, 247, 250, 0.18)');
  });

  it('accetta anche rgb senza alpha', () => {
    expect(withAlpha('rgb(11, 12, 16)', 0.4)).toBe('rgba(11, 12, 16, 0.4)');
  });

  it('restituisce il colore intatto quando non lo riconosce', () => {
    expect(withAlpha('papayawhip', 0.2)).toBe('papayawhip');
  });

  it('restituisce il colore intatto quando un rgba e malformato', () => {
    expect(withAlpha('rgba(1, 2)', 0.2)).toBe('rgba(1, 2)');
  });
});
```

- [ ] **Step 2: Esegui e verifica che falliscano**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/color.test.ts
```

Atteso: FAIL, `Cannot find module '../utils/color'`.

- [ ] **Step 3: Crea `utils/color.ts`**

Copia verbatim di [src/modules/team/matches/utils/color.ts](../../../src/modules/team/matches/utils/color.ts). Non importarlo da lì: `no-restricted-imports` vieta gli internals di un altro modulo.

```ts
// File: src/modules/match/upcoming/headtohead/utils/color.ts
// Descrizione: Helper colore per applicare un alpha a colori hex (#RRGGBB) o rgba() del tema.
// Responsabilità: Comporre fill e bordi traslucidi guidati dai token.
// Utilizzo: Chip, badge e barre del testa a testa. Copia locale: gli internals di
// team/matches non sono importabili e in shared non esiste una versione.

export function withAlpha(color: string, alpha: number): string {
  const hex = color.replace('#', '');
  if (/^[0-9a-fA-F]{6}$/.test(hex)) {
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  const rgbaMatch = color.match(/^rgba?\(([^)]+)\)$/);
  if (rgbaMatch?.[1]) {
    const [r, g, b] = rgbaMatch[1].split(',').map((part) => part.trim());
    if (!r || !g || !b) return color;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return color;
}
```

- [ ] **Step 4: Esegui e verifica che passino**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/color.test.ts
```

Atteso: PASS, 6 test.

- [ ] **Step 5: Scrivi i test di formattazione**

`src/modules/match/upcoming/headtohead/__tests__/format.test.ts`:

```ts
// File: src/modules/match/upcoming/headtohead/__tests__/format.test.ts
// Descrizione: Test dei formattatori condivisi dalle card del testa a testa.
// Responsabilità: Pinnare valore, scarto e date. Lo scarto e' il numero che la tab esiste per mostrare.

import { formatAverage, formatDelta, formatMeetingDate, formatMonthYear } from '../utils/format';

const count = (decimals: number) => ({ unit: 'count' as const, decimals });
const percent = { unit: 'percent' as const, decimals: 0 };

describe('formatAverage', () => {
  it('rende una metrica percent come percentuale intera', () => {
    expect(formatAverage(0.75, percent)).toBe('75%');
  });

  it('rende una metrica count con i suoi decimali', () => {
    expect(formatAverage(3, count(2))).toBe('3.00');
    expect(formatAverage(9.14, count(1))).toBe('9.1');
  });
});

describe('formatDelta', () => {
  // Il punto di tutto il ridisegno: una metrica percent deve leggere "+22", mai "+0.22".
  it('rende lo scarto di una metrica percent in punti percentuali interi', () => {
    expect(formatDelta(0.22, percent)).toBe('+22');
    expect(formatDelta(-0.19, percent)).toBe('-19');
  });

  it('rende lo scarto di una metrica count con i suoi decimali', () => {
    expect(formatDelta(0.8, count(2))).toBe('+0.80');
    expect(formatDelta(-1.3, count(1))).toBe('-1.3');
  });

  it('non mette segno su uno scarto nullo', () => {
    expect(formatDelta(0, count(2))).toBe('0.00');
  });

  // Arrotondare prima di guardare il segno, altrimenti -0.001 con due decimali
  // esce "-0.00": un meno davanti a zero, cioe' un valore inventato.
  it('non produce meno zero quando lo scarto si annulla nell arrotondamento', () => {
    expect(formatDelta(-0.001, count(2))).toBe('0.00');
    expect(formatDelta(-0.0004, percent)).toBe('0');
  });

  it('non produce piu zero nel caso simmetrico', () => {
    expect(formatDelta(0.001, count(2))).toBe('0.00');
  });
});

describe('formatMeetingDate e formatMonthYear', () => {
  const iso = '2025-03-22T12:00:00Z';

  it('rende la data di una sfida in forma breve italiana', () => {
    expect(formatMeetingDate(iso)).toBe('22 mar 2025');
  });

  it('rende mese e anno per le date sotto le pillole', () => {
    expect(formatMonthYear(iso)).toBe('mar 2025');
  });

  it('restituisce stringa vuota su una data non valida', () => {
    expect(formatMeetingDate('non-una-data')).toBe('');
    expect(formatMonthYear('non-una-data')).toBe('');
  });
});
```

- [ ] **Step 6: Esegui e verifica che falliscano**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/format.test.ts
```

Atteso: FAIL, `Cannot find module '../utils/format'`.

- [ ] **Step 7: Crea `utils/format.ts`**

```ts
// File: src/modules/match/upcoming/headtohead/utils/format.ts
// Descrizione: Formattatori condivisi dalle card del testa a testa.
// Responsabilità: Valore, scarto e date, sempre arrotondati prima di arrivare a schermo.
// Utilizzo: Medie, costanti e lista sfide. Nessuna dipendenza da React.

import type { AverageUnit } from './averages';

type Unit = { unit: AverageUnit; decimals: number };

/**
 * 'percent' tratta il valore come proporzione 0..1 e lo rende percentuale intera;
 * 'count' lo lascia com'è con i decimali della metrica.
 */
export function formatAverage(value: number, metric: Unit): string {
  if (metric.unit === 'percent') return `${Math.round(value * 100)}%`;
  return value.toFixed(metric.decimals);
}

/**
 * Scarto fra valore e riferimento, nella stessa unità della metrica e col segno esplicito.
 * Le metriche 'percent' escono in PUNTI percentuali senza simbolo: la differenza fra due
 * percentuali non è una percentuale.
 */
export function formatDelta(delta: number, metric: Unit): string {
  const decimals = metric.unit === 'percent' ? 0 : metric.decimals;
  const scaled = metric.unit === 'percent' ? delta * 100 : delta;
  // Arrotonda prima di leggere il segno: senza questo, -0.001 con due decimali
  // diventerebbe "-0.00".
  const factor = 10 ** decimals;
  const rounded = Math.round(scaled * factor) / factor;
  const sign = rounded > 0 ? '+' : rounded < 0 ? '-' : '';
  return `${sign}${Math.abs(rounded).toFixed(decimals)}`;
}

const formatWith = (iso: string, options: Intl.DateTimeFormatOptions): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('it-IT', options);
};

/** Data di una sfida, forma breve: "22 mar 2025". */
export function formatMeetingDate(iso: string): string {
  return formatWith(iso, { day: '2-digit', month: 'short', year: 'numeric' });
}

/** Mese e anno, per le date sotto le pillole dei risultati ripetuti: "mar 2025". */
export function formatMonthYear(iso: string): string {
  return formatWith(iso, { month: 'short', year: 'numeric' });
}
```

Il locale `it-IT` è hardcoded come già fa [MatchItem.tsx:22](../../../src/modules/team/matches/components/MatchItem.tsx): è la convenzione in essere e non si cambia qui.

- [ ] **Step 8: Esegui e verifica che passino**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/format.test.ts
```

Atteso: PASS, 10 test.

- [ ] **Step 9: Sposta `formatAverage` fuori dalla view**

In `views/HeadToHeadView.tsx` cancella la funzione locale `formatAverage` (righe 28-39, commento JSDoc compreso) e il `import type { AverageComputation }` se resta inutilizzato, poi aggiungi:

```ts
import { formatAverage } from '../utils/format';
```

L'import va nel gruppo degli import relativi, in ordine alfabetico dopo `../types/domain`. Le due chiamate a `formatAverage` nel JSX restano identiche.

- [ ] **Step 10: Verifica che nulla sia cambiato a schermo**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/views.test.tsx
```

Atteso: PASS. Il test `formattazione delle medie in base all unità di misura` è la prova che lo spostamento non ha cambiato comportamento.

- [ ] **Step 11: Verifica il modulo intero**

```bash
npm run module:verify -- match-upcoming-headtohead
```

Atteso: lint, typecheck e test verdi. `utilsPurity.test.ts` deve essere fra i test eseguiti e verde.

- [ ] **Step 12: Commit**

```bash
git add src/modules/match/upcoming/headtohead/utils/color.ts src/modules/match/upcoming/headtohead/utils/format.ts src/modules/match/upcoming/headtohead/__tests__/color.test.ts src/modules/match/upcoming/headtohead/__tests__/format.test.ts src/modules/match/upcoming/headtohead/views/HeadToHeadView.tsx
git commit -m "feat(headtohead): pure helpers for tints, values and deltas

formatDelta is the one the redesign turns on: a percent metric has to read
+22, never +0.22, and rounding happens before the sign is read so a delta
that vanishes never prints as minus zero.

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

## Task 2: Identità squadra e logo

Questo task **non cambia niente a schermo** tranne comparire i loghi dove prima non c'erano. Serve a portare `logo` fino ai componenti: senza questo, i task delle card non hanno da dove prendere l'immagine.

**Files:**

- Modify: `src/modules/match/upcoming/headtohead/types/domain.ts` (aggiunge `H2HTeamIdentity`)
- Create: `src/modules/match/upcoming/headtohead/components/TeamLogo.tsx`
- Create: `src/modules/match/upcoming/headtohead/__tests__/TeamLogo.test.tsx`
- Modify: `views/HeadToHeadView.tsx`, `views/ClassicHeadToHeadView.tsx`, `views/StatisticsHeadToHeadView.tsx`
- Modify: `screens/PreMatchHeadToHeadScreen.tsx:102-106`
- Modify: `components/H2HHeaderCard.tsx`, `components/ConstantsSection.tsx`, `components/FirstMeetingState.tsx` (solo la firma delle prop)
- Modify: `__tests__/views.test.tsx:40`, `__tests__/H2HHeaderCard.test.tsx`, `__tests__/ConstantsSection.test.tsx`, `__tests__/PreMatchHeadToHeadScreen.test.tsx` (fixture delle prop)
- Modify: `index.ts`

**Interfaces:**

- Produces:
  - `type H2HTeamIdentity = { name: string; logo: string | null }` esportato da `types/domain.ts`
  - `type HeadToHeadViewProps = { model: HeadToHeadModel; homeTeam: H2HTeamIdentity; awayTeam: H2HTeamIdentity }`
  - `<TeamLogo team={identity} size={number} testID?={string} />`
- Consumes: `withAlpha` dal Task 1

`expo-image` è mockato globalmente in [jest.setup.ts:57](../../../jest.setup.ts) e diventa una `View` che riceve tutte le prop: `testID` e `source` sono quindi ispezionabili nei test.

- [ ] **Step 1: Scrivi il test di `TeamLogo`**

`src/modules/match/upcoming/headtohead/__tests__/TeamLogo.test.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/__tests__/TeamLogo.test.tsx
// Descrizione: Test del logo squadra con ripiego a iniziale.
// Responsabilità: Pinnare i tre casi di logo assente, che sono quelli che rompono la UI.

import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { TeamLogo } from '../components/TeamLogo';

describe('<TeamLogo />', () => {
  it('mostra l immagine quando il logo c e', () => {
    render(
      <TeamLogo team={{ name: 'Inter', logo: 'https://cdn/inter.png' }} size={24} testID="logo" />,
    );
    expect(screen.getByTestId('logo').props.source).toEqual({ uri: 'https://cdn/inter.png' });
    expect(screen.queryByText('I')).toBeNull();
  });

  it('ripiega sull iniziale maiuscola quando il logo e null', () => {
    render(<TeamLogo team={{ name: 'inter', logo: null }} size={24} testID="logo" />);
    expect(screen.getByText('I')).toBeTruthy();
  });

  // Il campo arriva dal DB come stringa: vuota e' il caso reale, non null.
  it('ripiega sull iniziale quando il logo e stringa vuota', () => {
    render(<TeamLogo team={{ name: 'Milan', logo: '' }} size={24} testID="logo" />);
    expect(screen.getByText('M')).toBeTruthy();
  });

  it('espone il nome squadra all accessibilita in entrambi i casi', () => {
    const { rerender } = render(
      <TeamLogo team={{ name: 'Inter', logo: 'https://cdn/inter.png' }} size={24} testID="logo" />,
    );
    expect(screen.getByTestId('logo').props.accessibilityLabel).toBe('Inter');
    rerender(<TeamLogo team={{ name: 'Inter', logo: null }} size={24} testID="logo" />);
    expect(screen.getByTestId('logo').props.accessibilityLabel).toBe('Inter');
  });
});
```

- [ ] **Step 2: Esegui e verifica che falliscano**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/TeamLogo.test.tsx
```

Atteso: FAIL, `Cannot find module '../components/TeamLogo'`.

- [ ] **Step 3: Aggiungi `H2HTeamIdentity` al dominio**

In coda a `types/domain.ts`:

```ts
/** Nome e logo di una squadra, per il rendering. Il logo arriva dal DB e può mancare. */
export type H2HTeamIdentity = {
  name: string;
  /** URL. Null o stringa vuota: la vista mostra un ripiego con l'iniziale. */
  logo: string | null;
};
```

- [ ] **Step 4: Crea `components/TeamLogo.tsx`**

```tsx
// File: src/modules/match/upcoming/headtohead/components/TeamLogo.tsx
// Descrizione: Logo squadra con ripiego a iniziale.
// Responsabilità: Rendere l'immagine o il quadrato di ripiego. Nessuna logica.
// Utilizzo: Intestazione, lista sfide e stato prima sfida.

import { Image } from 'expo-image';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import type { H2HTeamIdentity } from '../types/domain';
import { withAlpha } from '@/shared/theme/color';

export type TeamLogoProps = {
  team: H2HTeamIdentity;
  size: number;
  testID?: string;
};

export function TeamLogo({ team, size, testID }: TeamLogoProps) {
  const theme = useAppTheme();

  const styles = StyleSheet.create({
    box: {
      alignItems: 'center',
      borderRadius: theme.radius.sm,
      height: size,
      justifyContent: 'center',
      width: size,
    },
    fallback: { backgroundColor: withAlpha(theme.colors.white, 0.08) },
    initial: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.bold,
      fontSize: Math.max(11, Math.round(size * 0.42)),
    },
  });

  const hasLogo = team.logo !== null && team.logo.length > 0;

  if (!hasLogo) {
    return (
      <View style={[styles.box, styles.fallback]} testID={testID} accessibilityLabel={team.name}>
        <Text style={styles.initial}>{team.name.slice(0, 1).toUpperCase()}</Text>
      </View>
    );
  }

  return (
    <Image
      source={{ uri: team.logo as string }}
      style={styles.box}
      contentFit="contain"
      cachePolicy="memory-disk"
      testID={testID}
      accessibilityLabel={team.name}
    />
  );
}
```

- [ ] **Step 5: Esegui e verifica che passino**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/TeamLogo.test.tsx
```

Atteso: PASS, 4 test.

- [ ] **Step 6: Cambia la firma delle prop nelle views**

In `views/HeadToHeadView.tsx`:

```ts
import type { H2HTeamIdentity, HeadToHeadModel } from '../types/domain';

export type HeadToHeadViewProps = {
  model: HeadToHeadModel;
  homeTeam: H2HTeamIdentity;
  awayTeam: H2HTeamIdentity;
};
```

Nel corpo, `homeTeamName` / `awayTeamName` diventano `homeTeam` / `awayTeam` nella destrutturazione. Ogni punto che passava un nome passa ora `homeTeam.name` / `awayTeam.name`, e ai due componenti che in questo task cambiano firma (`H2HHeaderCard`, `ConstantsSection`) si passano gli oggetti interi:

```tsx
<H2HHeaderCard
  summary={summary}
  onlyUpcomingVenue={viewModel.onlyUpcomingVenue}
  onToggleVenue={viewModel.setOnlyUpcomingVenue}
  homeTeam={homeTeam}
  awayTeam={awayTeam}
/>
```

```tsx
<ConstantsSection result={constants} homeTeam={homeTeam} awayTeam={awayTeam} />
```

L'interpolazione delle medie resta sui nomi, perché le label i18n vogliono stringhe:

```tsx
label: mh(row.labelKey, row.id, { home: homeTeam.name, away: awayTeam.name }),
```

Stessa sostituzione meccanica in `ClassicHeadToHeadView.tsx` e `StatisticsHeadToHeadView.tsx`: entrambe destrutturano `{ model, homeTeam, awayTeam }` e li inoltrano. In `ClassicHeadToHeadView` la `GoalTimingCard` continua a ricevere il solo nome (`homeTeamName={homeTeam.name}`): il suo ridisegno è il Task 7.

- [ ] **Step 7: Aggiorna le firme di `H2HHeaderCard`, `ConstantsSection` e `FirstMeetingState`**

Solo la firma, nessun cambio visivo — le riscritture arrivano nei task dedicati. In tutti e tre:

```ts
import type { H2HTeamIdentity } from '../types/domain';
// props: homeTeam: H2HTeamIdentity; awayTeam: H2HTeamIdentity;
```

e dentro il corpo ogni uso di `homeTeamName` diventa `homeTeam.name`, ogni `awayTeamName` diventa `awayTeam.name`. Non aggiungere ancora nessun `<TeamLogo />`: l'unica eccezione è `FirstMeetingState`, dove i due loghi entrano subito perché è una modifica di due righe e non ha un task proprio prima del Task 10 — mettere `<TeamLogo team={homeTeam} size={24} />` prima del nome in ciascuna delle due righe esistenti.

- [ ] **Step 8: Aggiorna lo screen**

In `screens/PreMatchHeadToHeadScreen.tsx` il tipo delle prop diventa più permissivo sul logo, perché il chiamante è una route che può non averlo:

```ts
export type PreMatchHeadToHeadScreenProps = {
  homeTeamId: string;
  awayTeamId: string;
  homeTeam: { name: string; logo?: string | null };
  awayTeam: { name: string; logo?: string | null };
  marketFamily?: MarketFamily;
};
```

e il punto di costruzione (righe 92-106) normalizza una volta sola:

```tsx
const homeTeam: H2HTeamIdentity = {
  name: props.homeTeam.name,
  logo: props.homeTeam.logo ?? null,
};
const awayTeam: H2HTeamIdentity = {
  name: props.awayTeam.name,
  logo: props.awayTeam.logo ?? null,
};

if (model.meetings.length === 0) {
  return <FirstMeetingState model={model} homeTeam={homeTeam} awayTeam={awayTeam} />;
}

const viewProps = { model, homeTeam, awayTeam };
```

Le due costanti vanno dichiarate **prima** del ramo `model.meetings.length === 0`, così lo stato prima sfida le usa. Aggiungi `H2HTeamIdentity` all'import da `../types/domain`.

- [ ] **Step 9: Aggiorna le fixture dei test**

`__tests__/views.test.tsx:40` diventa:

```ts
const props = {
  model,
  homeTeam: { name: 'Real', logo: 'https://cdn/real.png' },
  awayTeam: { name: 'Villarreal', logo: null },
};
```

Lo stesso in `__tests__/H2HHeaderCard.test.tsx` e `__tests__/ConstantsSection.test.tsx`: `homeTeamName="Real"` → `homeTeam={{ name: 'Real', logo: null }}` e analogo per l'ospite. In `views.test.tsx:109` la chiamata inline con `homeTeamName`/`awayTeamName` va convertita nello stesso modo. In `__tests__/PreMatchHeadToHeadScreen.test.tsx` le prop `homeTeam`/`awayTeam` esistono già come `{ name, logo }`: verificare solo che i test compilino.

**Nessuna asserzione va cancellata in questo step.** Se un test asserisce un testo che il ridisegno non ha ancora toccato, deve restare verde.

- [ ] **Step 10: Esporta `TeamLogo` e `H2HTeamIdentity` dal barrel**

In `index.ts`, nel gruppo dei componenti e in quello dei tipi, seguendo l'ordine già presente nel file.

- [ ] **Step 11: Verifica il modulo**

```bash
npm run module:verify -- match-upcoming-headtohead
```

Atteso: tutto verde. Se un test rosso riguarda un testo di card (per esempio `'5-1-0'`), **non è questo il task che lo cambia**: significa che la sostituzione delle prop ha toccato il rendering e va corretta.

- [ ] **Step 12: Verifica repo-wide**

```bash
npm run typecheck
```

Atteso: nessun errore. Serve perché `module:typecheck` esclude `__tests__/**` e questo task modifica quattro file di test.

- [ ] **Step 13: Commit**

```bash
git add src/modules/match/upcoming/headtohead
git commit -m "feat(headtohead): thread team identity down to the components

The screen already received homeTeam/awayTeam with their logos and passed
only the names on, so every card below rendered text where an image
belonged. Views now take H2HTeamIdentity, and TeamLogo covers the two
real absence cases: null and empty string.

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

## Task 3: Primitive visive — `SurplusBar` e `DeltaBar`

Le due barre che curano cards 2 e 3. Si costruiscono e si testano da sole, prima di essere montate.

**Files:**

- Create: `src/modules/match/upcoming/headtohead/components/SurplusBar.tsx`
- Create: `src/modules/match/upcoming/headtohead/components/DeltaBar.tsx`
- Create: `src/modules/match/upcoming/headtohead/__tests__/SurplusBar.test.tsx`
- Create: `src/modules/match/upcoming/headtohead/__tests__/DeltaBar.test.tsx`
- Modify: `index.ts`

**Interfaces:**

- Consumes: `withAlpha` dal Task 1
- Produces:
  - `<SurplusBar value={number} baseline={number} testID={string} />` — `value` e `baseline` sono proporzioni 0..1. Sottonodi con testID `${testID}.fill` e `${testID}.tick`.
  - `<DeltaBar delta={number} scale={number} testID={string} />` — `scale` è il fondo scala: `|delta| >= scale` riempie l'intera semibarra. Sottonodo `${testID}.fill`, assente quando `delta` è 0.

Nei test si leggono le percentuali da `props.style`: RNTL espone lo stile come array, quindi serve un appiattitore. **Vive in un helper condiviso**, `src/modules/match/upcoming/headtohead/__tests__/styleTestUtils.ts`, importato per percorso relativo da ogni file di test che ne ha bisogno — questo e i sette task successivi.

Una versione precedente di questo piano imponeva di ricopiarlo in ogni file, motivandolo col fatto che un import relativo fra test darebbe fastidio alle regole del modulo. **Quella motivazione era falsa**: [.eslintrc.cjs:238-247](../../../.eslintrc.cjs) disattiva `no-restricted-imports` per tutto `**/__tests__/**`, e nessun override di modulo lo riattiva per `match/upcoming/headtohead`. Ricopiarlo avrebbe prodotto otto copie dello stesso blocco.

L'helper va creato in questo task, con questo contenuto:

```ts
// File: src/modules/match/upcoming/headtohead/__tests__/styleTestUtils.ts
// Descrizione: Lettura degli stili applicati da un nodo renderizzato.
// Responsabilità: Appiattire l'array di stile che RNTL espone e restituirlo come oggetto.
// Utilizzo: Test che asseriscono geometria, colori o assenza di riempimento.

import { screen } from '@testing-library/react-native';
import type { ViewStyle } from 'react-native';

/** RNTL espone `props.style` come array annidato: qui diventa una lista piatta. */
export const flat = (style: unknown): ViewStyle[] =>
  Array.isArray(style) ? style.flatMap(flat) : style ? [style as ViewStyle] : [];

/** Gli stili effettivamente applicati al nodo, fusi nell'ordine in cui li ha ricevuti. */
export const styleOf = (testID: string): ViewStyle =>
  Object.assign({}, ...flat(screen.getByTestId(testID).props.style)) as ViewStyle;
```

- [ ] **Step 1: Scrivi il test di `SurplusBar`**

`src/modules/match/upcoming/headtohead/__tests__/SurplusBar.test.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/__tests__/SurplusBar.test.tsx
// Descrizione: Test della barra del sorpasso.
// Responsabilità: Pinnare che il riempimento copra SOLO il tratto fra baseline e valore,
// in entrambe le direzioni, e che la tacca stia sulla baseline.

import { render, screen } from '@testing-library/react-native';
import React from 'react';
import type { ViewStyle } from 'react-native';

import { SurplusBar } from '../components/SurplusBar';

import { styleOf } from './styleTestUtils';

describe('<SurplusBar />', () => {
  it('riempie da baseline a valore quando il valore e sopra', () => {
    render(<SurplusBar value={0.83} baseline={0.55} testID="bar" />);
    const fill = styleOf('bar.fill');
    expect(fill.left).toBe('55%');
    expect(fill.width).toBe('28%');
  });

  it('riempie da valore a baseline quando il valore e sotto', () => {
    render(<SurplusBar value={0.25} baseline={0.44} testID="bar" />);
    const fill = styleOf('bar.fill');
    expect(fill.left).toBe('25%');
    expect(fill.width).toBe('19%');
  });

  // Il colore e' l'unica cosa che distingue un sorpasso da un ritardo: se i due
  // rami usassero lo stesso colore la barra mentirebbe.
  it('usa colori diversi nelle due direzioni', () => {
    render(<SurplusBar value={0.83} baseline={0.55} testID="up" />);
    const up = styleOf('up.fill').backgroundColor;
    screen.unmount();
    render(<SurplusBar value={0.25} baseline={0.44} testID="down" />);
    const down = styleOf('down.fill').backgroundColor;
    expect(up).not.toBe(down);
  });

  it('mette la tacca sulla baseline, non sul valore', () => {
    render(<SurplusBar value={0.83} baseline={0.55} testID="bar" />);
    expect(styleOf('bar.tick').left).toBe('55%');
  });

  it('non riempie nulla quando valore e baseline coincidono', () => {
    render(<SurplusBar value={0.6} baseline={0.6} testID="bar" />);
    expect(styleOf('bar.fill').width).toBe('0%');
  });

  it('satura agli estremi senza uscire dalla traccia', () => {
    render(<SurplusBar value={1} baseline={0} testID="bar" />);
    const fill = styleOf('bar.fill');
    expect(fill.left).toBe('0%');
    expect(fill.width).toBe('100%');
  });
});
```

- [ ] **Step 2: Esegui e verifica che falliscano**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/SurplusBar.test.tsx
```

Atteso: FAIL, `Cannot find module '../components/SurplusBar'`.

- [ ] **Step 3: Crea `components/SurplusBar.tsx`**

```tsx
// File: src/modules/match/upcoming/headtohead/components/SurplusBar.tsx
// Descrizione: Barra che mostra il solo sorpasso rispetto alla normalità delle due squadre.
// Responsabilità: Traccia 0-100%, tacca sulla baseline, riempimento limitato al tratto
// fra baseline e valore. Nessuna logica.
// Utilizzo: Apertura della sezione costanti.

import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { withAlpha } from '@/shared/theme/color';

export type SurplusBarProps = {
  /** Tasso osservato negli scontri diretti, proporzione 0..1. */
  value: number;
  /** Tasso di riferimento dalla forma recente, proporzione 0..1. */
  baseline: number;
  testID: string;
};

const TRACK_HEIGHT = 10;
const TICK_OVERHANG = 4;

const clamp01 = (ratio: number): number => Math.min(1, Math.max(0, ratio));
const pct = (ratio: number): string => `${Math.round(clamp01(ratio) * 100)}%`;

export function SurplusBar({ value, baseline, testID }: SurplusBarProps) {
  const theme = useAppTheme();

  const styles = StyleSheet.create({
    // Nessun overflow hidden: la tacca sporge sopra e sotto la traccia di proposito.
    track: {
      backgroundColor: withAlpha(theme.colors.white, 0.08),
      borderRadius: TRACK_HEIGHT / 2,
      height: TRACK_HEIGHT,
    },
    fill: {
      borderRadius: TRACK_HEIGHT / 2,
      bottom: 0,
      position: 'absolute',
      top: 0,
    },
    tick: {
      backgroundColor: theme.colors.white,
      bottom: -TICK_OVERHANG,
      position: 'absolute',
      top: -TICK_OVERHANG,
      width: 2,
    },
  });

  const low = Math.min(clamp01(value), clamp01(baseline));
  const high = Math.max(clamp01(value), clamp01(baseline));
  const fillColor = value >= baseline ? theme.colors.accent : theme.colors.danger;

  return (
    <View style={styles.track} testID={testID}>
      <View
        style={[
          styles.fill,
          { backgroundColor: fillColor, left: pct(low), width: pct(high - low) },
        ]}
        testID={`${testID}.fill`}
      />
      <View style={[styles.tick, { left: pct(baseline) }]} testID={`${testID}.tick`} />
    </View>
  );
}
```

- [ ] **Step 4: Esegui e verifica che passino**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/SurplusBar.test.tsx
```

Atteso: PASS, 6 test.

- [ ] **Step 5: Scrivi il test di `DeltaBar`**

`src/modules/match/upcoming/headtohead/__tests__/DeltaBar.test.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/__tests__/DeltaBar.test.tsx
// Descrizione: Test della mini barra divergente.
// Responsabilità: Pinnare da quale lato dell'asse cade il riempimento e la saturazione.

import { render, screen } from '@testing-library/react-native';
import React from 'react';
import type { ViewStyle } from 'react-native';

import { DeltaBar } from '../components/DeltaBar';

import { styleOf } from './styleTestUtils';

describe('<DeltaBar />', () => {
  it('riempie a destra dell asse uno scarto positivo', () => {
    render(<DeltaBar delta={0.25} scale={0.5} testID="bar" />);
    expect(screen.getByTestId('bar.half.right').props.children).toBeTruthy();
    expect(styleOf('bar.fill').width).toBe('50%');
  });

  it('riempie a sinistra dell asse uno scarto negativo', () => {
    render(<DeltaBar delta={-0.25} scale={0.5} testID="bar" />);
    expect(styleOf('bar.fill').width).toBe('50%');
    // Il ripieno negativo e' ancorato all'asse, cioe' al bordo destro della semibarra.
    expect(styleOf('bar.half.left').alignItems).toBe('flex-end');
  });

  it('satura al fondo scala invece di sfondare', () => {
    render(<DeltaBar delta={0.9} scale={0.5} testID="bar" />);
    expect(styleOf('bar.fill').width).toBe('100%');
  });

  it('non rende alcun riempimento con scarto nullo', () => {
    render(<DeltaBar delta={0} scale={0.5} testID="bar" />);
    expect(screen.queryByTestId('bar.fill')).toBeNull();
  });

  it('usa colori diversi nelle due direzioni', () => {
    render(<DeltaBar delta={0.25} scale={0.5} testID="up" />);
    const up = styleOf('up.fill').backgroundColor;
    screen.unmount();
    render(<DeltaBar delta={-0.25} scale={0.5} testID="down" />);
    expect(styleOf('down.fill').backgroundColor).not.toBe(up);
  });

  it('non divide per zero quando il fondo scala e nullo', () => {
    render(<DeltaBar delta={0.25} scale={0} testID="bar" />);
    expect(styleOf('bar.fill').width).toBe('100%');
  });
});
```

- [ ] **Step 6: Esegui e verifica che falliscano**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/DeltaBar.test.tsx
```

Atteso: FAIL, `Cannot find module '../components/DeltaBar'`.

- [ ] **Step 7: Crea `components/DeltaBar.tsx`**

```tsx
// File: src/modules/match/upcoming/headtohead/components/DeltaBar.tsx
// Descrizione: Mini barra divergente ad asse centrale.
// Responsabilità: Mostrare da che parte e quanto cade uno scarto. Nessuna logica.
// Utilizzo: Richiami della sezione costanti e colonna differenza delle medie.

import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { withAlpha } from '@/shared/theme/color';

export type DeltaBarProps = {
  /** Scarto grezzo. Il segno decide il lato, il valore assoluto la lunghezza. */
  delta: number;
  /** Fondo scala: uno scarto con valore assoluto >= scale riempie tutta la semibarra. */
  scale: number;
  testID: string;
};

const BAR_HEIGHT = 6;

export function DeltaBar({ delta, scale, testID }: DeltaBarProps) {
  const theme = useAppTheme();

  const styles = StyleSheet.create({
    root: { alignItems: 'center', flexDirection: 'row' },
    axis: {
      backgroundColor: withAlpha(theme.colors.white, 0.28),
      height: BAR_HEIGHT + 2,
      width: 1,
    },
    fill: { borderRadius: BAR_HEIGHT / 2, height: BAR_HEIGHT },
    halfLeft: { alignItems: 'flex-end', flex: 1 },
    halfRight: { alignItems: 'flex-start', flex: 1 },
  });

  // scale a zero significa "qualunque scarto e' pieno": senza questa guardia
  // la divisione produrrebbe Infinity o NaN.
  const ratio = scale <= 0 ? 1 : Math.min(1, Math.abs(delta) / scale);
  const width = `${Math.round(ratio * 100)}%`;
  const color = delta > 0 ? theme.colors.accent : theme.colors.danger;

  const fill =
    delta === 0 ? null : (
      <View style={[styles.fill, { backgroundColor: color, width }]} testID={`${testID}.fill`} />
    );

  return (
    <View style={styles.root} testID={testID}>
      <View style={styles.halfLeft} testID={`${testID}.half.left`}>
        {delta < 0 ? fill : null}
      </View>
      <View style={styles.axis} />
      <View style={styles.halfRight} testID={`${testID}.half.right`}>
        {delta > 0 ? fill : null}
      </View>
    </View>
  );
}
```

La larghezza complessiva la decide il chiamante avvolgendo la barra in un contenitore di larghezza fissa: `DeltaBar` occupa tutto lo spazio che riceve.

- [ ] **Step 8: Esegui e verifica che passino**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/DeltaBar.test.tsx
```

Atteso: PASS, 6 test.

- [ ] **Step 9: Esporta dal barrel e verifica il modulo**

Aggiungi `SurplusBar` e `DeltaBar` a `index.ts`, poi:

```bash
npm run module:verify -- match-upcoming-headtohead
```

Atteso: tutto verde.

- [ ] **Step 10: Commit**

```bash
git add src/modules/match/upcoming/headtohead
git commit -m "feat(headtohead): surplus and diverging bars

SurplusBar draws only the stretch between the two teams' normality and what
this fixture actually does, with a tick where normality sits — the reader no
longer has to subtract two competing bars by eye. DeltaBar is its compact
form for the secondary rows.

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

## Task 4: Card 1 — intestazione

**Files:**

- Modify: `src/modules/match/upcoming/headtohead/components/H2HHeaderCard.tsx` (riscritto)
- Modify: `src/modules/match/upcoming/headtohead/__tests__/H2HHeaderCard.test.tsx`
- Modify: `i18n/it.json`, `i18n/en.json`

**Interfaces:**

- Consumes: `TeamLogo` (Task 2), `withAlpha` (Task 1), `H2HSummary` da `utils/summary.ts`
- Produces: `<H2HHeaderCard summary onlyUpcomingVenue onToggleVenue homeTeam awayTeam />` — firma invariata rispetto al Task 2

Chiavi i18n nuove, in `it.json` sotto `header` (e le gemelle inglesi in `en.json`):

```json
"dot": { "win": "V", "draw": "P", "loss": "S" },
"wins": "vittorie",
"draws": "pari",
"continuityChip": "Rose ancora attuali {{value}}%",
"venueThis": "Solo in casa {{team}}"
```

`header.venueThis` **sostituisce** il valore attuale `"Solo qui"`. Le lettere `V`/`P`/`S` non sono una scelta di questo piano: sono la convenzione dell'app, vedi [team/matches/i18n/it.json:10-14](../../../src/modules/team/matches/i18n/it.json) e `getResultLetterFallback` in [team/matches/utils/result.ts:37](../../../src/modules/team/matches/utils/result.ts). In `en.json` restano `W`/`D`/`L`.

- [ ] **Step 1: Aggiorna il test dell'intestazione**

Il test esistente asserisce `screen.getByText('5-1-0')`: quella stringa non esiste più, il bilancio diventa tre numeri separati. Sostituisci quel primo caso e **aggiungi** i nuovi, lasciando intatti quelli su pallini, continuità e commutatore. Il file già dichiara la fixture `summary` con `balance: { homeWins: 5, draws: 1, awayWins: 0, meetings: 6, seasons: 3 }`.

Aggiungi in testa al file l'appiattitore di stile e la fixture identità:

```tsx
import type { ViewStyle } from 'react-native';

import { styleOf } from './styleTestUtils';

const home = { name: 'Real', logo: 'https://cdn/real.png' };
const away = { name: 'Villarreal', logo: null };

const renderCard = (overrides: Partial<H2HSummary> = {}) =>
  render(
    <H2HHeaderCard
      summary={{ ...summary, ...overrides }}
      onlyUpcomingVenue={false}
      onToggleVenue={jest.fn()}
      homeTeam={home}
      awayTeam={away}
    />,
  );
```

I casi nuovi:

```tsx
it('mostra il bilancio come tre numeri con la parola accanto', () => {
  renderCard();
  expect(screen.getByTestId('headtohead.header.wins.home')).toHaveTextContent('5');
  expect(screen.getByTestId('headtohead.header.draws')).toHaveTextContent('1');
  expect(screen.getByTestId('headtohead.header.wins.away')).toHaveTextContent('0');
  expect(screen.getByText('vittorie')).toBeTruthy();
  expect(screen.getByText('pari')).toBeTruthy();
});

it('mostra i due loghi', () => {
  renderCard();
  expect(screen.getByTestId('headtohead.header.logo.home').props.source).toEqual({
    uri: 'https://cdn/real.png',
  });
  // Logo ospite assente: ripiego con l iniziale, non immagine rotta.
  expect(screen.getByText('V')).toBeTruthy();
});

it('dimensiona i segmenti della barra bilancio in proporzione', () => {
  renderCard();
  expect(styleOf('headtohead.header.balanceBar.home').flex).toBe(5);
  expect(styleOf('headtohead.header.balanceBar.draws').flex).toBe(1);
});

// Un segmento con flex 0 lascia un residuo di bordo arrotondato che sembra un dato.
it('non rende il segmento di un esito mai accaduto', () => {
  renderCard();
  expect(screen.queryByTestId('headtohead.header.balanceBar.away')).toBeNull();
});

it('non rende la barra quando il bilancio e tutto a zero', () => {
  renderCard({ balance: { homeWins: 0, draws: 0, awayWins: 0, meetings: 0, seasons: 0 } });
  expect(screen.queryByTestId('headtohead.header.balanceBar')).toBeNull();
});

it('usa le lettere italiane nei pallini', () => {
  renderCard();
  // timeline e' ['W','W','W','W','D','W']: quattro V di fila, poi P.
  expect(screen.getByTestId('headtohead.header.dot.4')).toHaveTextContent('P');
  expect(screen.getByTestId('headtohead.header.dot.0')).toHaveTextContent('V');
});

it('tinge i pallini invece di riempirli di colore pieno', () => {
  renderCard();
  const fill = styleOf('headtohead.header.dot.0').backgroundColor;
  expect(String(fill)).toContain('0.18');
});

it('nomina la squadra nel filtro campo invece di dire soltanto qui', () => {
  renderCard();
  expect(screen.getByTestId('headtohead.header.venue.this')).toHaveTextContent('Real');
});

it('espone lo stato del filtro all accessibilita', () => {
  renderCard();
  expect(screen.getByTestId('headtohead.header.venue.all').props.accessibilityState).toEqual({
    selected: true,
  });
  expect(screen.getByTestId('headtohead.header.venue.this').props.accessibilityState).toEqual({
    selected: false,
  });
});

// D1 e' la richiesta piu' esplicita dell utente ed e' quella che si perde piu' facilmente.
it('non riempie il contenitore della card', () => {
  renderCard();
  const fill = styleOf('headtohead.header').backgroundColor;
  expect(fill === undefined || fill === 'rgba(0,0,0,0)').toBe(true);
});
```

- [ ] **Step 2: Esegui e verifica che falliscano**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/H2HHeaderCard.test.tsx
```

Atteso: FAIL su tutti i casi nuovi (testID inesistenti) e sul contenitore riempito.

- [ ] **Step 3: Aggiungi le chiavi i18n**

Le sei chiavi elencate sopra in `it.json` e le gemelle in `en.json`. Il valore di `header.venueThis` va **sostituito**, non affiancato.

- [ ] **Step 4: Riscrivi `H2HHeaderCard`**

Ordine verticale: riga confronto → barra bilancio → pallini → chip meta → filtro campo.

```tsx
// File: src/modules/match/upcoming/headtohead/components/H2HHeaderCard.tsx
// Descrizione: Intestazione del testa a testa con bilancio, pallini, chip e filtro campo.
// Responsabilità: Rendere leggibile a colpo d'occhio lo stato della sfida. Nessuna logica.
// Utilizzo: Renderizzata da entrambe le views.

import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { mh } from '../i18n/register';
import type { H2HTeamIdentity } from '../types/domain';
import { withAlpha } from '@/shared/theme/color';
import type { H2HSummary, ResultDot, Streak } from '../utils/summary';

import { TeamLogo } from './TeamLogo';

export type H2HHeaderCardProps = {
  summary: H2HSummary;
  onlyUpcomingVenue: boolean;
  onToggleVenue: (value: boolean) => void;
  homeTeam: H2HTeamIdentity;
  awayTeam: H2HTeamIdentity;
};

const LOGO_SIZE = 40;
const DOT_SIZE = 24;
const BAR_HEIGHT = 8;
```

Gli stili, tutti in un `StyleSheet.create` dentro `useMemo`. I nomi contano perché `no-unused-styles` li verifica: `root`, `confrontRow`, `side`, `sideEnd`, `teamName`, `balance`, `balanceCell`, `balanceValue`, `balanceLabel`, `balanceBar`, `barSegment`, `dotsRow`, `dot`, `dotText`, `chipsRow`, `chip`, `chipText`, `venueRow`, `venueButton`, `venueButtonActive`, `venueText`, `venueTextActive`.

Valori portanti:

```tsx
root: {
  backgroundColor: theme.colors.transparent,
  borderColor: theme.colors.border,
  borderRadius: theme.radius.md,
  borderWidth: 1,
  marginBottom: theme.spacing.lg,
  padding: theme.spacing.md,
},
confrontRow: {
  alignItems: 'center',
  flexDirection: 'row',
  justifyContent: 'space-between',
  marginBottom: theme.spacing.md,
},
side: { alignItems: 'center', flex: 1, flexDirection: 'row', gap: theme.spacing.sm },
sideEnd: { justifyContent: 'flex-end' },
teamName: { color: theme.colors.textPrimary, flexShrink: 1, fontSize: theme.fontSizes.sm },
balance: { alignItems: 'flex-end', flexDirection: 'row', gap: theme.spacing.lg },
balanceCell: { alignItems: 'center' },
balanceValue: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.xl },
balanceLabel: {
  color: theme.colors.textMuted,
  fontSize: Math.max(9, theme.fontSizes.xs - 2),
},
balanceBar: {
  borderRadius: BAR_HEIGHT / 2,
  flexDirection: 'row',
  height: BAR_HEIGHT,
  marginBottom: theme.spacing.md,
  overflow: 'hidden',
},
barSegment: { height: '100%' },
dot: {
  alignItems: 'center',
  borderRadius: theme.radius.pill,
  height: DOT_SIZE,
  justifyContent: 'center',
  width: DOT_SIZE,
},
dotText: { fontFamily: theme.fonts.bold, fontSize: Math.max(10, theme.fontSizes.xs - 1) },
chip: {
  borderRadius: theme.radius.pill,
  paddingHorizontal: theme.spacing.sm,
  paddingVertical: 3,
},
chipText: { fontSize: Math.max(10, theme.fontSizes.xs - 1) },
venueButton: {
  borderColor: theme.colors.border,
  borderRadius: theme.radius.sm,
  borderWidth: 1,
  flex: 1,
  paddingVertical: theme.spacing.xs,
},
venueButtonActive: { borderColor: theme.colors.accent },
venueText: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs, textAlign: 'center' },
venueTextActive: { color: theme.colors.accent },
```

Il colore dei pallini resta la funzione `dotColour` già presente, invariata. Aggiungi la lettera tradotta:

```tsx
const dotLetter = (dot: ResultDot): string => {
  if (dot === 'W') return mh('header.dot.win', 'V');
  if (dot === 'L') return mh('header.dot.loss', 'S');
  return mh('header.dot.draw', 'P');
};
```

La riga confronto:

```tsx
<View style={styles.confrontRow}>
  <View style={styles.side}>
    <TeamLogo team={homeTeam} size={LOGO_SIZE} testID="headtohead.header.logo.home" />
    <Text style={styles.teamName} numberOfLines={1}>
      {homeTeam.name}
    </Text>
  </View>

  <View style={styles.balance}>
    <View style={styles.balanceCell}>
      <Text
        style={[styles.balanceValue, { color: theme.colors.success }]}
        testID="headtohead.header.wins.home"
      >
        {balance.homeWins}
      </Text>
      <Text style={styles.balanceLabel}>{mh('header.wins', 'vittorie')}</Text>
    </View>
    <View style={styles.balanceCell}>
      <Text
        style={[styles.balanceValue, { color: theme.colors.textMuted }]}
        testID="headtohead.header.draws"
      >
        {balance.draws}
      </Text>
      <Text style={styles.balanceLabel}>{mh('header.draws', 'pari')}</Text>
    </View>
    <View style={styles.balanceCell}>
      <Text
        style={[styles.balanceValue, { color: theme.colors.danger }]}
        testID="headtohead.header.wins.away"
      >
        {balance.awayWins}
      </Text>
      <Text style={styles.balanceLabel}>{mh('header.wins', 'vittorie')}</Text>
    </View>
  </View>

  <View style={[styles.side, styles.sideEnd]}>
    <Text style={styles.teamName} numberOfLines={1}>
      {awayTeam.name}
    </Text>
    <TeamLogo team={awayTeam} size={LOGO_SIZE} testID="headtohead.header.logo.away" />
  </View>
</View>
```

La barra bilancio, che si omette del tutto se non c'è nulla da mostrare:

```tsx
const segments = [
  { key: 'home', count: balance.homeWins, color: theme.colors.success },
  { key: 'draws', count: balance.draws, color: theme.colors.textMuted },
  { key: 'away', count: balance.awayWins, color: theme.colors.danger },
].filter((segment) => segment.count > 0);
```

```tsx
{
  segments.length > 0 ? (
    <View
      style={styles.balanceBar}
      testID="headtohead.header.balanceBar"
      accessibilityLabel={`${balance.homeWins} ${homeTeam.name}, ${balance.draws}, ${balance.awayWins} ${awayTeam.name}`}
    >
      {segments.map((segment) => (
        <View
          key={segment.key}
          style={[styles.barSegment, { backgroundColor: segment.color, flex: segment.count }]}
          testID={`headtohead.header.balanceBar.${segment.key}`}
        />
      ))}
    </View>
  ) : null;
}
```

I pallini, con la tinta al posto del riempimento pieno:

```tsx
<View
  style={[styles.dot, { backgroundColor: withAlpha(dotColour(dot), 0.18) }]}
  testID={`headtohead.header.dot.${index}`}
>
  <Text style={[styles.dotText, { color: dotColour(dot) }]}>{dotLetter(dot)}</Text>
</View>
```

Le chip meta sostituiscono le tre righe di testo grigio. Costruiscile come lista e mappale, così una chip assente non lascia spazio:

```tsx
const chips: { key: string; text: string; color: string }[] = [
  {
    key: 'sample',
    color: theme.colors.info,
    text: `${mh('header.meetings', '{{count}} sfide', { count: balance.meetings })} · ${mh('header.seasons', '{{count}} stagioni', { count: balance.seasons })}`,
  },
];

if (summary.continuityIndex !== null) {
  chips.push({
    key: 'continuity',
    color: theme.colors.accent,
    text: mh('header.continuityChip', 'Rose ancora attuali {{value}}%', {
      value: Math.round(summary.continuityIndex * 100),
    }),
  });
}

for (const streak of summary.streaks) {
  chips.push({
    key: `streak.${streak.kind}`,
    color: theme.colors.textSecondary,
    text: streakLabel(streak),
  });
}
```

renderizzate con `testID={`headtohead.header.chip.${chip.key}`}`, fondo `withAlpha(chip.color, 0.18)` e testo `chip.color`. **Conserva i testID storici** che i test già usano: la chip continuità porta anche `headtohead.header.continuity`, e il contenitore delle chip di striscia resta identificabile — il modo più semplice è dare a ogni chip di striscia il testID storico `headtohead.header.streak.${kind}`invece del generico.`streakLabel`resta la funzione già presente, con`homeTeam.name`e`awayTeam.name` al posto dei vecchi parametri.

Il filtro campo, con l'accessibilità e il nome squadra:

```tsx
<Pressable
  onPress={() => onToggleVenue(false)}
  style={[styles.venueButton, !onlyUpcomingVenue ? styles.venueButtonActive : null]}
  testID="headtohead.header.venue.all"
  accessibilityRole="button"
  accessibilityState={{ selected: !onlyUpcomingVenue }}
>
  <Text style={[styles.venueText, !onlyUpcomingVenue ? styles.venueTextActive : null]}>
    {mh('header.venueAll', 'Tutte')}
  </Text>
</Pressable>
<Pressable
  onPress={() => onToggleVenue(true)}
  style={[styles.venueButton, onlyUpcomingVenue ? styles.venueButtonActive : null]}
  testID="headtohead.header.venue.this"
  accessibilityRole="button"
  accessibilityState={{ selected: onlyUpcomingVenue }}
>
  <Text style={[styles.venueText, onlyUpcomingVenue ? styles.venueTextActive : null]}>
    {mh('header.venueThis', 'Solo in casa {{team}}', { team: homeTeam.name })}
  </Text>
</Pressable>
```

`styles.venueRow` mantiene `gap: theme.spacing.sm` e `marginTop: theme.spacing.sm`.

- [ ] **Step 5: Esegui e verifica che passino**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/H2HHeaderCard.test.tsx
```

Atteso: PASS, tutti i casi vecchi conservati più gli undici nuovi.

- [ ] **Step 6: Verifica il modulo e il repo**

```bash
npm run module:verify -- match-upcoming-headtohead && npm run typecheck
```

Atteso: verde. `views.test.tsx` include due asserzioni sul filtro campo: devono restare verdi perché i testID non sono cambiati.

- [ ] **Step 7: Commit**

```bash
git add src/modules/match/upcoming/headtohead
git commit -m "feat(headtohead): header card with logos and a proportional balance bar

3-2-1 never said which number was whose. The balance is now three coloured
numbers with the word underneath, and a single three-segment bar shows a
lopsided fixture before any digit is read. Result letters follow the app-wide
V/P/S convention.

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

## Task 5: Card 2 — cosa si ripete

Il task più grande. La card che l'utente non riusciva a leggere.

**Files:**

- Create: `src/modules/match/upcoming/headtohead/components/ConstantIcon.tsx`
- Create: `src/modules/match/upcoming/headtohead/components/ConstantHeroCard.tsx`
- Create: `src/modules/match/upcoming/headtohead/components/ConstantDeltaRow.tsx`
- Modify: `src/modules/match/upcoming/headtohead/components/ConstantsSection.tsx` (riscritto)
- Delete: `src/modules/match/upcoming/headtohead/components/ConstantCard.tsx`
- Delete: `src/modules/match/upcoming/headtohead/__tests__/ConstantCard.test.tsx`
- Create: `src/modules/match/upcoming/headtohead/__tests__/ConstantHeroCard.test.tsx`
- Create: `src/modules/match/upcoming/headtohead/__tests__/ConstantDeltaRow.test.tsx`
- Modify: `src/modules/match/upcoming/headtohead/__tests__/ConstantsSection.test.tsx`
- Modify: `views/HeadToHeadView.tsx` (passa `filtered` e sposta la nota campione)
- Modify: `i18n/it.json`, `i18n/en.json`
- Modify: `index.ts`

**Interfaces:**

- Consumes: `SurplusBar`, `DeltaBar` (Task 3), `formatDelta` (Task 1), `withAlpha` (Task 1), `EvaluatedCandidate` e `ConstantsResult` da `types/constants.ts`
- Produces:
  - `<ConstantIcon predicateId={string} size={number} color={string} />` — rende `null` se il predicato non ha un'icona
  - `<ConstantHeroCard candidate={EvaluatedCandidate} label={string} />`
  - `<ConstantDeltaRow candidate={EvaluatedCandidate} label={string} />`
  - `<ConstantsSection result={ConstantsResult} homeTeam awayTeam filtered={boolean} />`

`EvaluatedCandidate` porta già tutto: `predicateId`, `sample`, `hits`, `weightedRate`, `baselineRate`, `delta`, `label`. Nessun campo nuovo.

Chiavi i18n nuove sotto `constants`:

```json
"explainer": "Quanto spesso succede in questa sfida, contro quanto succede di solito alle due squadre. Conta la differenza.",
"heroSentence": "Si è verificato in {{hits}} sfide su {{sample}}",
"inThisFixture": "in questa sfida",
"pointsOverNorm": "punti sopra la norma",
"pointsUnderNorm": "punti sotto la norma",
"normally": "{{value}}% di solito",
"baselineUnavailable": "Forma recente non disponibile per il confronto",
"sampleTooSmallFiltered": "Solo {{count}} sfide in casa {{team}}: troppo poche per cercare andamenti. Torna a Tutte per vederli."
```

La chiave `constants.baseline` (`"forma attuale {{value}}%"`) **va rimossa**: la sostituisce `constants.normally`, che sta sotto la tacca e dice la stessa cosa nel posto giusto.

- [ ] **Step 1: Scrivi il test di `ConstantHeroCard`**

`src/modules/match/upcoming/headtohead/__tests__/ConstantHeroCard.test.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/__tests__/ConstantHeroCard.test.tsx
// Descrizione: Test dell'apertura della sezione costanti.
// Responsabilità: Pinnare che lo scarto sia scritto, in punti e col segno, e che il badge
// di affidabilita' compaia sempre. Erano i due valori calcolati e non renderizzati.

import { render, screen } from '@testing-library/react-native';
import React from 'react';
import type { ViewStyle } from 'react-native';

import { ConstantHeroCard } from '../components/ConstantHeroCard';
import type { EvaluatedCandidate } from '../types/constants';

import { styleOf } from './styleTestUtils';

const candidate = (overrides: Partial<EvaluatedCandidate> = {}): EvaluatedCandidate => ({
  predicateId: 'btts',
  labelKey: 'predicates.btts',
  family: 'classic',
  sample: 6,
  hits: 5,
  weightedRate: 0.83,
  baselineRate: 0.55,
  delta: 0.28,
  admitted: true,
  label: 'clearSignal',
  ...overrides,
});

describe('<ConstantHeroCard />', () => {
  it('scrive il tasso in questa sfida con la sua etichetta', () => {
    render(<ConstantHeroCard candidate={candidate()} label="Segnano entrambe" />);
    expect(screen.getByText('83%')).toBeTruthy();
    expect(screen.getByText('in questa sfida')).toBeTruthy();
  });

  // Il numero per cui la card esiste.
  it('scrive lo scarto in punti percentuali col segno', () => {
    render(<ConstantHeroCard candidate={candidate()} label="Segnano entrambe" />);
    expect(screen.getByText('+28')).toBeTruthy();
    expect(screen.getByText('punti sopra la norma')).toBeTruthy();
  });

  it('cambia etichetta e segno quando lo scarto e negativo', () => {
    render(
      <ConstantHeroCard
        candidate={candidate({ weightedRate: 0.25, baselineRate: 0.44, delta: -0.19 })}
        label="Meno di 3 gialli"
      />,
    );
    expect(screen.getByText('-19')).toBeTruthy();
    expect(screen.getByText('punti sotto la norma')).toBeTruthy();
    expect(screen.queryByText('punti sopra la norma')).toBeNull();
  });

  it('dice la frazione a parole invece di mostrare una frazione nuda', () => {
    render(<ConstantHeroCard candidate={candidate()} label="Segnano entrambe" />);
    expect(screen.getByText('Si è verificato in 5 sfide su 6')).toBeTruthy();
  });

  it('scrive la normalita sotto la tacca', () => {
    render(<ConstantHeroCard candidate={candidate()} label="Segnano entrambe" />);
    expect(screen.getByText('55% di solito')).toBeTruthy();
  });

  // Il badge era reso solo quando baselineRate era null, cioe' mai per un candidato
  // ammesso: lo step 7 della spec originale era irraggiungibile.
  it('rende il badge di affidabilita anche con la baseline presente', () => {
    render(<ConstantHeroCard candidate={candidate()} label="Segnano entrambe" />);
    expect(screen.getByTestId('headtohead.constant.label.btts')).toHaveTextContent('Segnale netto');
  });

  it('rende il badge da confermare quando l etichetta lo dice', () => {
    render(<ConstantHeroCard candidate={candidate({ label: 'unconfirmed' })} label="X" />);
    expect(screen.getByTestId('headtohead.constant.label.btts')).toHaveTextContent('Da confermare');
  });

  it('omette il badge quando non c e etichetta', () => {
    render(<ConstantHeroCard candidate={candidate({ label: null })} label="X" />);
    expect(screen.queryByTestId('headtohead.constant.label.btts')).toBeNull();
  });

  it('rende la barra del sorpasso con la tacca sulla baseline', () => {
    render(<ConstantHeroCard candidate={candidate()} label="Segnano entrambe" />);
    expect(styleOf('headtohead.constant.hero.bar.tick').left).toBe('55%');
  });

  it('senza baseline omette scarto e tacca e lo dichiara', () => {
    render(
      <ConstantHeroCard
        candidate={candidate({ baselineRate: null, delta: null })}
        label="Segnano entrambe"
      />,
    );
    expect(screen.queryByTestId('headtohead.constant.hero.bar.tick')).toBeNull();
    expect(screen.queryByText('punti sopra la norma')).toBeNull();
    expect(screen.getByText('Forma recente non disponibile per il confronto')).toBeTruthy();
    // Il tasso osservato resta: e' l unico dato disponibile, non va nascosto.
    expect(screen.getByText('83%')).toBeTruthy();
  });

  it('non riempie il contenitore della card', () => {
    render(<ConstantHeroCard candidate={candidate()} label="Segnano entrambe" />);
    const fill = styleOf('headtohead.constant.btts').backgroundColor;
    expect(fill === undefined || fill === 'rgba(0,0,0,0)').toBe(true);
  });
});
```

- [ ] **Step 2: Esegui e verifica che falliscano**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/ConstantHeroCard.test.tsx
```

Atteso: FAIL, `Cannot find module '../components/ConstantHeroCard'`.

- [ ] **Step 3: Aggiungi le chiavi i18n e rimuovi `constants.baseline`**

Le otto chiavi elencate sopra in `it.json` e `en.json`. Cancella `constants.baseline` da entrambi i bundle.

- [ ] **Step 4: Crea `components/ConstantIcon.tsx`**

La mappa copre solo i predicati che hanno un asset vero. `null` è la risposta corretta per gli altri: uno spazio vuoto è meglio di un'icona sbagliata.

```tsx
// File: src/modules/match/upcoming/headtohead/components/ConstantIcon.tsx
// Descrizione: Icona di un predicato, quando esiste un asset che lo rappresenta.
// Responsabilità: Mappare predicateId su un asset già presente in shared. Nessuna logica.
// Utilizzo: Apertura e richiami della sezione costanti.

import { Image } from 'expo-image';
import React, { useMemo } from 'react';
import { StyleSheet } from 'react-native';

import {
  COMPARE_BALL_POSSESSION_ICON,
  COMPARE_CORNERS_ICON,
  COMPARE_FOULS_ICON,
  COMPARE_RED_CARDS_ICON,
  COMPARE_SHOTS_ON_TARGET_ICON,
  COMPARE_YELLOW_CARDS_ICON,
  GOAL_ICON,
} from '@/shared/assets/images';

/**
 * Solo i predicati con un asset che li rappresenta davvero. Gli assenti non hanno
 * icona: un ripiego generico direbbe all'utente qualcosa di falso.
 */
const ICONS: Record<string, number> = {
  over_1_5: GOAL_ICON,
  over_2_5: GOAL_ICON,
  over_3_5: GOAL_ICON,
  btts: GOAL_ICON,
  home_scores_2plus: GOAL_ICON,
  away_scores_2plus: GOAL_ICON,
  ht_over_0_5: GOAL_ICON,
  ht_goalless: GOAL_ICON,
  margin_2plus: GOAL_ICON,
  corners_over_8_5: COMPARE_CORNERS_ICON,
  corners_over_10_5: COMPARE_CORNERS_ICON,
  cards_over_3_5: COMPARE_YELLOW_CARDS_ICON,
  cards_over_4_5: COMPARE_YELLOW_CARDS_ICON,
  red_card: COMPARE_RED_CARDS_ICON,
  fouls_over_21_5: COMPARE_FOULS_ICON,
  home_sot_3plus: COMPARE_SHOTS_ON_TARGET_ICON,
  away_sot_3plus: COMPARE_SHOTS_ON_TARGET_ICON,
  home_possession_55plus: COMPARE_BALL_POSSESSION_ICON,
};

export type ConstantIconProps = {
  predicateId: string;
  size: number;
  testID?: string;
};

export function ConstantIcon({ predicateId, size, testID }: ConstantIconProps) {
  const styles = StyleSheet.create({ icon: { height: size, width: size } });

  const source = ICONS[predicateId];
  if (source === undefined) return null;

  return <Image source={source} style={styles.icon} contentFit="contain" testID={testID} />;
}
```

I nomi degli asset vanno verificati contro [src/shared/assets/images.ts](../../../src/shared/assets/images.ts) prima di scrivere l'import: se uno non esiste, il typecheck lo dice, ma è più veloce controllare. `home_win`, `away_win`, `home_unbeaten`, `home_clean_sheet` e `away_clean_sheet` restano senza icona di proposito.

Lo stesso file esporta anche la mappa per le medie, usata dal Task 6:

```tsx
const METRIC_ICONS: Record<string, number> = {
  goals_total: GOAL_ICON,
  goals_for: GOAL_ICON,
  goals_against: GOAL_ICON,
  ht_goals_total: GOAL_ICON,
  over_2_5_rate: GOAL_ICON,
  btts_rate: GOAL_ICON,
  corners_total: COMPARE_CORNERS_ICON,
  corners_for: COMPARE_CORNERS_ICON,
  sot_for: COMPARE_SHOTS_ON_TARGET_ICON,
  sot_against: COMPARE_SHOTS_ON_TARGET_ICON,
  possession_for: COMPARE_BALL_POSSESSION_ICON,
  fouls_total: COMPARE_FOULS_ICON,
  cards_total: COMPARE_YELLOW_CARDS_ICON,
};

export type MetricIconProps = { metricId: string; size: number; testID?: string };

export function MetricIcon({ metricId, size, testID }: MetricIconProps) {
  const styles = StyleSheet.create({ icon: { height: size, width: size } });
  const source = METRIC_ICONS[metricId];
  if (source === undefined) return null;
  return <Image source={source} style={styles.icon} contentFit="contain" testID={testID} />;
}
```

`big_chances_for` e `dangerous_attacks_for` restano senza icona: nessun asset li rappresenta.

- [ ] **Step 5: Crea `components/ConstantHeroCard.tsx`**

```tsx
// File: src/modules/match/upcoming/headtohead/components/ConstantHeroCard.tsx
// Descrizione: Apertura della sezione costanti: l'andamento con lo scarto più grande.
// Responsabilità: Dire la frase per intero — quanto succede qui, quanto succede di solito,
// e quanto vale la distanza fra le due cose. Nessuna logica.
// Utilizzo: Renderizzata da ConstantsSection come primo elemento.

import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { mh } from '../i18n/register';
import type { EvaluatedCandidate } from '../types/constants';
import { withAlpha } from '@/shared/theme/color';
import { formatDelta } from '../utils/format';

import { ConstantIcon } from './ConstantIcon';
import { SurplusBar } from './SurplusBar';

export type ConstantHeroCardProps = {
  candidate: EvaluatedCandidate;
  /** Etichetta già tradotta e interpolata con i nomi squadra. */
  label: string;
};

const ICON_SIZE = 20;
/** Lo scarto di una costante è una proporzione: si legge sempre in punti percentuali. */
const POINTS = { unit: 'percent' as const, decimals: 0 };

export function ConstantHeroCard({ candidate, label }: ConstantHeroCardProps) {
  const theme = useAppTheme();
  const { baselineRate, delta } = candidate;
  const positive = delta !== null && delta >= 0;

  const styles = StyleSheet.create({
    root: {
      backgroundColor: theme.colors.transparent,
      borderColor: withAlpha(theme.colors.accent, 0.35),
      borderRadius: theme.radius.md,
      borderWidth: 1,
      marginBottom: theme.spacing.sm,
      padding: theme.spacing.md,
    },
    headRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginBottom: theme.spacing.sm,
    },
    label: { color: theme.colors.textPrimary, flex: 1, fontSize: theme.fontSizes.sm },
    badge: {
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 3,
    },
    badgeText: { fontSize: Math.max(9, theme.fontSizes.xs - 2) },
    sentence: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.xs,
      marginBottom: theme.spacing.md,
    },
    scaleRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.md,
      marginTop: theme.spacing.sm,
    },
    scaleEdge: {
      color: theme.colors.textMuted,
      fontSize: Math.max(10, theme.fontSizes.xs - 1),
    },
    scaleTick: {
      color: theme.colors.textPrimary,
      fontSize: Math.max(10, theme.fontSizes.xs - 1),
    },
    figures: { flexDirection: 'row', gap: theme.spacing.xl },
    figureValue: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.lg },
    figureLabel: {
      color: theme.colors.textMuted,
      fontSize: Math.max(9, theme.fontSizes.xs - 2),
    },
    note: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs },
    plainTrack: {
      backgroundColor: withAlpha(theme.colors.white, 0.08),
      borderRadius: 5,
      height: 10,
    },
    plainFill: { backgroundColor: theme.colors.info, borderRadius: 5, height: '100%' },
  });

  const badgeColor = candidate.label === 'clearSignal' ? theme.colors.accent : theme.colors.warning;
  const deltaColor = positive ? theme.colors.accent : theme.colors.danger;

  return (
    <View style={styles.root} testID={`headtohead.constant.${candidate.predicateId}`}>
      <View style={styles.headRow}>
        <ConstantIcon predicateId={candidate.predicateId} size={ICON_SIZE} />
        <Text style={styles.label}>{label}</Text>
        {candidate.label !== null ? (
          <View style={[styles.badge, { backgroundColor: withAlpha(badgeColor, 0.18) }]}>
            <Text
              style={[styles.badgeText, { color: badgeColor }]}
              testID={`headtohead.constant.label.${candidate.predicateId}`}
            >
              {candidate.label === 'clearSignal'
                ? mh('constants.clearSignal', 'Segnale netto')
                : mh('constants.unconfirmed', 'Da confermare')}
            </Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.sentence}>
        {mh('constants.heroSentence', 'Si è verificato in {{hits}} sfide su {{sample}}', {
          hits: candidate.hits,
          sample: candidate.sample,
        })}
      </Text>

      {baselineRate === null ? (
        <View style={styles.plainTrack}>
          <View
            style={[styles.plainFill, { width: `${Math.round(candidate.weightedRate * 100)}%` }]}
          />
        </View>
      ) : (
        <>
          <SurplusBar
            value={candidate.weightedRate}
            baseline={baselineRate}
            testID="headtohead.constant.hero.bar"
          />
          <View style={styles.scaleRow}>
            <Text style={styles.scaleEdge}>0%</Text>
            <Text
              style={styles.scaleTick}
              testID={`headtohead.constant.baseline.${candidate.predicateId}`}
            >
              {mh('constants.normally', '{{value}}% di solito', {
                value: Math.round(baselineRate * 100),
              })}
            </Text>
            <Text style={styles.scaleEdge}>100%</Text>
          </View>
        </>
      )}

      <View style={styles.figures}>
        <View>
          <Text style={[styles.figureValue, { color: theme.colors.textPrimary }]}>
            {`${Math.round(candidate.weightedRate * 100)}%`}
          </Text>
          <Text style={styles.figureLabel}>{mh('constants.inThisFixture', 'in questa sfida')}</Text>
        </View>
        {delta === null ? null : (
          <View>
            <Text style={[styles.figureValue, { color: deltaColor }]}>
              {formatDelta(delta, POINTS)}
            </Text>
            <Text style={styles.figureLabel}>
              {positive
                ? mh('constants.pointsOverNorm', 'punti sopra la norma')
                : mh('constants.pointsUnderNorm', 'punti sotto la norma')}
            </Text>
          </View>
        )}
      </View>

      {baselineRate === null ? (
        <Text style={styles.note}>
          {mh('constants.baselineUnavailable', 'Forma recente non disponibile per il confronto')}
        </Text>
      ) : null}
    </View>
  );
}
```

Nota sul testID `headtohead.constant.baseline.{predicateId}`: nella versione vecchia identificava la seconda barra, ora identifica il testo della normalità. È lo stesso concetto, e conservarlo evita di rompere asserzioni esistenti.

- [ ] **Step 6: Esegui e verifica che passino**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/ConstantHeroCard.test.tsx
```

Atteso: PASS, 11 test.

- [ ] **Step 7: Scrivi il test di `ConstantDeltaRow`**

`src/modules/match/upcoming/headtohead/__tests__/ConstantDeltaRow.test.tsx`:

```tsx
// File: src/modules/match/upcoming/headtohead/__tests__/ConstantDeltaRow.test.tsx
// Descrizione: Test della riga compatta di un andamento secondario.
// Responsabilità: Pinnare scarto, frazione e assenza di riempimento.

import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { ConstantDeltaRow } from '../components/ConstantDeltaRow';
import type { EvaluatedCandidate } from '../types/constants';

const candidate = (overrides: Partial<EvaluatedCandidate> = {}): EvaluatedCandidate => ({
  predicateId: 'over_2_5',
  labelKey: 'predicates.over25',
  family: 'classic',
  sample: 6,
  hits: 5,
  weightedRate: 0.8,
  baselineRate: 0.58,
  delta: 0.22,
  admitted: true,
  label: null,
  ...overrides,
});

describe('<ConstantDeltaRow />', () => {
  it('mostra etichetta, frazione e scarto in punti', () => {
    render(<ConstantDeltaRow candidate={candidate()} label="Over 2.5" />);
    expect(screen.getByText('Over 2.5')).toBeTruthy();
    expect(screen.getByText('5/6')).toBeTruthy();
    expect(screen.getByText('+22')).toBeTruthy();
  });

  it('rende la barra divergente', () => {
    render(<ConstantDeltaRow candidate={candidate()} label="Over 2.5" />);
    expect(screen.getByTestId('headtohead.constant.delta.over_2_5.fill')).toBeTruthy();
  });

  it('senza scarto omette barra e numero ma tiene etichetta e frazione', () => {
    render(
      <ConstantDeltaRow
        candidate={candidate({ baselineRate: null, delta: null })}
        label="Over 2.5"
      />,
    );
    expect(screen.queryByTestId('headtohead.constant.delta.over_2_5')).toBeNull();
    expect(screen.getByText('5/6')).toBeTruthy();
    expect(screen.getByText('Over 2.5')).toBeTruthy();
  });

  it('legge la riga per intero all accessibilita', () => {
    render(<ConstantDeltaRow candidate={candidate()} label="Over 2.5" />);
    const row = screen.getByTestId('headtohead.constant.row.over_2_5');
    expect(String(row.props.accessibilityLabel)).toContain('Over 2.5');
    expect(String(row.props.accessibilityLabel)).toContain('+22');
  });
});
```

- [ ] **Step 8: Esegui, verifica che falliscano, crea `ConstantDeltaRow`, verifica che passino**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/ConstantDeltaRow.test.tsx
```

Atteso prima: FAIL per modulo assente. Poi:

```tsx
// File: src/modules/match/upcoming/headtohead/components/ConstantDeltaRow.tsx
// Descrizione: Riga compatta di un andamento ricorrente secondario.
// Responsabilità: Etichetta, frazione, barra divergente e scarto. Nessuna logica.
// Utilizzo: Renderizzata da ConstantsSection dopo l'apertura.

import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import type { EvaluatedCandidate } from '../types/constants';
import { formatDelta } from '../utils/format';

import { ConstantIcon } from './ConstantIcon';
import { DeltaBar } from './DeltaBar';

export type ConstantDeltaRowProps = {
  candidate: EvaluatedCandidate;
  label: string;
};

const ICON_SIZE = 17;
const BAR_WIDTH = 90;
/**
 * Fondo scala della barra: uno scarto di 50 punti percentuali è già enorme,
 * oltre non serve risoluzione.
 */
const DELTA_SCALE = 0.5;
const POINTS = { unit: 'percent' as const, decimals: 0 };

export function ConstantDeltaRow({ candidate, label }: ConstantDeltaRowProps) {
  const theme = useAppTheme();
  const { delta } = candidate;
  const fraction = `${candidate.hits}/${candidate.sample}`;
  const deltaText = delta === null ? null : formatDelta(delta, POINTS);

  const styles = StyleSheet.create({
    root: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
    },
    labelWrap: { alignItems: 'center', flex: 1, flexDirection: 'row', gap: theme.spacing.xs },
    label: { color: theme.colors.textPrimary, flexShrink: 1, fontSize: theme.fontSizes.xs },
    fraction: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs },
    barWrap: { width: BAR_WIDTH },
    delta: { fontSize: theme.fontSizes.xs, textAlign: 'right', width: 36 },
  });

  return (
    <View
      style={styles.root}
      testID={`headtohead.constant.row.${candidate.predicateId}`}
      accessibilityLabel={
        deltaText === null ? `${label} ${fraction}` : `${label} ${fraction} ${deltaText}`
      }
    >
      <ConstantIcon predicateId={candidate.predicateId} size={ICON_SIZE} />
      <View style={styles.labelWrap}>
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        <Text style={styles.fraction}>{fraction}</Text>
      </View>
      {delta === null ? null : (
        <>
          <View style={styles.barWrap}>
            <DeltaBar
              delta={delta}
              scale={DELTA_SCALE}
              testID={`headtohead.constant.delta.${candidate.predicateId}`}
            />
          </View>
          <Text
            style={[
              styles.delta,
              { color: delta >= 0 ? theme.colors.accent : theme.colors.danger },
            ]}
          >
            {deltaText}
          </Text>
        </>
      )}
    </View>
  );
}
```

Atteso dopo: PASS, 4 test.

- [ ] **Step 9: Aggiorna il test di `ConstantsSection`**

Il file esistente asserisce la composizione. Aggiungi la fixture identità (Task 2 l'ha già introdotta) e i casi nuovi:

```tsx
it('mostra la spiegazione del meccanismo', () => {
  // Senza questa frase la card resta illeggibile per quanto bella sia.
  renderSection();
  expect(screen.getByTestId('headtohead.constants.explainer')).toBeTruthy();
});

it('dà il trattamento completo alla prima costante e le righe compatte alle altre', () => {
  renderSection();
  expect(screen.getByTestId('headtohead.constant.btts')).toBeTruthy();
  expect(screen.getByTestId('headtohead.constant.row.over_2_5')).toBeTruthy();
  // La prima non compare anche come riga compatta.
  expect(screen.queryByTestId('headtohead.constant.row.btts')).toBeNull();
});

it('con una sola costante rende solo l apertura', () => {
  renderSection({ constants: [first], admittedCount: 1 });
  expect(screen.getByTestId('headtohead.constant.btts')).toBeTruthy();
  expect(screen.queryByTestId('headtohead.constants.rows')).toBeNull();
});
```

La fixture `result` deve avere almeno due costanti, la prima `btts` e la seconda `over_2_5`, con `suppressed: false`.

- [ ] **Step 10: Riscrivi `ConstantsSection`**

Struttura: titolo → explainer → apertura → contenitore dei richiami → denominatore. La sezione **non** si occupa più della nota campione: quella resta in `AveragesSection`, dove il Task 6 la sistema.

```tsx
if (result.suppressed) return null;

const [first, ...rest] = result.constants;
```

- titolo `constants.title` invariato
- `<Text testID="headtohead.constants.explainer">` con `constants.explainer`, stile `textSecondary` a `fontSizes.xs`
- se `first` esiste, `<ConstantHeroCard candidate={first} label={translate(first)} />`
- se `rest.length > 0`, un `<View testID="headtohead.constants.rows">` con bordo hairline, `borderRadius: theme.radius.md`, `paddingHorizontal: theme.spacing.md`, che mappa `rest` in `ConstantDeltaRow` con un divisore fra le righe (`borderBottomWidth: 1` su tutte tranne l'ultima, via `index < rest.length - 1`)
- `constants.none` e `constants.denominator` restano identici, testID compresi

`translate` è la stessa interpolazione già presente:

```tsx
const translate = (candidate: EvaluatedCandidate): string =>
  mh(candidate.labelKey, candidate.predicateId, { home: homeTeam.name, away: awayTeam.name });
```

- [ ] **Step 11: Sposta la scelta della nota campione nella view**

In `views/HeadToHeadView.tsx` la nota passata ad `AveragesSection` distingue i due casi:

```tsx
sampleNote={
  constants.suppressed
    ? viewModel.onlyUpcomingVenue && model.meetings.length >= THRESHOLDS.minMeetings
      ? mh(
          'constants.sampleTooSmallFiltered',
          'Solo {{count}} sfide in casa {{team}}: troppo poche per cercare andamenti. Torna a Tutte per vederli.',
          { count: scoped.meetings.length, team: homeTeam.name },
        )
      : mh(
          'constants.sampleTooSmall',
          'Servono almeno {{count}} sfide per cercare andamenti ricorrenti',
          { count: THRESHOLDS.minMeetings },
        )
    : null
}
```

`scoped` va aggiunto alla destrutturazione di `viewModel`; `model` è già la prop non filtrata in scope. **Il secondo termine del gate è essenziale**: senza `model.meetings.length >= THRESHOLDS.minMeetings` la nota direbbe "Torna a Tutte" anche quando "Tutte" è già sotto soglia — `filterByVenue` restituisce sempre un sottoinsieme, quindi "il filtro è attivo" non implica "il filtro ha causato la soppressione". Con due squadre che si sono affrontate 3 volte, tornare a Tutte non mostra nulla di nuovo, e la nota mentirebbe.

Aggiungi a `views.test.tsx` **due** casi — quello felice e il suo opposto:

```tsx
it('distingue la mancanza di storia dal filtro appena applicato', () => {
  render(<ClassicHeadToHeadView {...props} />);
  fireEvent.press(screen.getByTestId('headtohead.header.venue.this'));
  // props ha 4 sfide non filtrate (>= soglia): filtrando scendono a 3, quindi
  // e' davvero il filtro ad aver soppresso le costanti -> nota "Torna a Tutte".
  expect(screen.getByTestId('headtohead.averages.sampleNote')).toHaveTextContent('Torna a Tutte');
});

it('con una storia gia sotto soglia non promette che tornare a Tutte aiuti', () => {
  // Solo 2 sfide non filtrate: "Tutte" e' gia' insufficiente. Anche col filtro
  // attivo la nota deve restare quella generica, non il falso "Torna a Tutte".
  const scarce = { ...model, meetings: model.meetings.slice(0, 2) };
  render(<ClassicHeadToHeadView {...props} model={scarce} />);
  fireEvent.press(screen.getByTestId('headtohead.header.venue.this'));
  const note = screen.getByTestId('headtohead.averages.sampleNote');
  expect(note).toHaveTextContent('Servono almeno');
  expect(note).not.toHaveTextContent('Torna a Tutte');
});
```

- [ ] **Step 12: Cancella `ConstantCard` e il suo test**

```bash
git rm src/modules/match/upcoming/headtohead/components/ConstantCard.tsx src/modules/match/upcoming/headtohead/__tests__/ConstantCard.test.tsx
```

Rimuovi l'export dal barrel e aggiungi `ConstantHeroCard`, `ConstantDeltaRow`, `ConstantIcon`, `MetricIcon`.

- [ ] **Step 13: Verifica il modulo e il repo**

```bash
npm run module:verify -- match-upcoming-headtohead && npm run typecheck
```

Atteso: verde. `constantsEngine.test.ts` deve essere fra i verdi: se si rompe, il task ha toccato il motore.

- [ ] **Step 14: Commit**

```bash
git add -A src/modules/match/upcoming/headtohead
git commit -m "feat(headtohead): rebuild the constants section around the delta

The card the user could not read, and they designed it. It showed 6/6, 100%
and 'forma attuale 80%' and never wrote the one number that matters: the
distance between what happens in this fixture and what the two teams do
anyway. Now the strongest constant leads with the sentence spelled out, a bar
that fills only the surplus with a tick at the norm, and the delta in points;
the other three follow as compact diverging rows. The suppressed note also
stops confusing 'no history' with 'you just filtered'.

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

## Task 6: Card 3 — medie a confronto

Stessa malattia della card 2, stessa cura, più una riga che **nomina le colonne**. È la risposta letterale a _"cosa significano i due numeri, quello bianco e quello affianco grigio?"_.

**Files:**

- Modify: `src/modules/match/upcoming/headtohead/components/AveragesSection.tsx` (riscritto)
- Modify: `src/modules/match/upcoming/headtohead/__tests__/AveragesSection.test.tsx`
- Modify: `views/HeadToHeadView.tsx` (passa righe più ricche)
- Modify: `i18n/it.json`, `i18n/en.json`

**Interfaces:**

- Consumes: `MetricIcon` (Task 5), `DeltaBar` (Task 3), `formatAverage` e `formatDelta` (Task 1)
- Produces: `AverageRow` cambia forma —

```ts
export type AverageRow = {
  id: string;
  label: string;
  /** Media negli scontri diretti, già formattata. */
  value: string;
  /** Media di riferimento dalla forma recente, già formattata. Null se non calcolabile. */
  baseline: string | null;
  /** Scarto già formattato nell'unità della metrica, col segno. Null se la baseline manca. */
  delta: string | null;
  /** Scarto grezzo, per dimensionare la barra. Null se la baseline manca. */
  deltaValue: number | null;
};
```

La formattazione resta nella view, che è dove vive `formatAverage` da sempre: il componente riceve stringhe pronte e un solo numero grezzo, quello che serve alla geometria della barra.

Chiavi i18n nuove sotto `averages`:

```json
"colValue": "in questa sfida",
"colBaseline": "di solito",
"colDelta": "differenza"
```

- [ ] **Step 1: Aggiorna il test delle medie**

Il file esistente asserisce etichetta, valore e baseline. Conservali e aggiungi:

```tsx
const rows = [
  {
    id: 'goals_total',
    label: 'Gol totali',
    value: '3.20',
    baseline: '2.40',
    delta: '+0.80',
    deltaValue: 0.8,
  },
  {
    id: 'corners_total',
    label: "Calci d'angolo",
    value: '9.1',
    baseline: '10.4',
    delta: '-1.3',
    deltaValue: -1.3,
  },
  {
    id: 'big_chances_for',
    label: 'Grandi occasioni',
    value: '2.1',
    baseline: null,
    delta: null,
    deltaValue: null,
  },
];

it('nomina le colonne, che e il punto di tutta la card', () => {
  render(<AveragesSection rows={rows} />);
  expect(screen.getByText('in questa sfida')).toBeTruthy();
  expect(screen.getByText('di solito')).toBeTruthy();
  expect(screen.getByText('differenza')).toBeTruthy();
});

it('mostra lo scarto di ogni riga col segno', () => {
  render(<AveragesSection rows={rows} />);
  expect(screen.getByText('+0.80')).toBeTruthy();
  expect(screen.getByText('-1.3')).toBeTruthy();
});

it('rende la barra divergente per le righe con scarto', () => {
  render(<AveragesSection rows={rows} />);
  expect(screen.getByTestId('headtohead.average.delta.goals_total.fill')).toBeTruthy();
});

// Il fondo scala e' relativo alle righe visibili: le metriche hanno unita' diverse
// e non esiste un fondo scala assoluto sensato. Lo scarto piu' grande riempie tutto.
it('scala le barre sullo scarto piu grande fra le righe', () => {
  render(<AveragesSection rows={rows} />);
  const widthOf = (id: string) => styleOf(`headtohead.average.delta.${id}.fill`).width;
  // |−1.3| e' il massimo: riempie tutto. |+0.80| e' circa il 62%.
  expect(widthOf('corners_total')).toBe('100%');
  expect(widthOf('goals_total')).toBe('62%');
});

it('senza baseline mostra solo il valore e un tratto nella colonna differenza', () => {
  render(<AveragesSection rows={rows} />);
  const row = screen.getByTestId('headtohead.average.big_chances_for');
  expect(within(row).getByText('2.1')).toBeTruthy();
  expect(within(row).getByText('—')).toBeTruthy();
  expect(screen.queryByTestId('headtohead.average.delta.big_chances_for')).toBeNull();
});

it('legge la riga per intero all accessibilita', () => {
  render(<AveragesSection rows={rows} />);
  const row = screen.getByTestId('headtohead.average.goals_total');
  const label = String(row.props.accessibilityLabel);
  expect(label).toContain('Gol totali');
  expect(label).toContain('3.20');
  expect(label).toContain('2.40');
  expect(label).toContain('+0.80');
});

it('non riempie il contenitore', () => {
  render(<AveragesSection rows={rows} />);
  const fill = styleOf('headtohead.averages.table').backgroundColor;
  expect(fill === undefined || fill === 'rgba(0,0,0,0)').toBe(true);
});
```

`within` va aggiunto all'import da `@testing-library/react-native`.

- [ ] **Step 2: Esegui e verifica che falliscano**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/AveragesSection.test.tsx
```

Atteso: FAIL sui casi nuovi. I casi vecchi su etichetta e valore devono restare verdi anche prima della riscrittura, perché la forma di `AverageRow` è additiva.

- [ ] **Step 3: Aggiungi le tre chiavi i18n**

In `it.json` e `en.json` sotto `averages`.

- [ ] **Step 4: Riscrivi `AveragesSection`**

```tsx
// File: src/modules/match/upcoming/headtohead/components/AveragesSection.tsx
// Descrizione: Tabella delle medie con il riferimento e lo scarto.
// Responsabilità: Nominare le colonne e mostrare la distanza fra le due medie. Nessuna logica.
// Utilizzo: Renderizzata da entrambe le views con righe diverse per famiglia.

import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { mh } from '../i18n/register';

import { DeltaBar } from './DeltaBar';
import { MetricIcon } from './ConstantIcon';

export type AverageRow = {
  id: string;
  label: string;
  value: string;
  baseline: string | null;
  delta: string | null;
  deltaValue: number | null;
};

export type AveragesSectionProps = {
  rows: AverageRow[];
  /** Avviso sul campione, mostrato quando le sfide sono poche. Null per ometterlo. */
  sampleNote?: string | null;
};

const ICON_SIZE = 17;
const VALUE_WIDTH = 52;
const DELTA_WIDTH = 74;
const BAR_WIDTH = 34;

export function AveragesSection({ rows, sampleNote = null }: AveragesSectionProps) {
  const theme = useAppTheme();

  const styles = StyleSheet.create({
    root: { marginBottom: theme.spacing.lg },
    title: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      marginBottom: theme.spacing.sm,
    },
    table: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      paddingHorizontal: theme.spacing.md,
    },
    headRow: {
      alignItems: 'center',
      borderBottomColor: theme.colors.border,
      borderBottomWidth: 1,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
    },
    headSpacer: { flex: 1 },
    headCell: {
      color: theme.colors.textMuted,
      fontSize: Math.max(9, theme.fontSizes.xs - 2),
      textAlign: 'right',
      width: VALUE_WIDTH,
    },
    headCellDelta: {
      color: theme.colors.textMuted,
      fontSize: Math.max(9, theme.fontSizes.xs - 2),
      textAlign: 'right',
      width: DELTA_WIDTH,
    },
    row: {
      alignItems: 'center',
      borderBottomColor: theme.colors.border,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
    },
    rowDivider: { borderBottomWidth: 1 },
    label: { color: theme.colors.textSecondary, flex: 1, fontSize: theme.fontSizes.xs },
    value: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.sm,
      textAlign: 'right',
      width: VALUE_WIDTH,
    },
    baseline: {
      color: theme.colors.textMuted,
      fontSize: theme.fontSizes.xs,
      textAlign: 'right',
      width: VALUE_WIDTH,
    },
    deltaCell: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.xs,
      justifyContent: 'flex-end',
      width: DELTA_WIDTH,
    },
    barWrap: { width: BAR_WIDTH },
    delta: { fontSize: theme.fontSizes.xs, textAlign: 'right', width: 34 },
    note: {
      color: theme.colors.textMuted,
      fontSize: theme.fontSizes.xs,
      marginTop: theme.spacing.sm,
    },
  });

  if (rows.length === 0) return null;

  // Fondo scala relativo: le metriche hanno unità diverse (gol, corner, percentuali)
  // e non esiste un massimo assoluto sensato. Lo scarto più grande riempie la semibarra.
  const scale = Math.max(
    ...rows.map((row) => (row.deltaValue === null ? 0 : Math.abs(row.deltaValue))),
    0,
  );

  return (
    <View style={styles.root} testID="headtohead.averages">
      <Text style={styles.title}>{mh('averages.title', 'Medie a confronto')}</Text>

      <View style={styles.table} testID="headtohead.averages.table">
        <View style={styles.headRow} testID="headtohead.averages.header">
          <View style={styles.headSpacer} />
          <Text style={styles.headCell}>{mh('averages.colValue', 'in questa sfida')}</Text>
          <Text style={styles.headCell}>{mh('averages.colBaseline', 'di solito')}</Text>
          <Text style={styles.headCellDelta}>{mh('averages.colDelta', 'differenza')}</Text>
        </View>

        {rows.map((row, index) => (
          <View
            key={row.id}
            style={[styles.row, index < rows.length - 1 ? styles.rowDivider : null]}
            testID={`headtohead.average.${row.id}`}
            accessibilityLabel={[row.label, row.value, row.baseline, row.delta]
              .filter((part): part is string => part !== null)
              .join(' ')}
          >
            <MetricIcon metricId={row.id} size={ICON_SIZE} />
            <Text style={styles.label} numberOfLines={1}>
              {row.label}
            </Text>
            <Text style={styles.value}>{row.value}</Text>
            <Text style={styles.baseline}>{row.baseline ?? ''}</Text>
            <View style={styles.deltaCell}>
              {row.deltaValue === null || row.delta === null ? (
                <Text style={[styles.delta, { color: theme.colors.textMuted }]}>—</Text>
              ) : (
                <>
                  <View style={styles.barWrap}>
                    <DeltaBar
                      delta={row.deltaValue}
                      scale={scale}
                      testID={`headtohead.average.delta.${row.id}`}
                    />
                  </View>
                  <Text
                    style={[
                      styles.delta,
                      {
                        color: row.deltaValue >= 0 ? theme.colors.accent : theme.colors.danger,
                      },
                    ]}
                  >
                    {row.delta}
                  </Text>
                </>
              )}
            </View>
          </View>
        ))}
      </View>

      {sampleNote !== null ? (
        <Text style={styles.note} testID="headtohead.averages.sampleNote">
          {sampleNote}
        </Text>
      ) : null}
    </View>
  );
}
```

Attenzione all'ordine degli import: `./ConstantIcon` viene prima di `./DeltaBar` alfabeticamente, e `eslint-plugin-import` lo verifica.

- [ ] **Step 5: Riempi le righe nella view**

In `views/HeadToHeadView.tsx` il mapping delle medie diventa:

```tsx
rows={averages.map((row) => {
  const deltaValue = row.baseline === null ? null : row.value - row.baseline;
  return {
    id: row.id,
    label: mh(row.labelKey, row.id, { home: homeTeam.name, away: awayTeam.name }),
    value: formatAverage(row.value, row),
    baseline: row.baseline === null ? null : formatAverage(row.baseline, row),
    delta: deltaValue === null ? null : formatDelta(deltaValue, row),
    deltaValue,
  };
})}
```

`formatDelta` va aggiunta all'import da `../utils/format`.

- [ ] **Step 6: Esegui e verifica che passino**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/AveragesSection.test.tsx src/modules/match/upcoming/headtohead/__tests__/views.test.tsx
```

Atteso: PASS entrambi. Il test `formattazione delle medie in base all unità di misura` in `views.test.tsx` continua a cercare `75%` e `3.00` nelle rispettive righe: deve restare verde.

- [ ] **Step 7: Verifica il modulo e il repo**

```bash
npm run module:verify -- match-upcoming-headtohead && npm run typecheck
```

- [ ] **Step 8: Commit**

```bash
git add src/modules/match/upcoming/headtohead
git commit -m "feat(headtohead): name the columns in the averages table

'cosa significano i due numeri, quello bianco e quello affianco grigio?' —
the answer was never on screen. A header row now says which is which, and a
third column carries the difference with a diverging bar scaled to the
largest delta among the visible rows.

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

## Task 7: Card 4 — quando si sblocca

L'unica modifica che l'utente ha chiesto sul grafico a minuti — i gol dentro le barre — non richiede nessun calcolo nuovo: `GoalTimingBand.goals` esiste già in [goalTiming.ts:13](../../../src/modules/match/upcoming/headtohead/utils/goalTiming.ts).

**Files:**

- Create: `src/modules/match/upcoming/headtohead/components/MinuteRing.tsx`
- Create: `src/modules/match/upcoming/headtohead/__tests__/MinuteRing.test.tsx`
- Modify: `src/modules/match/upcoming/headtohead/components/GoalTimingCard.tsx` (riscritto)
- Modify: `src/modules/match/upcoming/headtohead/__tests__/GoalTimingCard.test.tsx`
- Modify: `views/ClassicHeadToHeadView.tsx` (passa l'identità invece del nome)
- Modify: `i18n/it.json`, `i18n/en.json`
- Modify: `index.ts`

**Interfaces:**

- Consumes: `withAlpha` (Task 1), `H2HTeamIdentity` (Task 2), `GoalTimingSummary` da `utils/goalTiming.ts`
- Produces:
  - `<MinuteRing minute={number | null} testID={string} />` — la scala è fissa a 90 minuti
  - `<GoalTimingCard summary={GoalTimingSummary} homeTeam={H2HTeamIdentity} awayTeam={H2HTeamIdentity} />`

`react-native-svg` **non è mockato globalmente**: va mockato nel file di test, come fa [ExpectedRing.test.tsx:16](../../../src/modules/match/upcoming/compare/__tests__/ExpectedRing.test.tsx).

**Perché non si riusa `ExpectedRing` di `compare`:** è usato in 15 punti su 2 file di una tab in produzione, e la sua API è molto più larga del necessario (segments, valueFormatter, animazioni, caption, labelPosition). Spostarlo in `shared` per usarlo qui introduce rischio di regressione in un modulo che questo lavoro non deve toccare. La duplicazione è consapevole; va registrata come debito nel riepilogo finale.

Chiavi i18n nuove sotto `timing`:

```json
"openerBar": "chi sblocca",
"halvesBar": "gol per tempo",
"firstHalf": "1º tempo",
"secondHalf": "2º tempo",
"goallessChip": "0-0 all'intervallo {{count}}/{{sample}}"
```

`timing.halves` **resta nel bundle**: diventa l'`accessibilityLabel` della barra dei tempi, così il dato non si perde per chi usa uno screen reader.

- [ ] **Step 1: Scrivi il test di `MinuteRing`**

```tsx
// File: src/modules/match/upcoming/headtohead/__tests__/MinuteRing.test.tsx
// Descrizione: Test dell'anello del minuto medio.
// Responsabilità: Pinnare il valore al centro e il ripiego quando il minuto manca.

import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { View } from 'react-native';

import { MinuteRing } from '../components/MinuteRing';

const SvgMock = (props: React.ComponentProps<typeof View>) => <View {...props} />;

jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: SvgMock,
  Circle: SvgMock,
}));

describe('<MinuteRing />', () => {
  it('mostra il minuto con l apostrofo', () => {
    render(<MinuteRing minute={27} testID="ring" />);
    expect(screen.getByText("27'")).toBeTruthy();
  });

  it('ripiega su un tratto quando il minuto manca', () => {
    render(<MinuteRing minute={null} testID="ring" />);
    expect(screen.getByText('—')).toBeTruthy();
  });

  it('espone il minuto all accessibilita', () => {
    render(<MinuteRing minute={27} testID="ring" />);
    expect(String(screen.getByTestId('ring').props.accessibilityLabel)).toContain('27');
  });
});
```

- [ ] **Step 2: Esegui, verifica il fallimento, crea `MinuteRing`, verifica il successo**

```tsx
// File: src/modules/match/upcoming/headtohead/components/MinuteRing.tsx
// Descrizione: Anello del minuto medio del primo gol.
// Responsabilità: Rendere un minuto su novanta come frazione di cerchio. Nessuna logica.
// Utilizzo: Blocco "quando si sblocca" della vista classica.

import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useAppTheme } from '@/core/theme';

import { mh } from '../i18n/register';
import { withAlpha } from '@/shared/theme/color';

export type MinuteRingProps = {
  /** Minuto medio del primo gol. Null quando nessuna sfida coperta ha gol. */
  minute: number | null;
  testID: string;
};

const SIZE = 66;
const STROKE = 5;
/** Una partita dura novanta minuti: è la scala naturale dell'anello. */
const FULL_MINUTES = 90;

export function MinuteRing({ minute, testID }: MinuteRingProps) {
  const theme = useAppTheme();
  const radius = (SIZE - STROKE) / 2;
  const circumference = 2 * Math.PI * radius;
  const filled =
    minute === null ? 0 : Math.min(1, Math.max(0, minute / FULL_MINUTES)) * circumference;

  const styles = StyleSheet.create({
    root: { alignItems: 'center', height: SIZE, justifyContent: 'center', width: SIZE },
    centre: { alignItems: 'center', position: 'absolute' },
    value: {
      color: theme.colors.info,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.md,
    },
    label: { color: theme.colors.textMuted, fontSize: Math.max(9, theme.fontSizes.xs - 3) },
  });

  return (
    <View
      style={styles.root}
      testID={testID}
      accessibilityLabel={`${mh('timing.firstGoal', 'primo gol in media')} ${minute ?? '—'}`}
    >
      <Svg width={SIZE} height={SIZE}>
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={radius}
          stroke={withAlpha(theme.colors.white, 0.08)}
          strokeWidth={STROKE}
          fill="none"
        />
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={radius}
          stroke={theme.colors.info}
          strokeWidth={STROKE}
          strokeDasharray={`${filled} ${circumference}`}
          strokeLinecap="round"
          fill="none"
          rotation={-90}
          originX={SIZE / 2}
          originY={SIZE / 2}
        />
      </Svg>
      <View style={styles.centre}>
        <Text style={styles.value}>{minute === null ? '—' : `${minute}'`}</Text>
        <Text style={styles.label}>{mh('timing.firstGoal', 'primo gol in media')}</Text>
      </View>
    </View>
  );
}
```

`fill="none"` è una stringa letterale ma non è un colore: `no-color-literals` guarda le proprietà di stile, non le prop SVG. Se il lint la segnalasse, sostituirla con `theme.colors.transparent`.

- [ ] **Step 3: Aggiorna il test di `GoalTimingCard`**

Conserva i casi esistenti su tile, `halves` e `coverage` adattandoli, e aggiungi:

```tsx
it('scrive il numero di gol dentro ogni barra', () => {
  // La sola modifica al grafico che l utente ha chiesto.
  renderCard();
  expect(screen.getByTestId('headtohead.timing.band.count.61')).toHaveTextContent('5');
});

it('omette il numero su una fascia senza gol', () => {
  renderCard({ bands: bandsWithZeroAt(46) });
  expect(screen.queryByTestId('headtohead.timing.band.count.46')).toBeNull();
});

it('tiene visibile la barra di una fascia a zero gol', () => {
  renderCard({ bands: bandsWithZeroAt(46) });
  expect(screen.getByTestId('headtohead.timing.band.46')).toBeTruthy();
});

it('rende chi sblocca come barra a due segmenti con i numeri dentro', () => {
  renderCard();
  expect(screen.getByTestId('headtohead.timing.opener.home')).toHaveTextContent('4');
  expect(screen.getByTestId('headtohead.timing.opener.away')).toHaveTextContent('2');
});

it('rende i gol per tempo come barra e conserva la frase all accessibilita', () => {
  renderCard();
  const bar = screen.getByTestId('headtohead.timing.halves');
  expect(String(bar.props.accessibilityLabel)).toContain('primo tempo');
  expect(screen.getByTestId('headtohead.timing.halves.first')).toHaveTextContent('7');
});

it('mostra 0-0 all intervallo come chip', () => {
  renderCard();
  expect(screen.getByTestId('headtohead.timing.goalless')).toHaveTextContent('2/6');
});

it('rende l anello del minuto medio', () => {
  renderCard();
  expect(screen.getByTestId('headtohead.timing.ring')).toBeTruthy();
});

it('non rende nulla senza copertura', () => {
  renderCard({ covered: 0 });
  expect(screen.queryByTestId('headtohead.timing')).toBeNull();
});
```

Il mock di `react-native-svg` va aggiunto anche a questo file, perché `GoalTimingCard` ora monta `MinuteRing`.

- [ ] **Step 4: Riscrivi `GoalTimingCard`**

Ordine: titolo → riga anello + due barre → chip 0-0 → grafico a fasce → copertura.

La firma cambia per ricevere anche l'ospite, che serve alla barra "chi sblocca":

```tsx
export type GoalTimingCardProps = {
  summary: GoalTimingSummary;
  homeTeam: H2HTeamIdentity;
  awayTeam: H2HTeamIdentity;
};
```

La barra "chi sblocca", con i numeri dentro e un ramo per il caso in cui nessuno abbia sbloccato:

```tsx
const openerTotal = summary.openedByHome + summary.openedByAway;
```

```tsx
{
  openerTotal > 0 ? (
    <View style={styles.splitBar}>
      {summary.openedByHome > 0 ? (
        <View
          style={[
            styles.splitSegment,
            styles.splitLeft,
            { backgroundColor: withAlpha(theme.colors.success, 0.18), flex: summary.openedByHome },
          ]}
        >
          <Text
            style={[styles.splitText, { color: theme.colors.success }]}
            testID="headtohead.timing.opener.home"
            numberOfLines={1}
          >
            {`${homeTeam.name} ${summary.openedByHome}`}
          </Text>
        </View>
      ) : null}
      {summary.openedByAway > 0 ? (
        <View
          style={[
            styles.splitSegment,
            styles.splitRight,
            { backgroundColor: withAlpha(theme.colors.danger, 0.18), flex: summary.openedByAway },
          ]}
        >
          <Text
            style={[styles.splitText, { color: theme.colors.danger }]}
            testID="headtohead.timing.opener.away"
            numberOfLines={1}
          >
            {`${summary.openedByAway} ${awayTeam.name}`}
          </Text>
        </View>
      ) : null}
    </View>
  ) : null;
}
```

La barra dei tempi è gemella, con `firstHalfGoals` e `secondHalfGoals`, due intensità di `info` (`withAlpha(theme.colors.info, 0.18)` e `0.35`), testID `headtohead.timing.halves.first` e `.second`, e sul contenitore:

```tsx
testID="headtohead.timing.halves"
accessibilityLabel={mh('timing.halves', '{{first}} gol nel primo tempo, {{second}} nel secondo', {
  first: summary.firstHalfGoals,
  second: summary.secondHalfGoals,
})}
```

La chip 0-0:

```tsx
<View style={[styles.chip, { backgroundColor: withAlpha(theme.colors.textSecondary, 0.18) }]}>
  <Text style={styles.chipText} testID="headtohead.timing.goalless">
    {mh('timing.goallessChip', "0-0 all'intervallo {{count}}/{{sample}}", {
      count: summary.goallessHalfTime,
      sample: summary.goallessHalfTimeSample,
    })}
  </Text>
</View>
```

Il grafico a fasce conserva `BAR_MAX_HEIGHT`, `maxShare` e l'altezza minima 2, e aggiunge intensità e numero:

```tsx
{
  summary.bands.map((band) => {
    const height = Math.max(2, Math.round((band.share / maxShare) * BAR_MAX_HEIGHT));
    const intensity = 0.25 + 0.55 * (band.share / maxShare);
    const peak = band.share === maxShare && band.goals > 0;
    return (
      <View key={`${band.from}-${band.to}`} style={styles.bandColumn}>
        <View
          style={[
            styles.bandBar,
            { backgroundColor: withAlpha(theme.colors.info, intensity), height },
          ]}
          testID={`headtohead.timing.band.${band.from}`}
        >
          {band.goals > 0 ? (
            <Text
              style={[
                styles.bandCount,
                { color: peak ? theme.colors.background : theme.colors.textPrimary },
              ]}
              testID={`headtohead.timing.band.count.${band.from}`}
            >
              {band.goals}
            </Text>
          ) : null}
        </View>
      </View>
    );
  });
}
```

`styles.bandBar` guadagna `alignItems: 'center'` e `paddingTop: 3`; `styles.bandCount` ha `fontFamily: theme.fonts.bold` e `fontSize: Math.max(10, theme.fontSizes.xs - 1)`. Le tile piene di `surfaceElevated` (`styles.tile`) **si cancellano**: sostituite da anello, barre e chip. Il contenitore radice prende bordo hairline e `backgroundColor: theme.colors.transparent`, come le altre card.

La riga `styles.halves` come testo separato non esiste più: la frase vive nell'`accessibilityLabel`.

- [ ] **Step 5: Aggiorna il chiamante**

In `views/ClassicHeadToHeadView.tsx`:

```tsx
<GoalTimingCard summary={computeGoalTiming(scoped)} homeTeam={homeTeam} awayTeam={awayTeam} />
```

- [ ] **Step 6: Esegui i test e verifica**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/GoalTimingCard.test.tsx src/modules/match/upcoming/headtohead/__tests__/MinuteRing.test.tsx src/modules/match/upcoming/headtohead/__tests__/views.test.tsx
```

Atteso: PASS. `goalTiming.test.ts` deve restare verde senza modifiche: se si rompe, il task ha toccato il calcolo.

- [ ] **Step 7: Verifica il modulo e il repo, poi commit**

```bash
npm run module:verify -- match-upcoming-headtohead && npm run typecheck
```

```bash
git add src/modules/match/upcoming/headtohead
git commit -m "feat(headtohead): goal timing with a ring, split bars and counts in the bars

The band chart was the one thing the user liked, so it stays — with the goal
count inside each bar, the only change they asked for, and fill intensity
rising with the value so the peak reads without counting. The three flat tiles
become a minute ring and two split bars; the halves sentence survives as the
bar's accessibility label rather than being dropped.

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

## Task 8: Card 5 — risultati ripetuti

Il solo task che tocca un util di calcolo, e per una ragione precisa: le date sotto le pillole sono nel mockup approvato e `RepeatedScoreline` non le porta.

**Files:**

- Modify: `src/modules/match/upcoming/headtohead/utils/summary.ts`
- Modify: `src/modules/match/upcoming/headtohead/__tests__/summary.test.ts`
- Create: `src/modules/match/upcoming/headtohead/components/RepeatedScorelinesCard.tsx`
- Create: `src/modules/match/upcoming/headtohead/__tests__/RepeatedScorelinesCard.test.tsx`
- Modify: `views/ClassicHeadToHeadView.tsx:44-56` (il blocco inline diventa il componente)
- Modify: `i18n/it.json`, `i18n/en.json`
- Modify: `index.ts`

**Interfaces:**

- Consumes: `formatMonthYear` (Task 1), `withAlpha` (Task 1)
- Produces:
  - `RepeatedScoreline` guadagna `dates: string[]`, ISO, dalla più recente
  - `<RepeatedScorelinesCard entries={RepeatedScoreline[]} />`

Chiavi i18n: sotto `scorelines` aggiungi `"times": "{{count}} volte"`. La chiave `scorelines.repeated` (`"{{score}} uscito {{count}} volte"`) **va rimossa**: era la frase che l'utente ha definito "un semplice testo?".

- [ ] **Step 1: Estendi il test di `summary`**

Nel blocco esistente su `repeatedScorelines` aggiungi:

```ts
it('elenca le date di ogni risultato ripetuto, dalla piu recente', () => {
  const model = modelWith([
    meetingOn('2023-04-10T12:00:00Z', 2, 1),
    meetingOn('2025-03-22T12:00:00Z', 2, 1),
    meetingOn('2024-01-15T12:00:00Z', 2, 1),
  ]);
  const [entry] = computeSummary(model).repeatedScorelines;
  expect(entry?.count).toBe(3);
  expect(entry?.dates).toEqual([
    '2025-03-22T12:00:00Z',
    '2024-01-15T12:00:00Z',
    '2023-04-10T12:00:00Z',
  ]);
});

// Il comparatore di ordinamento non era esercitato da nessuna fixture: senza due
// risultati ripetuti con conteggi diversi, qualunque comparatore passava.
it('ordina i risultati ripetuti dal piu frequente', () => {
  const model = modelWith([
    meetingOn('2025-05-01T12:00:00Z', 1, 1),
    meetingOn('2025-04-01T12:00:00Z', 1, 1),
    meetingOn('2025-03-01T12:00:00Z', 2, 0),
    meetingOn('2025-02-01T12:00:00Z', 2, 0),
    meetingOn('2025-01-01T12:00:00Z', 2, 0),
  ]);
  const entries = computeSummary(model).repeatedScorelines;
  expect(entries.map((entry) => entry.scoreline)).toEqual(['2-0', '1-1']);
});

it('non elenca un risultato uscito una volta sola', () => {
  const model = modelWith([
    meetingOn('2025-05-01T12:00:00Z', 3, 0),
    meetingOn('2025-04-01T12:00:00Z', 1, 1),
    meetingOn('2025-03-01T12:00:00Z', 1, 1),
  ]);
  const entries = computeSummary(model).repeatedScorelines;
  expect(entries).toHaveLength(1);
  expect(entries[0]?.scoreline).toBe('1-1');
});
```

`meetingOn(date, scoreHome, scoreAway)` e `modelWith(meetings)` vanno definiti nel file se non esistono già in forma equivalente: `meetingOn` costruisce un `H2HMeeting` con `homeTeamId` uguale all'orientamento di casa, `stats: null`, `goals: null`, `continuity: null`.

- [ ] **Step 2: Esegui e verifica che falliscano**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/summary.test.ts
```

Atteso: FAIL sul caso delle date (`dates` non esiste). I due casi su ordinamento e soglia potrebbero già passare: è normale, sono pin di regressione su comportamento esistente.

- [ ] **Step 3: Estendi `RepeatedScoreline` e `computeSummary`**

```ts
export type RepeatedScoreline = {
  /** Orientato sulla partita in arrivo, per esempio "2-0" a favore della squadra di casa. */
  scoreline: string;
  count: number;
  /** Date ISO delle sfide finite con questo punteggio, dalla più recente. */
  dates: string[];
};
```

Nel corpo, la mappa passa da conteggi a date. `oriented` è già ordinato per data decrescente, quindi l'ordine arriva gratis e `count` diventa `dates.length`:

```ts
const scorelineDates = new Map<string, string[]>();
for (const meeting of oriented) {
  const key = `${meeting.goalsFor}-${meeting.goalsAgainst}`;
  const dates = scorelineDates.get(key);
  if (dates) dates.push(meeting.date);
  else scorelineDates.set(key, [meeting.date]);
}
```

```ts
repeatedScorelines: [...scorelineDates.entries()]
  .filter(([, dates]) => dates.length >= 2)
  .map(([scoreline, dates]) => ({ scoreline, count: dates.length, dates }))
  .sort((a, b) => b.count - a.count),
```

- [ ] **Step 4: Esegui e verifica che passino**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/summary.test.ts
```

Atteso: PASS, tutti i casi vecchi compresi.

- [ ] **Step 5: Scrivi il test della card**

```tsx
// File: src/modules/match/upcoming/headtohead/__tests__/RepeatedScorelinesCard.test.tsx
// Descrizione: Test delle pillole dei risultati ripetuti.
// Responsabilità: Pinnare punteggio, conteggio, date e il taglio a tre.

import { render, screen, within } from '@testing-library/react-native';
import React from 'react';

import { RepeatedScorelinesCard } from '../components/RepeatedScorelinesCard';

const entries = [
  {
    scoreline: '2-1',
    count: 3,
    dates: ['2024-09-14T12:00:00Z', '2023-01-08T12:00:00Z', '2022-04-03T12:00:00Z'],
  },
  { scoreline: '1-1', count: 2, dates: ['2025-03-22T12:00:00Z', '2023-10-21T12:00:00Z'] },
];

describe('<RepeatedScorelinesCard />', () => {
  it('mostra il punteggio in grande e il conteggio come chip', () => {
    render(<RepeatedScorelinesCard entries={entries} />);
    const pill = screen.getByTestId('headtohead.scoreline.2-1');
    expect(within(pill).getByText('2-1')).toBeTruthy();
    expect(within(pill).getByText('3 volte')).toBeTruthy();
  });

  it('elenca le date sotto ogni pillola in mese e anno', () => {
    render(<RepeatedScorelinesCard entries={entries} />);
    const pill = screen.getByTestId('headtohead.scoreline.1-1');
    expect(within(pill).getByText(/mar 2025/)).toBeTruthy();
    expect(within(pill).getByText(/ott 2023/)).toBeTruthy();
  });

  it('accenta la pillola piu frequente', () => {
    render(<RepeatedScorelinesCard entries={entries} />);
    expect(styleOf('headtohead.scoreline.2-1').borderColor).not.toBe(
      styleOf('headtohead.scoreline.1-1').borderColor,
    );
  });

  // Una quarta pillola su un telefono e' illeggibile, e il dato e' gia' ordinato.
  it('taglia a tre pillole', () => {
    const many = [
      ...entries,
      { scoreline: '0-2', count: 2, dates: ['2025-02-01T12:00:00Z', '2022-12-01T12:00:00Z'] },
      { scoreline: '3-0', count: 2, dates: ['2021-05-01T12:00:00Z', '2021-01-01T12:00:00Z'] },
    ];
    render(<RepeatedScorelinesCard entries={many} />);
    expect(screen.getAllByTestId(/^headtohead\.scoreline\./)).toHaveLength(3);
  });

  it('non rende nulla senza risultati ripetuti', () => {
    render(<RepeatedScorelinesCard entries={[]} />);
    expect(screen.queryByTestId('headtohead.scorelines')).toBeNull();
  });

  it('non riempie le pillole', () => {
    render(<RepeatedScorelinesCard entries={entries} />);
    const fill = styleOf('headtohead.scoreline.2-1').backgroundColor;
    expect(fill === undefined || fill === 'rgba(0,0,0,0)').toBe(true);
  });
});
```

- [ ] **Step 6: Esegui, verifica il fallimento, crea il componente, verifica il successo**

```tsx
// File: src/modules/match/upcoming/headtohead/components/RepeatedScorelinesCard.tsx
// Descrizione: Pillole dei risultati che si sono ripetuti nella sfida.
// Responsabilità: Punteggio, quante volte e quando. Nessuna logica.
// Utilizzo: Renderizzata dalla sola ClassicHeadToHeadView.

import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { mh } from '../i18n/register';
import { withAlpha } from '@/shared/theme/color';
import { formatMonthYear } from '../utils/format';
import type { RepeatedScoreline } from '../utils/summary';

export type RepeatedScorelinesCardProps = {
  /** Già ordinati dal più frequente da computeSummary. */
  entries: RepeatedScoreline[];
};

/** Oltre tre pillole diventano illeggibili su un telefono. */
const DISPLAY_CAP = 3;

export function RepeatedScorelinesCard({ entries }: RepeatedScorelinesCardProps) {
  const theme = useAppTheme();

  const styles = StyleSheet.create({
    root: { marginBottom: theme.spacing.lg },
    title: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      marginBottom: theme.spacing.sm,
    },
    row: { flexDirection: 'row', gap: theme.spacing.sm },
    pill: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      flex: 1,
      padding: theme.spacing.sm,
    },
    score: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes['2xl'] },
    chip: {
      borderRadius: theme.radius.pill,
      marginBottom: theme.spacing.xs,
      marginTop: 2,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 2,
    },
    chipText: { fontSize: Math.max(10, theme.fontSizes.xs - 1) },
    dates: {
      color: theme.colors.textMuted,
      fontSize: Math.max(9, theme.fontSizes.xs - 2),
      textAlign: 'center',
    },
  });

  if (entries.length === 0) return null;

  const shown = entries.slice(0, DISPLAY_CAP);
  const topCount = shown[0]?.count ?? 0;

  return (
    <View style={styles.root} testID="headtohead.scorelines">
      <Text style={styles.title}>{mh('scorelines.title', 'Risultati ripetuti')}</Text>
      <View style={styles.row}>
        {shown.map((entry) => {
          const leading = entry.count === topCount;
          const accent = leading ? theme.colors.accent : theme.colors.textSecondary;
          return (
            <View
              key={entry.scoreline}
              style={[
                styles.pill,
                {
                  borderColor: leading ? withAlpha(theme.colors.accent, 0.35) : theme.colors.border,
                },
              ]}
              testID={`headtohead.scoreline.${entry.scoreline}`}
            >
              <Text
                style={[
                  styles.score,
                  { color: leading ? theme.colors.accent : theme.colors.textPrimary },
                ]}
              >
                {entry.scoreline}
              </Text>
              <View style={[styles.chip, { backgroundColor: withAlpha(accent, 0.18) }]}>
                <Text style={[styles.chipText, { color: accent }]}>
                  {mh('scorelines.times', '{{count}} volte', { count: entry.count })}
                </Text>
              </View>
              <Text style={styles.dates}>
                {entry.dates.map((date) => formatMonthYear(date)).join('\n')}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}
```

- [ ] **Step 7: Sostituisci il blocco inline nella view classica**

In `views/ClassicHeadToHeadView.tsx` il blocco `summary.repeatedScorelines.length > 0 ? (...) : null` (righe 44-56) diventa:

```tsx
<RepeatedScorelinesCard entries={summary.repeatedScorelines} />
```

Il componente gestisce già il caso vuoto restituendo `null`. Con questo, `styles`, `useAppTheme`, `Text`, `View`, `mh` e `useMemo` diventano probabilmente inutilizzati nel file: rimuovili tutti, altrimenti il lint li segnala. Rimuovi anche `scorelines.repeated` dai due bundle i18n.

- [ ] **Step 8: Verifica, esporta, commit**

```bash
npm run module:verify -- match-upcoming-headtohead && npm run typecheck
```

```bash
git add src/modules/match/upcoming/headtohead
git commit -m "feat(headtohead): repeated scorelines as pills with their dates

'MOLTO ma MOLTO piatta. un semplice testo?' — it was three lines of text.
RepeatedScoreline now carries the dates it always could have, and each result
gets a pill with the score large, a count chip and when it happened. Also pins
the sort comparator, which no fixture had ever exercised.

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

## Task 9: Card 6 — le sfide

Modellata su [MatchItem.tsx](../../../src/modules/team/matches/components/MatchItem.tsx), che è il riferimento nominato dall'utente.

**Files:**

- Modify: `src/modules/match/upcoming/headtohead/components/MeetingRow.tsx` (riscritto)
- Modify: `src/modules/match/upcoming/headtohead/__tests__/MeetingRow.test.tsx`
- Modify: `views/HeadToHeadView.tsx` (passa l'identità alle righe)
- Modify: `i18n/it.json`, `i18n/en.json`

**Interfaces:**

- Consumes: `TeamLogo` (Task 2), `withAlpha` (Task 1), `formatMeetingDate` (Task 1), `OrientedMeeting`
- Produces: `<MeetingRow meeting={OrientedMeeting} family={ConstantFamily} homeTeam awayTeam />`

**Orientamento — il punto che si sbaglia facilmente.** `goalsFor` e `goalsAgainst` sono orientati sulla squadra che gioca in casa **nella partita in arrivo**, e `playedAtUpcomingVenue` dice se quella squadra giocava in casa anche in quella sfida. Per mostrare le squadre nell'ordine in cui giocarono davvero:

```ts
const left = meeting.playedAtUpcomingVenue ? homeTeam : awayTeam;
const right = meeting.playedAtUpcomingVenue ? awayTeam : homeTeam;
const leftGoals = meeting.playedAtUpcomingVenue ? meeting.goalsFor : meeting.goalsAgainst;
const rightGoals = meeting.playedAtUpcomingVenue ? meeting.goalsAgainst : meeting.goalsFor;
```

L'esito resta sempre dal punto di vista della squadra di casa della partita in arrivo — è l'orientamento che tutto il modulo usa, e il bordo colorato deve dire la stessa cosa dei pallini dell'intestazione.

Chiavi i18n: sotto `meetings` aggiungi

```json
"continuity": "Di quelle rose sono ancora in squadra il {{value}}% dei giocatori",
"corners": "corner",
"shotsOnTarget": "tiri in porta",
"cards": "gialli"
```

e **rimuovi** `meetings.relevance` (`"rilevanza"`), che è nel bundle e non è usata da nessuna parte.

- [ ] **Step 1: Aggiorna il test della riga**

```tsx
const meeting = (overrides: Partial<OrientedMeeting> = {}): OrientedMeeting => ({
  /* ...campi esistenti nella fixture del file... */
  playedAtUpcomingVenue: true,
  ...overrides,
});

const home = { name: 'Inter', logo: 'https://cdn/inter.png' };
const away = { name: 'Milan', logo: null };

const renderRow = (overrides: Partial<OrientedMeeting> = {}, family: ConstantFamily = 'classic') =>
  render(
    <MeetingRow meeting={meeting(overrides)} family={family} homeTeam={home} awayTeam={away} />,
  );
```

I casi:

```tsx
it('mostra i due loghi', () => {
  renderRow();
  expect(screen.getByTestId('headtohead.meeting.logo.left.1').props.source).toEqual({
    uri: 'https://cdn/inter.png',
  });
});

// Chi giocava in casa QUELLA sera e' l informazione che la riga deve dare a colpo d occhio.
it('mette a sinistra la squadra che giocava in casa in quella sfida', () => {
  renderRow({ playedAtUpcomingVenue: false, goalsFor: 1, goalsAgainst: 2 });
  expect(screen.getByTestId('headtohead.meeting.team.left.1')).toHaveTextContent('Milan');
  expect(screen.getByTestId('headtohead.meeting.result.1')).toHaveTextContent('2 - 1');
});

it('mette a sinistra la squadra di casa della partita in arrivo quando giocava in casa', () => {
  renderRow({ playedAtUpcomingVenue: true, goalsFor: 2, goalsAgainst: 1 });
  expect(screen.getByTestId('headtohead.meeting.team.left.1')).toHaveTextContent('Inter');
  expect(screen.getByTestId('headtohead.meeting.result.1')).toHaveTextContent('2 - 1');
});

it('colora il bordo e il punteggio secondo l esito, dal punto di vista della casa in arrivo', () => {
  renderRow({ goalsFor: 2, goalsAgainst: 1 });
  const win = screen.getByTestId('headtohead.meeting.border.1').props.style;
  screen.unmount();
  renderRow({ goalsFor: 1, goalsAgainst: 2 });
  const loss = screen.getByTestId('headtohead.meeting.border.1').props.style;
  expect(JSON.stringify(win)).not.toBe(JSON.stringify(loss));
});

it('mostra la chip esito con la lettera italiana', () => {
  renderRow({ goalsFor: 1, goalsAgainst: 1 });
  expect(screen.getByTestId('headtohead.meeting.chip.1')).toHaveTextContent('P');
});

it('mostra lega e stagione nella riga meta', () => {
  renderRow();
  expect(screen.getByTestId('headtohead.meeting.meta.1')).toHaveTextContent('La Liga');
  expect(screen.getByTestId('headtohead.meeting.meta.1')).toHaveTextContent('2025/2026');
});

it('si riduce alla data quando lega e stagione mancano', () => {
  renderRow({ leagueName: null, seasonName: null });
  expect(screen.getByTestId('headtohead.meeting.meta.1')).toBeTruthy();
  expect(screen.getByTestId('headtohead.meeting.date.1')).toHaveTextContent('2025');
});

// Era "74%" senza contesto: l utente ha scritto "la percentuale cosa significherebbe?".
it('spiega a parole la continuita della rosa', () => {
  renderRow({ continuity: 0.74 });
  expect(screen.getByTestId('headtohead.meeting.relevance.1')).toHaveTextContent(
    'ancora in squadra il 74%',
  );
});

it('omette la riga continuita quando manca il dato', () => {
  renderRow({ continuity: null });
  expect(screen.queryByTestId('headtohead.meeting.relevance.1')).toBeNull();
});

it('naviga alla scheda partita al tocco', () => {
  renderRow();
  fireEvent.press(screen.getByTestId('headtohead.meeting.1'));
  expect(pushMock).toHaveBeenCalledWith('/match/1');
});

it('nella famiglia statistiche etichetta i numeri invece di allinearli nudi', () => {
  renderRow(
    {
      cornersFor: 9,
      cornersAgainst: 4,
      shotsOnTargetFor: 5,
      shotsOnTargetAgainst: 3,
      cardsTotal: 6,
    },
    'statistics',
  );
  const stats = screen.getByTestId('headtohead.meeting.stats.1');
  expect(within(stats).getByText('corner')).toBeTruthy();
  expect(within(stats).getByText('9-4')).toBeTruthy();
});

it('non riempie la riga', () => {
  renderRow();
  const fill = styleOf('headtohead.meeting.1').backgroundColor;
  expect(fill === undefined || fill === 'rgba(0,0,0,0)').toBe(true);
});
```

Il mock del router va in testa al file, come lo fanno gli altri test del repo che usano `expo-router`:

```tsx
const pushMock = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: pushMock }) }));
```

Verifica prima come `expo-router` è mockato in [jest.setup.ts](../../../jest.setup.ts): se c'è già un mock globale, usa quello invece di aggiungerne uno locale.

- [ ] **Step 2: Esegui e verifica che falliscano**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/MeetingRow.test.tsx
```

- [ ] **Step 3: Aggiungi le chiavi i18n e rimuovi `meetings.relevance`**

- [ ] **Step 4: Riscrivi `MeetingRow`**

Struttura, presa da `MatchItem`: `TouchableRipple` esterno, bordo esito assoluto a sinistra, riga meta, riga principale, riga continuità.

```tsx
import { useRouter } from 'expo-router';
import { TouchableRipple } from 'react-native-paper';
```

Esito e colori:

```tsx
const outcome: ResultDot =
  meeting.goalsFor > meeting.goalsAgainst
    ? 'W'
    : meeting.goalsFor < meeting.goalsAgainst
      ? 'L'
      : 'D';

const outcomeColor =
  outcome === 'W'
    ? theme.colors.success
    : outcome === 'L'
      ? theme.colors.danger
      : theme.colors.textMuted;

const outcomeLetter =
  outcome === 'W'
    ? mh('header.dot.win', 'V')
    : outcome === 'L'
      ? mh('header.dot.loss', 'S')
      : mh('header.dot.draw', 'P');
```

`ResultDot` si importa da `../utils/summary`. Le tre chiavi `header.dot.*` sono già state create nel Task 4: riusarle è corretto, sono le stesse lettere.

Stili portanti, gemelli di `MatchItem`:

```tsx
root: {
  backgroundColor: theme.colors.transparent,
  borderRadius: theme.radius.md,
  marginBottom: theme.spacing.sm,
  overflow: 'hidden',
},
content: {
  paddingHorizontal: theme.spacing.md,
  paddingLeft: theme.spacing.lg,
  paddingVertical: theme.spacing.sm,
  position: 'relative',
},
border: { borderRadius: 3, bottom: 0, left: 0, position: 'absolute', top: 0, width: 3 },
metaRow: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.xs },
date: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.xs },
meta: { color: theme.colors.textMuted, flex: 1, fontSize: Math.max(10, theme.fontSizes.xs - 1) },
chip: { alignItems: 'center', borderRadius: theme.radius.sm, height: 22, justifyContent: 'center', width: 22 },
chipText: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.xs },
mainRow: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm },
teamName: { color: theme.colors.textPrimary, flex: 1, fontSize: theme.fontSizes.sm },
teamNameRight: { textAlign: 'right' },
score: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.lg },
continuity: { color: theme.colors.textMuted, fontSize: Math.max(9, theme.fontSizes.xs - 2), marginTop: theme.spacing.xs },
statsRow: { flexDirection: 'row', gap: theme.spacing.md, marginTop: theme.spacing.xs },
statCell: { alignItems: 'center' },
statValue: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.xs },
statLabel: { color: theme.colors.textMuted, fontSize: Math.max(9, theme.fontSizes.xs - 2) },
```

Il corpo:

```tsx
<View style={styles.root}>
  <TouchableRipple
    onPress={() => router.push(`/match/${meeting.fixtureId}`)}
    accessibilityRole="button"
    accessibilityLabel={`${left.name} ${leftGoals} ${right.name} ${rightGoals}`}
    testID={`headtohead.meeting.${meeting.fixtureId}`}
  >
    <View style={styles.content}>
      <View
        style={[styles.border, { backgroundColor: outcomeColor }]}
        testID={`headtohead.meeting.border.${meeting.fixtureId}`}
      />

      <View style={styles.metaRow}>
        <Text style={styles.date} testID={`headtohead.meeting.date.${meeting.fixtureId}`}>
          {formatMeetingDate(meeting.date)}
        </Text>
        <Text
          style={styles.meta}
          numberOfLines={1}
          testID={`headtohead.meeting.meta.${meeting.fixtureId}`}
        >
          {[meeting.leagueName, meeting.seasonName].filter((part) => part).join(' · ')}
        </Text>
        <View style={[styles.chip, { backgroundColor: withAlpha(outcomeColor, 0.18) }]}>
          <Text
            style={[styles.chipText, { color: outcomeColor }]}
            testID={`headtohead.meeting.chip.${meeting.fixtureId}`}
          >
            {outcomeLetter}
          </Text>
        </View>
      </View>

      <View style={styles.mainRow}>
        <TeamLogo
          team={left}
          size={24}
          testID={`headtohead.meeting.logo.left.${meeting.fixtureId}`}
        />
        <Text
          style={styles.teamName}
          numberOfLines={1}
          testID={`headtohead.meeting.team.left.${meeting.fixtureId}`}
        >
          {left.name}
        </Text>
        <Text
          style={[styles.score, { color: outcomeColor }]}
          testID={`headtohead.meeting.result.${meeting.fixtureId}`}
        >
          {`${leftGoals} - ${rightGoals}`}
        </Text>
        <Text
          style={[styles.teamName, styles.teamNameRight]}
          numberOfLines={1}
          testID={`headtohead.meeting.team.right.${meeting.fixtureId}`}
        >
          {right.name}
        </Text>
        <TeamLogo
          team={right}
          size={24}
          testID={`headtohead.meeting.logo.right.${meeting.fixtureId}`}
        />
      </View>

      {family === 'statistics' ? (
        <View style={styles.statsRow} testID={`headtohead.meeting.stats.${meeting.fixtureId}`}>
          {/* tre celle: corner, tiri in porta, gialli */}
        </View>
      ) : null}

      {meeting.continuity !== null ? (
        <Text
          style={styles.continuity}
          testID={`headtohead.meeting.relevance.${meeting.fixtureId}`}
        >
          {mh(
            'meetings.continuity',
            'Di quelle rose sono ancora in squadra il {{value}}% dei giocatori',
            {
              value: Math.round(meeting.continuity * 100),
            },
          )}
        </Text>
      ) : null}
    </View>
  </TouchableRipple>
</View>
```

Le tre celle statistiche, ognuna valore sopra ed etichetta sotto, con `dash` che resta la funzione già presente nel file:

```tsx
{
  [
    {
      key: 'corners',
      value: `${dash(meeting.cornersFor)}-${dash(meeting.cornersAgainst)}`,
      label: mh('meetings.corners', 'corner'),
    },
    {
      key: 'sot',
      value: `${dash(meeting.shotsOnTargetFor)}-${dash(meeting.shotsOnTargetAgainst)}`,
      label: mh('meetings.shotsOnTarget', 'tiri in porta'),
    },
    { key: 'cards', value: dash(meeting.cardsTotal), label: mh('meetings.cards', 'gialli') },
  ].map((cell) => (
    <View key={cell.key} style={styles.statCell}>
      <Text style={styles.statValue}>{cell.value}</Text>
      <Text style={styles.statLabel}>{cell.label}</Text>
    </View>
  ));
}
```

Il punteggio in gol resta al centro anche nella famiglia statistiche: è il dato che identifica la partita, le statistiche la descrivono.

- [ ] **Step 5: Passa l'identità dalla view**

In `views/HeadToHeadView.tsx`:

```tsx
<MeetingRow
  key={meeting.fixtureId}
  meeting={meeting}
  family={family}
  homeTeam={homeTeam}
  awayTeam={awayTeam}
/>
```

- [ ] **Step 6: Esegui i test, verifica, commit**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/MeetingRow.test.tsx src/modules/match/upcoming/headtohead/__tests__/views.test.tsx
npm run module:verify -- match-upcoming-headtohead && npm run typecheck
```

```bash
git add src/modules/match/upcoming/headtohead
git commit -m "feat(headtohead): meetings list modelled on team/matches MatchItem

Logos, the 3px result border, a coloured score and a tappable row through to
the fixture. Teams sit in the order they actually played that night, so who
was at home reads at a glance. The bare percentage the user could not place is
now a sentence: it is squad continuity, the weight the engine gives that
meeting. Statistics rows label their numbers instead of stacking 9-4 5-3 · 6.

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

## Task 10: Chiusura — guardia sulla trasparenza, stato prima sfida, contratto e2e

**Files:**

- Modify: `src/modules/match/upcoming/headtohead/components/FirstMeetingState.tsx`
- Modify: `src/modules/match/upcoming/headtohead/__tests__/PreMatchHeadToHeadScreen.test.tsx`
- Create: `src/modules/match/upcoming/headtohead/__tests__/surfaces.test.tsx`
- Modify: `docs/codex/e2e-selector-contract.md`
- Modify: `i18n/it.json`, `i18n/en.json`
- Modify: `index.ts`

**Interfaces:**

- Consumes: tutto quanto costruito nei task 1-9

### La guardia sulla trasparenza

È il pin più importante del piano. D1 è la richiesta più esplicita dell'utente — _"tutte le card, tutte le chip, tutti i badge devono avere sfondo trasparente"_ — ed è quella che si perde al primo componente aggiunto in futuro. Un test per componente non basta: serve un test che copra tutti i contenitori in un colpo, così un componente nuovo che dimentica la regola non passa inosservato.

- [ ] **Step 1: Scrivi il test delle superfici**

```tsx
// File: src/modules/match/upcoming/headtohead/__tests__/surfaces.test.tsx
// Descrizione: Guardia sulla regola delle superfici trasparenti.
// Responsabilità: Nessun contenitore di card del testa a testa deve avere un riempimento.
// Utilizzo: Regressione su D1, la richiesta piu' esplicita dell'utente sul ridisegno.

import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { View } from 'react-native';
import type { ViewStyle } from 'react-native';

import type { H2HMeeting, HeadToHeadModel } from '../types/domain';
import { ClassicHeadToHeadView } from '../views/ClassicHeadToHeadView';
import { StatisticsHeadToHeadView } from '../views/StatisticsHeadToHeadView';

const SvgMock = (props: React.ComponentProps<typeof View>) => <View {...props} />;
jest.mock('react-native-svg', () => ({ __esModule: true, default: SvgMock, Circle: SvgMock }));

const HOME = 10;
const AWAY = 20;

const meeting = (fixtureId: number): H2HMeeting => ({
  fixtureId,
  date: `2025-0${fixtureId}-04T12:00:00Z`,
  leagueId: 564,
  leagueName: 'La Liga',
  seasonName: '2025/2026',
  homeTeamId: HOME,
  awayTeamId: AWAY,
  scoreHome: 2,
  scoreAway: 1,
  htHome: 1,
  htAway: 0,
  stats: null,
  goals: [{ minute: 30, teamId: HOME, penalty: false }],
  continuity: 0.8,
});

const model: HeadToHeadModel = {
  orientation: { homeTeamId: HOME, awayTeamId: AWAY },
  meetings: [meeting(1), meeting(2), meeting(3), meeting(4)],
  homeBaseline: [],
  awayBaseline: [],
};

const props = {
  model,
  homeTeam: { name: 'Real', logo: 'https://cdn/real.png' },
  awayTeam: { name: 'Villarreal', logo: null },
};

import { styleOf } from './styleTestUtils';

const fillOf = (testID: string): unknown => styleOf(testID).backgroundColor;

const isTransparent = (fill: unknown): boolean => fill === undefined || fill === 'rgba(0,0,0,0)';

/** Ogni contenitore di card o tabella del testa a testa. */
const CONTAINERS = [
  'headtohead.header',
  'headtohead.averages.table',
  'headtohead.constants.rows',
  'headtohead.timing',
  'headtohead.scorelines',
  'headtohead.meeting.1',
];

describe('superfici del testa a testa', () => {
  it.each(CONTAINERS)('%s non ha riempimento', (testID) => {
    render(<ClassicHeadToHeadView {...props} />);
    expect(isTransparent(fillOf(testID))).toBe(true);
  });

  it('la card di apertura delle costanti non ha riempimento', () => {
    render(<ClassicHeadToHeadView {...props} />);
    const hero = screen.queryAllByTestId(/^headtohead\.constant\.[a-z_0-9]+$/);
    // Senza questa asserzione il ciclo sotto non girerebbe mai e il test passerebbe
    // senza verificare niente. La fixture DEVE ammettere almeno una costante.
    expect(hero.length).toBeGreaterThan(0);
    for (const node of hero) {
      expect(isTransparent(Object.assign({}, ...flat(node.props.style)).backgroundColor)).toBe(
        true,
      );
    }
  });

  it('vale anche nella famiglia statistiche', () => {
    render(<StatisticsHeadToHeadView {...props} />);
    for (const testID of [
      'headtohead.header',
      'headtohead.averages.table',
      'headtohead.meeting.1',
    ]) {
      expect(isTransparent(fillOf(testID))).toBe(true);
    }
  });
});
```

Se un testID della lista non esiste nel render (per esempio `headtohead.constants.rows` quando il campione ammette una sola costante), il test fallisce con "unable to find". In quel caso **non si indebolisce l'asserzione**: si aggiusta la fixture perché produca abbastanza costanti, oppure si sposta quel testID in un `it` separato che lo cerca con `queryByTestId` e salta se assente. La lista deve restare esaustiva.

- [ ] **Step 2: Esegui la guardia**

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/surfaces.test.tsx
```

Atteso: PASS. Se qualcosa è rosso, il task che ha creato quel contenitore ha lasciato un riempimento e va corretto lì, non qui.

- [ ] **Step 3: Verifica che la guardia sia portante**

Reintroduci a mano `backgroundColor: theme.colors.surfaceElevated` nello stile `root` di `H2HHeaderCard`, esegui il test, verifica che **falla**, poi annulla la modifica.

```bash
npx jest --config jest.config.cjs --runInBand src/modules/match/upcoming/headtohead/__tests__/surfaces.test.tsx
git checkout -- src/modules/match/upcoming/headtohead/components/H2HHeaderCard.tsx
```

Un test che passa comunque non è una guardia: questo step è quello che lo dimostra.

- [ ] **Step 4: Sistema lo stato prima sfida**

`FirstMeetingState` ha lo stesso difetto delle card 2 e 3: due righe che accostano il nome di una squadra e un numero senza dire cosa sia. I loghi sono già entrati nel Task 2. Aggiungi una riga di intestazione colonna sopra le due righe:

```tsx
<View style={styles.headRow}>
  <View style={styles.headSpacer} />
  <Text style={styles.headCell}>
    {mh('empty.firstMeeting.column', 'gol fatti in media nelle ultime partite')}
  </Text>
</View>
```

con `headCell` in `textMuted` a `Math.max(9, theme.fontSizes.xs - 2)`, allineato a destra. Aggiungi la chiave in `it.json` e `en.json` sotto `empty.firstMeeting`.

Nient'altro: non è la card che l'utente ha chiesto di rifare, e allargare qui il perimetro significherebbe ridisegnare uno stato che nessuno ha visto.

Aggiungi un caso a `PreMatchHeadToHeadScreen.test.tsx`:

```tsx
it('nello stato prima sfida dice cosa sono i numeri', () => {
  // ...render con model.meetings vuoto, come fa il caso esistente...
  expect(screen.getByText('gol fatti in media nelle ultime partite')).toBeTruthy();
});
```

- [ ] **Step 5: Registra il testID della tab nel contratto e2e**

`docs/codex/e2e-selector-contract.md` non elenca `tab.match.headToHead`. È un carry-forward aperto dal lavoro precedente e questo è il momento di chiuderlo: aggiungi la voce nella sezione delle tab partita, con lo stesso formato delle righe vicine.

- [ ] **Step 6: Ripulisci il barrel**

Verifica che `index.ts` esporti tutti i componenti nuovi (`TeamLogo`, `SurplusBar`, `DeltaBar`, `ConstantIcon`, `MetricIcon`, `ConstantHeroCard`, `ConstantDeltaRow`, `MinuteRing`, `RepeatedScorelinesCard`), il tipo `H2HTeamIdentity`, e che non esporti più `ConstantCard`. Verifica anche che le utils nuove siano esportate se il barrel esporta già le altre utils.

- [ ] **Step 7: Cerca le chiavi i18n orfane**

Tre chiavi sono state rimosse durante il lavoro: `constants.baseline`, `scorelines.repeated`, `meetings.relevance`. Verifica che non siano rimaste in nessuno dei due bundle e che nessun sorgente le citi:

```bash
npx grep -rn "constants.baseline\|scorelines.repeated\|meetings.relevance" src/modules/match/upcoming/headtohead || echo "nessuna chiave orfana"
```

Se il comando `grep` non è disponibile in questo ambiente, usa la ricerca dell'editor: il punto è che zero occorrenze restino.

Verifica anche il contrario — che ogni chiave usata nei sorgenti esista in **entrambi** i bundle. Le chiavi nuove introdotte dai task 4-9 sono: `header.dot.win`, `header.dot.draw`, `header.dot.loss`, `header.wins`, `header.draws`, `header.continuityChip`, `constants.explainer`, `constants.heroSentence`, `constants.inThisFixture`, `constants.pointsOverNorm`, `constants.pointsUnderNorm`, `constants.normally`, `constants.baselineUnavailable`, `constants.sampleTooSmallFiltered`, `averages.colValue`, `averages.colBaseline`, `averages.colDelta`, `timing.openerBar`, `timing.halvesBar`, `timing.firstHalf`, `timing.secondHalf`, `timing.goallessChip`, `scorelines.times`, `meetings.continuity`, `meetings.corners`, `meetings.shotsOnTarget`, `meetings.cards`, `empty.firstMeeting.column`. Più il valore sostituito di `header.venueThis`.

- [ ] **Step 8: Verifica repo-wide**

```bash
npm run verify
```

Atteso: lint, typecheck e l'intera suite verdi. Questo è il comando che conta: `module:typecheck` esclude `__tests__/**` e per tredici task di fila ha lasciato passare type error nei file di test. Nessun task è finito prima che questo comando sia verde.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "test(headtohead): pin the transparent-surface rule, close the loose ends

The surfaces guard walks every card container in both market families and
fails on any fill — verified load-bearing by reintroducing surfaceElevated on
the header and watching it go red. Also labels the number in the first-meeting
state, which had the same unlabelled-value defect as the cards the user
complained about, and registers tab.match.headToHead in the e2e selector
contract.

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

## Debito registrato

Da segnalare all'utente alla fine, non da risolvere qui:

- `withAlpha` esiste ora in sette copie: cinque in `src/app-lib/**`, una in `team/matches`, una qui. La versione condivisa in `src/shared/` è la cosa giusta ma è un refactor a sé stante che tocca moduli fuori dal perimetro.
- `MinuteRing` duplica il concetto di `ExpectedRing` di `compare`. La scelta è motivata (15 usi su una tab in produzione, API molto più larga) ma resta duplicazione.
- Il locale `it-IT` è hardcoded in `utils/format.ts`, come già in `MatchItem`: il bundle `en.json` traduce le etichette ma non il formato delle date.
- Restano aperti dalla review precedente e **non** toccati da questo piano: telemetria (`useMatchPerfOpen`), rendering progressivo al posto dello spinner a schermo pieno, `showClassicFallbackNotice` nella vista statistica, e il test che pinni l'assenza voluta del gate di prima giornata.

---

## Self-Review

**Copertura della spec.** Ogni sezione del contratto ha un task:

| Sezione della spec                                                       | Task                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| §3 regole globali (superfici, tinte, palette, lint, token, a11y, numeri) | Global Constraints + guardia nel Task 10                                                                                                                                                                                                                                 |
| §3 loghi                                                                 | Task 2                                                                                                                                                                                                                                                                   |
| §4 card 1 intestazione                                                   | Task 4                                                                                                                                                                                                                                                                   |
| §5 card 2 costanti (explainer, hero, richiami, caso filtrato)            | Task 5                                                                                                                                                                                                                                                                   |
| §6 card 3 medie                                                          | Task 6                                                                                                                                                                                                                                                                   |
| §7 card 4 timing (anello, barre, conteggi nelle barre)                   | Task 7                                                                                                                                                                                                                                                                   |
| §8 card 5 risultati ripetuti + `RepeatedScoreline.dates`                 | Task 8                                                                                                                                                                                                                                                                   |
| §9 card 6 lista sfide                                                    | Task 9                                                                                                                                                                                                                                                                   |
| §9-bis stato prima sfida                                                 | Task 2 (loghi) + Task 10 (etichetta colonna)                                                                                                                                                                                                                             |
| §10 le tre modifiche non visive                                          | Task 2 (loghi), Task 8 (date), Task 1 (`formatAverage`)                                                                                                                                                                                                                  |
| §12 casi limite                                                          | Distribuiti: logo nullo/vuoto Task 2; segmento a zero Task 4; baseline nulla Task 5; delta nullo Task 5-6; banda a zero Task 7; minuto nullo Task 7; `covered === 0` Task 7; una sola pillola Task 8; lega e stagione nulle Task 9; filtro che azzera il campione Task 5 |
| §13 verifica                                                             | Ogni task chiude con `module:verify` + `typecheck`; Task 10 con `npm run verify`                                                                                                                                                                                         |

**Segnaposto.** Nessun "TBD", nessun "gestisci gli edge case", nessun "simile al Task N". Un solo punto è descritto e non scritto per intero: il blocco delle tre celle statistiche nel Task 9 è mostrato subito sotto la struttura del componente, quindi il codice c'è.

**Coerenza dei tipi.** `H2HTeamIdentity` è definito nel Task 2 e usato con lo stesso nome nei task 4, 7, 9, 10. `AverageRow` è ridefinito per intero nel Task 6, dove cambia. `formatDelta(delta, { unit, decimals })` ha la stessa firma nei task 1, 5, 6. `SurplusBar` espone `${testID}.fill` e `${testID}.tick` nel Task 3 e il Task 5 cerca esattamente `headtohead.constant.hero.bar.tick`. `DeltaBar` espone `${testID}.fill` e `${testID}.half.left|right` nel Task 3, e i task 5 e 6 cercano esattamente quelli. Le tre chiavi `header.dot.*` sono create nel Task 4 e riusate nel Task 9 senza ridefinirle.

**Un rischio noto, dichiarato.** Il Task 4 cancella l'asserzione `screen.getByText('5-1-0')` da `H2HHeaderCard.test.tsx`. È l'unica asserzione esistente che questo piano rimuove, e va rimossa perché quella stringa non esiste più per progetto. Ogni altra asserizione esistente deve sopravvivere: se un task ne rompe una, la domanda giusta è se il ridisegno l'ha resa obsoleta o se ha rotto qualcosa.
