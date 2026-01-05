# Match · Completed · Ball Coordinates (Coordinate tiri) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/match/completed/ball-coordinates`  
**Scopo:** mostrare le **coordinate dei tiri** (shots) per un match completato, su un **mezzo campo** con marker selezionabili, filtro **Casa/Trasferta**, navigazione **Prev/Next**, legenda e **modal** con dettagli.

Cosa offre, in breve:

- Una screen pronta: `MatchBallCoordinatesTabScreen` (export pubblico del modulo).
- Un hook `useBallCoordinates(...)` basato su **TanStack Query** che gestisce fetch, filtro squadra, ordinamento e selezione.
- Un hook `useShotDetails(fixtureId)` per apertura/chiusura della modal e “view model” arricchito.
- Un service `getBallCoordinates(fixtureId, signal?)` con fetch da **Supabase**, timeout/retry, gestione caso **tabella mancante**, validazione runtime con **Zod**.
- UI modulare: `ShotField`, `TeamFilterChips`, `ShotNavigator`, `ShotLegend`, `ShotDetailsModal` + stati `LoadingState`, `ErrorView`, `EmptyState`.

**Quando usarlo**

- Quando vuoi visualizzare l’“impronta” dei tiri sul campo per un match **FT/terminato**.
- Quando il backend espone la tabella Supabase `ballcoordinates` (join verso `players` e `teams`).
- Quando ti serve una UX guidata (selezione marker + modal + navigazione step-by-step) e accessibile (focus a11y sui marker/modal).

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- Orchestrazione della tab/screen con feature flag (`isMatchCompletedBallCoordinatesEnabled`) e analytics (`track`).
- Fetch dei tiri per `fixtureId` con caching (TanStack Query) e gestione edge-case:
  - parametri mancanti (query disabilitata)
  - tabella mancante / non disponibile (`tableMissing`)
  - timeout e retry (service)
  - dati invalidi (Zod)
- Rendering campo con marker posizionati tramite conversione coordinate → pixel (`convertCoordinates`).
- Interazioni:
  - filtro squadra (home/away)
  - selezione marker
  - navigazione shot precedente/successivo
  - modal dettagli e ripristino focus dopo chiusura

Non include (dal codice fornito):

- Navigazione/router (la screen è pensata come tab interna, non gestisce routing).
- Mutazioni (insert/update) o scrittura coordinate: è una UI read-only.

### Entry point (API pubblica)

L’entry point del modulo è `./index.ts`, che esporta (barrel) tipi, hook, service e componenti principali:

- `MatchBallCoordinatesTabScreen`
- `useBallCoordinates`, `useShotDetails`
- `getBallCoordinates`, `queryKeys`
- componenti: `ShotField`, `ShotLegend`, `ShotNavigator`, `ShotDetailsModal`, `TeamFilterChips`, `LoadingState`, `ErrorView`, `EmptyState`
- tipi: `MatchBallCoordinatesTabProps`, `BallCoordinateShot`, `TeamFilter`, ecc.

Import esempio:

```ts
import { MatchBallCoordinatesTabScreen } from '@/src/modules/match/completed/ball-coordinates';
```

Riferimento: `./index.ts`

---

## 3) Come si usa

### Screen / Tab

La screen principale è `MatchBallCoordinatesTabScreen` (`./screens/MatchBallCoordinatesTabScreen.tsx`).

Props (da `types/index.ts`):

- `fixtureId: string | number` (**obbligatoria**)
- `homeTeam: { id; name?; logo? }` (**obbligatoria**)
- `awayTeam: { id; name?; logo? }` (**obbligatoria**)

Comportamento:

- Se la feature è disabilitata: mostra `EmptyState` con messaggio “disabled” e traccia evento `Match.Completed.BallCoordinates.Disabled`.
- Se abilitata: traccia `Match.Completed.BallCoordinates.Opened` e procede al fetch con `useBallCoordinates`.

Esempio (pseudo-codice coerente con l’implementazione):

```tsx
import { MatchBallCoordinatesTabScreen } from '@/src/modules/match/completed/ball-coordinates';

export function CompletedMatchBallCoordinatesTab({ fixture }) {
  return (
    <MatchBallCoordinatesTabScreen
      fixtureId={fixture.id}
      homeTeam={{ id: fixture.home_team_id, name: fixture.home_team_name, logo: fixture.home_team_logo }}
      awayTeam={{ id: fixture.away_team_id, name: fixture.away_team_name, logo: fixture.away_team_logo }}
    />
  );
}
```

Riferimenti:

- `./screens/MatchBallCoordinatesTabScreen.tsx`
- `./types/index.ts`

---

## 4) Data flow (da Supabase alla UI)

### 4.1 Fetch & caching

- Hook `useBallCoordinates(...)` crea una query TanStack Query:
  - `queryKey: queryKeys.matchCompletedBallCoordinates(fixtureId)`
  - `queryFn: ({ signal }) => getBallCoordinates(fixtureId, signal)`
  - `staleTime: 30 min`, `refetchOnWindowFocus: false`, `refetchOnReconnect: true`
  - `enabled`: solo se `fixtureId`, `homeTeamId`, `awayTeamId` hanno valore (funzione interna `hasValue`).

Riferimenti:

- `./hooks/useBallCoordinates.ts`
- `./services/queryKeys.ts`

### 4.2 Service Supabase + validazione

`getBallCoordinates(fixtureId, signal?)`:

- usa `getSupabaseClient()` (`@/core/supabase`).
- tabella: `ballcoordinates`.
- applica:
  - `withTimeout(..., TIMEOUT_MS=8000)`
  - `withRetry(..., retries=1)`
- fa una **probe query** (select id, limit 1) per distinguere:
  - tabella mancante → `tableMissing: true` (log `Fetch.TableMissing`)
  - errore generico → ritorna shape safe `{ shots: [], tableMissing: false }`
- poi fa fetch completo con join:
  - `player:players!player_id(id, display_name, jersey)`
  - `team:teams!team_id(id, name, logo)`
- valida con Zod `BallCoordinateShotListSchema.safeParse(raw)`

Riferimenti:

- `./services/getBallCoordinates.ts`
- `./services/schemas.ts`

### 4.3 Normalizzazione UI

- `useBallCoordinates` filtra (in memoria) gli shot per team selezionato (`filter` → `teamId`).
- scarta shot non validi per UI:
  - team diverso
  - `time` non numerico/finito
- ordina per `time` crescente.

Riferimento: `./hooks/useBallCoordinates.ts`

### 4.4 Rendering e interazioni

- `ShotField` posiziona i marker mediante `convertCoordinates({ x, y, width, height, padding })`.
  - fallback per coordinate mancanti: `DEFAULT_FIELD_FALLBACK_X/Y`.
- Selezione marker:
  - `MatchBallCoordinatesTabScreen` chiama `selectIndex(i)`
  - apre la modal via `details.open(shot)`.
- La modal `ShotDetailsModal` usa `mapShotDetails` (icona/colore/labels) e mostra dettaglio (player/team/minuto/situation/bodyPart).

Riferimenti:

- `./components/ShotField.tsx`
- `./utils/field.ts`
- `./hooks/useShotDetails.ts`
- `./components/ShotDetailsModal.tsx`
- `./utils/shots.ts`

---

## 5) Componenti principali

### `MatchBallCoordinatesTabScreen`

- Gestisce feature flag e tracking.
- Gestisce gli stati:
  - `LoadingState` quando `isLoading`
  - `ErrorView` quando `isError`
  - `EmptyState` quando feature disabilitata / dataset vuoto / tabella mancante
- Compone:
  - `TeamFilterChips`
  - `ShotField`
  - `ShotNavigator`
  - `ShotLegend`
  - `ShotDetailsModal`
- Gestisce focus a11y dopo chiusura modal (salva ref del marker selezionato e usa `AccessibilityInfo.setAccessibilityFocus`).

Riferimento: `./screens/MatchBallCoordinatesTabScreen.tsx`

### `useBallCoordinates`

- Stato locale: `filter` (default `home`), `selectedIndex`.
- Dati derivati:
  - `shots` (filtrati+ordinati)
  - `count`, `selectedShot`
  - `tableMissing`, `isEmpty`
- Eventi analytics:
  - `Match.Completed.BallCoordinates.Filter.Changed`
  - `Match.Completed.BallCoordinates.Shot.Selected`
- Logging su query error (logger): `Match.Completed.BallCoordinates.Error`.

Riferimento: `./hooks/useBallCoordinates.ts`

### `useShotDetails`

- Stato modal: `visible`, `shot`.
- Reset automatico su cambio fixture.
- `open(s)` / `close()` tracciano:
  - `Match.Completed.BallCoordinates.Modal.Opened`
  - `Match.Completed.BallCoordinates.Modal.Closed`
- A11y: annuncio via `AccessibilityInfo.announceForAccessibility` (runtime-safe, usando `require('react-native')` in try/catch).
- `enriched`: view model via `mapShotDetails(shot)`.

Riferimento: `./hooks/useShotDetails.ts`

### `ShotField`

- Render marker con:
  - colore: `getShotColor(shot.shottype)`
  - label a11y: minuto + outcome + (opzionale) nome giocatore
- Gestisce focus a11y sul marker selezionato.
- Memoizzato con comparatore custom (shallow su campi usati per render).

Riferimento: `./components/ShotField.tsx`

### `ShotDetailsModal`

- Overlay (non RN `Modal`) per evitare dipendenze/stub.
- Close su tap “fuori” dalla card.
- Focus a11y sul titolo all’apertura e callback `onAfterCloseFocus` per ripristinare focus sul marker.

Riferimento: `./components/ShotDetailsModal.tsx`

---

## 6) Tipi, schemi e contratti

### Tipi principali

- `TeamFilter = 'home' | 'away'`
- `BallCoordinateShot` deriva da Zod (`BallCoordinateShotSchema`) e include:
  - ids (stringificati via transform)
  - coordinate `playercoordinates_x/y` (number|null)
  - `time` (number|null)
  - join `player` e `team` (shape parziale)
- `BallCoordinatesResult = { shots: BallCoordinateShot[]; tableMissing: boolean }`
- `MatchBallCoordinatesTabProps` (fixtureId + homeTeam + awayTeam)

Riferimenti:

- `./types/index.ts`
- `./services/schemas.ts`

### Zod schema & trasformazioni

- `IdentifierSchema`: `string | number` → `string`.
- `NullableNumber`: `number | string` → number finito o `null`.
- `BallCoordinateShotSchema`: applica trasformazioni per rendere robusta la UI (coordinate/tempo possono arrivare come stringa).

Riferimento: `./services/schemas.ts`

---

## 7) Note operative (edge case, logging, performance)

### Edge case coperti dal codice

- Feature flag off → UI “disabled” (`EmptyState`).
- Parametri mancanti (fixture/team) → query disabilitata; `shots=[]` e niente fetch.
- Tabella `ballcoordinates` mancante → `tableMissing=true` e UI dedicata.
- Timeout (8s) e retry (1) → ritorno safe con log.
- Dati non validi → safe fallback + log errore di validazione.

### Logging/analytics

- Analytics eventi: `Match.Completed.BallCoordinates.*` (Opened/Disabled/Filter.Changed/Shot.Selected/Modal.Opened/Modal.Closed).
- Logger (error/info) usato soprattutto nel service e in caso di query error.

Riferimenti:

- `./screens/MatchBallCoordinatesTabScreen.tsx`
- `./hooks/useBallCoordinates.ts`
- `./hooks/useShotDetails.ts`
- `./services/getBallCoordinates.ts`

### Performance

- `ShotField` è `memo(...)` con comparatore custom per evitare re-render inutili.
- Il filtro/ordinamento dei tiri avviene in `useMemo`.

Riferimento: `./components/ShotField.tsx`

---

## 8) Test

Test presenti in `./__tests__`:

- Hook:
  - `useBallCoordinates.test.tsx`
  - `useShotDetails.test.tsx`
- Screen:
  - `screen.test.tsx`
- Componenti:
  - `components.TeamFilterChips.test.tsx`
  - `components.ShotNavigator.test.tsx`
  - `components.ShotLegend.test.tsx`
  - `components.ShotDetailsModal.test.tsx`
- Utils:
  - `field.utils.test.ts`
  - `shots.utils.test.ts`

Nota repo (coerente con altri moduli): anche con suite PASS, il comando Jest può uscire con **exit code 1** per coverage globale/threshold (da verificare con run reale sul modulo).
