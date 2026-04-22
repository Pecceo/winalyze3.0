# Match · Upcoming · Analysis (PreMatch Analysis) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/match/upcoming/analysis`  
**Scopo:** implementa la schermata di **Analisi Pre-Partita** per match “upcoming”: mostra due colonne di partite recenti (home/away team) e calcola indicatori per modalità **U/O Squadra**, **U/O Partita** o **1X2** su diverse statistiche (tiri, falli, possesso, ecc.).

Cosa offre, in breve:

- Una screen pronta: `PreMatchAnalysisScreen`.
- Un hook orchestratore `usePreMatchAnalysis({ homeTeam, awayTeam, leagueId })` che gestisce:
  - filtri (modalità, location, stat, linea, effettuati/subiti),
  - fetch dati via TanStack Query,
  - calcoli e riepiloghi percentuali,
  - paginazione semplice.
- Servizio `getAnalysisMatches` che fa fetch da Supabase su `fixtures` con join `teams` e `match_statistics`, valida con Zod e gestisce timeout/retry.
- UI modulare: chips `AnalysisModeChips`, `StatTypeChips`, toggle `LocationToggle`, `LineInput`, `MatchCard`, `ColumnSummary` + stati `LoadingState`, `ErrorView`, `EmptyState`.

**Quando usarlo**

- Quando vuoi un “pattern” rapido per comparare due squadre prima del match, usando partite concluse (`status = 'FT'`).
- Quando hai disponibili `fixtures` con join a `match_statistics` e `teams`.
- Quando vuoi mantenere parità di calcolo con la logica legacy (esplicitato in `utils/compute.ts`).

Riferimento: `./index.ts`

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- Rendering UI della schermata pre-match (selettori + colonne cards + riepilogo + paginazione).
- Selezione di:
  - modalità analisi (`AnalysisMode`): `'U/O Squadra' | 'U/O Partita' | '1X2'`
  - filtro location (`LocationFilter`): `'Tutte' | 'Casa/Trasferta'`
  - tipo di statistica (`StatType`) con mapping verso chiavi DB (`STAT_MAPPING`).
  - filtro “Effettuati/Subiti” per la modalità **U/O Squadra**.
  - “linea” numerica (con normalizzazione automatica `.5`).
- Calcolo dei valori per match e del bordo card (verde/rosso/giallo) in base alla modalità.
- Fetch dati caching breve via TanStack Query.

Non include (dal codice fornito):

- Navigazione verso match o altre screen (le card sono `accessibilityRole="button"`, ma non navigano).
- Persistenza filtri (stato solo in memoria).

### Entry point (API pubblica)

`./index.ts` esporta:

- `PreMatchAnalysisScreen` da `./screen/PreMatchAnalysisScreen`
- `usePreMatchAnalysis` da `./hooks/usePreMatchAnalysis`

Riferimento: `./index.ts`

---

## 3) Come si usa

### Screen

Screen principale: `PreMatchAnalysisScreen` (`./screen/PreMatchAnalysisScreen.tsx`).

Props (dal codice):

- `homeTeam: Team`
- `awayTeam: Team`
- `leagueId: string`

Dove `Team` viene da `./types` (schema Zod `TeamSchema`).

La screen:

- invoca `usePreMatchAnalysis(props)`;
- gestisce stati globali:
  - `LoadingState` quando `loading` è true;
  - `ErrorView` quando `errorMessage` è presente;
- costruisce il testo riepilogo (linea superata / vittorie) in base a `analysisMode` e a `homeSummary` / `awaySummary`.
- in stato vuoto mostra `EmptyState` con pulsante “reset filtri” che imposta:
  - location = `'Tutte'`
  - stat = `'Tiri Totali'`
  - mode = `'U/O Squadra'`
  - line = `''`

Riferimento: `./screen/PreMatchAnalysisScreen.tsx`

### Hook

Hook orchestratore:

```ts
import { usePreMatchAnalysis } from '@/src/modules/match/upcoming/analysis';

const s = usePreMatchAnalysis({ homeTeam, awayTeam, leagueId });
// s.loading, s.errorMessage, s.analysisMode, s.filteredHomeMatches, ...
```

Riferimento: `./hooks/usePreMatchAnalysis.ts`

---

## 4) Architettura interna

### `screen/`

- `./screen/PreMatchAnalysisScreen.tsx`
  - Thin screen: compone componenti e delega logica all’hook.
  - Selettori:
    - `AnalysisModeChips` (modalità)
    - `LocationToggle` (filtro partite)
    - `StatTypeChips` (statistiche)
    - `LineInput` (linea) quando mode ∈ {`U/O Squadra`, `U/O Partita`}
  - Colonne:
    - sinistra: `filteredHomeMatches.map(MatchCard)`
    - destra: `filteredAwayMatches.map(MatchCard)`
  - Toggle “Effettuati/Subiti” solo per **U/O Squadra** (pulsante testID `toggle-effettuati-subiti`).
  - Paginazione: `loadPrevPage` / `loadNextPage` e `page`.

Riferimento: `./screen/PreMatchAnalysisScreen.tsx`

### `hooks/`

- `./hooks/usePreMatchAnalysis.ts`
  - Stato filtri (con debounce 200ms per stat/location/linea):
    - `analysisMode` (default `'U/O Squadra'`)
    - `locationFilter` (default `'Casa/Trasferta'`)
    - `selectedStat` (default `'Tiri Totali'`)
    - `isAwayStats` (default `false`)
    - `lineaValue` (default `''`)
  - Analytics:
    - `Match.PreMatch.Analysis.Opened`
    - `.Mode.Changed`, `.Location.Changed`, `.Stat.Changed`, `.ToggleAwayStats`, `.Line.Changed`
  - Fetch:
    - `useAnalysisMatchesQuery({ homeTeamId, awayTeamId, leagueId, page })`
    - `loading = isLoading || isFetching`
    - `errorMessage = error?.message ?? null`
  - Filtri location:
    - in `'Casa/Trasferta'` filtra in base a `home_team_id` / `away_team_id`.
  - Calcoli:
    - `homeSummary` e `awaySummary` derivati con:
      - `calculateWinStats` (mode `'1X2'`)
      - `calculateLineStats` (mode U/O)
    - helper per UI:
      - `getStatForMatch` → `getStatValue(...)`
      - `getNumericForMatch` → `getNumericStatValue(...)`
      - `getCardColor` → `getCardBorderColor(...)`
  - Paginazione:
    - `page` interno e funzioni `loadNextPage` / `loadPrevPage`.

Riferimento: `./hooks/usePreMatchAnalysis.ts`

### `components/`

- `./components/AnalysisModeChips.tsx`
  - Chip selezione modalità: `['U/O Squadra','U/O Partita','1X2']`.

- `./components/StatTypeChips.tsx`
  - Chip selezione statistica con traduzioni via `t('match.prematch.analysis.stats.*')`.

- `./components/MatchCard.tsx`
  - Card partita:
    - data (locale `it-IT`),
    - icona home/away,
    - opponent name,
    - valore stat (o `N/A`).
  - Bordi:
    - verde `#10b981`, rosso `#ef4444`, giallo `#fbbf24`, o trasparente.

Stati:

- `./components/LoadingState.tsx`
- `./components/ErrorView.tsx`
- `./components/EmptyState.tsx`

Altri componenti presenti in struttura (usati dalla screen):

- `ColumnSummary`, `LineInput`, `LocationToggle`

Riferimenti:

- `./components/AnalysisModeChips.tsx`
- `./components/StatTypeChips.tsx`
- `./components/MatchCard.tsx`
- `./components/LoadingState.tsx`
- `./components/ErrorView.tsx`
- `./components/EmptyState.tsx`

### `services/`

- `./services/queries.ts`
  - `useAnalysisMatchesQuery(params)`
  - queryKey: `analysisFixturesKey(leagueId, homeTeamId, awayTeamId, page)`
  - caching breve:
    - `staleTime: 60_000` (1 minuto)
    - `gcTime: 5 * 60_000`
    - `retry: 1`
    - `placeholderData` per simulare `keepPreviousData`.

- `./services/getAnalysisMatches.ts`
  - Usa `getSupabaseClient()` da `@/core/supabase`.
  - Query su `fixtures` filtrando `status = 'FT'`, `league_id = leagueId` e coinvolgendo la squadra (home o away) via `.or(...)`.
  - Join:
    - `home_team:teams!home_team_id(name, logo)`
    - `away_team:teams!away_team_id(name, logo)`
    - `match_statistics(*)`
  - Limite: 50 righe per squadra.
  - Timeout: abort dopo 15s con `AbortController` + `abortSignal(...)`.
  - Retry singolo su errori “transitori” (euristiche su `code/message`).
  - Validazione:
    - `MatchDataSchema.parse(row)`
    - righe non valide scartate con `logger.warn` + evento `Match.PreMatch.Analysis.Validation.Discarded`.

- `./services/queryKeys.ts`
  - `analysisFixturesKey(leagueId, homeTeamId, awayTeamId, page)`

- `./services/schemas.ts`
  - `MatchDataSchema` (Zod) e type `MatchData`.
  - `match_statistics` può essere oggetto o array (`union` con schema condiviso `MatchStatisticsRowSchema`).

Riferimenti:

- `./services/queries.ts`
- `./services/getAnalysisMatches.ts`
- `./services/queryKeys.ts`
- `./services/schemas.ts`

### `utils/`

- `./utils/statMapping.ts`
  - `STAT_MAPPING: Record<StatType, { homeKey; awayKey }>`.

- `./utils/compute.ts`
  - funzioni di calcolo “legacy parity”:
    - `getStatValue(params)`
    - `getNumericStatValue(params)` (clamp 0–100 per Possesso Palla; parsing per U/O Partita)
    - `calculateLineStats(matches, ctx)`
    - `calculateWinStats(matches, teamId, statType)`
    - `getCardBorderColor(match, ctx)`

- `./utils/input.ts`
  - `normalizeLineInput(text)` (filtra char e aggiunge `.5` se intero)
  - `adjustLineValue(current, increment)`

---

## 5) Dati e “contract” (forme dati)

### Tipi principali

- `Team` (`./types/index.ts`)
  - `{ id: string; name: string; logo: string }`

- `AnalysisMode`, `LocationFilter`, `StatType` (`./types/index.ts`)

- `MatchData`
  - **service-level**: `./services/schemas.ts` ammette campi più “larghi” e join opzionali/nullable.
  - **UI-level**: `./types/index.ts` definisce un `MatchDataSchema` più strict (id/date/team ids number), ma nel modulo i calcoli principali importano `MatchData` da `services/schemas` (vedi `utils/compute.ts`).

### Edge cases gestiti

- `match.match_statistics` mancante → `getStatValue` ritorna `null`.
- Mode `1X2`: output stringa `"home - away"`.
- Mode `U/O Partita`: output stringa `"total (home + away)"` e parsing numerico dalla stringa.
- Possesso palla: clamp 0–100 in `getNumericStatValue`.
- “linea” input: normalizzazione automatica`.5` (es. `"12"` → `"12.5"`).

---

## 6) Testing

Test presenti in `./__tests__/`:

- Snapshot:
  - `components.AnalysisModeChips.snapshot.test.tsx`
  - `components.MatchCard.snapshot.test.tsx`

- Hook:
  - `hooks.usePreMatchAnalysis.test.tsx`
    - default state, cambio mode, normalizzazione linea, possesso clamp 0–100, filtro location.

- Services:
  - `services.getAnalysisMatches.test.ts`
    - client Supabase mancante → throw generic
    - scarto righe invalide → warn
    - timeout AbortError → messaggio timeout

- Utils:
  - `utils.compute.test.ts` e `utils.compute.more.test.ts`
    - parsing e calcoli (line stats, numeric parsing, ecc.)
  - `utils.input.test.ts`
    - normalizzazione e adjust della linea

Riferimenti:

- `./__tests__/hooks.usePreMatchAnalysis.test.tsx`
- `./__tests__/services.getAnalysisMatches.test.ts`
- `./__tests__/utils.compute.test.ts`
- `./__tests__/utils.compute.more.test.ts`
- `./__tests__/utils.input.test.ts`

---

## 7) File map (dove trovare cosa)

- Export pubblici: `./index.ts`
- Screen: `./screen/PreMatchAnalysisScreen.tsx`
- Hook orchestratore: `./hooks/usePreMatchAnalysis.ts`
- Componenti UI:
  - `./components/AnalysisModeChips.tsx`
  - `./components/LocationToggle.tsx`
  - `./components/StatTypeChips.tsx`
  - `./components/LineInput.tsx`
  - `./components/ColumnSummary.tsx`
  - `./components/MatchCard.tsx`
  - `./components/LoadingState.tsx`
  - `./components/ErrorView.tsx`
  - `./components/EmptyState.tsx`
- Services:
  - `./services/queries.ts`
  - `./services/getAnalysisMatches.ts`
  - `./services/queryKeys.ts`
  - `./services/schemas.ts`
- Utils:
  - `./utils/compute.ts`
  - `./utils/input.ts`
  - `./utils/statMapping.ts`
- i18n:
  - `./i18n/it.json` + `./i18n/en.json`
  - Registrazione runtime: `./i18n/register.ts` (namespace `match.prematch.analysis`)

---

## 8) Note e convenzioni del repo

- Il modulo usa TanStack Query con caching breve (1 minuto) e `placeholderData` per mantenere i risultati durante la paginazione.
- `getAnalysisMatches` usa `AbortController` e `abortSignal(...)` sulle query Supabase per implementare un timeout effettivo.
- Come già visto in altri moduli del repo: anche con test mirati PASS, il comando può chiudere `exit 1` per via del **global coverage threshold** configurato in Jest (blocco strutturale).
