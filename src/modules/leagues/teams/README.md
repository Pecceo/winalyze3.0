# Leagues · Teams (Squadre) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/leagues/teams`  
**Scopo:** **vetrina squadre** di una lega in stile MLS: uno **stemma grande** centrale
scorrevole (paging), il **nome** squadra, un **pannello dati** sulla squadra attiva
(**posizione+punti**, **forma a pallini**, **prossima partita** casa/trasferta + giorno/ora) e
una **strip di miniature** in basso. Ordine **alfabetico**. Stati UI e navigazione verso la
schermata Team.

Cosa offre, in breve:

- Una screen pronta: `TeamsScreen` (export pubblico del modulo).
- Hook `useTeamsDirectory(leagueId, seasonId)`: compone `useTeams` (anagrafica, cache 24h),
  le **standings condivise** (stessa query key del tab Classifica → cache riusata) e
  `fetchNextFixtures` (prima partita futura per squadra) in righe, ordinate A–Z di default.
- Servizi `fetchTeamsByLeague` + `fetchNextFixtures` con fetch da **Supabase**, validazione
  runtime con **Zod** e logging.
- UI modulare: `TeamList` (stati + vetrina) + `TeamsCarousel` (hero paging + pannello dati +
  miniature) con stati loading/error/empty tramite `QueryState` + skeleton `LoadingState`.

**Quando usarlo**

- Quando vuoi mostrare la lista squadre (ordinata alfabeticamente) per una lega.
- Quando ti serve coerenza con caching/invalidation TanStack Query tramite query keys centralizzate.
- Quando vuoi delegare la navigazione al router (expo-router) e mantenere il modulo isolato.

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- Fetch squadre per `leagueId` dalla tabella Supabase `teams`.
- Normalizzazione minima dei dati (`id` come string, `name` trim, `logo` nullable).
- Validazione runtime e tipizzazione con Zod (`TeamSchema`, `TeamListSchema`).
- Screen orchestratrice con:
  - feature flag gate (`isLeaguesTeamsEnabled`)
  - analytics (`track`)
  - i18n locale (`lt`)
  - navigazione via `expo-router`
- UI a vetrina (carousel) con:
  - loading skeleton
  - errore con retry (shared `AppErrorState`)
  - empty state (shared `AppEmptyState`)

Non include (dal codice fornito):

- Mutazioni (creazione/modifica team): solo read.
- Invalidation automatica (nessuna mutate nel modulo).

### Entry point (API pubblica)

L’entry point del modulo è `./index.ts`, che esporta:

- `TeamsScreen` da `./screens/TeamsScreen`
- `useTeams` da `./hooks/useTeams`
- `TeamList` da `./components/TeamList`
- `leaguesTeamsQueryKeys` da `./services/queryKeys`
- `TeamSchema`, `TeamListSchema`, `Team` da `./services/schemas`

**Import:**

```ts
import { TeamsScreen } from '@/src/modules/leagues/teams';
```

Riferimento: `./index.ts`

---

## 3) Come si usa

### Navigazione / Screen

La screen principale è `TeamsScreen` (`./screens/TeamsScreen.tsx`).

Props disponibili (dal codice):

- `leagueId: string` (**obbligatoria**) — usata per fetch e analytics.

Comportamento rilevante:

- Se la feature è disabilitata (`isLeaguesTeamsEnabled()`): mostra un testo “disabled” (i18n) e non tenta il fetch.
- Il tap su uno stemma (hero) naviga con `router.push(/team/${id})`; le miniature selezionano
  la squadra attiva della vetrina.
- Retry in caso di errore: chiama `refresh()` dall’hook e traccia `Leagues.Teams.Refresh`.

Esempio realistico:

```tsx
import { TeamsScreen } from '@/src/modules/leagues/teams';

export function LeagueTabTeams({ leagueId }: { leagueId: string }) {
  return <TeamsScreen leagueId={leagueId} />;
}
```

Riferimento: `./screens/TeamsScreen.tsx`

### Uso di hook/servizi (se ti serve integrarli altrove)

Hook (modo consigliato):

```ts
import { useTeams } from '@/src/modules/leagues/teams';

const { data, loading, errorMessage, refresh } = useTeams(leagueId);
```

Servizio (basso livello):

```ts
import { fetchTeamsByLeague } from '@/src/modules/leagues/teams/services/queries';

const teams = await fetchTeamsByLeague(leagueId, { signal });
```

Requisiti/dipendenze funzionali:

- `leagueId` deve essere truthy: l’hook abilita la query con `enabled: !!leagueId`.
- Deve esistere un Supabase client inizializzato (`getSupabaseClient()`), altrimenti `fetchTeamsByLeague` lancia errore.
- Abort reale: il `signal` di TanStack Query viene passato a Supabase (`abortSignal`); gli abort non vengono mostrati in UI né tracciati come errori.

Riferimenti:

- `./hooks/useTeams.ts`
- `./services/queries.ts`

---

## 4) Architettura interna

### `screens/`

- `./screens/TeamsScreen.tsx`
  - Orchestratore UI + dati.
  - Responsabilità:
    - Feature flag gate (`isLeaguesTeamsEnabled`).
    - Analytics:
      - `Leagues.Teams.Opened`
      - `Leagues.Teams.Refresh`
      - `Leagues.Teams.Navigate.Team`
    - Wiring verso `TeamList`.

Stati gestiti:

- **Disabled:** testo i18n in un wrapper centrato.
- **Loading/Error/Empty/Success:** demandati a `TeamList` tramite props.

Riferimento: `./screens/TeamsScreen.tsx`

### `components/`

Componenti principali e responsabilità:

- `./components/TeamList.tsx`
  - Contenitore: `QueryState` per gli stati + `TeamsCarousel` sul success.
  - Stati:
    - **Loading:** `LoadingState` (skeleton) — `testID="screen.league.teams.loading"`
    - **Error:** shared `AppErrorState` (passa `onRetry={onRefresh}`) — `testID="screen.league.teams.error"`
    - **Empty:** shared `AppEmptyState` — `testID="screen.league.teams.empty"`
    - **Success:** `TeamsCarousel` dentro un wrapper `testID="teams.list"`.

- `./components/TeamsCarousel.tsx`
  - Vetrina in stile MLS:
    - **hero** paging orizzontale con lo stemma grande scorrevole (`testID="team-hero-${id}"`,
      il tap naviga alla squadra); stemma attivo pieno, adiacenti in dissolvenza.
    - **nome** squadra attiva.
    - **pannello dati** della squadra attiva: `posizione° · punti pt`, forma a pallini
      (V=success / N=warning / P=danger) e pill **prossima partita** (casa/trasferta + giorno/ora).
    - **strip miniature** in basso (`testID="team-thumb-${id}"`): seleziona la squadra attiva.
  - Loghi SVG-aware: `SvgUri` per gli SVG, `expo-image` altrimenti, placeholder con iniziale.

- `./components/LoadingState.tsx`
  - Skeleton loading (stemma grande + fila di miniature) coerente con la vetrina.

  (gli stati errore/vuoto vengono da `@/shared/ui/states`, non esistono componenti locali dedicati)

Riferimenti:

- `./components/TeamList.tsx`
- `./components/TeamsCarousel.tsx`
- `./components/LoadingState.tsx`

### `hooks/`

- `./hooks/useTeams.ts`
  - Incapsula TanStack Query (`useQuery`).
  - Cache strategy:
    - `staleTime`: 24h
    - `gcTime`: 24h
    - `refetchOnWindowFocus: false`
    - `refetchOnReconnect: true`
    - `retry: 1`
  - `select`:
    - dedup per `id` con `Map`
    - sorting locale per `name` (`localeCompare` in `it`, sensitivity `base`).
  - Logging/analytics su side-effect:
    - LOGGER: `Leagues.Teams.Fetch.Success|Empty|Error` con tempo `ms` (misurato via `useRef`).
    - TRACK: `Leagues.Teams.Fetch.Success|Empty|Error` (esclusi abort).

Riferimenti:

- `./hooks/useTeams.ts`

### `services/`

- `./services/queryKeys.ts`
  - `leaguesTeamsQueryKeys.teams.all = ['leagues','teams']`
  - `leaguesTeamsQueryKeys.teams.byLeague(leagueId) = ['leagues','teams','byLeague', leagueId]`

- `./services/queries.ts`
  - Fetch Supabase:
    - Tabella: `teams`
    - Select: `id, name, logo, league_id`
    - Filter: `.eq('league_id', leagueId)` (se numerico, usa number)
    - Abort: se presente `signal`, passa `.abortSignal(signal)` (cancellazione reale)
    - Ordinamento: demandato al sort client (`localeCompare`), nessun `.order` lato Supabase
  - Normalizzazione:
    - `id` → string
    - `name` trim
    - `logo` trim o `null`
  - Validazione:
    - `TeamListSchema.safeParse(normalized)`
    - se fallisce: log e `throw new Error('Invalid teams data')`
  - Error handling:
    - Supabase client non inizializzato → throw immediato.
    - Abort → ri-lancia `AbortError` senza tracciarlo come errore.
    - Abort handling: se `signal.aborted` prima della query → lancia `AbortError` (il segnale non viene passato a Supabase).

Riferimenti:

- `./services/queryKeys.ts`
- `./services/queries.ts`

### `constants/`

- Non ci sono tokens locali: il modulo usa il theme centralizzato.

### `i18n/`

- `./i18n/register.ts`
  - Registra bundle `it` e `en` nel namespace `leagues.teams`.
  - Espone helper `lt(...)` per le traduzioni.

- `./i18n/it.json`, `./i18n/en.json`
  - Dizionari di stringhe UI per il modulo.

Riferimenti:

- `./i18n/register.ts`
- `./i18n/it.json`
- `./i18n/en.json`

### `__tests__/`

Dalla struttura allegata:

- `./__tests__/TeamsScreen.spec.tsx`
- `./__tests__/TeamList.spec.tsx`
- `./__tests__/useTeams.spec.tsx`
- `./__tests__/queries.invalidPayload.spec.ts`

Nota: non ho ancora letto questi file in dettaglio; i nomi indicano copertura su screen/UI/hook e un caso negativo sulla validazione payload.

---

## 5) Flusso dati (data flow)

Diagramma testuale (basato sul codice):

```
UI (TeamsScreen)
→ Hook (useTeams)
→ TanStack Query (useQuery)
→ Service (fetchTeamsByLeague in services/queries.ts)
→ Supabase (from('teams').select(...).eq('league_id', leagueId))
→ Normalizzazione (id/name/logo)
→ Validazione Zod (TeamListSchema)
→ ritorno al Hook (select: dedup + sort)
→ UI (TeamList → FlatList)
```

### Caching & invalidation (TanStack Query)

- Chiave: `leaguesTeamsQueryKeys.teams.byLeague(leagueId)` (`./services/queryKeys.ts`)
- `staleTime/gcTime`: 24h
- No refetch on focus (`refetchOnWindowFocus: false`)
- Refetch on reconnect (`refetchOnReconnect: true`)

Invalidation: non presente nel modulo (nessuna mutate). Se altrove modifichi i team, invalidare usando `leaguesTeamsQueryKeys.teams.byLeague(leagueId)`.

### Gestione loading / error / empty

- Loading: `loading === true` → `LoadingState` (`./components/LoadingState.tsx`)
- Error: `error` string → `AppErrorState` (shared) con `onRetry={onRefresh}`
- Empty: `teams.length === 0` → `AppEmptyState` (shared) dentro `FlatList` refreshabile

---

## 6) Convenzioni & pattern del modulo

### Naming & struttura

- Barrel export unico: `./index.ts`.
- Query keys centralizzate: `leaguesTeamsQueryKeys.*` in `./services/queryKeys.ts`.
- Schemi Zod in `./services/schemas.ts`.
- Service layer in `./services/queries.ts`.

### Error handling

- `fetchTeamsByLeague`:
  - Se client Supabase mancante → errore esplicito e log.
  - Se Supabase risponde con `error` → log + throw.
  - Se payload invalido (Zod) → log + throw `Invalid teams data`.

- UI:
  - `TeamList` mostra `AppErrorState`/`AppEmptyState` (shared) e collega retry a `onRefresh`.
  - `useTeams` espone `errorMessage` (string) per la UI.

Riferimenti:

- `./services/queries.ts`
- `./hooks/useTeams.ts`

### i18n

- Bundle locale registrato in `./i18n/register.ts` (namespace `leagues.teams`).
- Helper `lt(...)` per traduzioni UI con fallback; `t(...)` resta per chiavi comuni (`common.*`).

Riferimento: `./screens/TeamsScreen.tsx`

### Tokens / design system

- Il modulo usa il theme centralizzato (nessun token locale).

### Analytics / logger

Presenti:

- Analytics: `track(...)` in `TeamsScreen` e `useTeams`.
- Logger: `logger` in `useTeams` e `services/queries.ts`.

Eventi osservabili dal codice:

- `Leagues.Teams.Opened`
- `Leagues.Teams.Refresh`
- `Leagues.Teams.Navigate.Team`
- `Leagues.Teams.Fetch.Success`
- `Leagues.Teams.Fetch.Empty`
- `Leagues.Teams.Fetch.Error`

Riferimenti:

- `./screens/TeamsScreen.tsx`
- `./hooks/useTeams.ts`
- `./services/queries.ts`

---

## 7) Testing

### Come eseguire i test

Comando modulare già configurato:

```bash
npm run module:verify -- leagues-teams
```

Copre lint + typecheck + test del modulo.

### Mappa test → feature

- `./__tests__/TeamsScreen.spec.tsx`
  - feature flag on/off, render lista, stato di errore mockato.

- `./__tests__/TeamList.spec.tsx`
  - rendering stati loading/empty e tap su team.

- `./__tests__/useTeams.spec.tsx`
  - success/empty (caso error skip) con mock del service.

- `./__tests__/queries.invalidPayload.spec.ts`
  - validazione Zod: payload invalido → errore.

---

## 8) Appendice

### File map (file → ruolo)

| File                                         | Ruolo                                                                   |
| -------------------------------------------- | ----------------------------------------------------------------------- |
| `./index.ts`                                 | API pubblica del modulo (barrel export)                                 |
| `./screens/TeamsScreen.tsx`                  | Screen principale: gating feature, analytics, navigazione, wiring lista |
| `./hooks/useTeams.ts`                        | Hook: fetch (TanStack Query), dedup+sort, logging/analytics, refresh    |
| `./services/queryKeys.ts`                    | Factory query keys per caching/invalidation                             |
| `./services/queries.ts`                      | Fetch Supabase + normalizzazione + validazione Zod + error handling     |
| `./services/schemas.ts`                      | Schemi Zod e tipo `Team`                                                |
| `./components/TeamList.tsx`                  | Contenitore stati (QueryState) + vetrina sul success                    |
| `./components/TeamsCarousel.tsx`             | Vetrina MLS: hero paging + pannello dati + miniature                    |
| `./components/LoadingState.tsx`              | Skeleton loading                                                        |
| (stati errore/vuoto)                         | Usa `AppErrorState`/`AppEmptyState` dal shared                          |
| `./i18n/register.ts`                         | Registrazione bundle i18n (it/en) + helper `lt(...)`                    |
| `./i18n/it.json`                             | Traduzioni italiane per il modulo                                       |
| `./i18n/en.json`                             | Traduzioni inglesi per il modulo                                        |
| `./__tests__/TeamsScreen.spec.tsx`           | test screen                                                             |
| `./__tests__/TeamList.spec.tsx`              | test list UI                                                            |
| `./__tests__/useTeams.spec.tsx`              | test hook                                                               |
| `./__tests__/queries.invalidPayload.spec.ts` | test validazione payload                                                |

### Assunzioni

- La tabella Supabase `teams` esponga almeno i campi `id, name, logo, league_id`.
- L’app abbia un TanStack Query `QueryClientProvider` configurato (necessario per `useQuery`).
- La feature flag `isLeaguesTeamsEnabled()` sia definita e coerente con gli altri moduli.

### Informazioni mancanti

Per una documentazione “di integrazione” ancora più precisa, sarebbe utile verificare (fuori modulo):

- Implementazione e contratti di `@/core/supabase` (typing, supporto abort, ecc.).
- Contratti di `@/core/analytics` e `@/core/logger/logger`.
- Comandi test/lint/typecheck effettivi per `leagues-teams` nel `package.json`.

### Note tecniche

- In `useTeams`, la queryKey quando manca `leagueId` è `leaguesTeamsQueryKeys.teams.all`, ma la query è disabilitata (`enabled: !!leagueId`): è una scelta ok per evitare fetch accidentalmente “globale”.
- `fetchTeamsByLeague` passa `AbortSignal` a Supabase via `.abortSignal(signal)`; gli abort non sono tracciati come errori né mostrati in UI.
