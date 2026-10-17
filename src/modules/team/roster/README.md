# Team · Roster (Rosa) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/team/roster`  
**Scopo:** mostrare la **rosa** (lista giocatori + allenatore) di una squadra con un **riepilogo** in cima (n. giocatori, ripartizione per reparto, nazionalità), **filtro per ruolo con conteggi** (Tutti/POR/DIF/CEN/ATT), card con **numero di maglia in evidenza** e ruolo, e **stati UI** (loading/error/empty). Linguaggio colore per reparto: **POR oro · DIF blu · CEN verde · ATT rosso**.

Cosa offre, in breve:

- Una screen pronta: `RosterTabScreen` (export pubblico del modulo).
- Un hook `useRoster(teamId)` basato su **TanStack Query** che gestisce fetch e filtro client-side (ruolo + ricerca debounced).
- Un service `getRoster(teamId, signal?)` con fetch da **Supabase**, validazione runtime con **Zod**, logging e analytics.
- UI modulare: `RosterSummary`, `RosterList`, `RosterCard`, `FiltersChips`, `LoadingState` (gli stati error/empty arrivano da `@/shared/ui/states`).
- Util pure: `utils/roster.ts` (`summarizeRoster` + colore/label reparto), `utils/color.ts` (`withAlpha`).

**Quando usarlo**

- Quando vuoi mostrare la rosa di un team in una tab/screen dedicata.
- Quando i dati arrivano da Supabase (tabelle `players`, `team_coaches`, `coaches`) con join a `countries` e `type` (posizione).
- Quando ti serve caching/invalidation coerente con TanStack Query tramite query keys centralizzate.

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- Rendering lista roster (virtualizzata) con card giocatori + allenatore (navigazione al profilo giocatore).
- Riepilogo rosa derivato (numero giocatori, ripartizione per reparto, nazionalità) e conteggi per reparto nei filtri (da `summarizeRoster`).
- Fetch roster per `teamId` da Supabase (`players` + coach via `team_coaches`), con normalizzazione del ruolo e validazione runtime.
- Filtri client-side:
  - ruolo (ALL/GK/DEF/MID/ATT)
  - ricerca per `display_name` (debounce 250ms)
- Integrazioni trasversali: analytics (`track`), feature flag (`isTeamRosterEnabled`), i18n locale (`tr`), logger (`logger`).
- Prefetch su focus della tab tramite `queryClient.prefetchQuery`.

Non include (dal codice fornito):

- Mutazioni (aggiunta/rimozione giocatori): solo read.
- Paging “server-side”: la query fa `.limit(100)` e ordina per `position_id`.

### Entry point (API pubblica)

L’entry point del modulo è `./index.ts`, che esporta:

- `RosterTabScreen`
- `useRoster`
- `getRoster`
- `rosterQueryKeys` (namespace delle query keys)
- tipi `Player`, `Role`
- componenti `RosterCard`, `RosterList`, `FiltersChips`

**Import:**

```ts
import { RosterTabScreen } from '@/modules/team/roster';
```

Riferimento: `./index.ts`

---

## 3) Come si usa

### Screen

La screen principale è `RosterTabScreen` (`./screens/RosterTabScreen.tsx`).

Props (dal codice):

- `teamId: string` (**obbligatoria**) — usata per fetch, caching e analytics.
- `header?: React.ReactElement | null` (**opzionale**) — passato come `ListHeaderComponent` della lista.
- `teamData?: unknown` (**opzionale**) — presente nel tipo ma non usato nello screen.

Esempio d’uso (coerente con l’implementazione):

```tsx
import { RosterTabScreen } from '@/modules/team/roster';

export function TeamRosterTab({ teamId }: { teamId: string }) {
  return <RosterTabScreen teamId={teamId} />;
}
```

Note importanti:

- Feature gate: se `isTeamRosterEnabled()` è `false`, lo screen renderizza solo `EmptyState` e non tenta fetch/prefetch.
- Prefetch: su focus (via `useFocusEffect`) viene chiamato `queryClient.prefetchQuery` con la query key `rosterKeys.list(teamId)`.
- Raggruppamento: quando `roleFilter === 'ALL'`, la lista è `grouped` (header per ruolo).

Riferimenti:

- `./screens/RosterTabScreen.tsx`
- `./services/queryKeys.ts`

### Hook

Hook principale: `useRoster(teamId)` (`./hooks/useRoster.ts`).

Restituisce (shape effettivo):

- stato TanStack Query (`isLoading`, `isError`, `isSuccess`, `refetch`, ecc.)
- `data`: lista filtrata (ruolo + search)
- `rawData`: lista originale non filtrata
- `coach`: allenatore della squadra (se presente)
- `roleFilter`, `setRole(next)`
- `search`, `setSearch(value)`

Riferimento: `./hooks/useRoster.ts`

### Service

Service principale: `getRoster(teamId, signal?)` (`./services/getRoster.ts`).

Caratteristiche:

- valida `teamId` numerico (`Number(teamId)`), altrimenti ritorna `{ players: [], coach: null }`.
- ottiene il client Supabase via `getSupabaseClient()` da `@/core/supabase` (fallback `null` se non disponibile).
- query:
  - `from('players')` + join `countries`/`type`, ordine per `position_id`, limit 100
  - `from('team_coaches')` + join `coaches`/`countries`, ordine per `active`/`start`, limit 1
- normalizza il ruolo (codici/alias come `F`, `D`, `M`, `GK`) in `Role`.
- valida output con `RosterResponseSchema.safeParse(...)`.
- in caso di errore/validation fallita → log + analytics e ritorna `{ players: [], coach: null }`.

Riferimento: `./services/getRoster.ts`

---

## 4) Architettura interna

### `screens/`

- `./screens/RosterTabScreen.tsx`
  - Orchestratore UI + dati.
  - Responsabilità:
    - feature flag gate (`isTeamRosterEnabled()`)
    - wiring filtro (`FiltersChips`) e lista (`RosterList`)
    - stati: loading/error/empty/success
    - prefetch on focus (`queryClient.prefetchQuery`)
    - analytics: `Team.Roster.Disabled` quando disabilitato

Riferimento: `./screens/RosterTabScreen.tsx`

### `components/`

- `./components/RosterSummary.tsx`
  - card riepilogo: n. giocatori + ripartizione per reparto (POR/DIF/CEN/ATT) + nazionalità (da `summarizeRoster`).

- `./components/FiltersChips.tsx`
  - **pill segmentate** per `RoleFilter` con **conteggio** per reparto (prop `counts`); attivo = fill accent.
  - label i18n locale (`filters.all`, `roles.short.*`).

- `./components/RosterList.tsx`
  - lista virtualizzata (`VirtualList`).
  - modalità `grouped`: header di reparto con **barra colore + label + conteggio** via `buildItems`/`ROLE_DEFS`.

- `./components/RosterCard.tsx`
  - card giocatore: **numero di maglia in evidenza** (colore reparto), **ruolo singolare** localizzato, **accento colore reparto**, badge capitano oro; **allenatore** reso come **striscia distinta** (branch `isCoach`).
  - navigazione: `router.push(/player/:id)` (pressable solo per giocatori).
  - a11y: `accessibilityRole="button"` quando pressable, label con nome (+ numero se disponibile).
  - analytics: `Team.Roster.Navigate.Player` / `.Unavailable`.

- `./components/LoadingState.tsx`
  - skeleton/spinner (stato loading).

- `./components/ErrorView.tsx`
  - stato errore con CTA retry (`onRetry`).

- `./components/EmptyState.tsx`
  - stato vuoto (usato anche quando feature flag è off).

Riferimenti:

- `./components/*`

### `hooks/`

- `./hooks/useRoster.ts`
  - TanStack Query + filtro ruolo/search.
  - caching:
    - `staleTime`: 5 minuti
    - `gcTime`: 30 minuti
  - `enabled: !!teamId`.
  - debounce search (250ms).
  - analytics:
    - `Team.Roster.Opened` (mount)
    - `Team.Roster.Filter.Changed` (quando cambia ruolo)

Riferimento: `./hooks/useRoster.ts`

### `services/`

- `./services/queryKeys.ts`
  - `rosterKeys.all = ['team', 'roster']`
  - `rosterKeys.list(teamId)`
  - `rosterKeys.listByRole(teamId, role?)`

- `./services/getRoster.ts`
  - query Supabase + normalizzazione ruolo + validazione Zod.

- `./services/schemas.ts`
  - `CountrySchema`, `PlayerSchema`, `CoachSchema`, `RosterResponseSchema`.
  - coercion:
    - `id` → string
    - `jersey` → number/null

Riferimenti:

- `./services/*`

### `types/`

- `./types/index.ts`
  - `Player` derivato da `PlayerSchema.parse`.
  - `Coach` derivato da `CoachSchema.parse`.
  - `RosterData` con `{ players, coach }`.
  - `Role` union: `'Goalkeeper' | 'Defender' | 'Midfielder' | 'Attacker'`.

Riferimento: `./types/index.ts`

---

## 5) Data flow (end-to-end)

1. La tab/screen monta `RosterTabScreen(teamId)`.
2. Feature flag:
   - se disabilitata → render `EmptyState` e termina.
3. Lo screen chiama `useRoster(teamId)`:
   - `useQuery({ queryKey: rosterKeys.list(teamId), queryFn: getRoster(...) })`
   - proietta campi via `select`.
   - applica filtro `roleFilter` e `debouncedSearch`.
4. Nei render states:
   - loading → `LoadingState`
   - error → `ErrorView` con `onRetry={refetch}`
   - empty/no-results → `EmptyState`
   - success → `RosterSummary` (riepilogo) + `RosterList` (+ grouped se role ALL); `FiltersChips` mostra i conteggi per reparto.
5. Interazione:
   - tap su una `RosterCard` → `router.push('/player/:id')` + `track('Team.Roster.Navigate.Player')`.
6. Ottimizzazione:
   - su focus della tab, `prefetchQuery` ricarica/riscalda la cache per `rosterKeys.list(teamId)`.

Riferimenti:

- `./screens/RosterTabScreen.tsx`
- `./hooks/useRoster.ts`
- `./services/getRoster.ts`
- `./components/RosterCard.tsx`

---

## 6) Convenzioni & pattern del modulo

- **Barrel export**: `./index.ts` come API pubblica del modulo.
- **Separation of concerns**:
  - screen = orchestration + UI states + prefetch
  - hook = query wiring + filtri client-side
  - service = I/O (Supabase) + normalizzazione + validazione (Zod)
  - components = presentazione + a11y
- **Caching standardizzato**: query keys in `./services/queryKeys.ts`.
- **i18n locale**: bundle in `./i18n/register.ts` (namespace `team.roster`), helper `tr(...)`.
- **Error handling**:
  - service “fail-soft” → ritorna `{ players: [], coach: null }` su errore e traccia analytics.
  - UI mostra `ErrorView` quando `useQuery` segnala errore (nel modulo l’errore può emergere dal query layer o da stati forzati in test).
- **A11y**:
  - `RosterCard` espone `accessibilityRole="button"` quando pressable e label con nome (+ numero se disponibile).

---

## 7) Testing

### Suite presente (file reali)

Cartelle individuate nel modulo:

- `./__tests__/` (spec “cross-module style”)
- `./tests/` (unit/smoke locali)

### Mappa test → feature

- `./tests/getRoster.test.ts`
  - ritorna `{ players: [], coach: null }` quando Supabase risponde con lista vuota.
  - mappatura role (`position.name` → `Attacker` ecc.) + `id` string.

- `./tests/useRoster.test.ts`
  - filtro per ruolo via `setRole('DEF')` dopo fetch.

- `./tests/RosterTabScreen.test.tsx`
  - stati screen: feature flag off → empty.
  - loading/error/empty.
  - success: render lista quando `data` contiene giocatori.

- `./tests/RosterCard.test.tsx`
  - `press` sulla card → `router.push('/player/:id')`.

- `./tests/roster.util.test.ts`
  - `summarizeRoster` (conteggi reparto + nazionalità distinte) e helper ruolo (`getRoleKey`/`getRoleAccent`).

- `./__tests__/a11y.spec.tsx`
  - `RosterCard` espone role `button` e un `accessibilityLabel` contenente il nome.

- `./__tests__/navigation.smoke.spec.tsx`
  - smoke navigazione: press su `RosterCard` → `router.push('/player/:id')`.

### Suggerimenti per nuovi test utili

- **Hook**: ricerca debounced
  - imposta `setSearch('rossi')` e verifica che dopo ~250ms filtri i risultati.

- **Screen**: “no results” (rawData > 0 ma data filtrata vuota)
  - verifica che renderizzi `EmptyState` quando `roleFilter` elimina tutti i risultati.

- **Service**:
  - `teamId` non numerico → ritorna `{ players: [], coach: null }`.
  - `RosterResponseSchema` fallisce → ritorno `{ players: [], coach: null }` + tracking `Team.Roster.Fetch.Error` (reason `validation`).

---

## 8) Appendice

### File map (file → ruolo)

| File                                    | Ruolo                                                                 |
| --------------------------------------- | --------------------------------------------------------------------- |
| `./index.ts`                            | API pubblica del modulo (barrel export)                               |
| `./screens/RosterTabScreen.tsx`         | Screen thin: feature gate + stati UI + prefetch + wiring filtri/lista |
| `./hooks/useRoster.ts`                  | Hook: TanStack Query + filtro ruolo + search debounced + analytics    |
| `./services/queryKeys.ts`               | Factory query keys TanStack Query                                     |
| `./services/getRoster.ts`               | Service Supabase + normalizzazione ruolo + Zod + analytics            |
| `./services/schemas.ts`                 | Schemi Zod e coercion (id/jersey)                                     |
| `./types/index.ts`                      | Tipi `Player` e `Role`                                                |
| `./components/RosterSummary.tsx`        | Riepilogo rosa: n. giocatori + reparti + nazionalità                  |
| `./components/FiltersChips.tsx`         | Pill filtro ruolo con conteggi                                        |
| `./components/RosterList.tsx`           | VirtualList + header reparto colorati con conteggio                   |
| `./components/RosterCard.tsx`           | Card giocatore (numero+ruolo) / striscia allenatore + navigazione     |
| `./utils/roster.ts`                     | `summarizeRoster` + colore/label reparto                              |
| `./utils/color.ts`                      | `withAlpha` per fill/border traslucidi                                |
| `./components/LoadingState.tsx`         | Stato loading                                                         |
| `./components/ErrorView.tsx`            | Stato errore + retry                                                  |
| `./components/EmptyState.tsx`           | Stato vuoto                                                           |
| `./i18n/register.ts`                    | Registrazione bundle i18n locale                                      |
| `./tests/getRoster.test.ts`             | Test service `getRoster`                                              |
| `./tests/useRoster.test.ts`             | Test hook filtro ruolo                                                |
| `./tests/RosterTabScreen.test.tsx`      | Test screen stati UI                                                  |
| `./tests/RosterCard.test.tsx`           | Test navigazione card                                                 |
| `./__tests__/a11y.spec.tsx`             | Test a11y `RosterCard`                                                |
| `./__tests__/navigation.smoke.spec.tsx` | Smoke navigazione `RosterCard`                                        |
