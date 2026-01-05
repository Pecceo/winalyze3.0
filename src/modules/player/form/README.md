# Player · Form (Forma giocatore) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/player/form`  
**Scopo:** mostrare la **forma recente** di un giocatore come lista di partite, con **stati UI** (loading/error/empty), **feature flag** e fetch dati via **TanStack Query**.

Cosa offre, in breve:

- Una screen pronta: `PlayerFormTabScreen`.
- Un hook `usePlayerForm(...)` basato su **TanStack Query** che fa fetch (`getPlayerFormMatches`) e applica una `select` per **ordinamento** e filtro “ultime N settimane”.
- Un servizio `getPlayerFormMatches` che interroga Supabase (view/tabella `player_form_matches`), valida i dati con **Zod** (`MatchItem`) e normalizza scartando righe invalide.
- UI modulare: `MatchesList` (lista virtualizzata), `MatchCard` (card partita), e stati `LoadingState`/`ErrorView`/`EmptyState`.

**Quando usarlo**

- Quando vuoi una tab “Forma” per un player, basata su una vista Supabase che restituisce match + opponent + rating + eventuale sidelined.
- Quando vuoi caching coerente via chiavi TanStack Query (`queryKeys.player.form.matches(playerId)`).

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- Orchestrazione UI per la tab “Forma” (`PlayerFormTabScreen`).
- Fetch dei match della forma da Supabase (`getPlayerFormMatches`).
- Validazione runtime con Zod (`MatchItem`) e scarto righe invalide.
- Caching/Retry/stale-time via TanStack Query (`usePlayerForm`).
- Componenti presentazionali per lista+card e stati.
- Integrazioni trasversali (dal codice):
  - analytics `track(...)`
  - feature flag `isPlayerFormEnabled()`
  - i18n `pf(...)` (namespace `player.form`)
  - logger `logger`.

Non include (dal codice fornito):

- Una navigazione “hard-coded” expo-router: `MatchCard` usa `useNavigation()` e naviga a `'MatchDetail'` (nome route da allineare al navigator dell’app).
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
- `teamId?: string | number | null | undefined` (**opzionale**) — usata solo per analytics e come filtro nel servizio (quando presente).

Comportamento:

- Se `isPlayerFormEnabled()` è false → mostra `EmptyState` con copy dedicata e non chiama l’hook.
- Se enabled → chiama `usePlayerForm({ playerId, teamId, filterRecentWeeks: 8 })`.

Riferimento: `./screens/PlayerFormTabScreen.tsx`

### Hook

Uso tipico (interno o riusabile):

```ts
import { usePlayerForm } from '@/src/modules/player/form';

const q = usePlayerForm({ playerId, teamId, filterRecentWeeks: 8 });
// q.data, q.isLoading, q.isError, q.error, ...
```

Note:

- `queryKey`: `queryKeys.player.form.matches(playerId)` (`./services/queryKeys.ts`).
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
    - disabled → `EmptyState`
    - loading → `LoadingState`
    - error → `ErrorView` (con `details` da `error.message`)
    - empty → `EmptyState`
    - success → header + `MatchesList`
  - Analytics:
    - `Player.Form.Opened`
    - `Player.Form.Disabled`
    - `Player.Form.Rendered`
    - `Player.Form.Fetch.Empty` (quando data è vuota)

Riferimento: `./screens/PlayerFormTabScreen.tsx`

### `hooks/`

- `./hooks/usePlayerForm.ts`
  - `useQuery<TMatchItem[], Error>`.
  - Query function → `getPlayerFormMatches({ playerId, teamId, signal })`.
  - `onSuccess` → track success/empty.
  - `select`:
    - sort by date (desc)
    - optional filter by last `filterRecentWeeks`

Riferimento: `./hooks/usePlayerForm.ts`

### `services/`

- `./services/queryKeys.ts`
  - `queryKeys.player.form.matches(playerId) = ['player', String(playerId), 'form', 'matches']`.

- `./services/getPlayerFormMatches.ts`
  - Recupera il client con `getSupabaseClient()` (throw se non inizializzato).
  - Query:
    - `from('player_form_matches')`
    - `.eq('player_id', playerId)`
    - tenta una `select('id,date,opponent,rating,isHomeTeam,sidelined')`
    - `.order('date', { ascending: false })`
    - se `teamId` presente → `.eq('team_id', teamId)`
  - Fallback: se la select esplicita fallisce → riprova con `select('*')`.
  - Validazione: `MatchItem.parse(row)` e scarto righe invalide (warn).
  - Error handling:
    - se `signal?.aborted` → ritorna `[]`
    - error Supabase → throw

- `./services/schemas.ts`
  - Schemi Zod:
    - `MatchItem` = shape normalizzata consumata dalla UI (con `opponent`, `rating`, `isHomeTeam`, `sidelined`)
  - Tipi esportati: `TMatchItem`, ecc.

Riferimenti:
- `./services/queryKeys.ts`
- `./services/getPlayerFormMatches.ts`
- `./services/schemas.ts`

### `components/`

- `./components/MatchesList.tsx`
  - Lista virtualizzata (`VirtualList` da `@/shared/list/VirtualList`).
  - `estimatedItemSize` e `getItemLayout` (ottimizzazione scroll).
  - Render item → `MatchCard`.

- `./components/MatchCard.tsx`
  - Card tappabile con logo opponent (`expo-image`), nome, rating (colorato), meta (casa/trasferta + data), badge sidelined.
  - Navigazione: `useNavigation().navigate('MatchDetail', { matchId: item.id })`.

- `./components/LoadingState.tsx`, `./components/ErrorView.tsx`, `./components/EmptyState.tsx`
  - Stati UI, con styling coerente (`colors`, `spacing`) e copie via i18n modulo (`pf(...)`).

Riferimenti:
- `./components/MatchesList.tsx`
- `./components/MatchCard.tsx`
- `./components/LoadingState.tsx`
- `./components/ErrorView.tsx`
- `./components/EmptyState.tsx`

### `i18n/`

- `./i18n/{it,en}.json` → dizionari del modulo.
- `./i18n/register.ts` → registrazione lazy (namespace `player.form`, helper `pf`).

### `constants/`

- `./constants/ui.ts` → palette e spaziature.
- `./constants/injuries.ts` → `injuryTranslations: Record<number, string>` (mappa id → label).

Riferimenti:
- `./i18n/register.ts`
- `./constants/ui.ts`
- `./constants/injuries.ts`

### `utils/`

- `./utils/date.ts` → `formatMatchDate(input)` (dd/MM/yyyy) con fallback su input invalido.
- `./utils/rating.ts` → `getRatingColor(rating)` e `isPerfectRating(rating)`.

Riferimenti:
- `./utils/date.ts`
- `./utils/rating.ts`

---

## 5) Data flow (dati → UI)

1. `PlayerFormTabScreen` riceve `playerId` e `teamId`.
2. Se feature enabled → chiama `usePlayerForm({ playerId, teamId, filterRecentWeeks: 8 })`.
3. `usePlayerForm` esegue la query con key `queryKeys.player.form.matches(playerId)`.
4. La queryFn chiama `getPlayerFormMatches` che:
   - interroga Supabase (`player_form_matches`)
   - valida le righe con `MatchItem` (Zod)
   - restituisce `TMatchItem[]`
5. `usePlayerForm.select` ordina e filtra i match.
6. `PlayerFormTabScreen` renderizza:
   - loading/error/empty oppure
   - header + `MatchesList`.
7. `MatchesList` renderizza `MatchCard` per ogni item.
8. `MatchCard` gestisce press → `navigation.navigate('MatchDetail', { matchId })`.

---

## 6) Convenzioni e scelte implementative

- **Thin screen**: la logica di fetch/caching sta nel hook e nel service; la screen si limita a orchestrare stati.
- **TanStack Query**:
  - key factory centralizzata (`queryKeys`).
  - `staleTime` lungo (6h) per dati non iper dinamici.
  - `retry` leggero (1) per resilienza.
  - `select` usata per trasformazioni pure (sort/filter) mantenendo `queryFn` focalizzata sul fetch.
- **Zod come guardrail**: `MatchItem.parse` è usato come validazione forte; righe invalide vengono scartate (warn) per robustezza.
- **Supabase fallback**: se `select('...')` fallisce, fallback a `select('*')` (utile se la view restituisce oggetti annidati non compatibili con la select esplicita).
- **Analytics**: eventi in screen e hook per tracciare open/render/fetch.

---

## 7) Testing

Test presenti in `./__tests__/` (mappa “cosa copre cosa”):

- `components.ErrorView.test.tsx` → render e copy/styling base di `ErrorView`.
- `components.LoadingState.test.tsx` → render di `LoadingState`.
- `components.MatchCard.test.tsx` → rendering della card (opponent, rating, meta).
- `components.MatchCard.navigation.test.tsx` → comportamento di navigazione su press (route `'MatchDetail'`).
- `components.MatchesList.test.tsx` → rendering lista e integrazione con `MatchCard`.
- `screens.PlayerFormTabScreen.flag.test.tsx` → gating feature flag (`isPlayerFormEnabled`).
- `screens.PlayerFormTabScreen.test.tsx` → stati UI (loading/error/empty/success).
- `usePlayerForm.hook.test.ts` → comportamento del hook (query config, success/empty, ecc.).
- `usePlayerForm.select.test.ts` → logica `select` (sort e filtro settimane).
- `getPlayerFormMatches.test.ts` → servizio Supabase + validazione Zod + fallback select.

Riferimento cartella: `./__tests__/`

---

## 8) File map

- `index.ts` — API pubblica del modulo.
- `screens/PlayerFormTabScreen.tsx` — screen orchestratrice.
- `hooks/usePlayerForm.ts` — hook TanStack Query.
- `services/getPlayerFormMatches.ts` — fetch Supabase + Zod.
- `services/queryKeys.ts` — factory query keys.
- `services/schemas.ts` — Zod schemas + tipi.
- `components/` — UI (lista/card + stati).
- `constants/` — i18n keys, UI tokens, mapping injuries.
- `utils/` — date/rating helpers.
- `types/index.ts` — re-export tipi pubblici.
