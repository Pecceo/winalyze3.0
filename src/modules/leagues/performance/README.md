# Leagues · Performance (Rendimenti) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/leagues/performance`  
**Scopo:** mostrare le **performance medie delle squadre** in una lega, con **ordinamento** per metrica, **toggle di visualizzazione** (generale/casa/trasferta), **stati UI** (loading/error/empty), **indicatore di refresh** e **selezione fino a 2 squadre** (per focalizzare/“confrontare” i dati).

Cosa offre, in breve:

- Una screen pronta: `PerformanceScreen` (export pubblico del modulo) con gestione stati via `QueryState` e indicatore di refresh.
- Un context provider: `PerformanceProvider` + hook `usePerformance()` per evitare prop drilling.
- Un hook `useTeamPerformance(leagueId)` basato su **TanStack Query** che gestisce fetch, caching, sorting, view mode e selezione.
- Servizi `getTeamStatsByLeague` con fetch da **Supabase**, validazione runtime con **Zod**, logging e analytics.
- UI modulare: `PerformanceTable`, `ViewModeToggle`, `ComparisonBanner`, `LoadingState`, `ErrorView`, `EmptyState`.

**Quando usarlo**

- Quando vuoi mostrare (in tabella) metriche aggregate per team di una lega.
- Quando hai già tabelle Supabase separate per generale/casa/trasferta.
- Quando ti serve coerenza con caching TanStack Query tramite query keys centralizzate.

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- Rendering tabellare delle performance per team (prima colonna sticky + colonne scrollabili).
- Ordinamento per colonna con indicatori UI.
- Cambio vista dati: `generale` / `casa` / `trasferta`.
- Selezione squadre (toggle) con limite a 2 e persistenza su `AsyncStorage` per `leagueId` (ripristino automatico all'apertura modulo).
- Integrazioni trasversali: analytics (`track`), i18n locale (`lp`), logger (`logger`).
- Prefetch: query delle altre view mode e prefetch delle immagini logo (riduce pop-in, limitato a 50 loghi).

Non include (dal codice fornito):

- Navigazione verso altre schermate (non ci sono callback di navigate oppure router qui).
- Mutazioni (solo read).
- Un componente di confronto “side-by-side” dedicato: la selezione **filtra** la tabella quando sono selezionate 2 squadre.

### Entry point (API pubblica)

L’entry point del modulo è `./index.ts`, che esporta:

- `PerformanceScreen` da `./screens/PerformanceScreen`
- `useTeamPerformance` da `./hooks/useTeamPerformance`
- `PerformanceProvider`, `usePerformance` da `./context/PerformanceProvider`
- Componenti UI: `PerformanceTable`, `ViewModeToggle`, `ComparisonBanner`
- Tipi/schemas: `export * from './services/schemas'`

**Import:**

```ts
import { PerformanceScreen } from '@/src/modules/leagues/performance';
```

Riferimento: `./index.ts`

---

## 3) Come si usa

### Navigazione / Screen

La screen principale è `PerformanceScreen` (`./screens/PerformanceScreen.tsx`).

Props disponibili (dal codice):

- `leagueId: string` (**obbligatoria**) — usata per fetch e analytics.

Esempio realistico:

```tsx
import { PerformanceScreen } from '@/src/modules/leagues/performance';

export function LeagueTabPerformance({ leagueId }: { leagueId: string }) {
  return <PerformanceScreen leagueId={leagueId} />;
}
```

### Uso di hook/servizi (se ti serve integrarli altrove)

Hook (bypassando il provider):

```ts
import { useTeamPerformance } from '@/src/modules/leagues/performance';

const p = useTeamPerformance(leagueId);
// p.sortedTeamStats, p.setSort, p.viewMode, ...
```

Servizio (uso a basso livello):

```ts
import { getTeamStatsByLeague } from '@/src/modules/leagues/performance/services/queries';

const rows = await getTeamStatsByLeague(leagueId, 'generale');
```

Requisiti/dipendenze funzionali:

- `leagueId` deve essere truthy: l’hook abilita la query con `enabled: !!leagueId`.
- Deve esistere un Supabase client inizializzato (`getSupabaseClient()`), altrimenti viene lanciato un errore.

Riferimenti:

- `./hooks/useTeamPerformance.ts`
- `./services/queries.ts`

---

## 4) Architettura interna

### `screens/`

- `./screens/PerformanceScreen.tsx`
  - Wrapper `<PerformanceProvider leagueId={leagueId}>`.
  - Tracking: `Leagues.Performance.Opened` + `Leagues.Performance.EmptyState.Rendered`.
  - Stati: `LoadingState`, `ErrorView` (messaggi mappati da `errorType` per network/abort/validation), `EmptyState`.
  - UI: `ViewModeToggle`, indicatore refresh (`ActivityIndicator` quando `isFetching`), `ComparisonBanner`, `PerformanceTable`.

Riferimento: `./screens/PerformanceScreen.tsx`

### `context/`

- `./context/PerformanceProvider.tsx`
  - Espone `PerformanceProvider` e `usePerformance()`.
  - Il value del context è `ReturnType<typeof useTeamPerformance>`.

Riferimento: `./context/PerformanceProvider.tsx`

### `components/`

Componenti principali e responsabilità:

- `./components/PerformanceTable.tsx`
  - Tabella con prima colonna sticky + colonne scroll.
  - Header ordinabili (chiama `setSort`) con indicatori ArrowUp/ArrowDown.
  - Selezione row: `toggleTeam(team_id)` con `accessibilityState.selected` e hint.
  - Sync scroll verticale tra le liste (left/right) tramite hook interno stabilizzato.
  - Animazioni leggere via `FadeIn/FadeOut` (Reanimated) per righe e logo placeholder; niente `LayoutAnimation` globale.
  - Logo: `expo-image` + blurhash generico + fallback iniziale.

- `./components/ViewModeToggle.tsx`
  - Toggle tra `generale` / `casa` / `trasferta`.

- `./components/ComparisonBanner.tsx`
  - Mostra hint quando selezionata 1 squadra.
  - Mostra CTA di reset quando selezionate 2 squadre.

- `./components/LoadingState.tsx`
- `./components/ErrorView.tsx`
- `./components/EmptyState.tsx`

Riferimenti:

- `./components/PerformanceTable.tsx`
- `./components/ViewModeToggle.tsx`
- `./components/ComparisonBanner.tsx`
- `./components/LoadingState.tsx`
- `./components/ErrorView.tsx`
- `./components/EmptyState.tsx`

### `hooks/`

- `./hooks/useTeamPerformance.ts`
  - Incapsula TanStack Query (`useQuery`) + stato UI derivato.
  - Stato locale:
    - `viewMode` (default `'generale'`)
    - `sortColumn` (default `'avg_possession'`)
    - `sortDirection` (default `'desc'`)
    - `selectedTeams` (persistito su `AsyncStorage` con chiave versionata `perfSel:v1:<leagueId>`, dedup + max 2; pulizia se id non più presenti nei dati)
  - Sorting:
    - sort numerico su `sortColumn`
    - tie-break alfabetico su `team?.name`
  - Analytics:
    - `Leagues.Performance.Sort.Changed` (debounced 350ms)
    - `Leagues.Performance.ViewMode.Changed` (debounced 350ms)
    - eventi selezione + summary flush su unmount e cambio `leagueId`
  - Caching:
    - `staleTime`: 5 minuti
    - `gcTime`: 60 minuti
    - no refetch on focus
  - Prefetch:
    - prefetch delle altre view mode dopo ~800ms, solo se cache non è fresca (<60s) + tracking `Prefetch.Views`
    - prefetch fino a 20 `team.logo` via `RNImage.prefetch` con metriche `Prefetch.Logos`
  - Abort & error handling:
    - se la `signal` abortisce lancia `AbortError` (non torna `[]`), traccia `Fetch.Abort` ma non mostra errori/empty state
    - errori classificati in `network/abort/validation/unknown` per messaggi UI
  - Guardrail coerenza dati:
    - tracking `Leagues.Performance.Data.Inconsistent` quando la view corrente è vuota ma altre view hanno dati già in cache
    - `isEmpty` è false su abort per evitare flicker EmptyState

Riferimento: `./hooks/useTeamPerformance.ts`

### `services/`

- `./services/queryKeys.ts`
  - `performanceQueryKeys.stats.all = ['leagues','performance','stats']`
  - `performanceQueryKeys.stats.byLeague(leagueId, viewMode) = [..., leagueId, viewMode]`

- `./services/queries.ts`
  - Determina tabella in base a `viewMode`:
    - `team_general_stats` / `team_home_stats` / `team_away_stats`
  - Fetch Supabase:
    - `.select('*, team:teams(id, name, logo)')`
    - `.eq('league_id', leagueId)`
  - Validazione:
    - `RawTeamStatsSchema.safeParse(row)`; righe invalide → warn + skip
  - Mapping raw → domain:
    - `adaptTeamStats(...)` (normalizza numerici a `0`)
  - Abort:
    - se `signal.aborted` → tracking `Leagues.Performance.Fetch.Abort` e lancia `AbortError` (niente stato empty/error)
    - `leagueId` non numerico → tracking `Leagues.Performance.Fetch.Empty` con reason `invalid-league-id`
  - Tracking:
    - `Leagues.Performance.Fetch.Success` / `.Fetch.Empty` / `.Fetch.Error`

- `./services/schemas.ts`
  - Definisce `RawTeamStats`, `TeamStats`, `ViewMode`.
  - `RawTeamStatsSchema` (Zod) per coercion/nullable/default.
  - `adaptTeamStats(raw)`.

Riferimenti:

- `./services/queryKeys.ts`
- `./services/queries.ts`
- `./services/schemas.ts`

### `utils/`

- `./utils/columns.ts`
  - `getColumns()` definisce label/chiave/larghezza e formatter.

- `./utils/format.ts`
  - `formatNumber`, `formatPercent` e `formatValue` con `Intl.NumberFormat('it-IT')`.

Riferimenti:

- `./utils/columns.ts`
- `./utils/format.ts`

### `constants/`

- `./constants/layout.ts`
  - Layout scalabile per tabella (dimensioni colonne/righe/logo).

Riferimento: `./constants/layout.ts`

### `__tests__/`

Test presenti (dal filesystem):

- `./__tests__/useTeamPerformance.test.ts`
- `./__tests__/queries.test.ts`
- `./__tests__/PerformanceTable.test.tsx`
- `./__tests__/PerformanceScreen.test.tsx`
- `./__tests__/format.test.ts`

---

## 5) Flusso dati (data flow)

Diagramma testuale (basato sul codice):

```
UI (PerformanceScreen)
→ Context (PerformanceProvider / usePerformance)
→ Hook (useTeamPerformance)
→ TanStack Query (useQuery)
→ Service (getTeamStatsByLeague in services/queries.ts)
→ Supabase (from(tableFor(viewMode)).select(...).eq('league_id', leagueId))
→ Validazione (RawTeamStatsSchema.safeParse in services/schemas.ts)
→ Adapter (adaptTeamStats)
→ ritorno al Hook (sort + selection)
→ UI (PerformanceTable + banner/toggle)
```

### Caching & invalidation (TanStack Query)

- Chiave: `performanceQueryKeys.stats.byLeague(leagueId, viewMode)` (`./services/queryKeys.ts`)
- `staleTime`: 5 min
- `gcTime`: 60 min
- Non refetch su focus finestra (`refetchOnWindowFocus: false`)
- Refetch su reconnect (`refetchOnReconnect: true`)

Invalidation: non presente nel modulo (nessuna mutate). Se altrove modifichi le stats, invalidare usando `performanceQueryKeys.stats.byLeague(leagueId, viewMode)`.

### Gestione loading / error / empty

- Loading: `isLoading` → `LoadingState`
- Error: `error` (string user-facing) → `ErrorView` (opzionale `type`)
- Empty: `rows.length === 0` → `EmptyState` + tracking `Leagues.Performance.EmptyState.Rendered`

### Prefetch (se presente)

Sì, in `useTeamPerformance`:

- Prefetch delle altre view mode su `onSuccess`.
- Prefetch immagini logo (max 50) via `RNImage.prefetch`.

Riferimento: `./hooks/useTeamPerformance.ts`

---

## 6) Convenzioni & pattern del modulo

### Naming & struttura

- Query keys centralizzate: `performanceQueryKeys.*` in `./services/queryKeys.ts`.
- Schemi Zod in `./services/schemas.ts` (runtime validation + tipi TS).
- Service layer in `./services/queries.ts` (fetch + tabella in base a `viewMode`).
- Context (opt-in) per condividere lo stato tra componenti: `./context/PerformanceProvider.tsx`.

### Error handling

- `getTeamStatsByLeague`:
  - se manca supabase client → throw con `logger.error` e tracking (`Leagues.Performance.Fetch.Error` con reason `no-client`).
  - row invalid → `logger.warn` e skip.
  - catch → tracking `Leagues.Performance.Fetch.Error` e rethrow.

- Hook:
  - normalizza `query.error` in `error` (user-facing) e `errorType`.

Riferimenti:

- `./services/queries.ts`
- `./hooks/useTeamPerformance.ts`
- `./components/ErrorView.tsx`

### i18n

- Bundle locale registrato in `./i18n/register.ts` (namespace `leagues.performance`).
- Helper `lp(...)` per le stringhe del modulo; `t(...)` resta per chiavi comuni (`common.*`).
- Risorse in `./i18n/it.json` e `./i18n/en.json`.

Riferimenti:

- `./screens/PerformanceScreen.tsx`
- `./components/*`

### `i18n/`

- `./i18n/register.ts`
  - Registra bundle `it` e `en` nel namespace `leagues.performance`.
  - Espone helper `lp(...)` per le traduzioni.

- `./i18n/it.json`, `./i18n/en.json`
  - Dizionari di stringhe UI per il modulo.

Riferimenti:

- `./i18n/register.ts`
- `./i18n/it.json`
- `./i18n/en.json`

### Design system

- Il modulo usa il theme centralizzato (`useAppTheme`) per colori/spaziatura/typo.

### Analytics / logger

Eventi osservabili dal codice:

- `Leagues.Performance.Opened`
- `Leagues.Performance.EmptyState.Rendered`
- `Leagues.Performance.Query.Success`
- `Leagues.Performance.Query.Error`
- `Leagues.Performance.Fetch.Success`
- `Leagues.Performance.Fetch.Empty`
- `Leagues.Performance.Fetch.Error`
- `Leagues.Performance.Fetch.Abort`
- `Leagues.Performance.Prefetch.Views`
- `Leagues.Performance.Prefetch.Logos`
- `Leagues.Performance.Sort.Changed` (debounced)
- `Leagues.Performance.ViewMode.Changed` (debounced)
- `Leagues.Performance.Team.Selected`
- `Leagues.Performance.Team.Deselected`
- `Leagues.Performance.Selection.Reset`
- `Leagues.Performance.Selection.Summary`
- `Leagues.Performance.Selection.Cleaned`
- `Leagues.Performance.Data.Inconsistent`

Riferimenti:

- `./screens/PerformanceScreen.tsx`
- `./hooks/useTeamPerformance.ts`
- `./services/queries.ts`

---

## 7) Testing

### Come eseguire i test

Nel repo i test sono Jest (vedi `jest.config.cjs`). I file del modulo sono sotto `./__tests__/`.

> Nota: una run mirata al path può comunque fallire per coverage thresholds globali del repo; i test del modulo, però, risultano presenti e passano.

### Mappa test → feature

- `./__tests__/useTeamPerformance.test.ts`
  - sort di default + toggle sort.
  - selezione fino a 2 e reset su terza.
  - tie-break alfabetico sul nome squadra.
  - AbortError non mostra error/empty.

- `./__tests__/PerformanceTable.test.tsx`
  - render tabella, tap su header colonna.
  - selezione row aggiorna `accessibilityState.selected`.

- `./__tests__/queries.test.ts`
  - caso abort early: lancia `AbortError` e traccia Abort (non Success).

- `./__tests__/format.test.ts`
  - formattazione numeri/percentuali.

- `./__tests__/PerformanceScreen.test.tsx`
  - screen orchestration (stati e interazioni) — in base a ciò che il test verifica.

### Suggerimenti per nuovi test utili

- Servizi: test su `getTeamStatsByLeague` (success/empty/error con supabase error).
- Hook: verificare prefetch delle altre view mode (mock `queryClient.prefetchQuery`).
- UI: test più robusti su sync scroll e sort indicator (icona up/down).

---

## 8) Appendice

### File map (file → ruolo)

| File                                | Ruolo                                                                        |
| ----------------------------------- | ---------------------------------------------------------------------------- |
| `./index.ts`                        | API pubblica del modulo (barrel export)                                      |
| `./screens/PerformanceScreen.tsx`   | Screen principale: provider + stati UI + composizione UI                     |
| `./context/PerformanceProvider.tsx` | Context provider e hook `usePerformance`                                     |
| `./hooks/useTeamPerformance.ts`     | Hook: fetch (TanStack Query), caching, sort, view mode, selezione, analytics |
| `./services/queryKeys.ts`           | Factory query keys                                                           |
| `./services/queries.ts`             | Fetch Supabase + validazione Zod + mapping domain + logging/analytics        |
| `./services/schemas.ts`             | Schemi Zod e tipi TS (`TeamStats`, `ViewMode`) + adapter `adaptTeamStats`    |
| `./components/PerformanceTable.tsx` | Tabella (sticky + scroll), sort, selection                                   |
| `./components/ViewModeToggle.tsx`   | Toggle UI per view mode                                                      |
| `./components/ComparisonBanner.tsx` | Banner selezione confronto (hint/reset)                                      |
| `./components/LoadingState.tsx`     | Stato loading                                                                |
| `./components/ErrorView.tsx`        | Stato errore                                                                 |
| `./components/EmptyState.tsx`       | Stato vuoto                                                                  |
| `./utils/columns.ts`                | Definizione colonne tabella                                                  |
| `./utils/format.ts`                 | Formatter numeri/percentuali                                                 |
| `./constants/layout.ts`             | Layout scalabile tabella                                                     |
| `./i18n/register.ts`                | Registrazione bundle i18n (it/en) + helper `lp(...)`                         |
| `./i18n/it.json`                    | Traduzioni italiane per il modulo                                            |
| `./i18n/en.json`                    | Traduzioni inglesi per il modulo                                             |
| `./__tests__/*`                     | Test hook/services/UI                                                        |

### Assunzioni

- Le tabelle Supabase `team_general_stats`, `team_home_stats`, `team_away_stats` esistono e hanno colonne coerenti con `RawTeamStats`.
- L’app abbia un TanStack Query `QueryClientProvider` a livello root (necessario per `useQuery` e prefetch).

### Informazioni mancanti

- Non è definito in questo modulo come vengano calcolate/popolate le tabelle aggregate stats.
- Non ci sono riferimenti a feature flag per abilitare/disabilitare la screen.

### Note tecniche

- La selezione viene persa/recuperata da `AsyncStorage` con key `perfSel:${leagueId}`.
- In `useTeamPerformance` il sort event è debounced (350ms): nei test può loggare dopo la fine della suite se non si usano fake timers.
- Quando sono selezionate 2 squadre, la tabella viene filtrata a quelle selezionate (non è un confronto grafico dedicato).
