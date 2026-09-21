# Match · Completed · Formations — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/match/completed/formations`  
**Scopo:** mostrare le **formazioni** di un match completato su un campo (home/away), evidenziare un possibile **MVP** (da rating), mostrare un pannello **sostituzioni** con filtro (home/away/all) e aprire un **modal** con le statistiche del giocatore selezionato.

Cosa offre, in breve:

- Screen/tab principale: `MatchFormationsTabScreen`.
- Hook dati:
  - `useMatchFormations` (lineups + stats → players grid + module + mvp)
  - `useMatchSubstitutions` (sostituzioni + gol → badge “goals after sub” + filtro)
  - `usePlayerMatchStats` (fetch on-demand per modal)
- Servizi Supabase:
  - `getLineups`, `getPlayerMatchStats`, `getSubstitutionEvents`, `getGoalEvents`
  - validazione runtime con **Zod**
- UI modularizzata: `FormationField`, `PlayersGrid`, `PlayerDot`, `PlayerStatsModal`, `SubstitutionsFilter`, `SubstitutionsList`, `SubstitutionRow`, `TeamHeader`, stati `LoadingState`/`ErrorView`/`EmptyState`.

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- Rendering del campo e delle posizioni player (via coordinate `formation_field`).
- Calcolo “best effort” della formazione (stringa tipo `4-3-3`) a partire dalle righe.
- Gestione away side invertendo l'ordine verticale delle righe in UI, senza specchiare testi o badge.
- MVP derivato dai rating (`findMVP`) con regola: solo rating finiti e > 0.
- Sostituzioni:
  - fetch eventi sostituzione (type=18)
  - fetch eventi gol (type in `[14, 15, 16]`)
  - associa icone evento (gol/cartellini) al player IN
  - filtro `home`/`away`/`all` + grouping per team
- Integrazioni trasversali:
  - feature flag `isMatchCompletedFormationsEnabled`
  - analytics `track`
  - logger (`logger.*`)
  - i18n locale (`mf`)
  - navigazione player profile via `expo-router`.

### Entry point (API pubblica)

Il modulo espone un barrel molto ampio in `./index.ts`:

- Screen: `MatchFormationsTabScreen`.
- Esporta anche (named) componenti, hooks, services, utils, constants e schemas.

Riferimento: `src/modules/match/completed/formations/index.ts`.

---

## 3) Come si usa

### Screen / Tab

La UI principale è `MatchFormationsTabScreen` (`./screens/MatchFormationsTabScreen.tsx`).

Props (dal codice dello screen):

- `fixtureId: string | number`
- `home: { id: string | number; name?: string; logo?: string }`
- `away: { id: string | number; name?: string; logo?: string }`

Esempio d’uso:

```tsx
import { MatchFormationsTabScreen } from '@/src/modules/match/completed/formations';

export function CompletedMatchFormationsTab({ fixtureId, home, away }) {
  return <MatchFormationsTabScreen fixtureId={fixtureId} home={home} away={away} />;
}
```

Comportamenti importanti:

- Se la feature flag è OFF: lo screen fa tracking `Match.Completed.Formations.Disabled` e rende `ErrorView` con `mf('disabled', ...)`.
- Tap su un giocatore:
  - apre il modal (`PlayerStatsModal`) e traccia `Match.Completed.Formations.Modal.Opened`.
- Dal modal:
  - “Open profile” fa `router.push(/player/:id)` e traccia `Match.Completed.Formations.Navigate.Player`.

---

## 4) Architettura interna

### `screens/`

- `./screens/MatchFormationsTabScreen.tsx`
  - Thin screen: delega la lógica a hook + componenti.
  - Data sources:
    - `useMatchFormations({ fixtureId, homeTeamId, awayTeamId })`
    - `useMatchSubstitutions({ fixtureId, homeTeamId, awayTeamId })`
    - `usePlayerMatchStats({ fixtureId, playerId })` (solo se c’è un selected)
  - Stati UI:
    - `formations.isLoading` → `LoadingState(label)`
    - `formations.isError` → `ErrorView(message)`
    - sostituzioni: loading/error/empty/filled con rami dedicati.
  - Layout:
    - header con due `TeamHeader` e moduli `(${formationHome})` / `(${formationAway})`
    - `FormationField` con due `PlayersGrid` (home/away)
    - card sostituzioni con `SubstitutionsFilter` + `SubstitutionsList`
    - `PlayerStatsModal` in overlay.

### `hooks/`

- `./hooks/useMatchFormations.ts`
  - 2 query TanStack:
    - `getLineups(fixtureId)` → `formationsKeys.lineups(fixtureId)`
    - `getPlayerMatchStats(fixtureId, undefined)` → `formationsKeys.playerStats(fixtureId, 'all')`
  - caching:
    - `staleTime`: 6h
    - `gcTime`: 24h
    - no refetch on focus, yes on reconnect
  - derivazioni principali (in `useMemo`):
    - parse coordinate `formation_field` via `parseRowCol`
    - crea `ParsedPlayer` unendo lineup + stats (rating/goals/assists)
    - sorting per grid (`sortPlayers`)
    - calcolo stringa modulo (`computeFormationString`)
    - rendering away a righe invertite (`PlayersGrid` con `invertRows`)
    - MVP (`findMVP`)
  - logging/analytics:
    - `Match.Completed.Formations.Opened` e `Rendered`
    - warn per coordinate mancanti/invalid
    - error log se query falliscono.

- `./hooks/useMatchSubstitutions.ts`
  - query TanStack:
    - `getSubstitutionEvents(fixtureId)` → events type=18
    - `getGoalEvents(fixtureId)` → events type in `[14, 15, 16]`
    - `getCardEvents(fixtureId)` → events type cartellini
    - `getTeamCoach(teamId)` → coach per team (home/away)
  - mantiene stato locale `filter: 'home' | 'away' | 'all'`.
  - derivazioni:
    - arricchisce i sub events con icone evento del player IN
    - calcola un `team_id` “best effort” (da `e.team_id` oppure join player/related_player)
    - produce `grouped.home` / `grouped.away` + `filtered`.

- `./hooks/usePlayerMatchStats.ts`
  - query on-demand: abilitata solo se `fixtureId && playerId`.
  - chiave: `formationsKeys.playerStats(fixtureId, playerId)`

### `services/`

- `./services/queryKeys.ts`
  - `formationsKeys.root = ['match','completed','formations']`
  - keys per lineups/playerStats/substitutions/goals/cards/coach.

- `./services/getLineups.ts`
  - supabase: `from('lineups')`
  - select: `*, player:players(id, display_name, jersey, image_path)`
  - filter: `.eq('fixture_id', fixtureId)`
  - supporto abortSignal (solo se presente)
  - valida con `LineupRow` (Zod) e logga `.Fetch.Success|Empty|Error`.

- `./services/getPlayerMatchStats.ts`
  - supabase: `from('player_stats_match').select('*').eq('fixture_id', fixtureId)`
  - filtro opzionale `.eq('player_id', playerId)`
  - timeout `TIMEOUT_MS = 8000` via `withTimeout`
  - normalizza `data` (array vs singolo)
  - valida con `PlayerMatchStatsRow` (Zod) + logging.

- `./services/getSubstitutionEvents.ts`
  - supabase `events` con join player+related_player
  - filtri: fixture + `type=18`

- `./services/getGoalEvents.ts`
  - supabase `events`
  - filtri: fixture + `type in [14, 15]`

- `./services/schemas.ts`
  - Zod schemas: `PlayerRefSchema`, `LineupRow`, `PlayerMatchStatsRow`, `SubEventRow`, `GoalEventRow`.

### `components/`

(Principali, dal codice letto)

- `FormationField`
  - disegna linee/circle/box del campo, loghi in overlay e ospita i grid children.
  - layout responsive: misura container width e scala `BASE_WIDTH/BASE_HEIGHT`.

- `PlayersGrid`
  - raggruppa per riga via `groupByRow(players)` e renderizza `PlayerDot`.
  - evidenzia MVP (prop `mvpId`).

- `PlayerStatsModal`
  - modal presentazionale (no fetch) con:
    - backdrop click-to-close
    - lista key/value da `stats`
    - CTA “close” e “openProfile”.

- `SubstitutionsFilter`
  - chip home/away/all (con loghi opzionali) che setta `filter`.

- `SubstitutionsList`
  - renderizza `SubstitutionRow` per item e key fallback robusta.

### `utils/`

- `./utils/formation.ts`
  - `parseRowCol` supporta `r:c` e variante `schema#r-c`.
  - `computeFormationString` conta player per riga (skip row=1, GK).
  - `flipForAway` resta disponibile come utility pura, ma la tab usa `invertRows` per evitare mirror visuali.
  - `findMVP` seleziona rating massimo tra finiti > 0.

---

## 5) Dati e contratti (tipi)

- `ParsedPlayer` (domain UI per la griglia) è definito in `./utils/formation.ts` ed è ri-esportato da `./types/index.ts`.

- Tipi Supabase validati via Zod (da `./services/schemas.ts`):
  - `TLineupRow`
  - `TPlayerMatchStatsRow`
  - `TSubEventRow`
  - `TGoalEventRow`

Note di robustezza:

- `formation_field` può essere `null/undefined`: in quel caso il giocatore viene skip e viene loggato un warning.
- MVP può essere `null` se non esiste un rating valido.

---

## 6) Stati UI, error handling e logging

### Stati UI

- Feature OFF: `ErrorView(message)`.
- Formazioni:
  - loading → `LoadingState(label)`
  - error → `ErrorView(message)`
  - success → campo+grid + sostituzioni + modal
- Sostituzioni:
  - loading/error/empty gestiti separatamente nello screen.

### i18n

- Bundle locale registrato in `./i18n/register.ts` (namespace `match.formations`).
- Helper `mf(...)` per le stringhe del modulo; `t(...)` resta per chiavi comuni (`common.*` e `player.statistics.*`).
- Risorse in `./i18n/it.json` e `./i18n/en.json`.

### Logging & analytics

- `useMatchFormations`:
  - `track('Match.Completed.Formations.Opened')`
  - `track('Match.Completed.Formations.Rendered')`
  - warn: `Lineup.MissingCoordinates` / `Lineup.InvalidCoordinates`
  - error: `Match.Completed.Formations.Error` con scope `lineups` o `stats`

- Services:
  - pattern `.Fetch.Success|Empty|Error` su ogni fetch, e `ZOD_INVALID` quando parsing fallisce.

---

## 7) Performance e caching

- Query caching: 6h stale / 24h gc su hook principali.
- `useMatchFormations` prepara `statsByPlayerId` con `Map` per lookup O(1).
- `FormationField` scala il campo in base allo spazio disponibile per ridurre scroll/overflow.

---

## 8) Test

Test presenti in `src/modules/match/completed/formations/__tests__`:

- `formation.utils.test.ts`
- `getLineups.service.test.ts`
- `MatchFormationsTabScreen.substitutions.test.tsx`
- `PlayersGrid.component.test.tsx`
- `PlayerStatsModal.component.test.tsx`
- `useMatchSubstitutions.hook.test.ts`

Il modulo contiene anche un `jest.config.cjs` locale (utile per run mirati).
