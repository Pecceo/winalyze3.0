# Leagues · Referee (Arbitri) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/leagues/referee`  
**Scopo:** mostrare la tab **Arbitri** di una lega, con **fetch TanStack Query**, **sorting** su colonne statistiche, **card medie di lega** (fouls/yellow/red), **stati UI** (loading/error/empty) e **navigazione** al dettaglio arbitro.

Cosa offre, in breve:

- Una screen pronta: `RefereeScreen` (export pubblico del modulo).
- Un hook `useReferees(leagueId)` che gestisce fetch, sorting e calcolo delle medie di lega.
- Un service `getRefereesByLeague` con fetch da **Supabase**, validazione **Zod**, adapter raw→domain, timeout e abort.
- UI modulare: `LeagueAveragesCard`, `RefereeTable`, `LoadingState`; stati empty/error delegati a `AppEmptyState` e `AppErrorState` (shared) con copy dedicata per stats mancanti.
- i18n “locale modulo” con namespace dedicato (`leagues.referee`) e registrazione runtime.

**Quando usarlo**

- Quando vuoi mostrare arbitri e statistiche medie per una lega, con una tabella ordinabile.
- Quando i dati arbitri arrivano da Supabase (tabella `referees` + join `referee_statistics`) e/o da RPC `referees_by_league` (se disponibile).
- Quando vuoi mantenere il modulo autonomo (i18n locale + tokens locali).

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- Recupero arbitri a partire da `leagueId`.
  - Strategia principale: lookup `country` dalla tabella `leagues`, poi query su `referees` filtrata per `country_id` con join `referee_statistics`.
  - Strategia alternativa (best-effort): tentativo RPC `referees_by_league` (se esiste e valida Zod).
- Validazione runtime dei payload con Zod (`RawRefereeListSchema`) e mapping al dominio (`adaptReferees`).
- Timeout interno (8s) con messaggio dedicato, distinzione abort vs timeout.
- Cache in-memory per lookup `leagueId -> country` per ridurre round-trip.
- Sorting client-side e calcolo medie (pesate per partite).
- UI:
  - stato disabled via feature flag `isLeaguesOfficialsEnabled`.
  - loading / error / empty (empty “no stats” se i referee esistono ma senza partite/stats).
  - tabella ordinabile e pull-to-refresh.
  - navigazione via `expo-router` verso `/referee/[id]`.

Non include (dal codice fornito):

- Mutazioni (solo read).
- Invalidation automatica (nessuna mutate nel modulo).
- Dettaglio arbitro (questa screen naviga a `/referee/${id}`, ma il dettaglio è esterno al modulo).

### Entry point (API pubblica)

L’entry point del modulo è `./index.ts`, che esporta:

- `RefereeScreen` da `./screens/RefereeScreen`

**Import:**

```ts
import { RefereeScreen } from '@/src/modules/leagues/referee';
```

Riferimento: `./index.ts`

---

## 3) Come si usa

### Navigazione / Screen

La screen principale è `RefereeScreen` (`./screens/RefereeScreen.tsx`).

Props disponibili (dal codice):

- `leagueId: string` (**obbligatoria**) — usata per fetch e analytics.

Comportamento rilevante:

- Registra i bundle i18n del modulo all’avvio: `registerRefereeI18n()`.
- Feature gate:
  - se `isLeaguesOfficialsEnabled()` è false → mostra testo “disabled” localizzato.
- Stati gestiti via `QueryState` (shared):
  - `isLoading` → `LoadingState`
  - `errorMessage` → `AppErrorState` con retry `refetch` (timeout con messaggio dedicato; abort ignorato)
  - `sortedReferees.length === 0` → `AppEmptyState` con copy diversa se i referee esistono ma senza stats
  - success → `LeagueAveragesCard` + `RefereeTable`
- Navigazione:
  - press su riga arbitro → `router.push(/referee/${id})` + tracking.

Esempio realistico:

```tsx
import { RefereeScreen } from '@/src/modules/leagues/referee';

export function LeagueTabReferee({ leagueId }: { leagueId: string }) {
  return <RefereeScreen leagueId={leagueId} />;
}
```

Riferimento: `./screens/RefereeScreen.tsx`

### Uso di hook/servizi (se ti serve integrarli altrove)

Hook (uso interno, ma riusabile):

```ts
import { useReferees } from '@/src/modules/leagues/referee/hooks/useReferees';

const s = useReferees(leagueId);
// s.sortedReferees, s.averages, s.setSort, s.refetch, ...
```

Servizio (basso livello):

```ts
import { getRefereesByLeague } from '@/src/modules/leagues/referee/services/queries';

const refs = await getRefereesByLeague(leagueId);
```

Requisiti/dipendenze funzionali:

- `leagueId` deve essere truthy: la query è abilitata con `enabled: Boolean(leagueId)`.
- Deve esistere un Supabase client inizializzato (`getSupabaseClient()`), altrimenti `getRefereesByLeague` lancia errore.

Riferimenti:
- `./hooks/useReferees.ts`
- `./services/queries.ts`

---

## 4) Architettura interna

### `screens/`

- `./screens/RefereeScreen.tsx`
  - Orchestratore UI + dati.
  - Responsabilità:
    - Feature flag gate (`isLeaguesOfficialsEnabled`).
    - Registrazione i18n locale modulo (`registerRefereeI18n`).
    - Stati UI (loading/error/empty/success).
    - Wiring:
      - `LeagueAveragesCard` (mostra le medie)
      - `RefereeTable` (tabella ordinabile)
    - Analytics:
      - `Leagues.Referee.Opened`
      - `Leagues.Referee.Navigate.Referee`

Riferimento: `./screens/RefereeScreen.tsx`

### `components/`

Componenti principali e responsabilità:

- `./components/LeagueAveragesCard.tsx`
  - Card con medie: falli / gialli / rossi.
  - Copie localizzate via `t(..., { ns })`.

- `./components/RefereeTable.tsx`
  - Tabella “orizzontale” (ScrollView) con `FlatList`.
  - Header ordinabile per colonne (`onSort(col)`).
  - Pull-to-refresh con `RefreshControl` (se `onRefresh` presente).
  - Mostra `ActivityIndicator` quando `refreshing` è true.
  - testID:
    - `testID="referee-table"`
    - `testID="referee-row-${id}"` per riga.

- `./components/LoadingState.tsx`
  - Skeleton/loading view.

- Stati empty/error vengono forniti dai componenti shared `AppEmptyState` e `AppErrorState` (non presenti nel modulo, usati da `RefereeScreen` tramite `QueryState`, con copy “no stats” quando i referee sono presenti ma privi di partite).

Riferimenti:
- `./components/LeagueAveragesCard.tsx`
- `./components/RefereeTable.tsx`
- `./components/LoadingState.tsx`

### `hooks/`

- `./hooks/useReferees.ts`
  - Incapsula TanStack Query (`useQuery`).
  - Cache strategy:
    - `staleTime`: 10 min
    - `gcTime`: 60 min
    - `refetchOnWindowFocus: false`
    - `refetchOnReconnect: true`
  - Stato locale:
    - `sortColumn` default: `matchesCount`
    - `sortDirection` default: `desc`
  - Sorting:
    - `sortReferees(referees, sortColumn, sortDirection)`
    - toggle direction su stessa colonna, altrimenti imposta colonna nuova e direction `desc`.
  - Derivati:
    - `averages`: `calculateLeagueAverages(referees)` (medie pesate sulle partite)
    - `sortedReferees`
  - `isRefreshing`: `query.isFetching && !isLoading`.

Riferimento: `./hooks/useReferees.ts`

### `services/`

- `./services/queryKeys.ts`
  - `refereeKeys.all = ['leagues','referee']`
  - `refereeKeys.byLeague(leagueId) = [...all, leagueId]`

- `./services/schemas.ts`
  - Schema raw:
    - `RawRefereeSchema` + `RawRefereeListSchema`
    - join `referee_statistics` supporta `object | array | null`.
  - Schema dominio:
    - `RefereeSchema` + `RefereeListSchema`

- `./services/adapters.ts`
  - `adaptReferees(rawRows)` restituisce `{ referees, discardedCount, rawCount }`:
    - normalizza nome (`common_name`) con fallback.
    - pick stats (primo elemento se array) e valori numerici.
    - filtra righe con `matchesCount > 0` (policy B: se tutto filtrato, empty copy “no stats”).
    - valida il risultato col `RefereeListSchema` e traccia schema drift se payload invalido.

- `./services/queries.ts`
  - `getRefereesByLeague(leagueId, { signal })` (ritorna `{ referees, discardedCount, rawCount, source, timings, rpc* }`):
    - crea `AbortController` interno + timeout 8s (timeout distinto da abort).
    - forward dell’abort dell’hook.
    - tenta RPC `referees_by_league` con tracking `rpcAttempted/rpcFailed` + durata.
    - fallback principale:
      1) lookup `country` (con cache in-memory `leagueId -> country`)
      2) query `referees` per `country_id` e join `referee_statistics`
    - valida raw con Zod, adatta al dominio (policy B, metadata filtrati) e traccia schema drift su payload invalido.
    - tracking success/error/abort/timeout/schema drift + log, includendo `source` e timing per step.

Riferimenti:
- `./services/queryKeys.ts`
- `./services/schemas.ts`
- `./services/adapters.ts`
- `./services/queries.ts`

### `types/`

- `./types/index.ts`
  - Tipi dominio:
    - `Referee`, `LeagueAverages`, `SortColumn`, `SortDirection`.

Riferimento: `./types/index.ts`

### `utils/`

- `./utils/averages.ts` → `calculateLeagueAverages(referees)`
  - Medie pesate su `matchesCount` (input già filtrato da policy B).

- `./utils/sorting.ts` → `sortReferees(referees, column, direction)`
  - Tie-breaker su `name`.

Riferimenti:
- `./utils/averages.ts`
- `./utils/sorting.ts`

### `i18n/`

- `./i18n/register.ts`
  - Namespace: `leagues.referee`, helper `rf(...)`.
  - Registra bundle `it` e `en` usando `i18next.addResourceBundle(...)`.
  - Protezione idempotente (`registered` boolean).

- `./i18n/it.json`, `./i18n/en.json`
  - Dizionari modulo.

Riferimenti:
- `./i18n/register.ts`

### `constants/`

- `./constants/tokens.ts`
  - Tokens UI locali (colori, spacing, layout colonne, tipografia).

Riferimento: `./constants/tokens.ts`

### `__tests__/`

Dalla struttura allegata:

- `./__tests__/RefereeScreen.test.tsx`
- `./__tests__/useReferees.test.tsx`
- `./__tests__/queries.test.ts`
- `./__tests__/adapters.test.ts`
- `./__tests__/components.test.tsx`
- `./__tests__/utils.test.ts`

---

## 5) Flusso dati (data flow)

Diagramma testuale (basato sul codice):

```
UI (RefereeScreen)
→ Hook (useReferees)
→ TanStack Query (useQuery)
→ Service (getRefereesByLeague)
  ↳ (opzionale) RPC referees_by_league
  ↳ (fallback) leagues(id) → country
  ↳ (fallback) referees(country_id) + join referee_statistics
→ Validazione Zod (RawRefereeListSchema)
→ Adapter (adaptReferees → Referee[])
→ Derivati hook (calculateLeagueAverages + sortReferees)
→ UI (LeagueAveragesCard + RefereeTable)
→ Navigazione (router.push /referee/${id})
```

### Caching & invalidation (TanStack Query)

- Chiave: `refereeKeys.byLeague(leagueId)` (`./services/queryKeys.ts`)
- `staleTime`: 10 min
- `gcTime`: 60 min
- Non refetch su focus finestra (`refetchOnWindowFocus: false`)
- Refetch su reconnect (`refetchOnReconnect: true`)

Invalidation: non presente nel modulo. In caso di update dati arbitri altrove, invalidare con `refereeKeys.byLeague(leagueId)`.

### Gestione loading / error / empty

- Loading: `isLoading` → `LoadingState`
- Error: `errorMessage` → `AppErrorState` con retry `refetch` (abort ignorato, timeout messaggio dedicato)
- Empty: `sortedReferees.length === 0` → `AppEmptyState` con copy “no stats” se i referee esistono ma senza partite
- Success: `LeagueAveragesCard` + `RefereeTable`

### Timeout & abort

- `getRefereesByLeague` imposta un timeout (8s) e un `AbortController` interno.
- L’abort esterno (TanStack Query) viene propagato al controller interno.
- Se abortita: track `Leagues.Referee.Fetch.Abort` e rilancia l’errore `AbortError`.

Riferimento: `./services/queries.ts`

---

## 6) Convenzioni & pattern del modulo

### Naming & struttura

- Barrel export: `./index.ts`.
- Separazione “classica”:
  - `services/` (query keys, schemas, adapters, queries)
  - `hooks/` (orchestrazione query + sorting)
  - `components/` (UI)
  - `utils/` (pure functions)
  - `i18n/` (bundle locale del modulo)
  - `constants/tokens.ts` (tokens UI locali)

### Error handling

- Errori “domain-friendly” via i18n (es. `errorLeague`, `errorCountry`, `errorReferees`, `errorInvalid`, `error.timeout`).
- Logging con `logger` e tracking con `track` su:
  - success (con `source`, timing, flag rpc)
  - error
  - abort
  - timeout
  - fallback RPC
  - schema drift

Riferimenti:
- `./services/queries.ts`
- `./i18n/register.ts`

### i18n

- Namespace dedicato: `leagues.referee`.
- Registrazione runtime in screen tramite `registerRefereeI18n()`.

Riferimenti:
- `./i18n/register.ts`
- `./screens/RefereeScreen.tsx`

### Tokens / design system

- Tokens locali in `./constants/tokens.ts` (colore superficie, tipografia title, layout colonne).

Riferimento: `./constants/tokens.ts`

### Analytics / logger

Eventi osservabili dal codice:

- `Leagues.Referee.Opened`
- `Leagues.Referee.Navigate.Referee`
- `Leagues.Referee.Fetch.Success`
- `Leagues.Referee.Fetch.Error`
- `Leagues.Referee.Fetch.Abort`
- `Leagues.Referee.Fetch.Rpc.Fallback`

Riferimenti:
- `./screens/RefereeScreen.tsx`
- `./services/queries.ts`

---

## 7) Testing

### Come eseguire i test

Nel `package.json` è presente lo script:

- `npm run lint:typecheck:test:leagues-referee`

che esegue lint + typecheck + test mirati al modulo.

### Mappa test → feature (dalla struttura)

- `./__tests__/queries.test.ts`
  - test services/queries (fetch + error mapping + parsing).

- `./__tests__/adapters.test.ts`
  - test `adaptReferees` (join stats array/object, fallback, filter matchesCount).

- `./__tests__/useReferees.test.tsx`
  - test sorting e derived values del hook.

- `./__tests__/RefereeScreen.test.tsx`
  - test stati UI e wiring (loading/error/empty/success).

- `./__tests__/components.test.tsx`
  - test componenti principali (`RefereeTable`, `LeagueAveragesCard`, ecc.).

- `./__tests__/utils.test.ts`
  - test `calculateLeagueAverages` e `sortReferees`.

---

## 8) Appendice

### File map (file → ruolo)

| File | Ruolo |
|------|------|
| `./index.ts` | API pubblica del modulo (barrel export) |
| `./screens/RefereeScreen.tsx` | Screen principale: feature gate, stati UI, wiring card+tabella, navigazione |
| `./hooks/useReferees.ts` | Hook: fetch (TanStack Query), sorting, averages, refresh |
| `./services/queryKeys.ts` | Factory query keys (`refereeKeys`) |
| `./services/schemas.ts` | Schemi Zod raw + domain schema |
| `./services/adapters.ts` | Adapter raw → domain (con filter e safeParse) |
| `./services/queries.ts` | Fetch Supabase + timeout/abort + RPC fallback + tracking/log |
| `./components/LeagueAveragesCard.tsx` | Card medie di lega |
| `./components/RefereeTable.tsx` | Tabella ordinabile + pull-to-refresh + press row |
| `./components/LoadingState.tsx` | Stato loading |
| `./utils/averages.ts` | Calcolo medie pesate |
| `./utils/sorting.ts` | Sorting con tie-break su name |
| `./i18n/register.ts` | Registrazione i18n (it/en) + helper `rf(...)` |
| `./i18n/it.json` | Dizionario IT |
| `./i18n/en.json` | Dizionario EN |
| `./constants/tokens.ts` | Tokens UI locali |
| `./types/index.ts` | Tipi dominio (Referee, LeagueAverages, sort) |
| `./__tests__/*` | Suite test (queries/adapters/hook/screen/components/utils) |

### Assunzioni

- La tabella `leagues` contenga il campo `country` e sia interrogabile per `id`.
- Le tabelle `referees` e la relazione `referee_statistics` esistano e rispettino i campi selezionati.
- RPC `referees_by_league` è opzionale: se non esiste, il modulo usa automaticamente il fallback.

### Informazioni mancanti

Per una documentazione “di integrazione” più completa, sarebbe utile verificare (fuori modulo):

- La definizione della route `/referee/[id]` e il contratto del dettaglio arbitro.
- Il supporto effettivo di `abortSignal(...)` nel client Supabase usato (il modulo prova a usarlo se disponibile).

### Note tecniche

- `getRefereesByLeague` prova ad applicare `abortSignal` alle query Supabase solo se il builder lo espone (feature-detection). In caso contrario, l’abort resta “best effort” (timeout + check abort dopo await).
- Il calcolo medie è pesato su `matchesCount`, utile per evitare che arbitri con poche partite distorcano la media.
