# Match · Upcoming · Officials — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/match/upcoming/officials`  
**Scopo:** mostrare, in pre-partita, **formazioni ufficiali** (o fallback a **formazioni frequenti**) + lista **indisponibili**, con UX “legacy-like” e strumenti di diagnostica (tracking/logging). In match **FT** (solo in quel caso) consente di aprire una **modal** con statistiche base del giocatore; altrimenti naviga direttamente al profilo giocatore.

Cosa offre, in breve:

- Screen/tab principale: `OfficialsTabScreen`.
- Hook di orchestrazione:
  - `useOfficialFormations` (ufficiali → fallback frequenti + rating)
  - `useUnavailablePlayers` (split home/away)
  - `usePlayerStatsModal` (modal stats lazy + cache)
- Layer query TanStack centralizzato (`services/queries.ts`) con keys (`services/queryKeys.ts`).
- UI: `OfficialFormationsCard`, `UnavailablePlayersCard`, `PlayerStatsModal` + stati `LoadingState`/`ErrorView`/`EmptyState`.

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- Feature flag gate (pre-match officials).
- Fetch “ufficiale” da `lineups`; in assenza di dati usa l'XI ideale limitato alla coppia
  `league_id + season_id` del match. Il fallback legacy `frequent_lineups` resta disponibile solo
  quando il match non espone uno scope stagione, perché la tabella non è season-aware.
- Fetch player stats (rating/gol/assist/minuti) per:
  - arricchire la lavagna formazioni (badge rating)
  - alimentare la modal (solo in match FT).
- Fetch “indisponibili” da `sidelined` con join a player + type, e split per home/away.
- Logging e analytics per:
  - Opened/Rendered
  - Success/Empty/Error
  - Fallback to frequent
  - LoadTime (formazioni e assenti)

Non include (dal codice letto):

- Gestione di un “team swap” runtime: esiste `TeamsOverride`, ma l’override viene fornito via props.
- Mutations: è tutto read-only.

### Entry point (API pubblica)

- `./index.ts` esporta `OfficialsTabScreen`.

Riferimento: `src/modules/match/upcoming/officials/index.ts`.

---

## 3) Come si usa

### Screen / Tab

`OfficialsTabScreen` (`./screen/OfficialsTabScreen.tsx`).

Props:

- `matchData: MatchDataShape` (obbligatoria)
- `teams?: TeamsOverride` (opzionale: override id/logo)

Dati minimi richiesti da `MatchDataShape`:

- `id`, `status?`, `home_team_id`, `away_team_id`
- opzionali: `home_team?.logo`, `away_team?.logo`

Comportamento click giocatore:

- se match **FT** → apre modal (`usePlayerStatsModal.onOpen`)
- se NON FT → `router.push(/player/:id)`

Riferimenti:

- `./screen/OfficialsTabScreen.tsx`
- `./types/index.ts`

---

## 4) Architettura interna

### `screen/`

- `OfficialsTabScreen`
  - registra i18n del modulo (`registerOfficialsI18n()`, namespace `match.prematch.officials`)
  - feature flag: `isMatchPreMatchOfficialsEnabled()`
    - se disabilitata: tracking `Match.PreMatch.Officials.Disabled` + `EmptyState`
  - tracking:
    - `Match.PreMatch.Officials.Opened` (una volta)
    - `Match.PreMatch.Officials.Rendered` (dopo load, anche con unavailable error non bloccante)
    - `Match.PreMatch.Officials.Retry`
    - `Match.PreMatch.Officials.Player.Pressed`
  - error handling:
    - error “fatale” = error formazioni (se non è in fallback)
    - error “non bloccante” = error indisponibili (mostrato nella card)
  - UI:
    - `LoadingState` solo se “first load” formazioni e non c’è data
    - `ErrorView` con retry se error fatale
    - `EmptyState` se sia formazioni che indisponibili sono vuoti
    - altrimenti: `OfficialFormationsCard` + `UnavailablePlayersCard` + `PlayerStatsModal`

### `i18n/`

- `./i18n/{it,en}.json` dizionari del modulo.
- `./i18n/register.ts` registrazione lazy + helper `of(...)`.

### `hooks/`

- `useOfficialFormations`
  - query:
    - `useLineupsQuery(matchId)` → `fetchLineupsWithPlayers`
    - se `noOfficial` → `useFrequentLineupsQuery(homeId, awayId)` → `fetchFrequentLineups`
    - stats: `usePlayerStatsQuery(matchId,'all')` (abilitata quando lineups ok)
  - normalizza righe:
    - scarta mismatch fixtureId
    - parse coordinate `formation_field` (`parseRowCol`)
    - risolve teamId (row.team_id o player.team_id) e scarta team sconosciuti
  - costruisce `homePlayers`/`awayPlayers` + `homeFormation`/`awayFormation` (`computeFormationString`)
  - tracking:
    - `Match.PreMatch.Officials.FallbackToFrequent`
    - `Match.PreMatch.Officials.Fetch.Success|Empty`
    - `Match.PreMatch.Officials.Fetch.Error`
    - `Match.PreMatch.Officials.Formations.Stats.Error`
    - `Match.PreMatch.Officials.Formations.LoadTime`

- `useUnavailablePlayers`
  - query: `useUnavailablePlayersQuery(matchId)` → `fetchUnavailablePlayers`
  - split home/away usando `teamId ?? player.team_id`
  - tracking:
    - `Match.PreMatch.Officials.Unavailable.Fetch.Success|Empty|Error`
    - `Match.PreMatch.Officials.Unavailable.LoadTime`

- `usePlayerStatsModal`
  - gestisce `open/playerId/data/error` + cache (Map) per playerId
  - blocca apertura se `options.isFT === false` (tracking `Blocked.NotFT`)
  - TanStack Query lazy: enabled solo se open && playerId != null && !cached
  - tracking:
    - `Match.PreMatch.Officials.PlayerStats.Opened|Closed|Error`

### `services/`

- `queries.ts`
  - definisce `useLineupsQuery`, `useFrequentLineupsQuery`, `usePlayerStatsQuery`, `useUnavailablePlayersQuery`
  - config comune: `staleTime=60s`, `gcTime=5m`, `retry=1`, `refetchOnWindowFocus=false`, `refetchOnReconnect=true`

- `queryKeys.ts`
  - namespacing `['match','prematch','officials', ...]`

- fetchers:
  - `fetchLineupsWithPlayers`:
    - se supabase manca → `{ ok:true, data:[], noOfficial:true }`
    - timeout 8s (AbortController se signal non fornito)
    - Zod invalid/empty → `noOfficial: true`
  - `fetchFrequentLineups`:
    - due query parallele home/away su `frequent_lineups`
    - timeout 8s
    - Zod invalid → `{ home:[], away:[] }`
  - `fetchUnavailablePlayers`:
    - query `sidelined` join player + type
    - timeout 8s
    - Zod invalid → `[]`
    - se supabase manca → throw (la query finirà in errore)

- `schemas.ts`
  - schemi Zod con Id trasformati in string (`IdSchema.transform(String)`)
  - `.passthrough()` su più schemi (tolleranza di campi extra).

### `components/`

- `OfficialFormationsCard`
  - layout “legacy”: campo scalato in base a dimensioni finestra
  - calcola MVP lato UI: massimo rating > 0 tra home+away
  - renderizza righe per row/col; away invertita in rendering (sortedRows desc)
  - tap su player chiama `onPlayerPress(player.id)`

- `UnavailablePlayersCard`
  - mostra due colonne home/away con logo + righe + icona unavailability
  - se lista vuota e non loading/error → ritorna `null` (non render)
  - tap su player naviga a `/player/:id` + tracking
  - gestisce loading/error non bloccanti (solo se non c’è già contenuto)

- `PlayerStatsModal`
  - modal presentazionale con states: loading/error/data/empty

---

## 5) Dati e contratti (tipi)

Tipi principali (da `./types/index.ts`):

- `MatchDataShape`
- `TeamsOverride`
- `PlayerView` (usato dalla lavagna)
- `UnavailablePlayer` (usato dalla card indisponibili)

Zod schemas (da `./services/schemas.ts`):

- `LineupRow`, `FrequentLineupRow`, `PlayerStatsRow`, `SidelinedRow`

Nota: nei services l’id viene normalizzato a string via `IdSchema.transform(String)`.

---

## 6) Stati UI, error handling e logging

### Stati UI (macro)

Gestiti in `OfficialsTabScreen`:

- **Feature disabled:** `EmptyState` + tracking + log.
- **Loading iniziale:** `LoadingState` solo quando formazioni stanno caricando e non c’è data.
- **Fatal error:** errore formazioni → `ErrorView(onRetry)`.
- **Empty:** sia formazioni che indisponibili vuoti → `EmptyState`.
- **Success:** render delle card + modal; eventuale errore indisponibili può essere “non blocking”.

### Error handling (services)

- Lineups:
  - supabase mancante → noOfficial (non fatal)
  - zod invalid → noOfficial
  - error vero → `ok:false` → query throws (fatal nello screen)
- Indisponibili:
  - supabase mancante → throw → query error (non-blocking a livello screen, se formazioni ok)

---

## 7) Performance e caching

- TanStack Query:
  - `staleTime` 60s, `gcTime` 5m, `retry` 1.
- Fallback frequenti attivato solo se `noOfficial === true`.
- `usePlayerStatsModal` usa una cache in memoria per evitare refetch su reopen dello stesso player.
- `OfficialFormationsCard` scala il field su dimensioni finestra (`useWindowDimensions`).

---

## 8) Test

Test presenti in `src/modules/match/upcoming/officials/__tests__`:

- `components.edgecases.test.tsx`
- `components.smoke.test.tsx`
- `hooks.useOfficialFormations.test.tsx`
- `hooks.usePlayerStatsModal.test.tsx`
- `hooks.useUnavailablePlayers.test.tsx`
- `services.test.ts`
- `utils.test.ts`
