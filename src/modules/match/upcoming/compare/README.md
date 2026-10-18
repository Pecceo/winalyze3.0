# Match · Upcoming · Compare (Confronto pre-partita) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/match/upcoming/compare`  
**Scopo:** mostrare un confronto **pre-match** tra due squadre (Casa/Ospiti) con:

- filtro intervallo (`tutte` / `ultime5` / `ultime10`)
- card statistiche “For/Against” con **color logic** (meglio/peggio) e barre relative
- calcolo di **valori attesi** (expected) per Home/Match/Away
- card possesso (se disponibile) e tabella riassuntiva finale
- stati UI (loading/error/empty) e gestione feature flag

Cosa offre, in breve:

- Una screen pronta: `PreMatchCompareScreen` (export pubblico del modulo).
- Hook orchestratore `usePreMatchCompare(...)` per derivare i modelli UI (stat cards, summary rows, card possesso) e wiring analytics.
- Service `getCompareStats(...)` che interroga Supabase (in parallelo), gestisce timeout, fallback “no rows” e valida con **Zod**.
- Wrapper TanStack Query `useCompareStatsQuery(...)` con chiavi centralizzate (`compareStatsKey`).

**Quando usarlo**

- Quando vuoi una vista “numerica” e immediata del matchup (tiri, falli, contrasti, corner, cartellini, ecc.).
- Quando hai tabelle/viste diverse per “tutte/ultime5/ultime10” (gestite da `utils/tableMap.ts`).
- Quando vuoi caching coerente e refetch controllato su mobile.

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- Screen “thin” che compone componenti presentazionali e delega la logica a hook/service.
- Gestione feature flag: `isMatchPreMatchCompareEnabled()`.
- Fetch statistiche team (home/away) da Supabase:
  - 2 query in parallelo
  - timeout (10s)
  - `.maybeSingle()` con gestione `no-rows` (nessuna riga)
- Validazione e sanitizzazione dei dati:
  - `TeamStatsSchema` (Zod)
  - `sanitizeTeamStats` preserva `NULL`; row assenti restano `null`
- Derivazione di:
  - lista `StatCard[]` (tiri, tiri in porta, falli, contrasti, offside, corner, gialli, rossi, parate)
  - `PossessionCard`
  - `summaryRows` con expected values per Home/Match/Away

Non include (dal codice fornito):

- Navigazione/router (la screen viene montata dal tab/route match upcoming).
- Persistenza dei filtri oltre la sessione.
- Mutazioni dei dati (solo read).

### Entry point (API pubblica)

Il barrel `./index.ts` esporta:

- `PreMatchCompareScreen`
- `usePreMatchCompare`
- `useCompareStatsQuery`
- `compareStatsKey`
- `PreMatchCompareScreenProps`

Import esempio:

```ts
import { PreMatchCompareScreen } from '@/src/modules/match/upcoming/compare';
```

Riferimento: `./index.ts`

---

## 3) Come si usa

### Screen

`PreMatchCompareScreen` (`./screens/PreMatchCompareScreen.tsx`) richiede:

- `homeTeamId: string`
- `awayTeamId: string`
- `leagueId: string`
- `homeTeam: { name: string; logo: string }`
- `awayTeam: { name: string; logo: string }`

Comportamento:

- Se feature disabilitata:
  - mostra testo “disabled”
  - logga + traccia `Match.PreMatch.Compare.Disabled`
- Stati:
  - `loading` → `ActivityIndicator`
  - `errorMessage` → testo errore
  - `isEmpty` → UI con `FiltersChips` + card vuota + bottone “Riprova” (chiama `statsQuery.refetch()`)
- Happy path:
  - lista virtualizzata (`VirtualList`) di `StatCard`
  - header: `FiltersChips`
  - footer: `PossessionCard` (se presente) + `SummaryTable`

Esempio (pseudo-codice coerente):

```tsx
import { PreMatchCompareScreen } from '@/src/modules/match/upcoming/compare';

export function CompareTab({ match, league }) {
  return (
    <PreMatchCompareScreen
      homeTeamId={String(match.home_team_id)}
      awayTeamId={String(match.away_team_id)}
      leagueId={String(league.id)}
      homeTeam={{ name: match.home_team_name, logo: match.home_team_logo }}
      awayTeam={{ name: match.away_team_name, logo: match.away_team_logo }}
    />
  );
}
```

Riferimento: `./screens/PreMatchCompareScreen.tsx`

---

## 4) Data flow (Supabase → hook → UI)

### 4.1 Filtri

- `useCompareFilters(...)` gestisce uno stato locale `filterMode` con:
  - default coerente con `options`
  - validazione che il valore scelto sia tra quelli permessi
  - ritorna `filters` e setter (`setFilterMode`, `setFilter`)

`PreMatchCompareScreen` definisce le opzioni:

- `FILTER_MODE_OPTIONS: ['tutte', 'ultime5', 'ultime10']`

Riferimenti:

- `./hooks/useCompareFilters.ts`
- `./screens/PreMatchCompareScreen.tsx`

### 4.2 Query TanStack

`useCompareStatsQuery(params)`:

- genera `key = compareStatsKey({ leagueId, homeTeamId, awayTeamId, filterMode })`
- `queryFn: ({ signal }) => getCompareStats({ ...params, signal })`
- `placeholderData: previousData` per evitare flash
- `staleTime: 60s`, `gcTime: 5m`, `retry: 1`
- `enabled` solo se i tre id principali sono truthy

Riferimenti:

- `./services/queries.ts`
- `./services/queryKeys.ts`

### 4.3 Service Supabase + validazione

`getCompareStats({ homeTeamId, awayTeamId, leagueId, filterMode, signal? })`:

- sceglie le tabelle in base al filtro: `getTableNames(filterMode)`
- esegue 2 query Supabase in parallelo (home/away) con colonne `STAT_COLUMNS`
- usa abort:
  - timeout interno a 10s
  - propagazione di un eventuale `signal` esterno tramite `bindExternalAbort`
- normalizza ciascuna risposta:
  - `no-rows` → `null`
  - errore generico → throw
  - `data` nullo → `null`
  - `TeamStatsSchema.safeParse(data)` fallisce → `sanitizeTeamStats(data)` fallback

E traccia:

- success: `Match.PreMatch.Compare.Fetch.Success`
- error: `Match.PreMatch.Compare.Fetch.Error`
- timeout: `Match.PreMatch.Compare.Timeout` (logger warn) + throw i18n timeout

Riferimenti:

- `./services/getCompareStats.ts`
- `./schemas/teamStats.ts`
- `./utils/tableMap.ts`
- `./types/teamStats.ts`

### 4.4 Derivazione modelli UI

`usePreMatchCompare(...)`:

- traccia apertura una sola volta (`openedRef`): `Match.PreMatch.Compare.Opened`
- sanitizza `homeStats`/`awayStats`
- calcola `hasAnyValue` scorrendo `TEAM_STATS_NUMERIC_FIELDS`
- costruisce `statCards` (9 card) con:
  - valori For / Against
  - etichette i18n (for/against/committed/received/etc)
  - color logic: `higher`/`lower`
  - `hasExpectedValues: true`
- costruisce `possessionCard` (avg_possession)
- costruisce `summaryRows` con `expected(...)`:
  - `homeExpected = expected(homeFor, awayAgainst)`
  - `awayExpected = expected(awayFor, homeAgainst)`
  - `matchExpected = homeExpected + awayExpected`
- gestisce `onChangeFilter(mode)` con tracking: `Match.PreMatch.Compare.Filter.Changed`

Riferimento: `./hooks/usePreMatchCompare.ts`

---

## 5) Componenti principali

### `FiltersChips`

- 3 chip: `tutte`, `ultime5`, `ultime10`
- highlight chip attiva

Riferimento: `./components/FiltersChips.tsx`

### `StatCard`

- Titolo + 2 sezioni con barre:
  - For (home vs away)
  - Against (home vs away)
- `StatBar` calcola percentuali relative per larghezza barra.
- Applica logica di colore tramite `isLeftBetter(..., colorLogic)`.
- Se `card.hasExpectedValues`: blocco “Valori attesi” con Home/Match/Away.

Riferimenti:

- `./components/StatCard.tsx`
- `./utils/colorLogic.ts`
- `./utils/expected.ts`

### `SummaryTable`

- Tabella finale dei valori attesi per ogni card.
- Header con loghi team (uso `expo-image`).

Riferimento: `./components/SummaryTable.tsx`

### `PossessionCard`

- Card dedicata al possesso medio (dettagli implementativi nel file componente).

Riferimento: `./components/PossessionCard.tsx`

---

## 6) Tipi, schemi e contratti

### Tipi principali

- `FilterMode` (in `types/filters.ts`): usato per scegliere tabelle e UI.
- `TeamStats` derivato da Zod (`TeamStatsSchema`).
- `TEAM_STATS_NUMERIC_FIELDS`: lista campi numerici usata per `hasAnyValue` e sanitizzazione.

Riferimenti:

- `./types/teamStats.ts`
- `./schemas/teamStats.ts`
- `./types/filters.ts`

### Zod

`TeamStatsSchema`:

- accetta input numerici/string/null/undefined per ogni campo
- trasforma in number finito o `null`, preservando l'assenza del dato
- `.strict()`

Riferimento: `./schemas/teamStats.ts`

---

## 7) Note operative (edge case, logging, performance)

### Edge case gestiti

- Feature flag disabilitata → “Disabled” + analytics/log.
- Nessuna riga in tabella (`no-rows`) → `null`, mai statistiche sintetiche.
- Dati non validi → `sanitizeTeamStats` fallback.
- Timeout fetch → errore i18n timeout.
- Row assenti, sample zero o metriche non disponibili → UI di dato insufficiente; zeri osservati restano valori validi.

### Logging/analytics

- `Match.PreMatch.Compare.Opened`
- `Match.PreMatch.Compare.Disabled`
- `Match.PreMatch.Compare.Filter.Changed`
- `Match.PreMatch.Compare.Fetch.Success`
- `Match.PreMatch.Compare.Fetch.Error`
- `Match.PreMatch.Compare.Timeout`

Riferimenti:

- `./screens/PreMatchCompareScreen.tsx`
- `./hooks/usePreMatchCompare.ts`
- `./services/getCompareStats.ts`

### Performance

- Lista virtualizzata con `VirtualList` e `estimatedItemSize`.
- Query con `placeholderData` per evitare flash tra cambi filtro.

Riferimento: `./screens/PreMatchCompareScreen.tsx`

---

## 8) Test

Test presenti in `./__tests__`:

- `expected.test.ts`
- `FiltersChips.test.tsx`
- `getCompareStats.test.ts`
- `PossessionCard.test.tsx`
- `StatCard.test.tsx`
- `SummaryTable.test.tsx`
- `usePreMatchCompare.test.tsx`

Nota repo: come negli altri moduli, anche con suite PASS il comando Jest può uscire con **exit code 1** per coverage globale/threshold (da verificare con run reale sul modulo).
