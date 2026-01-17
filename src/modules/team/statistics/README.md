# Team · Statistics (Statistiche squadra) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/team/statistics`  
**Scopo:** mostrare le **statistiche medie** di una squadra (filtrabili per **Tutte/Casa/Trasferta**) e una **heatmap dei tiri** calcolata lato client (KDE), con evidenze colore basate sulla posizione (top/bottom 5) rispetto alle altre squadre della lega.

Cosa offre, in breve:

- Una screen pronta: `TeamStatisticsTabScreen` (export pubblico del modulo).
- Due hook basati su **TanStack Query**:
  - `useTeamStatistics(teamId)` per fetch stats con filtro.
  - `useShotHeatmap(teamId)` per fetch coordinate e calcolo densità heatmap.
- Services:
  - `getTeamStats(teamId, filter, signal?)` (Supabase + Zod + normalizzazione).
  - `getShotCoordinates(teamId, signal?)` (Supabase + Zod + fallback su tabella mancante).
- UI modulare: `FiltersToggle`, `StatsTable`, `Heatmap`, più stati `LoadingState` / `ErrorView` / `EmptyState`.
- i18n per modulo: `./i18n/{it,en}.json` + registrazione `./i18n/register.ts` (namespace `team.statistics`).

**Quando usarlo**

- Quando vuoi una tab “Statistiche” nella schermata Team.
- Quando hai la struttura dati su Supabase con:
  - `team_general_stats`, `team_home_stats`, `team_away_stats`
  - `ballcoordinates` (opzionale: se manca, la heatmap ritorna vuota senza bloccare lo screen)

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- Fetch statistiche squadra dal DB (in base al filtro).
- Render tabella statistiche con formattazioni e colori valori (top/bottom 5, for/against/possession).
- Fetch coordinate tiri e calcolo KDE heatmap (derivazione pesante isolata nelle utils).
- Integrazioni trasversali: analytics (`track`), i18n (`t`), logger (`logger`), Supabase (`getSupabaseClient`).

Non include (dal codice fornito):

- Navigazione (expo-router/react-navigation) — lo screen è una tab “leaf”.
- Mutazioni: solo read.
- Tipi dedicati in `types/` (cartella presente ma vuota nella struttura fornita).

### Entry point (API pubblica)

L’entry point del modulo è `./index.ts`, che esporta:

- `TeamStatisticsTabScreen`
- `TeamStatisticsScreenProps`

> Nota: nello stesso file sono presenti commenti che indicano export di hook/componenti “re-enable once stabilized”, ma attualmente sono commentati.

**Import:**

```ts
import { TeamStatisticsTabScreen } from '@/modules/team/statistics';
```

Riferimento: `./index.ts`

---

## 3) Come si usa

### Screen

La screen principale è `TeamStatisticsTabScreen` (`./screens/TeamStatisticsTabScreen.tsx`).

Props (dal codice):

- `teamId: string` (**obbligatoria**) — usata per tutte le query.
- `leagueId?: number | null` (opzionale) — abilita ranking valori rispetto alla lega.

Esempio d’uso (coerente con l’implementazione):

```tsx
import { TeamStatisticsTabScreen } from '@/modules/team/statistics';

export function TeamStatsTab({ teamId, leagueId }: { teamId: string; leagueId?: number }) {
  return <TeamStatisticsTabScreen teamId={teamId} leagueId={leagueId ?? null} />;
}
```

Composizione UI nello screen:

- titolo
- `FiltersToggle` (filtro all/home/away con stile “tab”)
- `StatsTable` (valori medi + colori top/bottom 5)
- sezione heatmap:
  - loading → `LoadingState variant="heatmap"`
  - success → `Heatmap`

Riferimento: `./screens/TeamStatisticsTabScreen.tsx`

### Hook

- `useTeamStatistics(teamId)` (`./hooks/useTeamStatistics.ts`)
  - mantiene stato filtro locale `Filter` (`all | home | away`).
  - chiama `getTeamStats(teamId, filter, signal)` con query key `teamStatisticsKeys.stats(teamId, filter)`.

- `useShotHeatmap(teamId)` (`./hooks/useShotHeatmap.ts`)
  - chiama `getShotCoordinates(teamId, signal)` con query key `teamStatisticsKeys.heatmap(teamId)`.
  - filtra coordinate non finite.
  - downsampling (1/2 o 1/3) sopra 2000/4000 punti.
  - calcolo KDE via `calculateKDEHeatmap(points, override)`.

Riferimenti:

- `./hooks/useTeamStatistics.ts`
- `./hooks/useShotHeatmap.ts`
- `./hooks/index.ts`

### Services

- `getTeamStats(teamId, filter, signal?)` (`./services/getTeamStats.ts`)
  - sceglie tabella in base al filtro:
    - `all` → `team_general_stats`
    - `home` → `team_home_stats`
    - `away` → `team_away_stats`
  - query: `.eq('team_id', teamId).maybeSingle()`.
  - validazione Zod `TeamStatsRowSchema` e normalizzazione `normalizeTeamStatsRow`.
  - analytics:
    - `Team.Stats.Fetch.Stats.Success`
    - `Team.Stats.Fetch.Stats.Error`
    - `Team.Stats.Fetch.Stats.Aborted`

- `getShotCoordinates(teamId, signal?)` (`./services/getShotCoordinates.ts`)
  - query su `ballcoordinates` con select: `playercoordinates_x, playercoordinates_y, shottype`.
  - filtra righe con coordinate null/undefined e senza `shottype`.
  - validazione Zod `ShotCoordinateListSchema`.
  - fallback esplicito su tabella mancante (`relation-missing`, es. `PGRST301`/`42P01`) → ritorna `[]` e traccia `Team.Stats.Fetch.Heatmap.Empty`.
  - analytics:
    - `Team.Stats.Fetch.Heatmap.Success`
    - `Team.Stats.Fetch.Heatmap.Empty`
    - `Team.Stats.Fetch.Heatmap.Error`
    - `Team.Stats.Fetch.Heatmap.Aborted`

Riferimenti:

- `./services/getTeamStats.ts`
- `./services/getShotCoordinates.ts`
- `./services/schemas.ts`

---

## 4) Architettura interna

### `screens/`

- `./screens/TeamStatisticsTabScreen.tsx`
  - Screen “thin”: orchestration + stati.
  - usa due hook:
    - `useTeamStatistics` per tabella
    - `useShotHeatmap` per heatmap
  - error handling:
    - se stats falliscono → `ErrorView` con retry (`refetchStats`).
    - heatmap non espone error nello screen (solo `isLoading`): se in futuro serve, lo hook espone `isError` e `refetch`.

Riferimento: `./screens/TeamStatisticsTabScreen.tsx`

### `components/`

- `./components/FiltersToggle.tsx`
  - toggle per filtro `Filter` (all/home/away).
  - usa i18n `team.statistics.filters.*`.

- `./components/StatsTable.tsx`
  - tabella presentazionale per `TeamStatsRow`.
  - raggruppa righe per sezioni (`Generale`, `Tiri`, `Falli`, `Cartellini`, `Difesa`).
  - formattazione:
    - possesso in % con 1 decimale.
    - interi senza decimali.
    - medie in 1 o 2 decimali.
  - colori valori basati su top/bottom 5 rispetto alla lega (for/against/possession).

- `./components/Heatmap.tsx`
  - rendering SVG (campo + isobande KDE) con `d3-contour` e `react-native-svg`.
  - leggenda discreta (thresholds) opzionale (`HEATMAP_CONFIG.showLegend`).
  - analytics: `Team.Stats.Heatmap.Rendered` e `Team.Stats.Heatmap.Tap`.

- `./components/ShotZoneSummary.tsx`
  - componente semplice per mostrare un totale (non usato nello screen attuale).

- `./components/LoadingState.tsx`
  - varianti: `generic` / `table` / `heatmap`.

- `./components/ErrorView.tsx`
  - messaggio + helper + pulsante retry opzionale.

- `./components/EmptyState.tsx`
  - messaggio di empty localizzabile.

Riferimenti: `./components/*`

### `hooks/`

- `./hooks/useTeamStatistics.ts`
  - TanStack Query con `teamStatisticsKeys.stats(teamId, filter)`.
  - caching:
    - `staleTime`: 6h
    - `gcTime`: 24h
  - `retry: 1`.
  - tracking su cambio filtro: `Team.Statistics.Filter.Changed`.

- `./hooks/useShotHeatmap.ts`
  - TanStack Query con `teamStatisticsKeys.heatmap(teamId)`.
  - caching:
    - `staleTime`: 6h
    - `gcTime`: 12h
  - calcolo KDE in `useMemo` + override dinamico (riduce `resolution` e `kernelRadius` con molti punti).
  - tracking calcolo: `Team.Stats.Heatmap.Calculated`.

Riferimenti:

- `./hooks/useTeamStatistics.ts`
- `./hooks/useShotHeatmap.ts`

### `services/`

- `./services/queryKeys.ts`
  - `teamStatisticsKeys.root = ['team','statistics']`
  - `stats(teamId, filter)`
  - `heatmap(teamId)`

- `./services/schemas.ts`
  - `FilterSchema` e `TeamStatsRowSchema`.
  - util `normalizeTeamStatsRow` per coercion safe a `number | null`.
  - `ShotCoordinateSchema` e `ShotCoordinateListSchema`.

Riferimenti:

- `./services/queryKeys.ts`
- `./services/schemas.ts`

### `utils/`

- `./utils/heatmap.ts`
  - `convertCoordinates` (clamp 0..100 → coordinate schermo con padding).
  - `calculateKDEHeatmap` (KDE grid su field 350x300 con `resolution` e `kernelRadius`).
  - `getDensityColor` (gradient morbido + alpha).
  - `HEATMAP_CONFIG` + helper `scaleHeatmap`.

Riferimento: `./utils/heatmap.ts`

### `constants/`

- (rimosse: si usa `useAppTheme` per colori/spacing/font e `HEATMAP_CONFIG` per la heatmap).

---

## 5) Data flow (end-to-end)

1. `TeamStatisticsTabScreen(teamId, leagueId?)` monta.
2. Hook stats:
   - `useTeamStatistics(teamId)`
   - query key: `teamStatisticsKeys.stats(teamId, filter)`
   - query fn: `getTeamStats(teamId, filter)` → Supabase → Zod → `normalizeTeamStatsRow`.
3. Hook heatmap:
   - `useShotHeatmap(teamId)`
   - query key: `teamStatisticsKeys.heatmap(teamId)`
   - query fn: `getShotCoordinates(teamId)` → Supabase → filtro righe → Zod.
   - trasformazione: coordinate → punti schermo (`convertCoordinates`) → KDE (`calculateKDEHeatmap`).
4. UI:
   - loading stats → `LoadingState(table)`
   - error stats → `ErrorView` con retry
   - success stats → `StatsTable`
   - heatmap: loading → `LoadingState(heatmap)`, success → `Heatmap`

Riferimenti:

- `./screens/TeamStatisticsTabScreen.tsx`
- `./hooks/useTeamStatistics.ts`
- `./hooks/useShotHeatmap.ts`
- `./services/getTeamStats.ts`
- `./services/getShotCoordinates.ts`
- `./utils/heatmap.ts`

---

## 6) Convenzioni & pattern del modulo

- **Screen thin**: orchestration + UI states nello screen, logica in hook/service.
- **Query keys centralizzate**: `teamStatisticsKeys` in `./services/queryKeys.ts`.
- **Validazione runtime**: Zod in `./services/schemas.ts` per ridurre crash su payload inconsistenti.
- **Fail-soft su heatmap**:
  - tabella `ballcoordinates` mancante → ritorna `[]` (non blocca lo screen).
- **Performance**:
  - downsampling quando i punti sono tanti.
  - override dinamico di `resolution`/`kernelRadius` con dataset grandi.
  - rendering isobande (d3-contour) invece di disegnare ogni punto.

---

## 7) Testing

### Suite presente (file reali)

Nella cartella `./__tests__/` esistono test per:

- UI/components: `FiltersToggle`, `StatsTable`
- Hooks: `useTeamStatistics`, `useShotHeatmap`
- Services: `getTeamStats`, `getShotCoordinates`
- Utils: `heatmap` (convert/kde/color)

### Mappa test → feature

- `./__tests__/FiltersToggle.spec.tsx`
  - render etichette (Tutte/Casa/Trasferta)
  - `press` → `onChange('home')`

- `./__tests__/StatsTable.spec.tsx`
  - empty state quando stats null
  - formattazione possesso in %
  - formattazione interi senza decimali
  - formattazione medie con 2 decimali

- `./__tests__/useTeamStatistics.spec.tsx`
  - default filter `all` e ritorno `data`
  - cambio filtro via `setFilter('home')`

- `./__tests__/useShotHeatmap.spec.tsx`
  - derivazione densità non vuota e `maxDensity > 0`

- `./__tests__/getTeamStats.spec.ts`
  - happy path: ritorna riga validata
  - invalid filter → `null`

- `./__tests__/getShotCoordinates.spec.ts`
  - filtra coordinate nulle
  - valida schema e ritorna solo righe valide

- `./__tests__/heatmap.utils.spec.ts`
  - clamp/mapping `convertCoordinates`
  - `calculateKDEHeatmap` empty quando no points
  - `getDensityColor` intensità cresce con density
  - KDE con molti punti produce output non vuoto

### Suggerimenti per nuovi test utili

- Service `getShotCoordinates`:
  - caso tabella mancante (`relation-missing`, es. `PGRST301`/`42P01`) → ritorna `[]` e traccia `Team.Stats.Fetch.Heatmap.Empty`.
- Heatmap rendering:
  - smoke su `Heatmap` con `showLegend=false` e pochi punti.
- Screen-level:
  - test `TeamStatisticsTabScreen` su stati (loading/error/success) con hook mockati.

---

## 8) Appendice

### File map (file → ruolo)

| File                                     | Ruolo                                                                       |
| ---------------------------------------- | --------------------------------------------------------------------------- |
| `./index.ts`                             | API pubblica del modulo (barrel export screen + props)                      |
| `./screens/TeamStatisticsTabScreen.tsx`  | Screen thin: compone filtri + tabella + heatmap e gestisce loading/error    |
| `./hooks/index.ts`                       | Barrel hooks (`useTeamStatistics`, `useShotHeatmap`)                        |
| `./hooks/useTeamStatistics.ts`           | Hook stats: filtro locale + TanStack Query + analytics filtro               |
| `./hooks/useShotHeatmap.ts`              | Hook heatmap: query coordinate + downsampling + KDE + analytics performance |
| `./services/queryKeys.ts`                | Factory query keys TanStack Query                                           |
| `./services/schemas.ts`                  | Schemi Zod + normalizzatori (`normalizeTeamStatsRow`)                       |
| `./services/getTeamStats.ts`             | Service stats: Supabase tables per filtro + Zod + analytics                 |
| `./services/getShotCoordinates.ts`       | Service heatmap: Supabase `ballcoordinates` + fallback mancante + Zod       |
| `./utils/heatmap.ts`                     | Conversione coordinate + KDE + mapping colori + config heatmap              |
| `./components/FiltersToggle.tsx`         | Toggle filtro (all/home/away) con stile tab                                 |
| `./components/StatsTable.tsx`            | Tabella stats con grouping, formatting e colori top/bottom 5                |
| `./components/Heatmap.tsx`               | Render SVG heatmap con isobande (d3-contour) + overlay campo                |
| `./components/ShotZoneSummary.tsx`       | Mini summary (totale) — non usato nello screen attuale                      |
| `./components/LoadingState.tsx`          | Loading variants: generic/table/heatmap                                     |
| `./components/ErrorView.tsx`             | Error state con retry                                                       |
| `./components/EmptyState.tsx`            | Empty state generico                                                        |
| `./__tests__/FiltersToggle.spec.tsx`     | Test component toggle                                                       |
| `./__tests__/StatsTable.spec.tsx`        | Test component tabella (format/empty)                                       |
| `./__tests__/useTeamStatistics.spec.tsx` | Test hook stats                                                             |
| `./__tests__/useShotHeatmap.spec.tsx`    | Test hook heatmap                                                           |
| `./__tests__/getTeamStats.spec.ts`       | Test service stats                                                          |
| `./__tests__/getShotCoordinates.spec.ts` | Test service heatmap fetch                                                  |
| `./__tests__/heatmap.utils.spec.ts`      | Test utils heatmap                                                          |
