# Team · Formations (Formazione ideale) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/team/formations`  
**Scopo:** mostrare la **formazione ideale** di una squadra (read model `get_team_ideal_formation` da Supabase) dentro una tab “Formazione”, su un **campo scuro sportivo** (righe falciate + marcature), con **dischetti a foto** e **anello colore reparto** (POR oro · DIF blu · CEN verde · ATT rosso), **modulo come chip**, sottotitolo **"su N partite"** e legenda reparti. Stati Loading/Error/Empty e navigazione al profilo giocatore.

Cosa include:

- Screen pronta: `IdealFormationsTabScreen`.
- Hook: `useIdealFormation(teamId, competitionScope?)` basato su TanStack Query.
- Service: `getIdealFormation(teamId, competitionScope?, signal?)` con RPC Supabase, timeout, validazione Zod e tracking.
- Componenti UI: `FormationField` (pitch), `PlayerDot` (foto + anello + numero/capitano), `FormationSkeleton` (in `LoadingState`); gli stati error/empty arrivano da `@/shared/ui/states`.
- Utils: `utils/color.ts` (`withAlpha`), `utils/line.ts` (reparto + colore), parsing coordinate `row:col` e firma formazione (`formation.ts`).

Riferimenti principali:

- `./index.ts`
- `./screens/IdealFormationsTabScreen.tsx`
- `./hooks/useIdealFormation.ts`
- `./services/getIdealFormation.ts`

---

## 2) Panoramica

### Responsabilità del modulo

- Recuperare dal backend (Supabase) il read model `get_team_ideal_formation`, che aggrega le righe `lineups` e restituisce fatti di posizione/giocatore.
- Trasformare i dati raw in un payload dominio:
  - `IdealFormation`: `{ formation: string, players: PlayerInField[], sampleMatches?: number | null }`
  - `PlayerInField` contiene `row`/`col` (coordinate campo) e `photo` (renderizzata nel dot).
  - `sampleMatches` = partite analizzate (dal read model RPC) → sottotitolo "su N partite".
- Renderizzare un “campo” con posizionamento assoluto dei giocatori (layout dinamico in base alle coordinate presenti) e **colore per reparto** derivato dalla riga (`utils/line.ts`).
- Gestire UX:
  - loading “calmo” (debounce) per evitare flicker
  - error con retry (distinguendo timeout)
  - empty state (feature disabilitata o nessun dato)

### Entry point (API pubblica)

Il barrel `./index.ts` esporta:

- `IdealFormationsTabScreen` (`./screens/IdealFormationsTabScreen`)
- `useIdealFormation` (`./hooks/useIdealFormation`)

Esempio import:

```ts
import { IdealFormationsTabScreen } from '@/src/modules/team/formations';
```

---

## 3) Come si usa

### Screen: `IdealFormationsTabScreen`

`IdealFormationsTabScreen` è una schermata “thin” pensata per essere usata come tab nella sezione Team.

Props (dal codice):

- `teamId: string | number`
- `competitionScope?: TeamCompetitionScope`

Esempio:

```tsx
import { IdealFormationsTabScreen } from '@/src/modules/team/formations';

export function TeamFormationsTab({ teamId }: { teamId: number }) {
  return <IdealFormationsTabScreen teamId={teamId} />;
}
```

Comportamento:

- Tracking all’apertura: `Team.Formations.Opened`.
- Feature gate: se `isTeamFormationsEnabled?.()` è false → `EmptyState` + tracking `Team.Formations.Disabled`.
- Fetch via `useIdealFormation(teamId, competitionScope)`.
- UI states:
  - `FormationSkeleton` (in `LoadingState`) se loading dura oltre 200ms (`useDebouncedLoading`)
  - `ErrorView` se errore (`variant='timeout'` se `error.message === 'timeout'`)
  - `EmptyState` se `!data` o `data.players.length === 0`
  - success → header (titolo + **chip modulo** + sottotitolo "su N partite") + **pitch** con dot a foto/anello reparto + **legenda reparti**

Riferimento: `./screens/IdealFormationsTabScreen.tsx`

### Hook: `useIdealFormation(teamId, competitionScope?)`

```ts
import { useIdealFormation } from '@/src/modules/team/formations';

const { data, isLoading, isError, error, refetch } = useIdealFormation(teamId, competitionScope);
```

Dettagli:

- TanStack Query `useQuery` con:
  - `queryKey: teamFormationsKeys.ideal(teamId, scopeKey)`
  - `queryFn: ({ signal }) => getIdealFormation(teamId, competitionScope, signal)`
  - `enabled: !!teamId`
  - `staleTime/gcTime` da `FORMATIONS_QUERY_CONFIG`
  - `refetchOnWindowFocus: false`, `refetchOnReconnect: true`
- Tracking render quando arrivano i dati: `Team.Formations.Rendered` (conta `rows` e `count`)

Riferimenti:

- `./hooks/useIdealFormation.ts`
- `./services/queryKeys.ts`
- `./constants/query.ts`

---

## 4) Architettura interna

### `screens/`

- `./screens/IdealFormationsTabScreen.tsx`
  - orchestration UI
  - feature gate (`isTeamFormationsEnabled`)
  - wiring hook + stati
  - posizionamento assoluto via `computeRowMeta` + `getPositionPercent` con coordinate `row:col`

### `hooks/`

- `./hooks/useIdealFormation.ts`
  - wrapper TanStack Query
  - telemetria su `query.data`

- `./hooks/useDebouncedLoading.ts`
  - debounce per mostrare skeleton solo se loading persiste >= `delayMs`

- `./hooks/useResponsiveDotSize.ts`
  - calcolo dimensione “dot” adattiva in base a width schermo
  - accesso dinamico a `react-native` via `require` (evita problemi typing)

### `services/`

- `./services/getIdealFormation.ts`
  - fetch Supabase:
    - `.rpc('get_team_ideal_formation')`
    - passa scope competizione, lega e stagione quando presenti
  - timeout con `Promise.race` (`timeoutMs` da `FORMATIONS_QUERY_CONFIG`)
  - supporto `AbortSignal` (listener + cleanup)
  - validazione Zod:
    - prima `IdealFormationRpcRowsSchema` (read model RPC)
    - poi `IdealFormationSchema` sulla trasformazione finale
  - tracking/logging:
    - `Team.Formations.Fetch.Success|Empty|Timeout|Abort|Error`

- `./services/queryKeys.ts`
  - factory chiavi: `['team','formations','ideal', String(teamId)]`

- `./services/schemas.ts`
  - Zod schemas raw e dominio (`PlayerInFieldSchema`, `IdealFormationSchema`)

### `utils/`

- `./utils/color.ts`
  - `withAlpha(color, alpha)` per fill/border traslucidi guidati dai token (pitch, anelli, marcature).
- `./utils/line.ts`
  - `getLineKey(row, sortedRows)` → reparto (`GK/DEF/MID/ATT`); `getLineColor`, `lineKeyToI18n` per anello dot e legenda.
- `./utils/formation.ts`
  - `parseFormationField('row:col')` con validazione formato (supporta `schema#r-c`)
  - `buildIdealFormationFromLineups(rows)`:
    - filtra titolari (`type_id=11`)
    - calcola firma per `fixture_id` e sceglie la più frequente
    - fallback 4-4-2 se dati incompleti
  - `computeFormationString`, `computeRowMeta`, `getPositionPercent` per il layout assoluto

### `components/`

- `FormationField`: **pitch scuro on-brand** (tint verde + righe falciate + marcature), token-only via `withAlpha`
- `PlayerDot`: dot con **foto** + **anello colore reparto** (`accentColor`) + **numero badge**/capitano + nome; a11y + navigazione `router.push('/player/:id')`
- `FormationSkeleton` (in `LoadingState`): placeholder (layout 4-4-2) allineato al pitch
- stati error/empty: `AppErrorState`/`AppEmptyState` da `@/shared/ui/states`

---

## 5) Flusso dati (data flow)

```
IdealFormationsTabScreen(teamId)
  ├─ feature gate: isTeamFormationsEnabled?.()
  └─ useIdealFormation(teamId, competitionScope)
        ├─ queryKey: teamFormationsKeys.ideal(teamId, scopeKey)
        └─ queryFn: getIdealFormation(teamId, competitionScope, signal)
              ├─ Supabase RPC: get_team_ideal_formation
              ├─ Zod: IdealFormationRpcRowsSchema
              ├─ mapping placeholder localizzati in TypeScript
              ├─ Zod: IdealFormationSchema
              └─ return IdealFormation

UI rendering:
  - computeRowMeta + getPositionPercent per ogni giocatore
  - getLineKey(row, rows) → colore reparto del dot
  - FormationField (pitch) → PlayerDot (foto + anello) posizionati in assoluto + legenda reparti

User action:
  - tap PlayerDot → track + router.push('/player/:id')
```

Caching:

- `FORMATIONS_QUERY_CONFIG`:
  - `staleTimeMs`: 60 minuti
  - `gcTimeMs`: 24 ore
- Service timeout: 8s

Riferimenti:

- `./constants/query.ts`
- `./services/getIdealFormation.ts`

---

## 6) Convenzioni & pattern del modulo

- **Barrel export**: `./index.ts` per API pubblica minima.
- **Separation of concerns**:
  - screen = orchestration + UI states
  - hook = query wiring
  - service = I/O (Supabase) + valida/trasforma
  - utils = funzioni pure
  - components = presentazione + a11y

- **Error handling**:
  - timeout → `throw new Error('timeout')` (lo screen lo mappa a `variant='timeout'`)
  - abort → `throw new Error('abort')`
  - supabase/validation → error generico con tracking

- **UX “calm loading”**:
  - `useDebouncedLoading(isLoading, 200)` → skeleton solo se serve.

- **A11y**:
  - `PlayerDot` include `accessibilityRole`, label e hint.
- `PlayerDot` include label/hint accessibili e gestione placeholder.
- **i18n locale**:
  - bundle in `./i18n/register.ts` (namespace `team.formations`)
  - helper `tf(...)` per le stringhe del modulo

---

## 7) Testing

### Suite presente

Nella cartella `./__tests__/` esistono test per:

- Screen:
  - `IdealFormationsTabScreen.test.tsx`
- Hook:
  - `useIdealFormation.hook.test.ts`
- Service:
  - `getIdealFormation.service.test.ts`
- Utils:
  - `formation.utils.test.ts`
  - `line.util.test.ts` (reparto: `getLineKey`/`getLineColor`)
- Componenti / snapshot:
  - `FormationField.snapshot.test.tsx`
  - `FormationSkeleton.test.tsx`, `CalmLoading.test.tsx`
  - `PlayerDot.component.test.tsx`, `PlayerDot.a11y.test.tsx`

> Il modulo ha già una suite ampia; questo README non dovrebbe impattarla.

---

## 8) Appendice

### File map (file → ruolo)

| File                                     | Ruolo                                           |
| ---------------------------------------- | ----------------------------------------------- |
| `./index.ts`                             | API pubblica del modulo                         |
| `./screens/IdealFormationsTabScreen.tsx` | Screen/tab: fetch + UI states + render campo    |
| `./hooks/useIdealFormation.ts`           | Hook TanStack Query per IdealFormation          |
| `./services/getIdealFormation.ts`        | Fetch Supabase + timeout/abort + Zod + tracking |
| `./services/queryKeys.ts`                | Query keys factory                              |
| `./services/schemas.ts`                  | Schemi Zod raw e dominio                        |
| `./utils/formation.ts`                   | Parsing + calcolo firma + fallback              |
| `./utils/color.ts`                       | `withAlpha` per fill/border traslucidi          |
| `./utils/line.ts`                        | Reparto da riga + colore (GK/DEF/MID/ATT)       |
| `./components/FormationField.tsx`        | Pitch scuro: righe falciate + marcature         |
| `./components/PlayerDot.tsx`             | Dot foto + anello reparto + numero + a11y/nav   |
| `./components/LoadingState.tsx`          | Skeleton UI                                     |
| `./i18n/register.ts`                     | Registrazione bundle i18n locale                |
| `./constants/query.ts`                   | stale/gc/timeout                                |
| `./constants/texts.ts`                   | fallback strings                                |
| `./__tests__/*`                          | test e snapshot                                 |

### Note e edge cases

- `teamId` non numerico → il service logga e ritorna `{ players: [], formation: '' }`.
- Supabase client non inizializzato → ritorno empty + log.
- Timeout (8s) → errore `timeout` gestito nello screen.
- `formation_field` invalido → `parseFormationField` scarta il record.

### Assunzione importante

- La tabella Supabase `lineups` e la relazione `players` devono rispettare i campi usati nel select del service.
