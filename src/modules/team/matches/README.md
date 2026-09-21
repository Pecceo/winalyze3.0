# Team · Matches (Partite stagione) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/team/matches`  
**Scopo:** mostrare le **partite di una squadra** per la stagione corrente con un **riepilogo di stagione** in cima (streak ultime 5, record V/P/S, % vittorie) e l'elenco **raggruppato in sezioni**: _Prossime partite_ (future, in ordine crescente) e _Partite giocate_ (concluse, dalla più recente). La prossima gara è marcata con un badge **PROSSIMA**.

In pratica:

- Screen pronta: `TeamMatchesTabScreen` (tab “Partite” nella sezione Team), basata su `SectionList`.
- Hook: `useTeamMatches(teamId, competitionScope?)` (TanStack Query).
- Service: `getTeamMatches(teamId, competitionScope?)` (Supabase + Zod + season meta).
- UI components: `SeasonSummary`, `MatchItem`, `LoadingState` (gli stati error/empty arrivano da `@/shared/ui/states`).
- Util pure: `utils/result.ts` (esito V/P/S + colore), `utils/color.ts` (`withAlpha`).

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
- Derivare un **riepilogo di stagione** dalle gare concluse (record V/P/S, % vittorie, streak ultime 5).
- Presentare l'elenco **raggruppato** in _Prossime partite_ (asc) e _Partite giocate_ (desc) e marcare la **prossima** gara.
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
  - `SeasonSummary` in testa: “Stagione {seasonName}”, streak ultime 5 (V/P/S), record e % vittorie
  - due sezioni: _Prossime partite_ (asc) e _Partite giocate_ (desc), ognuna con header ed empty-state dedicato
  - badge **PROSSIMA** sulla prima gara futura; ogni card mostra chip esito V/P/S e punteggio colorato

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
  - orchestration UI su `SectionList`
  - raggruppamento locale (memoizzato):
    - _Prossime partite_ = status ≠ `FT`, ordine `date` asc
    - _Partite giocate_ = status `FT`, ordine `date` desc
    - id della **prossima** gara (prima futura, fallback prima upcoming) → prop `isNext` su `MatchItem`
  - `SeasonSummary` come `ListHeaderComponent`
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
  - SeasonSummary(matches) → streak/record/% vittorie (gare FT)
  - split upcoming (date asc) / played (date desc) + id prossima gara
  - map → <MatchItem match teamId isNext />

Interazione:
  - MatchItem sempre tappabile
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

I test sono colocati in `./tests/` (esecuzione: `npm run module:test -- team-matches`):

- `tests/utils/result.test.ts` — `getMatchResult` / colore / lettera V/P/S
- `tests/components/MatchItem.test.tsx` — nome avversario, punteggio, “Giornata”, “VS”
- `tests/screens/TeamMatchesTabScreen.test.tsx` — badge stagione + render lista
- `tests/hooks/useTeamMatches.test.tsx`, `tests/services/getTeamMatches.test.ts`, `tests/components/LoadingState.test.tsx`

---

## 8) Appendice

### File map (file → ruolo)

| File                                 | Ruolo                                                                         |
| ------------------------------------ | ----------------------------------------------------------------------------- |
| `./index.ts`                         | API pubblica del modulo                                                       |
| `./screens/TeamMatchesTabScreen.tsx` | Screen/tab: SectionList Prossime/Giocate + SeasonSummary, UI states           |
| `./hooks/useTeamMatches.ts`          | Hook TanStack Query per matches                                               |
| `./services/getTeamMatches.ts`       | Service Supabase (fixtures) + season meta                                     |
| `./services/queryKeys.ts`            | Query keys factory                                                            |
| `./services/schemas.ts`              | Zod schemas + tipi `TeamMatch`                                                |
| `./types/index.ts`                   | Re-export tipi pubblici                                                       |
| `./components/SeasonSummary.tsx`     | Riepilogo stagione: streak + record V/P/S + % vittorie                        |
| `./components/MatchItem.tsx`         | Card match: chip esito V/P/S, punteggio colorato, badge PROSSIMA, navigazione |
| `./components/LoadingState.tsx`      | Loading UI                                                                    |
| `./utils/result.ts`                  | Esito V/P/S dal punto di vista squadra + colore                               |
| `./utils/color.ts`                   | `withAlpha` per fill/border traslucidi                                        |
| `./i18n/register.ts`                 | Registrazione bundle i18n locale                                              |

### Edge cases rilevanti

- `leagueId` mancante → nessun filtro `season_id`, si ritorna l’intera lista match della squadra.
- nuovi valori `status` → gestiti da `StatusSchema` (include `string`).
- `score_home/score_away` null → `getMatchResult` ritorna null (nessun chip esito).
- nessuna gara conclusa → `SeasonSummary` mostra solo il titolo (niente streak/record).
- sezione vuota → header con empty-state dedicato (`emptyStates.*`).
