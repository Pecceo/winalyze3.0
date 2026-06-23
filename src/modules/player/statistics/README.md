# Player · Statistics (Statistiche giocatore) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/player/statistics`  
**Scopo:** mostrare le **statistiche** di un giocatore con filtro **all/home/away** e toggle **avg vs per90**, gestendo stati UI (loading/error/empty) e fetch dati via **TanStack Query** con caching e prefetch.

> **Redesign bold/sportivo:** in cima uno **scoreboard** di sintesi (voto colorato + gol/assist/minuti + conteggio metriche Top 20), controlli **segmentati** (filtro + per90), e una tabella a **sezioni-card** con **badge `#rank`** (Top 20 del campionato) e **barre** per le percentuali. Sistema di card condiviso `StatsCard`.

Cosa offre, in breve:

- Una screen pronta: `PlayerStatisticsTabScreen`.
- Un hook orchestratore `usePlayerStatistics(playerId)` che gestisce:
  - stato filtro (`'all' | 'home' | 'away'`)
  - toggle per90
  - query TanStack (`queryKeys.stats(...)`)
  - prefetch delle varianti `avg`/`per90`.
- Un service `getPlayerStats(...)` che fa fetch da **Supabase** su tabelle `player_*_stats` e, se richiesto, prova `*_per90` con **fallback** su avg.
- Componenti UI:
  - `StatsScoreboard` (sintesi numeri chiave + Top 20), `StatsCard` (card coordinata)
  - `FiltersToggle`, `Per90Toggle` (segmented control)
  - `StatsTable` (sezioni-card, barre %, badge `#rank`, legenda)
  - `LoadingState`; stati error/empty via `@/shared/ui/states` (`AppErrorState`/`AppEmptyState`).

**Quando usarlo**

- Quando hai le tabelle Supabase `player_general_stats`, `player_home_stats`, `player_away_stats` (+ opzionale suffisso `_per90`).
- Quando vuoi un’esperienza “tab” con filtri e toggle istantanei (grazie al prefetch).

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- Rendering della tab statistiche (tabella per sezioni, con formattazione numeri/percentuali).
- Gestione interazioni utente:
  - filtro partite (`all`, `home`, `away`)
  - modalità `avg` vs `per90`.
- Fetch e caching dei dati con TanStack Query.
- Validazione runtime con Zod (`PlayerStatsRowSchema`) e normalizzazione “fail-soft” di numeri mancanti/invalidi.
- Integrazioni trasversali (dal codice):
  - analytics `track(...)` (scope `Player.Statistics.*`)
  - feature flag `isPlayerStatisticsEnabled()`
  - i18n locale (`ps`)
  - logger `logger`.

Non include (dal codice fornito):

- Mutazioni/aggiornamenti delle stats (solo read).
- Navigazione: è una tab screen che riceve `playerId` e (opzionale) `playerPositionName`.

### Entry point (API pubblica)

L’entry point del modulo è `./index.ts`, che esporta:

- `PlayerStatisticsTabScreen` (da `./screens/index`)
- re-export di `components`, `hooks`, `services`
- tipi: `PlayerStatsRow`, `Filter`, `Suffix`

**Import tipico:**

```ts
import { PlayerStatisticsTabScreen } from '@/src/modules/player/statistics';
```

Riferimento: `./index.ts`

---

## 3) Come si usa

### Screen

La screen principale è `PlayerStatisticsTabScreen` (`./screens/PlayerStatisticsTabScreen.tsx`).

Props (dal codice):

- `playerId: string | number` (**obbligatoria**)
- `playerPositionName?: string | null` (**opzionale**) — se `'Goalkeeper'` abilita sezione “parate” nella tabella.

Comportamento API/UX:

- Se `isPlayerStatisticsEnabled()` è false → traccia evento e mostra `EmptyState`.
- Se la query è pending → `LoadingState`.
- Se la query è error → `ErrorView` con `onRetry` che chiama `query.refetch()`.
- Se non c’è `row` → `EmptyState` con 2 suggerimenti:
  - cambia filtro
  - toggle per90.

Riferimento: `./screens/PlayerStatisticsTabScreen.tsx`

### Hook

Uso tipico:

```ts
import { usePlayerStatistics } from '@/src/modules/player/statistics';

const { filter, per90, suffix, row, query, actions } = usePlayerStatistics(playerId);
```

Note:

- `actions.setFilter('home' | 'away' | 'all')`
- `actions.togglePer90()`

Riferimento: `./hooks/usePlayerStatistics.ts`

### Services

Uso a basso livello:

```ts
import { getPlayerStats } from '@/src/modules/player/statistics/services/getPlayerStats';

const row = await getPlayerStats({ playerId, filter: 'all', per90: false });
```

Riferimento: `./services/getPlayerStats.ts`

---

## 4) Architettura interna

### `screens/`

- `./screens/PlayerStatisticsTabScreen.tsx`
  - Thin screen.
  - Feature flag gate (`isPlayerStatisticsEnabled`).
  - Wiring dei componenti:
    - `FiltersToggle`
    - `Per90Toggle`
    - `StatsTable`
  - Stati gestiti:
    - pending → `LoadingState`
    - error → `ErrorView` + retry
    - empty → `EmptyState` + suggerimenti
  - Analytics (dal codice):
    - `Player.Statistics.Opened`
    - `Player.Statistics.Disabled`
    - `Player.Statistics.Retry`
    - `Player.Statistics.Empty.ChangeFilter`
    - `Player.Statistics.Empty.TogglePer90`

Riferimento: `./screens/PlayerStatisticsTabScreen.tsx`

### `hooks/`

- `./hooks/usePlayerStatistics.ts`
  - Stato locale:
    - `filter` (default `'all'`)
    - `per90` (default `false`)
  - Query:
    - `queryKey: queryKeys.stats(playerId, filter, per90)`
    - `queryFn: getPlayerStats({ playerId, filter, per90, signal })`
    - `staleTime` 6h, `gcTime` 24h
    - no refetch su focus; refetch su reconnect
    - `enabled: !!playerId`
  - `select`:
    - tenta `PlayerStatsRowSchema.safeParse` (warn + analytics su failure)
    - normalizza numeri mancanti → 0
    - gestisce alias typo: `dribble_attemps_*` → `dribble_attempts_*`
  - Prefetch:
    - al cambio `playerId` prefetch di entrambe le varianti `per90: false/true` per il filtro corrente.
  - Telemetria:
    - su success: `Player.Statistics.Fetch.Hook.Success` / `.Empty`
    - su error: `Player.Statistics.Fetch.Hook.Error`
  - Actions:
    - `setFilter` traccia `Player.Statistics.Filter.Changed`
    - `togglePer90` traccia `Player.Statistics.Per90.Toggled`

Riferimento: `./hooks/usePlayerStatistics.ts`

- `./hooks/usePlayerStatHighlights.ts`
  - Calcola le metriche in **Top 20** (per lega/stagione) via RPC `get_player_rank_facts`.
  - Ritorna `highlightedKeys: Set` (evidenza verde) **e** `highlightRanks: Map<key, number>` (posizione reale, usata per i badge `#N`).

Riferimento: `./hooks/usePlayerStatHighlights.ts`

### `services/`

- `./services/queryKeys.ts`
  - `queryKeys.stats(playerId, filter, per90)` → chiave con payload `{ playerId, filter, per90 }`.

- `./services/schemas.ts`
  - `FilterSchema` (`'all' | 'home' | 'away'`)
  - `TABLE_BY_FILTER`:
    - `all → player_general_stats`
    - `home → player_home_stats`
    - `away → player_away_stats`
  - `PlayerStatsRowSchema` (molti campi `*_avg` e `*_per90`) inclusi alias `dribble_attemps_*`.

- `./services/getPlayerStats.ts`
  - Strategy:
    - se `per90` true → prova `player_*_stats_per90`
    - in caso errore/parse fail/mancanza dati → fallback a tabella avg (`player_*_stats`)
    - valida con `PlayerStatsRowSchema.safeParse`
  - Error handling:
    - usa `logger` e `track` (`Player.Statistics.Error`, `Player.Statistics.Per90.FallbackToAvg`)
    - ritorna `null` su errori (fail-soft lato UI)

Riferimenti:

- `./services/queryKeys.ts`
- `./services/schemas.ts`
- `./services/getPlayerStats.ts`

### `components/`

- `./components/FiltersToggle.tsx`
  - pill toggle (all/home/away), label via i18n locale `filters.*`.

- `./components/Per90Toggle.tsx`
  - switch `avg` ↔ `x90’`.

- `./components/StatsScoreboard.tsx`
  - scoreboard di sintesi (voto colorato per fascia via `utils/ratingColor`, gol/assist/minuti dal `row[suffix]`, riga "metriche in Top 20").
- `./components/StatsCard.tsx`
  - card coordinata condivisa (header icona + eyebrow, header opzionalmente premibile per il collapse).
- `./components/StatsTable.tsx`
  - una **StatsCard per sezione** (offensive/passing/duels/defense + opzionale goalkeeper), collassabile (default chiuso), con chip "N Top 20".
  - formatting: `formatNumber`/`formatInteger`/`formatPercent` con `toLocaleString`.
  - righe: **barra** per le percentuali, **badge `#rank`** + valore verde per le metriche Top 20, legenda finale.

- `./components/LoadingState.tsx`
  - skeleton shimmer con `react-native-reanimated`.

- `./components/ErrorView.tsx` / `./components/EmptyState.tsx`
  - stati UI con CTA opzionali (retry / suggerimenti).

Riferimenti:

- `./components/*`

### `constants/`

- `./constants/statsConfig.ts` centralizza config sezioni/campi e direzione ranking (top20).

Riferimento: `./constants/statsConfig.ts`

### `types/`

- `./types/index.ts` riesporta `Filter`, `PlayerStatsRow`, `Suffix` dagli schemi del service.

Riferimento: `./types/index.ts`

---

## 5) Flusso dati (data flow)

Diagramma testuale (basato sul codice):

```
UI (PlayerStatisticsTabScreen)
→ Hook (usePlayerStatistics)
  → TanStack Query (useQuery con queryKeys.stats)
    → Service (getPlayerStats)
      → Supabase (from(TABLE).select('*').eq('player_id', ...).maybeSingle())
      → Zod (PlayerStatsRowSchema.safeParse)
      → fallback per90 → avg (se necessario)
  → select/normalization (riempie undefined con 0 + alias typo dribble)
→ UI:
  FiltersToggle + Per90Toggle
  StatsTable (sezioni collassabili + format + highlight top20)
  Stati (LoadingState / ErrorView / EmptyState)
```

### Caching & prefetch (TanStack Query)

- Chiave: `queryKeys.stats(playerId, filter, per90)`.
- `staleTime`: 6 ore; `gcTime`: 24 ore.
- Prefetch: in `usePlayerStatistics` al cambio `playerId` prefetch sia `per90=false` che `per90=true` per il filtro corrente.

### Gestione loading / error / empty

- Loading: `query.isPending` → `LoadingState`.
- Error: `query.isError` → `ErrorView` con `onRetry` che chiama `query.refetch()`.
- Empty: `!row` → `EmptyState` con suggerimenti (change filter / toggle per90).

---

## 6) Convenzioni & pattern del modulo

- **Thin screen**: lo screen orchestra stati e componenti, mentre logica e fetch stanno in hook/services.
- **Query keys centralizzate**: `queryKeys.stats(...)` in `./services/queryKeys.ts`.
- **Zod come “guardrail”**: `PlayerStatsRowSchema` definisce i campi attesi; parse error tracciati.
- **Fail-soft**:
  - service ritorna `null` su errori (UI mostra empty/error a seconda del caso).
  - hook normalizza numeri mancanti a 0.
- **Compatibilità dati (typo)**: mapping interno `dribble_attemps_*` → `dribble_attempts_*` in `usePlayerStatistics`.
- **i18n locale**: bundle in `./i18n/register.ts` (namespace `player.statistics`), helper `ps(...)`.

---

## 7) Testing

Test presenti in `./__tests__/`:

- `getPlayerStats.service.test.ts` → service + mock Supabase chain + fallback per90→avg + zod error.
- `usePlayerStatistics.hook.test.ts` → hook (row/suffix + tracking filter/per90).
- `PlayerStatisticsTabScreen.test.tsx` → feature flag (disabled) + render tabella quando dati presenti (mock hook).
- `StatsTable.component.test.tsx` → format percent e sezione goalkeeper (“Parate”).

Nota di repo: in questa codebase l’esecuzione Jest sembra soggetta a **coverage threshold globale** (già osservato in altri moduli), quindi anche suite PASS possono terminare con exit code 1 se la coverage globale risulta 0%.

---

## 8) Appendice

### File map (file → ruolo)

| File                                             | Ruolo                                                                            |
| ------------------------------------------------ | -------------------------------------------------------------------------------- |
| `./index.ts`                                     | API pubblica del modulo (barrel export)                                          |
| `./screens/PlayerStatisticsTabScreen.tsx`        | Screen principale: feature gate + stati + wiring UI                              |
| `./hooks/usePlayerStatistics.ts`                 | Hook: stato filtro/per90 + TanStack Query + prefetch + normalization + analytics |
| `./hooks/usePlayerStatHighlights.ts`             | Hook: calcolo top20 per evidenziazioni (verde)                                   |
| `./services/getPlayerStats.ts`                   | Fetch Supabase + validazione Zod + fallback per90→avg + logging/analytics        |
| `./services/queryKeys.ts`                        | Factory query keys                                                               |
| `./services/schemas.ts`                          | Zod schema + mapping tabelle (`TABLE_BY_FILTER`) + tipi (`PlayerStatsRow`)       |
| `./types/index.ts`                               | Re-export tipi pubblici                                                          |
| `./i18n/register.ts`                             | Registrazione bundle i18n locale                                                 |
| `./constants/statsConfig.ts`                     | Config sezioni/campi + direzione ranking                                         |
| `./components/FiltersToggle.tsx`                 | UI filtro all/home/away                                                          |
| `./components/Per90Toggle.tsx`                   | Toggle avg vs x90’                                                               |
| `./components/StatsTable.tsx`                    | Tabella per sezioni + formatting + goalkeeper extras                             |
| `./components/LoadingState.tsx`                  | Skeleton shimmer (reanimated)                                                    |
| `./components/ErrorView.tsx`                     | Stato errore + retry                                                             |
| `./components/EmptyState.tsx`                    | Stato vuoto + suggerimenti                                                       |
| `./__tests__/getPlayerStats.service.test.ts`     | test service (mock Supabase)                                                     |
| `./__tests__/usePlayerStatistics.hook.test.ts`   | test hook                                                                        |
| `./__tests__/PlayerStatisticsTabScreen.test.tsx` | test screen                                                                      |
| `./__tests__/StatsTable.component.test.tsx`      | test tabella                                                                     |

### Assunzioni

- Le tabelle Supabase mappate in `TABLE_BY_FILTER` esistono e contengono `player_id`.
- Le tabelle `*_per90` possono non esistere o non avere righe: il modulo gestisce fallback su avg.
- L’app ha un `QueryClientProvider` configurato a livello root.
