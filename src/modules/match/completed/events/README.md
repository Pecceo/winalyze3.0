# Match · Completed · Events — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/match/completed/events`  
**Scopo:** mostrare, per un match completato, la **cronologia degli eventi** (per tempo) con UI a due colonne (casa/trasferta), supporto per eventi speciali (es. **VAR**, **sostituzioni**, **autogol**), e stati UI (loading/error/empty/feature disabled).

Cosa offre, in breve:

- Una screen/tab pronta: `MatchEventsTabScreen`.
- Un hook `useMatchEvents({ fixtureId })` basato su **TanStack Query**.
- Un servizio `getMatchEvents(fixtureId)` che legge da **Supabase**, valida runtime via **Zod** e applica timeout.
- Utility pure per normalizzare minuto, raggruppare per tempo e determinare side home/away.

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- Rendering della tab eventi (titolo + liste per primo/secondo tempo).
- Fetch da Supabase della tabella `events` con join (tipo evento + player + related_player).
- Validazione runtime payload (`RawEventsListSchema`).
- Derivazioni per la UI:
  - grouping per tempo (`groupByHalf`)
  - label minuto (`formatMinuteLabel`)
  - determinazione lato casa/trasferta con gestione autogol (`isHomeTeamEvent`).
- Analytics: eventi `Opened`, `Rendered`, `FirstScroll`, `Dwell`, `Error`, `Disabled`.

Non include (dal codice attuale):

- Retry button cablato nello screen (lo screen rende `ErrorView` senza `onRetry`).
- “SectionList” nativa: usa `VirtualList` e renderizza due liste (una per tempo).

### Entry point (API pubblica)

L’entry point del modulo è `./index.ts`, che esporta:

- `MatchEventsTabScreen` da `./screens/MatchEventsTabScreen`
- `MatchEventsTabProps` da `./types`

Riferimento: `src/modules/match/completed/events/index.ts`.

---

## 3) Come si usa

### Screen / Tab

La UI principale è `MatchEventsTabScreen` (`./screens/MatchEventsTabScreen.tsx`).

Props (da `./types`):

- `fixtureId: string | number` (**obbligatoria**) — usata per query + tracking.
- `home_team_id: string | number` (**obbligatoria**) — usata per allineare gli eventi sul lato corretto.
- `away_team_id: string | number` (**obbligatoria**) — definita nelle props, ma nello screen attuale non è usata.

Esempio d’uso:

```tsx
import { MatchEventsTabScreen } from '@/src/modules/match/completed/events';

export function CompletedMatchTabs({ fixtureId, homeId, awayId }) {
  return (
    <MatchEventsTabScreen
      fixtureId={fixtureId}
      home_team_id={homeId}
      away_team_id={awayId}
    />
  );
}
```

### Fetch diretto (se serve)

Il servizio di basso livello è `getMatchEvents(fixtureId)`:

- Legge da Supabase `events`.
- Applica `TIMEOUT_MS = 8000`.
- Ritorna sempre `RawEvent[]` (in caso di errori: array vuoto).

Riferimento: `./services/getMatchEvents.ts`.

---

## 4) Architettura interna

### `screens/`

- `./screens/MatchEventsTabScreen.tsx`
  - Feature flag gate: `isMatchCompletedEventsEnabled()`.
  - Tracking:
    - `Match.Completed.Events.Opened` (mount)
    - `Match.Completed.Events.Dwell` (unmount, con `dwell_ms`)
    - `Match.Completed.Events.Disabled` (feature off)
    - `Match.Completed.Events.Rendered` (prima render con dati)
    - `Match.Completed.Events.FirstScroll` (prima interazione scroll)
    - `Match.Completed.Events.Error` (stato errore)
  - Stati UI:
    - loading → `LoadingState`
    - error → `ErrorView`
    - empty → `EmptyState`
    - success → due sezioni: primo + secondo tempo, ciascuna con `HalfHeader` e `VirtualList`
  - Rendering riga:
    - `VAR` → `VarRow`
    - altri → `EventRow`

Riferimento: `./screens/MatchEventsTabScreen.tsx`.

### `hooks/`

- `./hooks/useMatchEvents.ts`
  - Usa `useQuery<RawEvent[]>` con key `queryKeys.matchCompletedEvents(fixtureId)`.
  - Caching:
    - `staleTime`: 6 ore
    - `gcTime`: 24 ore
    - `refetchOnWindowFocus: false`
    - `refetchOnReconnect: true`
  - Derivazioni:
    - `data` = `query.data ?? []`
    - `sections` = `groupByHalf(data)` via `useMemo`

Riferimenti:
- `./hooks/useMatchEvents.ts`
- `./services/queryKeys.ts`

### `services/`

- `./services/queryKeys.ts`
  - `['match', 'completed', 'events', String(fixtureId)]`

- `./services/getMatchEvents.ts`
  - Supabase query:
    - `from('events')`
    - select con join:
      - `type(id, name)`
      - `player:players!player_id(id, name, display_name, team_id)`
      - `related_player:players!related_player_id(id, name, display_name, team_id)`
    - filtri:
      - `.eq('fixture_id', fixtureIdStr)`
      - `.neq('type', 1697)` (esclude un tipo evento specifico)
    - ordine:
      - `.order('minute', { ascending: true })`
  - Timeout: `withTimeout(..., 8000)`.
  - Validazione:
    - `RawEventsListSchema.safeParse(resp.data ?? [])`
  - Logging:
    - `${SCOPE}.Fetch.Success` / `.Fetch.Empty` / `.Fetch.Error` / `.Parse.Error`
  - Failure mode:
    - se Supabase client manca → log error e ritorna `[]`
    - se errore query/timeout/parse → log error e ritorna `[]`

- `./services/schemas.ts`
  - definisce `RawEventSchema` e `RawEventsListSchema`.
  - i join `player` e `related_player` sono `nullable().optional()`.

### `components/`

Componenti principali:

- `EventRow`
  - UI “due lati” (home/away) + colonna minuto centrale.
  - Usa `isHomeTeamEvent` e gestisce:
    - autogol (flip lato)
    - sostituzioni (`EVENT_TYPE.SUBSTITUTION`) mostrando anche `related_player`.
  - Non renderizza VAR (ritorna `null`), perché VAR è gestito da `VarRow`.

- `VarRow`
  - Riga centrata con icona VAR e label `me('var', 'VAR')`.

- `HalfHeader`
  - Presentazionale (label per primo/secondo tempo).

- `EmptyState`, `LoadingState`, `ErrorView`
  - Stati UI semplici e localizzati.

- `EventIconAdapter`
  - Re-export di `EventIcon` da `@/shared/components/EventIcon` per stabilizzare l’import.

Nota: nel modulo esistono anche `FeatureDisabledState` e `NoEventsState`, ma lo screen attuale usa `EmptyState` sia per il caso empty sia per feature disabilitata.

### `constants/`

- `./constants/ui.ts`: palette, spacing, radius e sizes (es. `sizes.minuteCol = 40`).

### `utils/`

- `./utils/events.ts`
  - `EVENT_TYPE`: `VAR`, `OWN_GOAL`, `SUBSTITUTION`.
  - `toMinuteNumber(min)` + `formatMinuteLabel(min)`.
  - `isOwnGoal(event)`.
  - `isHomeTeamEvent(event, homeTeamId)` (flip per autogol).
  - `groupByHalf(events)` (<=45 primo tempo, >45 secondo tempo; skip minute null/non parsabile).

---

## 5) Dati e contratti (tipi)

### Tipo principale: `RawEvent`

Il tipo è definito a runtime da `RawEventSchema` (`./services/schemas.ts`). Campi principali usati dal modulo:

- `id`, `fixture_id`
- `minute` (string/number/null)
- `type` (join con `id` e `name`)
- `player` e `related_player` (join con `id`, `name`, `display_name`, `team_id`)

Riferimenti:
- `./services/schemas.ts`
- `./types/index.ts`

### Props pubbliche

`MatchEventsTabProps`:

- `fixtureId`
- `home_team_id`
- `away_team_id`

Riferimento: `./types/index.ts`.

---

## 6) Stati UI, error handling e logging

### Stati UI

Gestiti in `MatchEventsTabScreen`:

- **Feature disabled:** tracking `Match.Completed.Events.Disabled` + `EmptyState`.
- **Loading:** `LoadingState`.
- **Error:** tracking `Match.Completed.Events.Error` + `ErrorView`.
- **Empty:** `EmptyState`.
- **Success:** rendering sezioni + `VirtualList`.

### Error handling (service)

`getMatchEvents`:

- non throwa verso l’alto: normalizza tutto a `[]`.
- logga errori con scope `Match.Completed.Events.*`.
- valida payload via Zod e, se non valido, logga `.Parse.Error`.
- applica timeout 8s.

---

## 7) i18n

- Bundle locale registrato in `./i18n/register.ts` (namespace `match.events`).
- Helper `me(...)` per le stringhe del modulo; `t(...)` resta per chiavi comuni (`common.*`).
- Risorse in `./i18n/it.json` e `./i18n/en.json`.

---

## 8) Performance e caching

- Lista eventi usa `VirtualList` (evita render di liste lunghe in una `ScrollView`).
- Hook `useMatchEvents` configura caching aggressivo (6h stale) e GC a 24h.
- `EventRow` e `VarRow` sono `memo`izzati per ridurre re-render.

Riferimenti:
- `./hooks/useMatchEvents.ts`
- `./components/EventRow.tsx`
- `./components/VarRow.tsx`

---

## 9) Test

Test presenti in `src/modules/match/completed/events/__tests__`:

- UI components:
  - `components.ErrorView.test.tsx`
  - `components.EventRow.test.tsx`
  - `components.HalfHeader.test.ts.tsx`
  - `components.VarRow.test.tsx`
- Hook:
  - `hook.useMatchEvents.test.ts`
- Services:
  - `services.getMatchEvents.test.ts`
- Utils:
  - `utils.events.test.ts`

Nota: i comandi di test “mirati” tipicamente usano `--runTestsByPath` su questi file.
