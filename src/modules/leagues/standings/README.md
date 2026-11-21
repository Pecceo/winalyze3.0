# Leagues · Standings (Classifica) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/leagues/standings`  
**Scopo:** mostrare la **classifica** di una lega in **4 viste tematiche** — Generale, **Casa**,
**Trasferta** e **Forma** (ultimi cinque esiti reali + punti forma) — con righe trasparenti,
**zone colorate** a barra laterale + legenda, forma a 5 pallini, ordinamento per colonna e
**prefetch** Team. La vista Forma mostra soltanto squadra, ultimi cinque e Pt5, senza la posizione
della Generale.

Cosa offre, in breve:

- Una screen pronta: `StandingsScreen` (export pubblico del modulo).
- Hook `useStandingsViews(leagueId, seasonId)`: compone la classifica ufficiale
  (`useStandings`) con gli split **derivati dalle fixtures FT** (`fetchSeasonFixtureStats`,
  compute puro `computeTeamSplits` — validato: i punti derivati coincidono con la classifica
  ufficiale) e produce righe per la vista attiva con sort per colonna.
- Servizi `getStandingsByLeague` + `fetchSeasonFixtureStats` con fetch da **Supabase**,
  validazione runtime con **Zod**, logging e analytics.
- UI modulare: una sola scroll verticale di pagina; la `StandingsTable` mantiene fisse posizione e squadra e usa un unico swipe orizzontale per le statistiche,
  `ViewModeToggle` (4 pill), `LoadingState` + stati condivisi (`AppErrorState`,
  `AppEmptyState` via `QueryState`).

**Quando usarlo**

- Quando vuoi mostrare la classifica di una lega, con UX “app-like” (sorting + stati + prefetch).
- Quando hai già una sorgente Supabase con tabella `standings` e join a `teams`.
- Quando ti serve coerenza con caching/invalidation TanStack Query tramite chiavi centralizzate.

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- Rendering della classifica (tabella + righe) e gestione interazioni (tap su riga, toggle view).
- Fetch dati standings per `leagueId` da Supabase.
- Validazione runtime dei dati (Zod) e normalizzazione minima (calcolo `goalDifference`).
- Integrazioni trasversali: analytics (`track`), feature flag (`isLeaguesStandingsEnabled`), i18n locale (`st`), logger (`logger`).
- Prefetch di query del modulo Team Overview per alcuni team (top list + JIT sul tap).
- Gestione stati UI tramite `QueryState` + componenti shared `AppErrorState`/`AppEmptyState` (non esistono `ErrorView`/`EmptyState` locali).
- View mode con valori neutri (`compact` / `full`) e label localizzate.

Non include (dal codice fornito):

- Navigazione “diretta” (React Navigation / expo-router): la screen espone una callback `onNavigateTeam`.
- Mutazioni/aggiornamenti della classifica (solo read).
- Adapter dedicati separati (la trasformazione raw → domain è fatta direttamente in `queries.ts`).
- Se `leagueId` non è convertibile a numero → errore esplicito (input invalido), non “empty”.

### Entry point (API pubblica)

L’entry point del modulo è `./index.ts`, che esporta:

- `StandingsScreen` da `./screens/StandingsScreen`

**Import:**

```ts
import { StandingsScreen } from '@/src/modules/leagues/standings';
```

Riferimento: `./index.ts`

---

## 3) Come si usa

### Navigazione / Screen

La screen principale è `StandingsScreen` (`./screens/StandingsScreen.tsx`).

Props disponibili (dal codice):

- `leagueId: string` (**obbligatoria**) — usata per fetch e analytics.
- `onNavigateTeam?: (teamId: string) => void` (**opzionale**) — chiamata quando si preme una riga (team).

Esempio realistico (pseudo-codice, coerente con l’implementazione):

```tsx
import { StandingsScreen } from '@/src/modules/leagues/standings';

export function LeagueTabStandings({ leagueId, router }) {
  return (
    <StandingsScreen
      leagueId={leagueId}
      onNavigateTeam={(teamId) => {
        // la navigazione dipende dall'app (expo-router / react-navigation)
        router.push(`/team/${teamId}`);
      }}
    />
  );
}
```

Note importanti:

- La screen **non naviga da sola**: emette l’evento via `onNavigateTeam`.
- Se la feature è disabilitata: mostra `FeatureDisabledView` e non tenta il fetch.

Riferimenti:

- `./screens/StandingsScreen.tsx` (props + stati UI + tap row)
- `@/src/shared/components/FeatureDisabledView` (usato quando feature flag è off)

### Uso di hook/servizi (se ti serve integrarli altrove)

Hook (uso interno, ma riusabile):

```ts
import { useStandings } from '@/src/modules/leagues/standings/hooks/useStandings';

const s = useStandings(leagueId);
// s.data, s.isLoading, s.error, s.setSort, s.viewMode, ...
```

Servizio (uso a basso livello):

```ts
import { getStandingsByLeague } from '@/src/modules/leagues/standings/services/queries';

const rows = await getStandingsByLeague({ leagueId });
```

Requisiti/dipendenze funzionali:

- `leagueId` deve essere truthy: l’hook abilita la query con `enabled: !!leagueId`.
- Deve esistere un Supabase client inizializzato (`getSupabaseClient()`), altrimenti viene lanciato un errore.

Riferimenti:

- `./hooks/useStandings.ts`
- `./services/queries.ts`

---

## 4) Architettura interna

### `screens/`

- `./screens/StandingsScreen.tsx`
  - Orchestratore UI + dati.
  - Responsabilità:
    - Feature flag gate (`isLeaguesStandingsEnabled()`).
    - Stati: loading, error, empty, success.
    - Wiring di `ViewModeToggle` + `StandingsTable`.
    - Analytics:
      - `Leagues.Standings.Opened`
      - `Leagues.Standings.Navigate.Team`
    - Prefetch su TanStack Query per Team Overview (top 6 + JIT quando premi una riga).

Stati gestiti:

- **Disabled:** `FeatureDisabledView` con copy i18n.
- **Loading:** `LoadingState`.
- **Error:** `AppErrorState` (via `QueryState`) con retry che chiama `s.refetch()`.
- **Empty:** `AppEmptyState` (via `QueryState`).
- **Success:** tabella completa + toggle.

Riferimento: `./screens/StandingsScreen.tsx`

### `components/`

Componenti principali e responsabilità:

- `./components/StandingsTable.tsx`
  - Tabella integrata nella scroll verticale di pagina, con colonne posizione/squadra fisse e un'unica area orizzontale condivisa tra intestazione e righe statistiche.
  - Header ordinabili via `onSort(col)`.
  - Gestisce la visibilità di colonne extra quando `viewMode === 'full'`.
  - A11y + testID per sorting (`testID="sort-${col}"`).

- `./components/StandingsRow.tsx`
  - Render di una singola riga.
  - Usa `expo-image` per il logo.
  - In modalità “full” mostra anche: GF/GA, `goalDifference` (formatter) e “forma” (dots).
  - Ottimizzazione: `memo` con comparator custom per ridurre re-render.

- `./components/ViewModeToggle.tsx`
  - Toggle tra `compact` / `full` (label i18n).
  - Copie localizzate via `st(...)`.

- `./components/LoadingState.tsx`
  - Skeleton “a pillole/barre” basato su theme + layout.

Stati error/empty sono forniti da `@/shared/ui/states` (`AppErrorState`, `AppEmptyState`) tramite `QueryState` nello screen: non esistono componenti locali `ErrorView`/`EmptyState`.

Riferimenti:

- `./components/StandingsTable.tsx`
- `./components/StandingsRow.tsx`
- `./components/ViewModeToggle.tsx`
- `./components/LoadingState.tsx`
- `@/shared/ui/states` (AppErrorState, AppEmptyState, QueryState)

### `hooks/`

- `./hooks/useStandings.ts`
  - Incapsula TanStack Query (`useQuery`) + stato UI derivato.
  - Mantiene stato locale:
    - `sortColumn` (default: `'points'`)
    - `sortDirection` (default: `'desc'`)
  - `viewMode` (default: `'compact'`)
  - Sorting:
    - `goalDifference` è gestito come colonna “virtuale” (calcolata sul domain).
    - Tie-breaker: `team.name` (se presente), in ordine alfabetico.
  - Direzione predefinita: `points` desc; nuovo sort imposta `goals_against` asc, altri desc; toggle inverte asc/desc se il col è già selezionato.
  - View mode valori neutri (`compact`/`full`) con label i18n.
  - Analytics:
    - Sorting **debounced** (300ms) su evento `Leagues.Standings.Sort.Changed`
    - View mode immediato `Leagues.Standings.ViewMode.Changed`
    - Flush su unmount dell’ultimo evento sort pendente.
  - Caching:
    - `staleTime`: 20 minuti
    - `gcTime`: 60 minuti
    - disabilita `refetchOnWindowFocus`, abilita `refetchOnReconnect`

Riferimento: `./hooks/useStandings.ts`

### `services/`

- `./services/queryKeys.ts`
  - Convenzione chiavi TanStack Query:
    - `standingsKeys.all = ['leagues', 'standings']`
    - `standingsKeys.league(leagueId) = [...all, leagueId]`

- `./services/queries.ts`
  - Fetch Supabase:
    - Tabella: `standings`
    - Select: `team_id, league_id, points, played, won, draw, lost, goals_for, goals_against, form`
    - Join: `team:teams ( id, name, logo )`
    - Filter: `.eq('league_id', leagueId)`
  - Validazione:
    - `StandingSchema.safeParse(row)`; righe invalide vengono scartate (warn + skip) e conteggiate.
  - Trasformazione raw → domain:
    - Normalizza `team.logo` a `null` quando assente.
    - Calcola `goalDifference = goals_for - goals_against`.
    - Se `leagueId` non è numerico → errore “invalid input” (non viene trattato come empty).
  - Error handling:
    - Se Supabase client non inizializzato → throw immediato con log + analytics.
    - Errori Supabase classificati (`classifySupabaseError`) e trasformati in userMessage più chiaro.
    - Catch generale (`classifyUnexpectedError`) per “network/unexpected”; abort non tracciato come errore.
    - Righe invalide tracciate con evento `Leagues.Standings.Data.InvalidRow` (include `invalidCount`).

- `./services/schemas.ts`
  - Schemi Zod:
    - `TeamJoinSchema` (nullable/optional).
    - `StandingSchema` (strict) con coercion numerica e `.catch(0)` su campi numerici.
  - Tipi:
    - `StandingBase` + `Standing` (estende con `goalDifference`).

> Nota: nel modulo **non esiste** un file `adapters.ts`; l’adapter è “inline” in `queries.ts`.

Riferimenti:

- `./services/queryKeys.ts`
- `./services/queries.ts`
- `./services/schemas.ts`

### `types/`

Non presente nella struttura fornita del modulo. I tipi “pubblici” sono definiti in `./services/schemas.ts` (`Standing`, `StandingBase`).

### `utils/`

- `./utils/formatters.ts`
  - `formatGoalDifference(difference)` → stringa con `+` se positivo.

- `./utils/formDots.ts`
  - `getFormDots(form)`:
    - `null`/vuoto → `[]`
    - prende max 5 char
    - mapping: `W` → win, `D` → draw, `L` → loss, default → dotDefault
    - colori definiti dalla UI (theme in `StandingsRow`)

Riferimenti:

- `./utils/formatters.ts`
- `./utils/formDots.ts`

### `constants/`

- `./constants/layout.ts`
  - Helper `getStandingsLayout(theme)` per layout colonne, logo, header e dots.
  - Usato dai componenti per scalare le dimensioni in base al tema.

> i18n: il modulo espone un bundle locale (`./i18n`) con namespace dedicato.

Riferimento: `./constants/layout.ts`

### `i18n/`

- `./i18n/register.ts`
  - Registra bundle `it` e `en` nel namespace `leagues.standings`.
  - Espone helper `st(...)` per le traduzioni.

- `./i18n/it.json`, `./i18n/en.json`
  - Dizionari di stringhe UI per il modulo.

Riferimenti:

- `./i18n/register.ts`
- `./i18n/it.json`
- `./i18n/en.json`

### `__tests__/`

Copertura (dal codice):

- `./__tests__/useStandings.spec.ts`
  - Verifica comportamento hook:
    - sort + view mode
    - flush evento sort debounced su unmount
  - Mocka `getStandingsByLeague`.
  - Usa `QueryClientProvider`.

- `./__tests__/StandingsTable.ui.spec.tsx`
  - Verifica UI tabella:
    - click header sort (via testID)
    - press su riga (via `row-0`)
    - render vuoto senza crash
    - header extra in modalità `full`

- `./__tests__/StandingsScreen.error.spec.tsx`
  - Verifica: in errore appare `AppErrorState` e “Riprova” chiama `refetch`.

- `./__tests__/queries.spec.ts`
  - Verifica: errore input invalido (leagueId non numerico) e tracking invalid rows.

- `./__tests__/formDots.spec.ts`
  - Edge cases `getFormDots` (null/empty, trim a 5, mapping colori).

Cosa manca (dal codice fornito):

- Test su `services/queries.ts` per mappare errori Supabase specifici (auth/404/429) e abort.
- Test UI aggiuntivi su `LoadingState` e sugli stati condivisi usati via `QueryState`.
- Test su prefetch di `StandingsScreen` (effetti su `prefetchTeamOverview`).

Riferimenti: `./__tests__/*`

---

## 5) Flusso dati (data flow)

Diagramma testuale (basato sul codice):

```
UI (StandingsScreen)
→ Hook (useStandings)
→ TanStack Query (useQuery)
→ Service (getStandingsByLeague in services/queries.ts)
→ Supabase (from('standings').select(...).eq('league_id', leagueId))
→ Validazione (StandingSchema.safeParse in services/schemas.ts)
→ “Adapter” inline (normalizzazione team + goalDifference)
→ ritorno al Hook (data ordinata + stato sort/view)
→ UI (StandingsTable + StandingsRow)
```

### Caching & invalidation (TanStack Query)

- Chiave: `standingsKeys.league(leagueId)` (`./services/queryKeys.ts`)
- `staleTime`: 20 min (dati considerati freschi)
- `gcTime`: 60 min (cache mantenuta dopo ultimo uso)
- Non refetch su focus finestra (`refetchOnWindowFocus: false`)
- Refetch su reconnect (`refetchOnReconnect: true`)

Invalidation: non presente nel modulo (nessuna mutate). Se altrove modifichi standings, dovresti invalidare usando `standingsKeys.league(leagueId)`.

### Gestione loading / error / empty

- Loading: `s.isLoading` → `LoadingState` (`./components/LoadingState.tsx`)
- Error: `s.error` (string) → `AppErrorState` con retry `s.refetch()` (via `QueryState`)
- Empty: `!s.data || s.data.length === 0` → `AppEmptyState` (via `QueryState`)

Nota: `queries.ts` costruisce messaggi “user-friendly” per l’errore, quindi `AppErrorState` mostra direttamente `message`.

### Prefetch (se presente)

Sì, in `StandingsScreen`:

- Prefetch “top 6” team (solo quando dati caricati) verso Team Overview tramite adapter `prefetchTeamOverview` (cooldown per sessione, niente coupling diretto su queryKeys).
- Prefetch “just-in-time” sul tap della riga (forzato) tramite lo stesso adapter.

Riferimento: `./screens/StandingsScreen.tsx`

---

## 6) Convenzioni & pattern del modulo

### Naming & struttura

- Query keys centralizzate: `standingsKeys.*` in `./services/queryKeys.ts`.
- Schemi Zod in `./services/schemas.ts` (runtime validation + tipi TS).
- Service layer in `./services/queries.ts` (fetch + classify error + mapping domain).
- Prefetch verso modulo Team tramite API pubblica (`prefetchTeamOverview`) anziché query keys interne.

### Error handling

- `getStandingsByLeague`:
  - logga errori con `logger.error(...)`
  - invia eventi analytics `Leagues.Standings.Fetch.Error`
  - traduce errori in messaggi OK per UI (throw `new Error(userMessage)`)
  - per errori di input invalido lancia errore dedicato (reason `invalid-input`)
  - traccia righe invalide con evento `Leagues.Standings.Data.InvalidRow` (conteggio)

- UI:
  - `StandingsScreen` mostra `AppErrorState` (tramite `QueryState`) e collega `onRetry` a `refetch`.

Riferimenti:

- `./services/queries.ts`
- `./screens/StandingsScreen.tsx`

### i18n

- Bundle locale registrato in `./i18n/register.ts` (namespace `leagues.standings`).
- Helper `st(...)` per traduzioni UI con fallback; `t(...)` resta per chiavi comuni (`common.*`).
- Risorse in `./i18n/it.json` e `./i18n/en.json`.

Riferimenti:

- `./screens/StandingsScreen.tsx`
- `./components/*`

### Tokens / design system

- Il modulo usa il theme centralizzato (`useAppTheme`) + `getStandingsLayout` per layout e colori.
- Non sono presenti tokens locali dedicati al modulo.

Riferimento: `./constants/layout.ts`

### Analytics / logger

Presenti:

- Analytics: `track(...)` in screen/hook/services.
- Logger: `logger` in `queries.ts`.

Eventi osservabili dal codice:

- `Leagues.Standings.Opened`
- `Leagues.Standings.Navigate.Team`
- `Leagues.Standings.Fetch.Success`
- `Leagues.Standings.Fetch.Empty`
- `Leagues.Standings.Fetch.Error`
- `Leagues.Standings.Sort.Changed` (debounced)
- `Leagues.Standings.ViewMode.Changed`

Riferimenti:

- `./screens/StandingsScreen.tsx`
- `./hooks/useStandings.ts`
- `./services/queries.ts`

---

## 7) Testing

### Come eseguire i test

Task disponibili nel workspace:

- `npm run module:verify -- leagues-standings` (lint + typecheck + test del modulo)
- In editor è presente il task `lint:typecheck:test:leagues-standings` che esegue lo stesso flow.

> Adegua a pnpm/yarn se usi un package manager diverso.

### Mappa test → feature

- `./__tests__/useStandings.spec.ts`
  - Sorting e view mode nell’hook.
  - Debounce + flush analytics sort su unmount.

- `./__tests__/StandingsTable.ui.spec.tsx`
  - Interazioni UI:
    - tap su header sort
    - tap su riga
  - Condizioni UI:
    - table ok con data []
    - colonne extra in `viewMode="full"`

- `./__tests__/StandingsScreen.error.spec.tsx`
  - Stato di errore UI e retry → `refetch`.

- `./__tests__/formDots.spec.ts`
  - Pure function: generazione dot forma (edge cases).

### Suggerimenti per nuovi test utili

- **Services**: test su `getStandingsByLeague`:
  - quando Supabase restituisce errore 401/403/429/404 (verifica `userMessage`)
  - quando `StandingSchema` fallisce (riga scartata)
  - calcolo `goalDifference` corretto
- **Screen prefetch**:
  - verifica che per shortlist top 6 chiami `queryClient.prefetchQuery` con queryKeys attese
  - verifica JIT prefetch su tap riga
- **Accessibility**:
  - snapshot/asserzioni su `accessibilityLabel` di righe e header

---

## 8) Appendice

### File map (file → ruolo)

| File                                         | Ruolo                                                                                        |
| -------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `./index.ts`                                 | API pubblica del modulo (barrel export)                                                      |
| `./screens/StandingsScreen.tsx`              | Screen principale: gating feature, stati UI, table, prefetch, analytics                      |
| `./hooks/useStandings.ts`                    | Hook: fetch (TanStack Query), sort, view mode, eventi analytics                              |
| `./services/queryKeys.ts`                    | Factory query keys per caching/invalidation                                                  |
| `./services/queries.ts`                      | Fetch Supabase + validazione Zod + mapping domain + error classification + logging/analytics |
| `./services/schemas.ts`                      | Schemi Zod e tipi TS (`Standing`)                                                            |
| `./components/StandingsTable.tsx`            | Tabella con header ordinabili e modalità compact/full                                        |
| `./components/StandingsRow.tsx`              | Riga tabella (logo, form dots, memo)                                                         |
| `./components/ViewModeToggle.tsx`            | Toggle UI per view mode                                                                      |
| `./components/LoadingState.tsx`              | Skeleton loading                                                                             |
| `@/shared/ui/states`                         | `AppErrorState`, `AppEmptyState`, `QueryState` usati nello screen                            |
| `./utils/formatters.ts`                      | formatter (`goalDifference`)                                                                 |
| `./utils/formDots.ts`                        | mapping form string → dots colorati                                                          |
| `./constants/layout.ts`                      | helper layout per colonne/dots/logo/header                                                   |
| `./i18n/register.ts`                         | Registrazione bundle i18n (it/en) + helper `st(...)`                                         |
| `./i18n/it.json`                             | Traduzioni italiane per il modulo                                                            |
| `./i18n/en.json`                             | Traduzioni inglesi per il modulo                                                             |
| `./__tests__/useStandings.spec.ts`           | test hook: sort/view + debounce analytics                                                    |
| `./__tests__/StandingsTable.ui.spec.tsx`     | test UI tabella                                                                              |
| `./__tests__/StandingsScreen.error.spec.tsx` | test screen: errore + retry                                                                  |
| `./__tests__/queries.spec.ts`                | test servizio: input invalido e righe scartate                                               |
| `./__tests__/formDots.spec.ts`               | test util: form dots                                                                         |

### Assunzioni

- La tabella Supabase `standings` e la join `teams` esistono e rispettano i campi selezionati in `./services/queries.ts`.
- L’app abbia un TanStack Query `QueryClientProvider` configurato a livello root (necessario per `useQuery` e per i prefetch in screen).
- La navigazione alla pagina team venga gestita esternamente tramite `onNavigateTeam`.

### Informazioni mancanti

Nessun file “dichiarato” nella struttura del modulo risulta mancante rispetto all’attachment fornito.

Detto questo, per completare una documentazione “di integrazione” ancora più precisa sarebbe utile verificare anche (fuori modulo):

- Implementazione di `@/src/core/i18n` (per capire formati e fallback).
- Struttura e contratti di `@/src/core/analytics` e `@/src/core/analytics/context`.
- Configurazione di `@/core/supabase` e inizializzazione del client.
- Interfacce/queryKeys del modulo Team Overview usate nel prefetch:
  - `@/src/modules/team/overview/services/queryKeys`
  - `@/src/modules/team/overview/services/getTeamMatches`
  - `@/src/modules/team/overview/services/getNextMatch`
  - `@/src/modules/team/overview/services/getTeamInsights`

### Note tecniche

- La trasformazione raw → domain è inline in `./services/queries.ts` (nessun adapters.ts dedicato).
- Il view mode ora usa valori neutri (`compact` | `full`), le label restano localizzate via i18n.
- Il `signal` di TanStack Query viene propagato a Supabase (se supportato via `abortSignal`); gli abort non sono tracciati come errori e non mostrano stato di errore.
