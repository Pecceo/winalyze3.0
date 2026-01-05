# Match · Completed · Statistics (Statistiche) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/match/completed/statistics`  
**Scopo:** mostrare le **statistiche della partita** (home vs away) per match **completati**, con stati UI standard (**loading/error/empty**) e caching tramite **TanStack Query**.

Cosa offre, in breve:

- Una screen pronta: `MatchStatisticsTabScreen`.
- Un hook `useMatchStatistics(fixtureId)` basato su **TanStack Query**.
- Un service `getMatchStatistics` con fetch da **Supabase** (`match_statistics`), gestione **timeout/abort**, validazione runtime con **Zod** e mapping in `StatItem[]`.
- UI modulare: `StatsList`, `StatsRow`, `LoadingState`, `ErrorView`, `EmptyState`.

**Quando usarlo**

- Quando hai una schermata match completed con tab “Statistiche”.
- Quando vuoi un rendering coerente (lista virtualizzata + righe con barra comparativa) e una pipeline dati robusta (Zod + fallback su errori).

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- Rendering della tab statistiche (header + lista delle metriche).
- Fetch dei dati match da Supabase (`match_statistics`) filtrando per `fixture_id`.
- Normalizzazione/adapter della riga in una lista ordinata e tipizzata (`StatItem[]`) tramite `STAT_DEFINITIONS`.
- Stati standard: disabled (feature flag), loading, error, empty, success.
- Telemetria base via `track(...)` + log via `logger`.
- i18n locale con namespace dedicato (`match.statistics`).

Non include (dal codice fornito):

- Navigazione/router: è una tab screen che riceve `fixtureId` (non naviga).
- Mutazioni o write: è solo read.

### Entry point (API pubblica)

L’entry point del modulo è `./index.ts`, che esporta:

- `MatchStatisticsTabScreen` da `./screens/MatchStatisticsTabScreen`
- `useMatchStatistics` da `./hooks/useMatchStatistics`
- `*` da `./types`

**Import:**

```ts
import { MatchStatisticsTabScreen, useMatchStatistics } from '@/src/modules/match/completed/statistics';
```

Riferimento: `./index.ts`

---

## 3) Come si usa

### Screen

La screen principale è `MatchStatisticsTabScreen` (`./screens/MatchStatisticsTabScreen.tsx`).

Props disponibili (dal codice):

- `fixtureId: string | number` (**obbligatoria**) — usata per fetch, analytics e query key.

Esempio (pseudo-codice coerente con l’implementazione):

```tsx
import { MatchStatisticsTabScreen } from '@/src/modules/match/completed/statistics';

export function MatchTabs({ fixtureId }: { fixtureId: string }) {
  return <MatchStatisticsTabScreen fixtureId={fixtureId} />;
}
```

Comportamento feature-flag:

- Se `isMatchCompletedStatisticsEnabled()` è `false`, la screen rende `EmptyState` e traccia `Match.Completed.Statistics.Disabled`.

Riferimento: `./screens/MatchStatisticsTabScreen.tsx`

### Hook (uso interno, ma riusabile)

```ts
import { useMatchStatistics } from '@/src/modules/match/completed/statistics';

const q = useMatchStatistics(fixtureId, { enabled: true });
// q.stats (alias) e q.data sono sempre array (fallback [])
```

Note:

- L’hook ritorna sempre `stats` come array (anche quando la query non ha ancora dati) per semplificare la UI.

Riferimento: `./hooks/useMatchStatistics.ts`

---

## 4) Architettura interna

### `screens/`

- `./screens/MatchStatisticsTabScreen.tsx`
  - “Thin screen” orchestratore.
  - Responsabilità:
    - Gate feature flag: `isMatchCompletedStatisticsEnabled()`.
    - Stati:
      - **Disabled:** ritorna `EmptyState`.
      - **Loading:** `LoadingState`.
      - **Error:** `ErrorView` + retry che richiama `refetch` dal hook.
      - **Empty:** `EmptyState` se `stats.length === 0`.
      - **Success:** header + `StatsList`.
    - Analytics:
      - `Match.Completed.Statistics.Opened`
      - `Match.Completed.Statistics.Disabled` (con payload flag)
      - `Match.Completed.Statistics.Rendered` (quando arrivano dati)
      - `Match.Completed.Statistics.Error`

Riferimento: `./screens/MatchStatisticsTabScreen.tsx`

### `components/`

- `./components/StatsList.tsx`
  - Wrapper su `VirtualList` (`@/shared/list/VirtualList`).
  - Imposta `testID` `MATCH_STATISTICS_LIST_TEST_ID` e `accessibilityRole="list"`.
  - Renderizza righe con `StatsRow` e separatore.

- `./components/StatsRow.tsx`
  - Riga presentazionale.
  - Mostra label (i18n) e valori home/away.
  - Calcola una barra comparativa con flex derivato dal rapporto `home/(home+away)`.
  - Se `kind === 'percent'`, formatta con `formatPercent`.

- `./components/LoadingState.tsx`
  - ActivityIndicator + testo i18n locale (`ms('loading', ...)`).

- `./components/ErrorView.tsx`
  - Messaggio i18n locale + pulsante retry opzionale (`testID="match-statistics-retry"`).

- `./components/EmptyState.tsx`
  - Messaggio i18n locale.

Riferimenti: `./components/*`

### `hooks/`

- `./hooks/useMatchStatistics.ts`
  - `useQuery<StatItem[]>` con:
    - `queryKey: queryKeys.matchCompletedStatistics(fixtureId)`
    - `enabled: Boolean(isEnabled && fixtureId)`
    - `staleTime: 6h`, `gcTime: 24h`
    - `refetchOnWindowFocus: false`, `refetchOnReconnect: true`
    - `queryFn: ({ signal }) => getMatchStatistics(fixtureId, signal)`
    - `onError`: log + `track` su `Match.Completed.Statistics.Error`

Riferimento: `./hooks/useMatchStatistics.ts`

### `services/`

- `./services/queryKeys.ts`
  - Chiave TanStack Query:
    - `['match', 'completed', 'statistics', String(fixtureId)]`

- `./services/getMatchStatistics.ts`
  - Recupera il client con `getSupabaseClient()`.
  - Se manca il client: log + `track` e ritorna `[]`.
  - Esegue query:
    - `from('match_statistics').select('*').eq('fixture_id', String(fixtureId))`
    - usa `abortSignal(...).single()`
  - Timeout:
    - helper `createAbortSignalWithTimeout(MATCH_STATISTICS_TIMEOUT_MS, externalSignal)`.
    - se abort/timeout: log `.Fetch.Abort` e ritorna `[]`.
  - Validazione:
    - parse riga con `MatchStatisticsRowSchema`.
    - mapping con `mapMatchStatisticsRowToItems`.
    - validazione items con `StatItemsSchema`.
  - “Empty as []”:
    - se tutti gli item hanno `home === 0 && away === 0`, ritorna `[]` e logga `.Fetch.Empty`.

- `./services/adapters.ts`
  - `mapMatchStatisticsRowToItems(row)` usa `STAT_DEFINITIONS`.
  - Normalizza i valori con `safeNumber`.

- `./services/schemas.ts`
  - `MatchStatisticsRowSchema`: oggetto con coppie `*_home`/`*_away` come `number | null | undefined`.
  - `StatItemSchema` + `StatItemsSchema`:
    - lista con lunghezza esattamente pari al numero di `STAT_DEFINITIONS`.

Riferimenti: `./services/*`

### `constants/`

- `./constants/statDefinitions.ts`
  - `STAT_DEFINITIONS`: elenco ordinato di statistiche (possession, shots, corners, …).
  - `MATCH_STATISTICS_SCOPE = 'Match.Completed.Statistics'`
  - `MATCH_STATISTICS_TIMEOUT_MS = 8000`
  - `MATCH_STATISTICS_LIST_TEST_ID = 'match-statistics-list'`
  - `MATCH_STATISTICS_TITLE_I18N_KEY = 'title'`

Riferimento: `./constants/statDefinitions.ts`

### `utils/`

- `./utils/format.ts`
  - `safeNumber(v, fallback=0)`
  - `formatPercent(n)` (clamp 0..100 e arrotonda)

Riferimento: `./utils/format.ts`

---

## 5) Dati e contratti

### Tipi principali

- `StatKey` (union di chiavi supportate) in `./types/index.ts`.
- `StatItem` (Zod infer, re-export) in `./types/index.ts`.
- `MatchStatisticsRow` (Zod infer, re-export) in `./types/index.ts`.

### Output del service

`getMatchStatistics(fixtureId, signal?)` ritorna sempre `Promise<StatItem[]>`.

- `[]` in caso di:
  - supabase client mancante
  - errore Supabase
  - timeout/abort
  - parse Zod fallito
  - tutti valori zero

### Rendering e ordinamento

- L’ordine delle righe segue `STAT_DEFINITIONS` (non un sorting dinamico).

---

## 6) Analytics, logging e feature flags

### Analytics

Eventi usati (dal codice):

- `Match.Completed.Statistics.Opened` (screen mount)
- `Match.Completed.Statistics.Disabled` (feature off) con payload flags
- `Match.Completed.Statistics.Rendered` (prima render “success”) con `count`
- `Match.Completed.Statistics.Error` (quando `isError === true`)

Riferimento: `./screens/MatchStatisticsTabScreen.tsx`

Nel hook:

- `Match.Completed.Statistics.Error` (onError TanStack Query) con `code: 'query'`

Riferimento: `./hooks/useMatchStatistics.ts`

### Logging

- Screen: `logger.info` per disabled e `logger.error` per error.
- Service: logga `.Fetch.Error`, `.Fetch.Abort`, `.Fetch.Empty`, `.Fetch.Success`, `.Parse.Error`.

Riferimenti: `./screens/MatchStatisticsTabScreen.tsx`, `./services/getMatchStatistics.ts`

### Feature flags

- `isMatchCompletedStatisticsEnabled()` determina se la tab è abilitata.
- Quando è disabilitata, vengono letti vari flag tramite `getFlag(...)` e tracciati in payload.

Riferimento: `./screens/MatchStatisticsTabScreen.tsx`

---

## 7) i18n

- Bundle locale registrato in `./i18n/register.ts` (namespace `match.statistics`).
- Helper `ms(...)` per le stringhe del modulo; `t(...)` resta per chiavi comuni (`common.*`).
- Risorse in `./i18n/it.json` e `./i18n/en.json`.

## 8) Test

Test presenti in `./__tests__/`:

- `getMatchStatistics.test.ts`
  - mapping row → items
  - empty quando tutto 0
  - abort/timeout con `jest.useFakeTimers()`

- `useMatchStatistics.hook.test.ts`
  - verifica che `getMatchStatistics` venga chiamato e che `data/stats` siano array

- `MatchStatisticsTabScreen.test.tsx`
  - feature flag disabled
  - error view + tracking
  - retry action
  - empty fallback

- `StatsList.test.tsx`
  - render items via fallback FlatList in assenza di FlashList

- `StatsRow.test.tsx`
  - render values count
  - format percent e `accessibilityLabel`

> Nota repo: in altri moduli i test “PASS” possono comunque terminare con exit code 1 per **global coverage threshold**; qui va verificato con un run mirato.

---

## 9) Troubleshooting / Edge cases

- **Feature flag off:** la screen ritorna `EmptyState` e non prova a fetchare.
- **Supabase client mancante:** `getMatchStatistics` ritorna `[]` (con log + track).
- **Timeout/abort:** il service ritorna `[]` e logga `.Fetch.Abort`.
- **Dati inconsistenti:** se la riga non passa `MatchStatisticsRowSchema` o gli items non passano `StatItemsSchema`, ritorna `[]`.
- **Tutti valori a 0:** considerato “empty” e trasformato in `[]`.
- **Percentuali:** `formatPercent` fa clamp 0..100 e arrotonda.
