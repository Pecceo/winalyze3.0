# Player · Synopsis (Panoramica) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/player/synopsis`  
**Scopo:** implementa la tab **Panoramica** del giocatore: una vista “riassuntiva” composta da **cards statistiche**, **superpoteri**, **campo posizioni con rating**, e una sezione **PRO/CONTRO** generata da soglie semplici.

Cosa offre, in breve:

- Una screen pronta: `PlayerSynopsisTabScreen`.
- Un hook orchestratore `usePlayerSynopsis(playerId, playerPositionName?)` basato su **TanStack Query**.
- Servizi read-only su **Supabase** (`getOverviewStats`, `getDetailedStats`, `getSidelinedCount`, `getLineups`, `getMatchRatings`, `getSuperpowers`) con validazione runtime via **Zod** e fallback “fail-soft”.
- UI modulare: `StatsCards`, `SuperpowersList`, `PositionRatingsField`, `ProsCons` + stati base (`EmptyState`, `ErrorView`, `LoadingState`, oltre a skeleton dedicati per cards/campo).

**Quando usarlo**

- Quando vuoi una tab “overview” del giocatore con UX rapida: carichi i blocchi principali e mostri insight (superpoteri + pro/contro).
- Quando hai le viste/tabelle Supabase necessarie (vedi sezione servizi) e ti serve caching coerente via TanStack Query.

Riferimento: `./index.ts`

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- Orchestrazione dei dati per la tab Panoramica (overview + detailed + sidelined + superpowers + position ratings).
- Validazione locale dei parametri della screen con Zod (guard di input).
- Gestione di stati UI (loading/error/empty/success) e rendering dei componenti.
- Generazione Pro/Contro basata su soglie centralizzate (`THRESHOLDS`).
- Analytics e logging (eventi `Player.Synopsis.*`).

Non include (dal codice fornito):

- Navigazione (nessun `useNavigation` in questa screen): è una tab, non una route autonoma.
- Mutazioni (tutto read-only).

### Entry point (API pubblica)

L’entry point è `./index.ts`, che esporta:

- `PlayerSynopsisTabScreen` da `./screens/PlayerSynopsisTabScreen`
- Componenti UI (`StatsCards`, `SuperpowersList`, `ProsCons`, `PositionRatingsField`, `EmptyState`, `ErrorView`, `LoadingState`)
- Hook (`usePlayerSynopsis`, `usePositionRatings`)
- `queryKeys` e i servizi `get*`
- Tipi: `OverviewStats`, `DetailedStats`, `LineupRow`, `MatchRatingRow`

Import tipico:

```ts
import { PlayerSynopsisTabScreen } from '@/src/modules/player/synopsis';
```

Riferimento: `./index.ts`

---

## 3) Come si usa

### Screen

Screen principale: `PlayerSynopsisTabScreen` (`./screens/PlayerSynopsisTabScreen.tsx`).

Props (dal codice):

- `playerId: string` (**obbligatoria**)
- `playerPositionName?: string` (**opzionale**) — usata per personalizzare la generazione Pro/Contro (ruolo GK/DEF/MID/FWD).

La screen fa anche un **guard locale** dei parametri tramite `ParamsSchema`:

- `playerId` deve essere una stringa numerica (o un numero coerced), positiva.
- se invalidi → `EmptyState` + tracking `Player.Synopsis.InvalidParams`.

Feature flag gate:

- se `isPlayerSynopsisEnabled()` è false → `EmptyState messageKey="empty.disabled"` + tracking `Player.Synopsis.Disabled`.

Riferimenti:

- `./screens/PlayerSynopsisTabScreen.tsx`
- `./components/EmptyState.tsx`

### Hook

Hook orchestratore:

```ts
import { usePlayerSynopsis } from '@/src/modules/player/synopsis';

const { overview, detailed, sidelined, ratings, superpowers, prosCons, loading, error } =
  usePlayerSynopsis(playerId, playerPositionName);
```

Riferimento: `./hooks/usePlayerSynopsis.ts`

---

## 4) Architettura interna

### `screens/`

- `./screens/PlayerSynopsisTabScreen.tsx`
  - Orchestrazione UI + stati.
  - Param validation locale via `ParamsSchema`.
  - Usa `usePlayerSynopsis` per fetch dati.
  - Prefetch su mount (se overview/detailed non sono già in cache):
    - `queryKeys.overview(id)`
    - `queryKeys.detailed(id)`
    - `queryKeys.sidelinedCount(id)`
    - `queryKeys.superpowers(id)`
  - Stati:
    - loading: usa skeleton (`StatsCardsSkeleton`, `PositionRatingsFieldSkeleton`) e rende sezioni con placeholders.
    - error: `ErrorView`
    - empty: `EmptyState` (se non c’è né `overview.data` né `detailed.data`)
    - success: cards + superpowers + campo posizioni + pro/contro.

Riferimento: `./screens/PlayerSynopsisTabScreen.tsx`

### `hooks/`

- `./hooks/usePlayerSynopsis.ts`
  - 4 query principali (`useQuery`) con `staleTime` 20 min e `gcTime` 24h:
    - `overview`: `getOverviewStats` + `queryKeys.overview(playerId)`
    - `detailed`: `getDetailedStats` + `queryKeys.detailed(playerId)`
    - `sidelined`: `getSidelinedCount` + `queryKeys.sidelinedCount(playerId)`
    - `superpowers`: `getSuperpowers` + `queryKeys.superpowers(playerId)`
  - Ratings per posizione:
    - usa `usePositionRatings(playerId)` che combina `getLineups` + `getMatchRatings`.
  - Pro/Contro:
    - usa `useProsCons(detailed0, overview0, opts)` con thresholds e ruolo derivato da `playerPositionName`.
  - Analytics + logging: diversi `useEffect` con eventi `Player.Synopsis.*` e log `logger.*`.

Riferimento: `./hooks/usePlayerSynopsis.ts`

- `./hooks/usePositionRatings.ts`
  - Query `lineups` (30 min stale) → tabella `lineups` (fixture_id + formation_field + type_id).
  - Query `matchRatings` abilitata solo quando `fixtureIds.length > 0`:
    - queryKey usa `queryKeys.matchRatings(playerId, fixtureIds)` e un hash per accorciare la chiave.
    - `select` filtra rating invalidi (`rating <= 0`).
    - `placeholderData` mantiene dati precedenti.
  - Aggregazione in `PositionRating[]`:
    - interpreta `formation_field` come `row:col` e supporta anche `schema#row-col` se presente;
    - ricostruisce `colCount` dalla formazione del fixture (`lineups_home` / `lineups_away`);
    - normalizza le gare in trasferta specchiando le colonne sulle righe con 3+ slot;
    - raggruppa per slot tattico normalizzato (`"row:col:colCount"`) e calcola media voto e conteggio partite.

Riferimento: `./hooks/usePositionRatings.ts`

- `./hooks/useProsCons.ts`
  - Genera `ProsCons` in base a `DetailedStats` + `OverviewStats`.
  - Logica basata su soglie centralizzate `THRESHOLDS` e soglie per ruolo (`THRESHOLDS.byRole`).
  - Dedup per `title` per output più leggibile.

Riferimenti:

- `./hooks/useProsCons.ts`
- `./constants/thresholds.ts`

### `components/`

Componenti principali:

- `./components/StatsCards.tsx`
  - Griglia di card (`StatCard`) con entry animation (`react-native-reanimated`).

- `./components/SuperpowersList.tsx`
  - Lista bullet; in stato vuoto mostra:
    - errore + retry (se `error` e `onRetry`)
    - oppure “nessun superpotere”.

- `./components/PositionRatingsField.tsx`
  - Render di un campo verticale coerente con le schermate formazioni.
  - Mappa chiave posizione `"row:col:colCount"` su marker con rating medio e colore via `getRatingColor`.
  - Posiziona `ATTACCO` in alto e `DIFESA` in basso, usando `row` sull’asse verticale e `col` su quello orizzontale.

- `./components/ProsCons.tsx`
  - Due colonne PRO/CONTRO, con espansione on tap per vedere la descrizione.

Stati base:

- `./components/EmptyState.tsx`
- `./components/ErrorView.tsx`
- `./components/LoadingState.tsx`
- `./i18n/register.ts` (i18n locale, namespace `player.synopsis`)

Skeleton (usati dalla screen nella fase loading):

- `./components/StatsCardsSkeleton.tsx`
- `./components/PositionRatingsFieldSkeleton.tsx`

Riferimenti:

- `./components/StatsCards.tsx`
- `./components/SuperpowersList.tsx`
- `./components/PositionRatingsField.tsx`
- `./components/ProsCons.tsx`
- `./components/EmptyState.tsx`
- `./components/ErrorView.tsx`
- `./components/LoadingState.tsx`

### `services/`

Convenzioni comuni:

- Tutti i servizi leggono dal Supabase client via `getSupabaseClient()`.
- Fail-soft: in molti casi ritornano `[]` / `0` invece di propagare errori.
- Validazione per riga via Zod `safeParse`.
- Gestione “tabella mancante” in dev: `relation-missing` (es. `42P01`) → warning + fallback.

Servizi:

- `./services/getOverviewStats.ts`
  - source: `player_stats_overview`
  - output: `OverviewStats[]` (schema `OverviewStatsSchema`).

- `./services/getDetailedStats.ts`
  - source: `player_stats_detailed`
  - output: `DetailedStats[]`.

- `./services/getSidelinedCount.ts`
  - source: `player_sidelined` (count exact, head).
  - output: `number`.

- `./services/getLineups.ts`
  - source: `lineups` (`fixture_id, formation_field, type_id`) + metadata fixture per modulo casa/trasferta.
  - output: `LineupRow[]`.

- `./services/getMatchRatings.ts`
  - source: `player_stats_match` (`fixture_id, rating`) con `.in('fixture_id', fixtureIds)`.
  - output: `MatchRatingRow[]`.

- `./services/getSuperpowers.ts`
  - source: `player_general_stats` + join `players`/`leagues` (ranking Top 10 campionato + Top 5 leghe EU).
  - output: `string[]` (frasi “superpoteri”) validato con `SuperpowerListSchema`.

Chiavi TanStack Query:

- `./services/queryKeys.ts`
  - `overview(playerId)` / `detailed(playerId)` / `sidelinedCount(playerId)` / `lineups(playerId)` / `matchRatings(playerId, fixtureIds)` / `superpowers(playerId)`

Schemi Zod:

- `./services/schemas.ts`
  - `OverviewStatsSchema`, `DetailedStatsSchema`, `LineupRowSchema`, `MatchRatingRowSchema`, `SuperpowerListSchema`

### `constants/` e `utils/`

- `./constants/ui.ts`: palette, spacing, shadows locali al modulo.
- `./constants/thresholds.ts`: soglie per generazione Pro/Contro (anche per ruolo).
- `./constants/statLabels.ts`: mapping label per chiavi statistiche (usato per messaggi superpoteri).
- `./utils/field.ts`: `getRatingColor(rating)` → colore per la UI del campo.

---

## 5) Dati e “contract” (forme dati)

### Output principali (tipi)

- `OverviewStats` (`./services/schemas.ts`)
  - include `matches_played`, `minutes_played_avg`, `rating_avg`, `goals_avg`, `assists_avg`, `saves_avg`, e total (`total_goals`, `total_assists`, `total_yellow_cards`, `total_red_cards`).

- `DetailedStats` (`./services/schemas.ts`)
  - include metriche “di dettaglio”: contrasti, falli, duelli, dribbling, passaggi, recuperi, palle perse, ecc.

- `LineupRow` (`./services/schemas.ts`)
  - `formation_field: string` nel formato `"row:col"` (o `"schema#row-col"` se presente)
  - `fixture_id: string`
  - `type_id: number` per filtrare difensivamente i titolari

- `MatchRatingRow` (`./services/schemas.ts`)
  - `fixture_id: string`
  - `rating: number` (finite e `> 0`)

Tipi pubblici: re-export in `./types/index.ts`.

### Edge cases gestiti (dal codice)

- Feature flag off → `EmptyState("empty.disabled")`.
- Parametri invalidi → `EmptyState` + log warn.
- Tabelle mancanti in dev (`relation-missing`, es. `42P01`) per overview/detailed/lineups/superpowers → fallback senza crash.
- Rating/fixture vuoti → niente aggregazione, componenti mostrano fallback/empty.

---

## 6) Testing

Test presenti in `./__tests__/`:

- `usePlayerSynopsis.test.ts`
  - Smoke test “shape” dell’hook con servizi mockati.

- `services.test.ts`
  - Test di fallback/robustezza dei servizi (non valida il layer Supabase).

- `PlayerSynopsisTabScreen.test.tsx`
  - Smoke test rendering della screen con hook mockato.
  - Test guard parametri: `playerId="abc"` → `EmptyState`.

- `PositionRatingsField.test.tsx` + `PositionRatingsField.snapshot.test.tsx`
  - Render griglia e formattazione testo `"avg (count)"` (locale it-IT).

- `SuperpowersList.struct.test.tsx`
  - Retry button in errore e chiamata `onRetry`.

- `components.test.tsx`
  - (Presente nella cartella; focus tipicamente su render base dei componenti.)

- `useProsCons.role.test.ts`
  - (Presente nella cartella; focus su variazioni soglie per ruolo.)

Riferimenti:

- `./__tests__/usePlayerSynopsis.test.ts`
- `./__tests__/services.test.ts`
- `./__tests__/PlayerSynopsisTabScreen.test.tsx`
- `./__tests__/PositionRatingsField.test.tsx`
- `./__tests__/PositionRatingsField.snapshot.test.tsx`
- `./__tests__/SuperpowersList.struct.test.tsx`
- `./__tests__/components.test.tsx`
- `./__tests__/useProsCons.role.test.ts`

---

## 7) File map (dove trovare cosa)

- API pubblica (barrel): `./index.ts`
- Screen: `./screens/PlayerSynopsisTabScreen.tsx`
- Hook orchestratore: `./hooks/usePlayerSynopsis.ts`
- Ratings posizioni: `./hooks/usePositionRatings.ts`
- Pro/Contro: `./hooks/useProsCons.ts`
- Servizi Supabase:
  - `./services/getOverviewStats.ts`
  - `./services/getDetailedStats.ts`
  - `./services/getSidelinedCount.ts`
  - `./services/getLineups.ts`
  - `./services/getMatchRatings.ts`
  - `./services/getSuperpowers.ts`
  - `./services/queryKeys.ts`
  - `./services/schemas.ts`
- UI:
  - `./components/StatsCards.tsx`
  - `./components/SuperpowersList.tsx`
  - `./components/PositionRatingsField.tsx`
  - `./components/ProsCons.tsx`
  - `./components/EmptyState.tsx`
  - `./components/ErrorView.tsx`
  - `./components/LoadingState.tsx`
  - `./i18n/register.ts`
- Constants/Utils:
  - `./constants/ui.ts`
  - `./constants/thresholds.ts`
  - `./constants/statLabels.ts`
  - `./utils/field.ts`

---

## 8) Note e convenzioni del repo

- Il modulo usa TanStack Query e si appoggia a `getSupabaseClient()` (`@/core/supabase`). In assenza di client, i servizi ritornano fallback (liste vuote o `0`).
- I servizi gestiscono (in vari punti) la tabella mancante in dev con `relation-missing` (es. `42P01`) e non fanno crashare la UI.
- Come già visto in altri moduli del repo: anche con suite PASS, il comando può chiudere `exit 1` per via del **global coverage threshold** configurato in Jest (blocco “strutturale” del repo, non specifico del modulo).
