# Leagues · Performance (Rendimenti) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/leagues/performance`
**Scopo:** mostrare i **rendimenti delle squadre** di una lega come **griglia "heatmap"** (squadre × dimensioni): ogni cella è colorata in base al **rank in campionato** (verde = forte, rosso = debole in quel reparto). Le colonne confrontano qualità ed efficienza senza ripetere i gol della tab Statistiche, sono **ordinabili**, le squadre con **poche partite** hanno un badge, e si possono **confrontare 2 squadre** 1-vs-1.

Cosa offre, in breve:

- Una screen pronta: `PerformanceScreen` (export pubblico) con stati via `QueryState`.
- Chip **categoria** (`Attacco` / `Costruzione` / `Difesa` / `Disciplina`) che cambiano le 4 colonne mostrate → 16 metriche complessive senza scroll orizzontale.
- Griglia `PerformanceGrid` con celle heat (rank→tier), header ordinabili, badge campione ridotto e selezione fino a 2 squadre.
- Pannello `ComparePanel` di confronto 1-vs-1 sulle colonne della categoria attiva (evidenzia il migliore per direzione della metrica).
- Toggle vista `generale` / `casa` / `trasferta` (`ViewModeToggle`).
- Hook `useTeamPerformance(leagueId, seasonId?)` (TanStack Query): fetch, caching, view mode, selezione, analytics.
- Servizio `getTeamStatsByLeague` da **Supabase**, merge parallelo dei dati squadra con `team_match_flow_stats`, validazione **Zod**, logging/analytics.

**Design (redesign 2026-07, v2 griglia):** superata la vecchia lista "una metrica alla volta". Ora l'utente ha una **panoramica di tutta la lega** su poche dimensioni chiave, con i colori a fare da guida immediata; la profondità arriva cambiando categoria. Rispetto alla tab **Statistiche** (classifiche di lega per categoria) i Rendimenti restano una **dashboard squadre × dimensioni**, complementare e non sovrapposta.

Dati usati: le tabelle `team_*_stats` forniscono **partite giocate** (affidabilità), possesso, tiri per zona/esito, parate, intercetti, falli e cartellini; la view `team_match_flow_stats` aggiunge passaggi, precisione passaggi/cross e attacchi pericolosi nella stessa vista Generale/Casa/Trasferta.

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- Griglia squadre × dimensioni, per **categoria** (Attacco/Costruzione/Difesa/Disciplina).
- **Rank + tier heat** per colonna, coerente con la direzione della metrica (più è meglio / meno è meglio).
- **Ordinamento** per colonna (tocca l'header; ritocca per invertire).
- **Badge campione ridotto** quando `matches_played` è sotto soglia (`MIN_RELIABLE_MATCHES = 5`).
- Cambio vista dati: `generale` / `casa` / `trasferta`.
- Selezione squadre (max 2) con **confronto 1-vs-1**; persistenza selezione su `AsyncStorage` per `leagueId`.
- Analytics (`track`), i18n locale (`lp`), logger.

Non include:

- Navigazione verso altre schermate (nessun router qui).
- Mutazioni (solo read).

### Entry point (API pubblica)

`./index.ts` esporta:

- `PerformanceScreen` da `./screens/PerformanceScreen`
- `useTeamPerformance` da `./hooks/useTeamPerformance`
- `PerformanceProvider`, `usePerformance` da `./context/PerformanceProvider`
- Componenti UI: `ViewModeToggle`, `CategoryChips`, `PerformanceGrid`, `ComparePanel`
- `getTeamStatsByLeague` da `./services/queries`
- Modello griglia: `getCategories`, `getCategoryByKey`, `PerfCategoryKey` da `./utils/grid`
- Tipi/schemas: `export * from './services/schemas'`

```ts
import { PerformanceScreen } from '@/modules/leagues/performance';
```

---

## 3) Come si usa

La screen principale è `PerformanceScreen` (`./screens/PerformanceScreen.tsx`).

Props:

- `leagueId: string` (**obbligatoria**) — fetch e analytics.
- `seasonId?: string | number | null` — stagione opzionale.
- `leagueInfo?: { name?; logo? }` — opzionale.

```tsx
import { PerformanceScreen } from '@/modules/leagues/performance';

export function LeagueTabPerformance({ leagueId }: { leagueId: string }) {
  return <PerformanceScreen leagueId={leagueId} />;
}
```

Hook:

```ts
import { useTeamPerformance } from '@/modules/leagues/performance';

const p = useTeamPerformance(leagueId, seasonId);
// p.teamStats, p.viewMode, p.setViewMode, p.toggleTeam, p.isSelected, p.selectedTeams, ...
```

---

## 4) Architettura interna

### `screens/`

- `./screens/PerformanceScreen.tsx`
  - Wrapper `<PerformanceProvider>`.
  - Stato di presentazione: `categoryKey` (default `'attacco'`), `sortColumnKey` (default `'shot_accuracy'`), `bestFirst` (default `true`).
  - Tracking: `Leagues.Performance.Opened`, `Leagues.Performance.Category.Changed`, `Leagues.Performance.Sort.Changed`, `Leagues.Performance.EmptyState.Rendered`.
  - Stati via `QueryState`; composizione: `ViewModeToggle` + refresh indicator + `CategoryChips` + `ScrollView`(`ComparePanel` + `PerformanceGrid`).

### `context/`

- `./context/PerformanceProvider.tsx` — `PerformanceProvider` + `usePerformance()`; il value è `ReturnType<typeof useTeamPerformance>`.

### `components/`

- `./components/ViewModeToggle.tsx` — pill `generale` / `casa` / `trasferta`.
- `./components/CategoryChips.tsx` — chip categoria (cambiano le colonne). `testID` `league.performance.category.<key>`.
- `./components/PerformanceGrid.tsx` — la griglia:
  - header di colonna ordinabili (`testID` `league.performance.col.<colKey>`), freccia sull'attiva;
  - righe squadra (`testID` `league.performance.row.<teamId>`) con logo/nome, **badge campione ridotto** (`league.performance.lowsample.<teamId>`) e celle heat (valore colorato per tier);
  - `heatColors(tier)` mappa i 5 tier su tinte tema (verde/ambra/rosso, `withAlpha`); il tap su header ordina, il tap su riga seleziona (max 2).
- `./components/ComparePanel.tsx` — confronto 1-vs-1: 0 selezioni → nulla; 1 → hint (`performance-compare-hint`); 2 → pannello (`performance-compare-panel`) con, per ogni colonna, i due valori e l'evidenza del migliore (per direzione) + reset (`performance-compare-reset`).
- `./components/LoadingState.tsx` — skeleton (usa `constants/layout`).

### `hooks/`

- `./hooks/useTeamPerformance.ts`
  - TanStack Query + stato UI. Espone `teamStats` (tutte le squadre, non ordinate — rank/ordinamento vivono nella griglia), `viewMode`/`setViewMode`, selezione (`toggleTeam`/`isSelected`/`resetSelection`/`selectedTeams`/`canCompare`) e stati (`isLoading`/`isRefreshing`/`isEmpty`/`error`/`errorType`).
  - Caching: `staleTime` 5 min, `gcTime` 60 min; prefetch altre viste + loghi; selezione persistita/sanitizzata (`useTeamPerformanceEffects`).

### `services/`

- `./services/queryKeys.ts` — `performanceQueryKeys.stats.byLeague(leagueId, viewMode, seasonId)`.
- `./services/queries.ts` — avvia in parallelo la tabella per `viewMode` (`team_general_stats`/`team_home_stats`/`team_away_stats`) e la view `team_match_flow_stats`, entrambe filtrate per lega/stagione/modalità; valida e unisce per team+lega+stagione, con tracking Fetch.\*.
- `./services/schemas.ts` — `RawTeamStats`, `RawTeamMatchFlowStats`, `TeamStats` (campi flow nullable), `ViewMode`, `adaptTeamStats`.

### `utils/`

- `./utils/grid.ts` — **modello griglia**: 16 colonne raw/derivate, `GridColumn`, `PerfCategory`/`PerfCategoryKey`, `getCategories()`/`getCategoryByKey()`; `computeColumnRanks(rows, column)` esclude i mancanti, `sortByColumn` li mantiene in fondo, `isLowSample`/`MIN_RELIABLE_MATCHES`.
- `./utils/format.ts` — `formatValue('number'|'percent', value)` con `Intl.NumberFormat('it-IT')`; i mancanti diventano `—`.

### `constants/`

- `./constants/layout.ts` — dimensioni skeleton.

### `i18n/`

- `./i18n/register.ts` — bundle it/en/de/fr/es/pt nel namespace `leagues.performance` + helper `lp(...)`.
- Chiavi principali: `loading`, `empty`, `error.*`, `general/home/away`, `unknown`, `categories.*`, `metrics.*`, `columns.*` (titoli lunghi), `cols.*` (titoli brevi), `grid.*` (team/lowSample/hint), `compare.*`.

### `__tests__/`

- `grid.test.ts` — categorie/16 colonne, formule derivate, rank+tier nullable, `isLowSample`, `sortByColumn`.
- `PerformanceGrid.test.tsx` — celle/percentuali, badge campione, ordinamento header, selezione riga.
- `ComparePanel.test.tsx` — confronto 2 squadre, hint 1 squadra, nulla con 0.
- `PerformanceScreen.test.tsx` — vista/selezione/confronto/reset + categoria che cambia colonne.
- `PerformanceScreen.states.test.tsx` — loading/error/empty/refreshing.
- `useTeamPerformance.test.ts` — fetch/selezione/abort.
- `queries.test.ts` — abort/success/empty/error. `format.test.ts` — formattazione.

---

## 5) Flusso dati (data flow)

```
UI (PerformanceScreen: categoryKey + sortColumnKey + bestFirst locali)
→ Context (usePerformance) → Hook (useTeamPerformance)
→ TanStack Query → Service (getTeamStatsByLeague)
→ Supabase (tableFor(viewMode)) → Zod (RawTeamStatsSchema) → adaptTeamStats
→ teamStats (tutte le squadre)
→ CategoryChips (colonne) → PerformanceGrid (computeColumnRanks per heat + sortByColumn)
→ ComparePanel (2 squadre selezionate) — valori via GridColumn.getValue/format
```

### Gestione loading / error / empty

- Loading: `isLoading` → `LoadingState` (`performance-loading`).
- Error: `error` → `AppErrorState` (`performance-error`), messaggio mappato da `errorType`.
- Empty: `teamStats.length === 0` → `AppEmptyState` (`performance-empty`) + tracking.

---

## 6) Convenzioni & pattern del modulo

- Lint **stretto**: `no-inline-styles`, `no-color-literals`, `no-unused-styles`, `no-explicit-any` come **error**. Colori **solo** da `useAppTheme` (le tinte heat sono calcolate a runtime con `withAlpha`, non literal); nessuno stile inline (i valori dinamici vanno in `const` tipizzati passati in array `style`).
- Query keys centralizzate; schemi Zod in `./services/schemas.ts`.
- i18n locale via `lp(...)`, 6 lingue.

### Analytics (eventi principali)

- `Leagues.Performance.Opened`
- `Leagues.Performance.Category.Changed`
- `Leagues.Performance.Sort.Changed`
- `Leagues.Performance.EmptyState.Rendered`
- `Leagues.Performance.Perf.Open`
- Fetch: `.Fetch.Success` / `.Fetch.Empty` / `.Fetch.Error` / `.Fetch.Abort`
- Prefetch: `.Prefetch.Views` / `.Prefetch.Logos`
- Selezione: `.Team.Selected` / `.Team.Deselected` / `.Selection.Reset` / `.Selection.Summary` / `.Selection.Cleaned`

---

## 7) Appendice

### File map (file → ruolo)

| File                                   | Ruolo                                                                   |
| -------------------------------------- | ----------------------------------------------------------------------- |
| `./index.ts`                           | API pubblica (barrel)                                                   |
| `./screens/PerformanceScreen.tsx`      | Screen: provider + stati + composizione (categoria, griglia, confronto) |
| `./context/PerformanceProvider.tsx`    | Context provider + `usePerformance`                                     |
| `./hooks/useTeamPerformance.ts`        | Hook: fetch, caching, view mode, selezione, analytics                   |
| `./hooks/useTeamPerformanceEffects.ts` | Effetti: persistenza/sanitizzazione selezione + side-effects query      |
| `./services/queryKeys.ts`              | Factory query keys                                                      |
| `./services/queries.ts`                | Fetch Supabase + Zod + adapter + logging/analytics                      |
| `./services/schemas.ts`                | Schemi Zod + `TeamStats` (gol/partite) + adapter + `ViewMode`           |
| `./components/ViewModeToggle.tsx`      | Pill vista generale/casa/trasferta                                      |
| `./components/CategoryChips.tsx`       | Chip categoria (colonne)                                                |
| `./components/PerformanceGrid.tsx`     | Griglia heatmap (celle rank, ordinamento, badge, selezione)             |
| `./components/ComparePanel.tsx`        | Confronto 1-vs-1 sulle colonne attive                                   |
| `./components/LoadingState.tsx`        | Skeleton                                                                |
| `./utils/grid.ts`                      | Modello colonne/categorie + rank/tier heat + sort + soglia campione     |
| `./utils/format.ts`                    | Formatter numeri/percentuali                                            |
| `./constants/layout.ts`                | Dimensioni skeleton                                                     |
| `./i18n/register.ts` + `*.json`        | Bundle i18n (6 lingue) + `lp(...)`                                      |
| `./__tests__/*`                        | Test util/UI/hook/servizi                                               |

### Note tecniche

- Il tier heat deriva dalla posizione relativa nel campionato (quantili su N squadre), quindi il colore è comparabile tra squadre della stessa lega, non un valore assoluto.
- Le squadre con `matches_played` basso restano in classifica (scelta "badge", non declassamento): il badge segnala che la media è provvisoria.
- Il cambio vista (`viewMode`) cambia la query key: alla prima apertura di una vista non in cache lo screen mostra `LoadingState`.
