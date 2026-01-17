# Team · Matches (Partite stagione) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/team/matches`  
**Scopo:** mostrare la lista completa delle **partite di una squadra** per la stagione corrente (giocate + future), con elenco unico ordinato per data (ultima in cima) e scroll centrato sulla prossima partita.

In pratica:

- Screen pronta: `TeamMatchesTabScreen` (tab “Partite” nella sezione Team).
- Hook: `useTeamMatches(teamId, leagueId?)` (TanStack Query).
- Service: `getTeamMatches(teamId, leagueId?)` (Supabase + Zod + season meta).
- UI components: `MatchItem`, `LoadingState`, `EmptyState`, `ErrorView`.

File chiave:

- `./screens/TeamMatchesTabScreen.tsx`
- `./hooks/useTeamMatches.ts`
- `./services/getTeamMatches.ts`
- `./components/MatchItem.tsx`

---

## 2) Panoramica

### Responsabilità del modulo

- Recuperare dal backend (Supabase) tutte le fixtures della squadra:
  - include join su `teams` (home/away) e `leagues`.
- (Opzionale) determinare la stagione corrente tramite `leagueId`:
  - query su `leagues.current_season_id` e `leagues.current_season_name`.
  - se disponibile, filtra le fixtures per `season_id`.
- Validare i dati runtime con Zod (`TeamMatchListSchema`).
- Presentare un **elenco unico** ordinato per data desc (ultima partita in cima, prima in fondo).
- Centratura iniziale sulla **prossima partita** rispetto alla data attuale.
- Gestire UI states standard (loading/error/empty).

### Entry point (API pubblica)

Il barrel `./index.ts` esporta:

- `TeamMatchesTabScreen` (`./screens/TeamMatchesTabScreen`)
- `useTeamMatches` (`./hooks/useTeamMatches`)
- tipi pubblici (`./types` → `TeamMatch`, `TeamMatchList`)

Riferimento: `./index.ts`

---

## 3) Come si usa

### Screen: `TeamMatchesTabScreen`

Props dal codice:

- `teamId: string` (**obbligatoria**)
- `leagueId?: number | null` (opzionale, migliora la risoluzione della stagione)

Esempio:

```tsx
import { TeamMatchesTabScreen } from '@/src/modules/team/matches';

export function TeamMatchesTab({ teamId, leagueId }: { teamId: string; leagueId?: number }) {
  return <TeamMatchesTabScreen teamId={teamId} leagueId={leagueId ?? null} />;
}
```

Comportamento UI:

- Loading: `LoadingState` con copy i18n.
- Error: `ErrorView` con retry (`refetch`).
- Empty: `EmptyState` con messaggio contestuale.
- Success:
  - badge “Stagione {seasonName}” (se disponibile)
  - elenco unico (cronologia discendente)
  - auto-scroll iniziale sulla prossima partita (viewPosition centrale)

Riferimento: `./screens/TeamMatchesTabScreen.tsx`

### Hook: `useTeamMatches(teamId, leagueId?)`

```ts
import { useTeamMatches } from '@/src/modules/team/matches';

const { matches, loading, error, seasonName, refetch } = useTeamMatches(teamId, leagueId);
```

Dettagli (dal codice):

- Query key: `queryKeys.matches(teamId, leagueId ?? null)`.
- QueryFn: `getTeamMatches(String(teamId), leagueId)`.
- Cache policy:
  - `staleTime: 60s`
  - `gcTime: 10m`
- `enabled: Boolean(teamId)`.

Riferimento: `./hooks/useTeamMatches.ts`

---

## 4) Architettura interna

### `screens/`

- `./screens/TeamMatchesTabScreen.tsx`
  - orchestration UI
  - ordinamento locale:
    - elenco unico `date` desc (ultima partita in cima)
    - calcolo indice “prossima partita” (più vicina nel futuro)
    - scroll iniziale centrato su quell’indice
  - logging su errore via `logger.error` (effect)

### `hooks/`

- `./hooks/useTeamMatches.ts`
  - wrapper TanStack Query
  - espone shape “view-friendly” (`loading`, `error`, `matches`, `seasonName`, `refetch`)

### `services/`

- `./services/getTeamMatches.ts`
  - `resolveCurrentSeason(...)`:
    - se `leagueId` e client Supabase → query tabella `leagues`
    - prende `current_season_id` e `current_season_name`
  - `getTeamMatches(teamId, leagueId?)`:
    - query tabella `fixtures` con select esteso e join:
      - `home_team:teams!home_team_id(...)`
      - `away_team:teams!away_team_id(...)`
      - `league:leagues!league_id(...)`
    - filtro `.or(home_team_id.eq.X, away_team_id.eq.X)`
    - filtro `.eq('season_id', seasonId)` se disponibile
    - `TeamMatchListSchema.parse(data)` per validazione
    - in catch: log + fallback `{ matches: [], seasonName: undefined }`

- `./services/schemas.ts`
  - Zod schema di match con:
    - `status` “aperto” (union con `string`) per non rompersi su nuovi status
    - mini schema per team e league (logo url opzionale)

- `./services/queryKeys.ts`
  - chiavi: `['team','matches','all', teamId, leagueId ?? 'no-league']`

---

## 5) Flusso dati (data flow)

```
TeamMatchesTabScreen(teamId, leagueId?)
  └─ useTeamMatches(teamId, leagueId?)
        ├─ queryKey: queryKeys.matches(teamId, leagueId)
        └─ queryFn: getTeamMatches(teamId, leagueId)
              ├─ resolveCurrentSeason(leagueId)
              │    └─ leagues.current_season_id / current_season_name
              ├─ fixtures query (home/away OR)
              ├─ (optional) filter season_id
              ├─ Zod: TeamMatchListSchema
              └─ return { matches, seasonName }

Rendering:
  - sortMatchesDesc(matches)
  - calcolo indice “prossima partita”
  - map → <MatchItem match teamId />

Interazione:
  - MatchItem clickable solo se status === 'FT'
  - onPress → router.push('/match/:id')
```

Riferimenti:

- `./hooks/useTeamMatches.ts`
- `./services/getTeamMatches.ts`
- `./components/MatchItem.tsx`

---

## 6) Convenzioni & pattern del modulo

- **Barrel export**: `./index.ts` re-export di screen/hook/types.
- **i18n locale**: bundle in `./i18n/register.ts` (namespace `team.matches`), helper `tm(...)`.
- **Runtime validation**: Zod (`TeamMatchListSchema.parse`).
- **Graceful fallback su errori**:
  - service ritorna `{ matches: [] }` in catch (evita crash), mentre lo screen mostra error solo se query fallisce (via TanStack Query).
- **Clickable policy**:
  - `MatchItem` è tappabile per tutte le partite e naviga alla pagina dedicata.

---

## 7) Testing

In `team/matches` non è presente una cartella `__tests__/` (dalla struttura allegata).  
Il modulo è principalmente “integration/UI” e tipicamente viene coperto da suite più ampie (non documentate qui).

Se si aggiungono test in futuro, i bersagli naturali sono:

- ordinamento elenco e calcolo indice “prossima partita”
- `getResult` e rendering condizionale `MatchItem` (clickable solo per FT)
- `getTeamMatches` (mock supabase + validazione Zod)

---

## 8) Appendice

### File map (file → ruolo)

| File                                 | Ruolo                                                 |
| ------------------------------------ | ----------------------------------------------------- |
| `./index.ts`                         | API pubblica del modulo                               |
| `./screens/TeamMatchesTabScreen.tsx` | Screen/tab, elenco unico + scroll centrato, UI states |
| `./hooks/useTeamMatches.ts`          | Hook TanStack Query per matches                       |
| `./services/getTeamMatches.ts`       | Service Supabase (fixtures) + season meta             |
| `./services/queryKeys.ts`            | Query keys factory                                    |
| `./services/schemas.ts`              | Zod schemas + tipi `TeamMatch`                        |
| `./types/index.ts`                   | Re-export tipi pubblici                               |
| `./components/MatchItem.tsx`         | Card match + status badge + navigazione match FT      |
| `./components/LoadingState.tsx`      | Loading UI                                            |
| `./components/EmptyState.tsx`        | Empty UI                                              |
| `./components/ErrorView.tsx`         | Error UI + retry                                      |
| `./i18n/register.ts`                 | Registrazione bundle i18n locale                      |
| `./constants/index.ts`               | UI tokens + palette status                            |

### Edge cases rilevanti

- `leagueId` mancante → nessun filtro `season_id`, si ritorna l’intera lista match della squadra.
- nuovi valori `status` → gestiti da `StatusSchema` (include `string`).
- `score_home/score_away` null → `getResult` ritorna null (nessun risultato W/D/L).
- match non `FT` → `MatchItem` non è tappabile.
