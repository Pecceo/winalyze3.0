# Player · Form (Forma giocatore) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/player/form`  
**Scopo:** mostrare la **forma recente** di un giocatore come lista di partite, con **stati UI** (loading/error/empty), **feature flag** e fetch dati via **TanStack Query**.

> **Redesign bold/sportivo:** in cima ci sono i controlli **segmentati** (limite + filtro presenze), poi una testata con **media voto colorata**, stato trend e `Top` compatto. Lo sparkline `FormTrend` mostra tutte le barre in scroll orizzontale quando il limite è `Tutte`; il riepilogo Titolare/Sub/Out diventa una barra di impiego proporzionale. Le `MatchCard` mostrano l'**esito V/N/P** e usano colori-tema unificati.

Cosa offre, in breve:

- Una screen pronta: `PlayerFormTabScreen`.
- Un hook `usePlayerForm(...)` basato su **TanStack Query** che fa fetch (`getPlayerFormMatches`) e applica una `select` per **ordinamento** e filtro “ultime N settimane”.
- Un servizio `getPlayerFormMatches` che interroga Supabase (tabelle `fixtures`, `lineups`, `player_stats_match`, `sidelined`), valida i dati con **Zod** e normalizza la forma del match.
- UI modulare: `FormHeader` (riepilogo + sparkline + controlli), `FormTrend` (andamento voti), `MatchesList` (FlatList), `MatchCard` (card partita con esito V/N/P), `PlayerMatchStatsModal` e stati `LoadingState`/`AppEmptyState`/`AppErrorState`.

**Quando usarlo**

- Quando vuoi una tab “Forma” per un player, basata su fixtures reali della squadra con stato presenze (titolare/sub/assenza).
- Quando vuoi caching coerente via chiavi TanStack Query (`queryKeys.player.form.matches(playerId)`).

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- Orchestrazione UI per la tab “Forma” (`PlayerFormTabScreen`).
- Fetch dei match della forma da Supabase (`getPlayerFormMatches`).
- Validazione runtime con Zod (`FixtureRow`, `PlayerFormMatch`) e scarto righe invalide.
- Caching/Retry/stale-time via TanStack Query (`usePlayerForm`).
- Componenti presentazionali per lista+card e stati.
- Integrazioni trasversali (dal codice):
  - analytics `track(...)`
  - feature flag `isPlayerFormEnabled()`
  - i18n `pf(...)` (namespace `player.form`)
  - logger `logger`.

Non include (dal codice fornito):

- Mutazioni: è un modulo read-only.

### Entry point (API pubblica)

L’entry point del modulo è `./index.ts`, che esporta:

- `PlayerFormTabScreen` da `./screens/PlayerFormTabScreen`
- `usePlayerForm` da `./hooks/usePlayerForm`
- i tipi (`export * from './types'`)
- componenti DX riutilizzabili: `MatchesList`, `MatchCard`

**Import:**

```ts
import { PlayerFormTabScreen, usePlayerForm } from '@/src/modules/player/form';
```

Riferimento: `./index.ts`

---

## 3) Come si usa

### Screen

La screen principale è `PlayerFormTabScreen` (`./screens/PlayerFormTabScreen.tsx`).

Props (dal codice):

- `playerId: string` (**obbligatoria**)
- `teamId?: string | number | null | undefined` (**opzionale** come prop, **ma richiesto per mostrare i match**): se `teamId` è assente/null/'' il servizio `getPlayerFormMatches` salta la query e restituisce `[]`, quindi la screen non mostra partite e le analytics relative alla squadra vengono omesse.

Comportamento:

- Se `isPlayerFormEnabled()` è false → mostra `AppEmptyState` con copy dedicata e non chiama l’hook.
- Se enabled → chiama `usePlayerForm({ playerId, teamId })`.

Riferimento: `./screens/PlayerFormTabScreen.tsx`

### Hook

Uso tipico (interno o riusabile):

```ts
import { usePlayerForm } from '@/src/modules/player/form';

const q = usePlayerForm({ playerId, teamId });
// q.data, q.isLoading, q.isError, q.error, ...
```

Note:

- `queryKey`: `queryKeys.player.form.matches(playerId, teamId)` (`./services/queryKeys.ts`).
- `staleTime`: 6 ore.
- `retry`: 1 (delay 1000ms).
- `select`: ordina per `date` decrescente e, se richiesto, filtra alle ultime N settimane.

Riferimento: `./hooks/usePlayerForm.ts`

### Servizio

Uso a basso livello:

```ts
import { getPlayerFormMatches } from '@/src/modules/player/form/services/getPlayerFormMatches';

const rows = await getPlayerFormMatches({ playerId, teamId: null });
```

Riferimento: `./services/getPlayerFormMatches.ts`

---

## 4) Architettura interna

### `screens/`

- `./screens/PlayerFormTabScreen.tsx`
  - Thin screen.
  - Gate su feature flag (`isPlayerFormEnabled`).
  - Stati UI:
    - disabled → `AppEmptyState`
    - loading → `LoadingState`
    - error → `AppErrorState` (con `details` da `error.message`)
    - empty → `AppEmptyState`
    - success → header + `MatchesList`
  - Analytics:
    - `Player.Form.Opened`
    - `Player.Form.Disabled`
    - `Player.Form.Rendered`
    - `Player.Form.Fetch.Empty` (quando data è vuota)

Riferimento: `./screens/PlayerFormTabScreen.tsx`

### `hooks/`

- `./hooks/usePlayerForm.ts`
  - `useQuery<TPlayerFormMatch[], Error>`.
  - Query function → `getPlayerFormMatches({ playerId, teamId, signal })`.
  - `onSuccess` → track success/empty.
  - `select`:
    - sort by date (desc)
    - optional filter by last `filterRecentWeeks`

Riferimento: `./hooks/usePlayerForm.ts`

### `services/`

- `./services/queryKeys.ts`
  - `queryKeys.player.form.matches(playerId, teamId) = ['player', String(playerId), 'form', 'matches', String(teamId ?? 'all')]`.

- `./services/getPlayerFormMatches.ts`
  - Recupera il client con `getSupabaseClient()` (throw se non inizializzato).
  - Query:
    - `fixtures` (tutte le partite della squadra)
    - `lineups` (tipo presenza per player/team)
    - `player_stats_match` (rating/minuti giocati)
    - `sidelined` (assenze per infortunio/squalifica)
  - Mappa le informazioni in `PlayerFormMatch` con stato presenza (`starter/substitute/bench/sidelined/upcoming`).
  - Validazione: `FixtureRow` e `PlayerFormMatch` (Zod).

- `./services/schemas.ts`
  - Schemi Zod:
    - `FixtureRow`, `LineupRow`, `PlayerMatchStatsRow`, `SidelinedRow`
    - `PlayerFormMatch` = fixture arricchita con rating/minuti + appearance
  - Tipi esportati: `TPlayerFormMatch`, ecc.

Riferimenti:

- `./services/queryKeys.ts`
- `./services/getPlayerFormMatches.ts`
- `./services/schemas.ts`

### `components/`

- `./components/MatchesList.tsx`
  - FlatList per match.
  - Render item → `MatchCard`.

- `./components/MatchCard.tsx`
  - Card tappabile con logo opponent (`expo-image`), nome, rating (colorato), meta (casa/trasferta + data), badge presenze.

- `./components/PlayerMatchStatsModal.tsx`
  - Modal con tutte le statistiche della partita (`player_stats_match`).

- `./components/LoadingState.tsx`
  - Stato UI loading, con styling coerente via theme centralizzato.

Riferimenti:

- `./components/MatchesList.tsx`
- `./components/MatchCard.tsx`
- `./components/LoadingState.tsx`
- `./components/PlayerMatchStatsModal.tsx`

### `i18n/`

- `./i18n/{it,en}.json` → dizionari del modulo.
- `./i18n/register.ts` → registrazione lazy (namespace `player.form`, helper `pf`).

### `constants/`

- `./constants/injuries.ts` → `injuryTranslations: Record<number, string>` (mappa id → label).

Riferimenti:

- `./i18n/register.ts`
- `./constants/injuries.ts`

### `utils/`

- `./utils/date.ts` → `formatMatchDate(input)` (dd/MM/yyyy) con fallback su input invalido.
- `./utils/rating.ts` → `getRatingColor(rating)`/`isPerfectRating(rating)` (legacy hex) + `getRatingTier`/`getRatingTierColor(rating, palette)` (coi token del tema, usati da card/sparkline/header).
- `./utils/outcome.ts` → `getMatchOutcome(match, teamId)` → `'win' | 'draw' | 'loss' | null` (esito dal punto di vista della squadra del giocatore).

Riferimenti:

- `./utils/date.ts`
- `./utils/rating.ts`

---

## 5) Data flow (dati → UI)

1. `PlayerFormTabScreen` riceve `playerId` e `teamId`.
2. Se feature enabled → chiama `usePlayerForm({ playerId, teamId })`.
3. `usePlayerForm` esegue la query con key `queryKeys.player.form.matches(playerId, teamId)`.
4. La queryFn chiama `getPlayerFormMatches` che:
   - interroga `fixtures`, `lineups`, `player_stats_match`, `sidelined`
   - valida le righe con `FixtureRow`/`PlayerFormMatch` (Zod)
   - restituisce `TPlayerFormMatch[]`
5. `usePlayerForm.select` ordina (e opzionalmente filtra) i match.
6. `PlayerFormTabScreen` renderizza:
   - loading/error/empty oppure
   - header + `MatchesList` + `PlayerMatchStatsModal`.
7. `MatchesList` renderizza `MatchCard` per ogni item.
8. Tap su `MatchCard` → apre `PlayerMatchStatsModal` con `player_stats_match`.

---

## 6) Convenzioni e scelte implementative

- **Thin screen**: la logica di fetch/caching sta nel hook e nel service; la screen si limita a orchestrare stati.
- **TanStack Query**:
  - key factory centralizzata (`queryKeys`).
  - `staleTime` lungo (6h) per dati non iper dinamici.
  - `retry` leggero (1) per resilienza.
  - `select` usata per trasformazioni pure (sort/filter) mantenendo `queryFn` focalizzata sul fetch.
- **Zod come guardrail**: validazione delle righe prima del rendering per robustezza.
- **Analytics**: eventi in screen e hook per tracciare open/render/fetch.

---

## 7) Testing

Test presenti in `./__tests__/` (mappa “cosa copre cosa”):

- `components.ErrorView.test.tsx` → render e copy/styling base di `AppErrorState`.
- `components.LoadingState.test.tsx` → render di `LoadingState`.
- `components.MatchCard.test.tsx` → rendering della card (opponent, rating, meta + badge).
- `components.MatchCard.navigation.test.tsx` → comportamento di press (callback).
- `components.MatchesList.test.tsx` → rendering lista e integrazione con `MatchCard`.
- `components.PlayerMatchStatsModal.test.tsx` → rendering modal statistiche partita.
- `screens.PlayerFormTabScreen.flag.test.tsx` → gating feature flag (`isPlayerFormEnabled`).
- `screens.PlayerFormTabScreen.test.tsx` → stati UI (loading/error/empty/success).
- `usePlayerForm.hook.test.ts` → comportamento del hook (query config, success/empty, ecc.).
- `usePlayerForm.select.test.ts` → logica `select` (sort e filtro settimane).
- `getPlayerFormMatches.test.ts` → servizio Supabase + validazione Zod.

Riferimento cartella: `./__tests__/`

---

## 8) File map

- `index.ts` — API pubblica del modulo.
- `screens/PlayerFormTabScreen.tsx` — screen orchestratrice.
- `hooks/usePlayerForm.ts` — hook TanStack Query.
- `hooks/usePlayerMatchStats.ts` — hook stats partita per modal.
- `services/getPlayerFormMatches.ts` — fetch Supabase + Zod.
- `services/getPlayerMatchStats.ts` — fetch stats singola partita.
- `services/queryKeys.ts` — factory query keys.
- `services/schemas.ts` — Zod schemas + tipi.
- `components/` — UI (lista/card + modal).
- `constants/` — mapping injuries.
- `utils/` — date/rating helpers.
- `types/index.ts` — re-export tipi pubblici.
