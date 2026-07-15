# Leagues · Performance (Rendimenti) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/leagues/performance`
**Scopo:** mostrare le **performance medie a partita** delle squadre di una lega tramite una **classifica per metrica**, con **barre affiancate Fatti/Subiti + Totale**, **chip di selezione metrica**, **toggle vista** (generale/casa/trasferta), **ordinamento** (fatti/subiti/totale) e **confronto rapido fino a 2 squadre**.

Cosa offre, in breve:

- Una screen pronta: `PerformanceScreen` (export pubblico del modulo) con gestione stati via `QueryState`.
- Un context provider: `PerformanceProvider` + hook `usePerformance()` per evitare prop drilling.
- Un hook `useTeamPerformance(leagueId, seasonId?)` basato su **TanStack Query** (fetch, caching, view mode, selezione, prefetch, analytics).
- Servizi `getTeamStatsByLeague` con fetch da **Supabase**, validazione runtime con **Zod**, logging e analytics.
- UI modulare e “a regola d'arte”: `ViewModeToggle` (pill), `MetricChips` (scroll orizzontale), `PerformanceRanking` (righe card con doppia barra), `ComparisonStrip` (confronto 2 squadre), `LoadingState`.

**Design (redesign 2026-07):** niente più tabella sticky/scroll-sync o modalità fullscreen. La lettura avviene su una **lista verticale di card**: si sceglie **una metrica** dai chip in alto e ogni squadra mostra la barra verde (**Fatti**) e — dove ha senso — la barra rossa (**Subiti**) più il **Totale**. Toccando fino a 2 squadre appare la **strip di confronto** sulla metrica attiva.

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- Classifica per metrica singola con barre relative (normalizzate al massimo di colonna).
- Selezione metrica tramite chip orizzontali (`MetricChips`).
- Ordinamento della classifica per **Fatti / Subiti / Totale** (le pill compaiono solo per metriche con “subiti”).
- Cambio vista dati: `generale` / `casa` / `trasferta` (pill).
- Selezione squadre (toggle, max 2) con **strip di confronto** sulla metrica attiva; persistenza selezione su `AsyncStorage` per `leagueId`.
- Integrazioni trasversali: analytics (`track`), i18n locale (`lp`), logger.

Non include:

- Navigazione verso altre schermate (nessun router qui).
- Mutazioni (solo read).
- Fullscreen/rotazione: rimossi nel redesign.

### Entry point (API pubblica)

L'entry point del modulo è `./index.ts`, che esporta:

- `PerformanceScreen` da `./screens/PerformanceScreen`
- `useTeamPerformance` da `./hooks/useTeamPerformance`
- `PerformanceProvider`, `usePerformance` da `./context/PerformanceProvider`
- Componenti UI: `ViewModeToggle`, `MetricChips`, `ComparisonStrip`, `PerformanceRanking`
- `getTeamStatsByLeague` da `./services/queries`
- Tipi/schemas: `export * from './services/schemas'`

**Import:**

```ts
import { PerformanceScreen } from '@/modules/leagues/performance';
```

---

## 3) Come si usa

### Navigazione / Screen

La screen principale è `PerformanceScreen` (`./screens/PerformanceScreen.tsx`).

Props disponibili:

- `leagueId: string` (**obbligatoria**) — usata per fetch e analytics.
- `seasonId?: string | number | null` — stagione opzionale.
- `leagueInfo?: { name?; logo? }` — info lega opzionali.

Esempio:

```tsx
import { PerformanceScreen } from '@/modules/leagues/performance';

export function LeagueTabPerformance({ leagueId }: { leagueId: string }) {
  return <PerformanceScreen leagueId={leagueId} />;
}
```

### Uso di hook/servizi

```ts
import { useTeamPerformance } from '@/modules/leagues/performance';

const p = useTeamPerformance(leagueId, seasonId);
// p.sortedTeamStats, p.viewMode, p.setViewMode, p.toggleTeam, p.isSelected, ...
```

Requisiti:

- `leagueId` truthy: l'hook abilita la query con `enabled: !!leagueId`.
- Supabase client inizializzato (`getSupabaseClient()`).

---

## 4) Architettura interna

### `screens/`

- `./screens/PerformanceScreen.tsx`
  - Wrapper `<PerformanceProvider leagueId seasonId>`.
  - Stato locale di presentazione: `metricKey` (default `'corners'`) e `sortBy` (default `'total'`).
  - Tracking: `Leagues.Performance.Opened`, `Leagues.Performance.Metric.Changed`, `Leagues.Performance.EmptyState.Rendered`.
  - Stati via `QueryState`: `LoadingState`, `AppErrorState` (messaggi mappati da `errorType`), `AppEmptyState`.
  - Composizione: `ViewModeToggle` + indicatore refresh + `MetricChips` + `ScrollView`(`ComparisonStrip` + `PerformanceRanking`).

### `context/`

- `./context/PerformanceProvider.tsx` — espone `PerformanceProvider` e `usePerformance()`; il value è `ReturnType<typeof useTeamPerformance>`.

### `components/`

- `./components/ViewModeToggle.tsx` — pill `generale` / `casa` / `trasferta` (bordo accent quando attivo).
- `./components/MetricChips.tsx` — chip scrollabili orizzontali per selezionare la metrica attiva (`testID` `league.performance.chip.<key>`).
- `./components/PerformanceRanking.tsx` — presentazionale puro su `TeamStats[]` + `MetricDef`:
  - righe card con logo, nome (fallback localizzato “Sconosciuto”), barra **Fatti** (verde/success) e — se la metrica ha “subiti” — barra **Subiti** (rossa/danger) + colonna **Totale**;
  - pill di ordinamento Fatti/Subiti/Totale (solo per metriche con “subiti”);
  - selezione riga → `onToggleTeam`, bordo accent quando selezionata (`testID` `league.performance.row.<teamId>`).
- `./components/ComparisonStrip.tsx` — sopra la classifica:
  - 0 selezioni → non renderizza nulla;
  - 1 selezione → hint “seleziona la seconda squadra” + reset;
  - 2 selezioni → confronto valori sulla metrica attiva (totale/partita quando esiste “subiti”), evidenzia il valore più alto.
- `./components/LoadingState.tsx` — skeleton + messaggio (usa `constants/layout`).

### `hooks/`

- `./hooks/useTeamPerformance.ts`
  - Incapsula TanStack Query (`useQuery`) + stato UI derivato.
  - Stato locale: `viewMode` (default `'generale'`), `selectedTeams` (persistito su `AsyncStorage`, dedup + max 2, cleanup se id non più presenti), oltre a sort interno legacy (`sortColumn`/`setSort`) non più cablato alla UI del ranking.
  - Caching: `staleTime` 5 min, `gcTime` 60 min, no refetch on focus, refetch on reconnect.
  - Prefetch: altre view mode (dopo ~800ms se cache non fresca) + loghi via `RNImage.prefetch`.
  - Abort & error: `AbortError` non mostra error/empty; errori classificati `network/abort/validation/unknown`.

### `services/`

- `./services/queryKeys.ts` — `performanceQueryKeys.stats.byLeague(leagueId, viewMode)`.
- `./services/queries.ts` — tabella in base a `viewMode` (`team_general_stats` / `team_home_stats` / `team_away_stats`), `.select('*, team:teams(id, name, logo)')`, validazione `RawTeamStatsSchema`, mapping `adaptTeamStats`, tracking Fetch.Success/Empty/Error/Abort.
- `./services/schemas.ts` — `RawTeamStats`, `TeamStats`, `ViewMode`, `adaptTeamStats(raw)`.

### `utils/`

- `./utils/metrics.ts` — **modello metriche**: `MetricKey` (15 metriche), `MetricDef` (`title`/`forKey`/`againstKey`/`format`), `getMetrics()` (titoli via i18n), `getMetricValues(row, def)` → `{ forValue, againstValue, total }`. Il possesso è l'unica metrica con `againstKey: null` e formato percentuale.
- `./utils/format.ts` — `formatNumber`, `formatPercent`, `formatValue` con `Intl.NumberFormat('it-IT')`.

### `constants/`

- `./constants/layout.ts` — dimensioni scalabili usate dallo skeleton di `LoadingState`.

### `i18n/`

- `./i18n/register.ts` — registra i bundle (it/en/de/fr/es/pt) nel namespace `leagues.performance` + helper `lp(...)`.
- Chiavi principali: `loading`, `empty`, `error.*`, `general/home/away`, `unknown`, `metrics.*` (15), `sort.*` (label/for/against/total/totalShort), `hint.select`, `compare.*` (selectSecond/reset/vs/totalPerMatch).

### `__tests__/`

- `./__tests__/useTeamPerformance.test.ts` — sort/selezione/abort del hook.
- `./__tests__/queries.test.ts` — abort early su fetch.
- `./__tests__/format.test.ts` — formattazione numeri/percentuali.
- `./__tests__/metrics.test.ts` — definizioni metriche + `getMetricValues`.
- `./__tests__/PerformanceRanking.test.tsx` — pill ordinamento, metrica senza “subiti”, toggle selezione.
- `./__tests__/PerformanceScreen.test.tsx` — vista/metrica/selezione/confronto/reset + formato %.
- `./__tests__/PerformanceScreen.states.test.tsx` — stati loading/error/empty/refreshing.

---

## 5) Flusso dati (data flow)

```
UI (PerformanceScreen: metricKey + sortBy locali)
→ Context (PerformanceProvider / usePerformance)
→ Hook (useTeamPerformance)
→ TanStack Query (useQuery)
→ Service (getTeamStatsByLeague)
→ Supabase (from(tableFor(viewMode)).select(...).eq('league_id', leagueId))
→ Validazione (RawTeamStatsSchema) → Adapter (adaptTeamStats)
→ Hook (selezione)
→ UI (MetricChips → PerformanceRanking + ComparisonStrip, valori via utils/metrics)
```

### Gestione loading / error / empty

- Loading: `isLoading` → `LoadingState` (`performance-loading`).
- Error: `error` → `AppErrorState` (`performance-error`), messaggio mappato da `errorType`.
- Empty: `rows.length === 0` → `AppEmptyState` (`performance-empty`) + tracking `EmptyState.Rendered`.

---

## 6) Convenzioni & pattern del modulo

- Lint **stretto** su questo modulo: `no-inline-styles`, `no-color-literals`, `no-unused-styles`, `no-explicit-any` come **error**. Colori **solo** da `useAppTheme`; nessuno stile inline; niente `any`.
- Query keys centralizzate in `./services/queryKeys.ts`; schemi Zod in `./services/schemas.ts`.
- i18n locale via `lp(...)`; risorse in 6 lingue.
- Theme centralizzato (`useAppTheme`) per colori/spaziatura/typo.

### Analytics / logger (eventi principali)

- `Leagues.Performance.Opened`
- `Leagues.Performance.Metric.Changed`
- `Leagues.Performance.EmptyState.Rendered`
- `Leagues.Performance.Perf.Open`
- Fetch: `.Fetch.Success` / `.Fetch.Empty` / `.Fetch.Error` / `.Fetch.Abort`
- Prefetch: `.Prefetch.Views` / `.Prefetch.Logos`
- Selezione: `.Team.Selected` / `.Team.Deselected` / `.Selection.Reset` / `.Selection.Summary` / `.Selection.Cleaned`

---

## 7) Appendice

### File map (file → ruolo)

| File                                  | Ruolo                                                                  |
| ------------------------------------- | ---------------------------------------------------------------------- |
| `./index.ts`                          | API pubblica del modulo (barrel export)                                |
| `./screens/PerformanceScreen.tsx`     | Screen: provider + stati + composizione (chip metrica, ranking, strip) |
| `./context/PerformanceProvider.tsx`   | Context provider e hook `usePerformance`                               |
| `./hooks/useTeamPerformance.ts`       | Hook: fetch (TanStack Query), caching, view mode, selezione, analytics |
| `./services/queryKeys.ts`             | Factory query keys                                                     |
| `./services/queries.ts`               | Fetch Supabase + validazione Zod + mapping domain + logging/analytics  |
| `./services/schemas.ts`               | Schemi Zod e tipi TS (`TeamStats`, `ViewMode`) + adapter               |
| `./components/ViewModeToggle.tsx`     | Pill vista generale/casa/trasferta                                     |
| `./components/MetricChips.tsx`        | Chip scrollabili di selezione metrica                                  |
| `./components/PerformanceRanking.tsx` | Classifica card: barre Fatti/Subiti + Totale, sort, selezione          |
| `./components/ComparisonStrip.tsx`    | Strip di confronto tra 2 squadre sulla metrica attiva                  |
| `./components/LoadingState.tsx`       | Skeleton di caricamento                                                |
| `./utils/metrics.ts`                  | Modello metriche (for/against/total) + formatter                       |
| `./utils/format.ts`                   | Formatter numeri/percentuali                                           |
| `./constants/layout.ts`               | Dimensioni scalabili per lo skeleton                                   |
| `./i18n/register.ts` + `*.json`       | Bundle i18n (6 lingue) + helper `lp(...)`                              |
| `./__tests__/*`                       | Test hook/services/utils/UI                                            |

### Assunzioni

- Le tabelle Supabase `team_general_stats`, `team_home_stats`, `team_away_stats` esistono e sono coerenti con `RawTeamStats`.
- L'app ha un `QueryClientProvider` a livello root.

### Note tecniche

- Il cambio vista (`viewMode`) cambia la query key: durante il primo caricamento di una vista non ancora in cache lo screen mostra `LoadingState`.
- L'ordinamento della classifica (`sortBy`) e la metrica attiva (`metricKey`) vivono nello screen; le metriche senza “subiti” (es. possesso) ordinano implicitamente per “fatti” e non mostrano le pill di sort.
