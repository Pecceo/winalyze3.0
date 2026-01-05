# Match · Upcoming · Combined Formations — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/match/upcoming/combined-formations`  
**Scopo:** mostrare (pre-match) una vista “combinata” delle **formazioni** Casa/Ospiti su un campo semplificato, con:

- selezione giocatore e highlight degli **avversari vicini** (geometria/cartesian mapping)
- switch della metrica (`FALLI_FATTI`, `FALLI_SUBITI`, `CONTRASTI`) e modalità **x90**
- generazione di **predizioni testuali** basate su soglie e contesto (giocatore + matchup vicini)

Cosa offre, in breve:

- Una screen pronta: `CombinedFormationsScreen` (export pubblico del modulo).
- Un hook orchestratore `useCombinedFormations({ matchData })`:
  - carica formazioni ufficiali e fa fallback a formazioni “frequenti”
  - carica aggregati giocatore per le metriche
  - gestisce selezione e “nearby players”
- Un hook `usePredictions()` per generare testi (sincroni) e gestire stato “generating”.
- TanStack Query con chiavi centralizzate (`services/queryKeys.ts`) e fetchers dedicati.
- UI modulare: `Field`, `ControlCard`, `PredictionsList` + stati `LoadingState`, `ErrorView`, `EmptyState`.

**Quando usarlo**

- Quando vuoi un tab pre-match “what-if”: formazioni + matchup locali + indicazioni testuali.
- Quando le formazioni ufficiali potrebbero non esserci: il modulo gestisce fallback su lineups frequenti.
- Quando vuoi una UX read-only che combina dati match + dati player aggregati.

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- Feature flag `isMatchPreMatchCombinedFormationsEnabled()` per kill-switch del tab.
- Orchestrazione UI e tracking (analytics `track`).
- Fetch e normalizzazione lineups:
  - prova formazioni ufficiali (`fetchLineupsWithPlayers`)
  - se assenti o non adattabili, fallback a formazioni frequenti (`fetchFrequentLineups`)
  - conversione in `PlayerView[]` + stringhe di formazione (`adapters.ts` + `utils/formation.ts`)
- Fetch aggregati statistiche per giocatore (`fetchPlayerStatsAggregates`) usate da:
  - rendering valori nel `ControlCard`
  - calcolo “parità” vs avversari vicini (`utils/stats.ts`)
  - generazione predizioni (`utils/predictions.ts`)
- “Campo” con posizionamento giocatori via coordinate normalizzate (cartesiane) e highlight dei vicini.

Non include (dal codice fornito):

- Navigazione/router (è una screen/tab richiamata dal match upcoming).
- Persistenza di preferenze (statType/x90) fuori dalla sessione.
- Mutazioni (solo read + calcoli in memoria).

### Entry point (API pubblica)

Il barrel `./index.ts` esporta:

- `CombinedFormationsScreen`
- `useCombinedFormations`
- `usePredictions`

Import esempio:

```ts
import { CombinedFormationsScreen } from '@/src/modules/match/upcoming/combined-formations';
```

Riferimento: `./index.ts`

---

## 3) Come si usa

### Screen

`CombinedFormationsScreen` (`./screen/CombinedFormationsScreen.tsx`) accetta:

- `matchData: { id; home_team_id; away_team_id; }`

Comportamento principali:

- Se feature flag disabilitata: render minimale con messaggio (`match.upcoming.combined.disabled`).
- Traccia evento di apertura: `Match.PreMatch.Combined.Opened`.
- Stati UI:
  - `LoadingState` quando `loading`
  - `ErrorView` quando `error`
  - `EmptyState` quando `isEmpty || !hasData`
- Render “happy path”:
  - Header con badge “Ufficiale/Stimate” basato su `isOfficialLineup`
  - `Field` (campo) con dots dei giocatori e selezione
  - `ControlCard` con selettori statType, toggle x90 e CTA predizioni
  - `PredictionsList`

Esempio (pseudo-codice coerente):

```tsx
import { CombinedFormationsScreen } from '@/src/modules/match/upcoming/combined-formations';

export function UpcomingMatchTab({ match }) {
  return (
    <CombinedFormationsScreen
      matchData={{
        id: match.id,
        home_team_id: match.home_team_id,
        away_team_id: match.away_team_id,
      }}
    />
  );
}
```

Riferimento: `./screen/CombinedFormationsScreen.tsx`

---

## 4) Data flow (query → normalizzazione → UI)

### 4.1 Lineups (ufficiali → fallback frequenti)

L’hook `useCombinedLineupsQuery(matchData)` (in `services/queries.ts`) esegue:

1) `fetchLineupsWithPlayers(matchId, signal)`
   - se `ok` e non `noOfficial` e ci sono righe → `adaptOfficialLineups(...)`
2) altrimenti: `fetchFrequentLineups(homeId, awayId, signal)`
   - `adaptFrequentLineups(...)`

Se il fallback è stato usato e `normalized` esiste, viene tracciato:

- `Match.PreMatch.Combined.FallbackToFrequent`

Riferimenti:

- `./services/queries.ts` (`useCombinedLineupsQuery`)
- `./services/adapters.ts`
- `./services/fetchLineupsWithPlayers.ts`, `./services/fetchFrequentLineups.ts`

### 4.2 Normalizzazione in `PlayerView`

Gli adapter trasformano le righe in `PlayerView`:

- parsing della posizione da `formation_field` tramite `parseRowCol(...)`
- ordinamento per `row/col`
- calcolo stringa di formazione via `computeFormationString(players)`

Se `formation_field` è invalido, viene loggato warn:

- `Match.PreMatch.Combined.Formation.InvalidRowCol`

Riferimenti:

- `./services/adapters.ts`
- `./utils/formation.ts`

### 4.3 Aggregati giocatore (statistiche)

`usePlayerAggregatesQuery(playerIds)`:

- dedup + ordinamento ids (hash)
- fetch `fetchPlayerStatsAggregates(playerIds, signal)`
- warning onError: `Match.PreMatch.Combined.Aggregates.QueryError`

In `useCombinedFormations`:

- `statsReady`: query non pending e lista playerIds non vuota
- `hasStatsData`: almeno un numero finito tra i valori del `statsMap`

Riferimenti:

- `./services/queries.ts`
- `./hooks/useCombinedFormations.ts`

### 4.4 Coordinate + giocatori vicini

`useCombinedFormations` costruisce una mappa cartesiana e calcola i “vicini”:

- `coordinatesMap = buildCartesianMap(...)`
- `nearbyPlayers = findNearbyPlayersCartesian(..., radius=0.27, coordinatesMap)`
- `getPlayerPosition(p)` usa prima `coordinatesMap[p.id]`, altrimenti fallback a `getCartesianCoordinates(...)`

Riferimenti:

- `./hooks/useCombinedFormations.ts`
- `./utils/geometry.ts`

### 4.5 Rendering campo

`Field`:

- filtra i portieri (`row !== 1`) per la visualizzazione sul campo
- posiziona i dots in base a `getPlayerPosition(p)` (coordinate normalizzate)
- evidenzia:
  - selezionato (`dotSelected`)
  - “vicino” (`dotNearby`)

Riferimento: `./components/Field.tsx`

### 4.6 Predizioni

- `usePredictions().run(...)` traccia:
  - `Match.PreMatch.Combined.Predictions.Run`
- genera i testi con `generatePredictions(...)` che:
  - scorre i giocatori (no portieri)
  - calcola `playerVal` vs soglia e `avgOpp` dei vicini
  - crea testi i18n (chiavi `match.upcoming.combined.predictions.*`)
  - dedup + limit `max` (default 15)

Riferimenti:

- `./hooks/usePredictions.ts`
- `./utils/predictions.ts`

---

## 5) Componenti principali

### `CombinedFormationsScreen`

- Orchestratore: hook + componenti + stati.
- Mostra badge “Ufficiale/Stimate” in base a `normalized.isOfficial`.
- Mostra una info-bar se `!statsReady || !hasStatsData`.

Riferimento: `./screen/CombinedFormationsScreen.tsx`

### `Field`

- Campo “disegnato” con linee/aree e layer dots.
- `testID` sui player: `combined-player-{id}`.

Riferimento: `./components/Field.tsx`

### `ControlCard`

- Segmented selection per `StatType`:
  - `FALLI_FATTI`, `FALLI_SUBITI`, `CONTRASTI`
- Toggle x90 (`accessibilityRole="switch"`).
- Mostra dettaglio giocatore selezionato + lista dei vicini con valori calcolati.
- CTA “Genera previsioni” disabilitata se `!canGeneratePredictions || !statsReady`.

Riferimento: `./components/ControlCard.tsx`

### `PredictionsList`

- Visualizza la lista `predictions` prodotta dall’hook `usePredictions()`.

Riferimento: `./components/PredictionsList.tsx`

---

## 6) Tipi, schemi e contratti

### Tipi di dominio

- `PlayerView`:
  - `row/col` (posizione in griglia formation)
  - `team_id`
- `StatType = 'FALLI_FATTI' | 'FALLI_SUBITI' | 'CONTRASTI'`
- `AggregatedPlayerStats`: mappa playerId → metriche home/away (avg e per90)
- `CombinedFormationsParams`: `matchData` con `id`, `home_team_id`, `away_team_id` (ed eventuali campi opzionali)

Riferimento: `./types/index.ts`

### Query keys

Chiavi principali (TanStack Query):

- `combinedLineupsKey(matchId)`
- `combinedNormalizedLineupsKey(matchId, homeId, awayId)`
- `combinedFrequentKey(homeId, awayId)`
- `combinedPlayerAggKey(idsHash)`

Riferimento: `./services/queryKeys.ts`

---

## 7) Note operative (edge case, logging, performance)

### Edge case gestiti dal codice

- Feature flag off → render minimal (messaggio disabilitato).
- Formazioni ufficiali assenti → fallback su “frequent lineups”.
- `formation_field` invalido → quel player viene scartato e loggato warn.
- Aggregati stats assenti → banner “Statistiche limitate” e CTA predizioni disabilitata.
- Se il giocatore selezionato non esiste più nei dati (refetch) → reset selezione.

Riferimenti:

- `./hooks/useCombinedFormations.ts`
- `./services/queries.ts`
- `./services/adapters.ts`

### Logging/analytics

- Analytics:
  - `Match.PreMatch.Combined.Opened`
  - `Match.PreMatch.Combined.FallbackToFrequent`
  - `Match.PreMatch.Combined.Predictions.Run`
  - `Match.PreMatch.Combined.Fetch.Error` (sia logger che track)
- Logger:
  - `Match.PreMatch.Combined.Fetch.Error`
  - `Match.PreMatch.Combined.Formation.InvalidRowCol`
  - `Match.PreMatch.Combined.Aggregates.QueryError` (warn)

### Performance

- `Field` e `ControlCard` sono `React.memo`.
- Calcoli pesanti (mappe coordinate, vicini, stats) sono memoizzati in `useCombinedFormations`.
- `usePlayerAggregatesQuery` deduplica e ordina ids per stabilizzare cache.

---

## 8) Test

Test presenti in `./__tests__`:

- componenti:
  - `components.ControlCard.test.tsx`
  - `components.Field.test.tsx`
- hooks:
  - `hooks.useCombinedFormations.test.ts`
- utils:
  - `formation.test.ts`
  - `geometry.test.ts`
  - `predictions.test.ts`
  - `stats.test.ts`

Nota repo: come visto in altri moduli, anche con suite PASS il comando Jest può uscire con **exit code 1** per coverage globale/threshold (da verificare con run reale sul modulo).
