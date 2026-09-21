# Team · Overview (Panoramica) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/team/overview`  
**Scopo:** fornire la tab **Panoramica** di una squadra: **forma recente (ultime 5)**, **highlight di performance** (se la lega è nota), **leader giocatori** (gol/assist/rating) e **insight statistici** (last10/last5 vs media stagionale).

> **Redesign bold/sportivo:** in cima lo **stato di forma** (streak V/P/S + record + % vittorie, `FormStreak`) e la **prossima partita** (`NextMatchCard`, ora collegata via `getNextMatch`). Performance con **badge di ranking**, leaders ricchi (avatar + valore colorato), insight con **icone di trend**. Sistema di card condiviso `TeamCard` (sfondo transparent).

Cosa offre, in breve:

- Una screen pronta: `TeamOverviewTabScreen`.
- Un hook “orchestratore” `useTeamOverview(teamId, teamName?, leagueId?)` basato su **TanStack Query**.
- Services di fetch/derivazione:
  - `getTeamMatches` (ultime fixture concluse per forma)
  - `getPerformanceHighlights` (top/bottom 5 per metriche di lega)
  - `getTeamLeaders` (leader da `player_general_stats`)
  - `getTeamInsights` (insight da tabelle `team*_stats` / last10 / last5)
  - `getNextMatch` (prossima `NS`/`LIVE`, utile anche fuori da questa screen)
- Componenti UI “pronti”: `TeamCard` (card coordinata), `FormStreak` (stato di forma), `NextMatchCard` (prossima partita), `InsightsList` (con trend), `LoadingState`, `MatchCard`; stati error/empty via `@/shared/ui/states`.

**Quando usarlo**

- Quando vuoi una vista “a colpo d’occhio” su una squadra.
- Quando vuoi riusare i servizi dati (forma/insights/next match) anche in altri moduli.

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- Orchestrazione dati per panoramica squadra (4 query parallele): forma, performance highlights, leaders, insight.
- Rendering UI con stati **loading/error/empty** e card dedicate.
- Validazione runtime di payload Supabase con **Zod** (`services/schemas.ts`).
- Integrazione con i18n locale (`to`) e logger (`logger`).

Non include (dal codice fornito):

- Mutazioni: nessun update/insert su Supabase.
- Navigazione “centrale” del team: la screen è un tab e riceve `teamId`/`leagueId` dall’esterno.

### Entry point (API pubblica)

L’entry point del modulo è `./index.ts`, che esporta:

- `TeamOverviewTabScreen` da `./screens/TeamOverviewTabScreen`
- `useTeamOverview` da `./hooks/useTeamOverview`
- `types` (barrel) da `./types`

**Import:**

```ts
import { TeamOverviewTabScreen, useTeamOverview } from '@/src/modules/team/overview';
```

Riferimento: `./index.ts`

---

## 3) Come si usa

### Navigazione / Screen

La screen principale è `TeamOverviewTabScreen` (`./screens/TeamOverviewTabScreen.tsx`).

Props disponibili (dal codice):

- `teamId: string` (**obbligatoria**) — usata per attivare le query.
- `teamData?: { name?: string }` (**opzionale**) — usata per “dare un nome” negli insight (testo del messaggio).
- `leagueId?: number | null` (**opzionale**) — se presente abilita i performance highlights; se assente mostra empty state specifico.

Esempio realistico (pseudo-codice):

```tsx
import { TeamOverviewTabScreen } from '@/src/modules/team/overview';

export function TeamTabOverview({ teamId, team, leagueId }) {
  return (
    <TeamOverviewTabScreen teamId={teamId} teamData={{ name: team?.name }} leagueId={leagueId} />
  );
}
```

Riferimenti:

- `./screens/TeamOverviewTabScreen.tsx`

### Uso di hook/servizi (se ti serve integrarli altrove)

Hook (comodo per comporre la stessa UI o estrarre dati):

```ts
import { useTeamOverview } from '@/src/modules/team/overview';

const o = useTeamOverview(teamId, teamName, leagueId);
// o.loading, o.error, o.form, o.nextMatch, o.performanceHighlights, o.leaders, o.insights, o.refetchAll
```

Servizi (uso a basso livello):

```ts
import { getTeamMatches } from '@/src/modules/team/overview/services/getTeamMatches';
import { getTeamInsights } from '@/src/modules/team/overview/services/getTeamInsights';
import { getNextMatch } from '@/src/modules/team/overview/services/getNextMatch';

const last = await getTeamMatches(teamId, 5);
const insights = await getTeamInsights(teamId, teamName);
const next = await getNextMatch(teamId);
```

Requisiti/dipendenze funzionali:

- Deve esistere un Supabase client inizializzato (`getSupabaseClient()`), altrimenti i services fanno fallback a `[]` / `null`.
- L’app deve avere `QueryClientProvider` configurato per usare `useQuery`.

Riferimenti:

- `./hooks/useTeamOverview.ts`
- `./services/getTeamMatches.ts`
- `./services/getTeamInsights.ts`
- `./services/getNextMatch.ts`

---

## 4) Architettura interna

### `screens/`

- `./screens/TeamOverviewTabScreen.tsx`
  - Screen “thin”: chiama `useTeamOverview(...)` e compone card.
  - Stati:
    - **Loading:** `LoadingState` con copy i18n.
    - **Error:** `ErrorView` con retry → `refetchAll`.
    - **Success:** render di `PerformanceCard`, `LeadersCard`, `InsightsList` (se `insights.length`).
  - Utilità cross-modulo:
    - `getFormDots` da `@/modules/leagues/standings/utils/formDots` (dots forma)
    - `formatValue` da `@/modules/leagues/performance/utils/format` (format metriche)
  - Logging: `logger.error(...)` in `useEffect` quando `error` è presente.

Riferimento: `./screens/TeamOverviewTabScreen.tsx`

### `components/`

- `./components/LoadingState.tsx` — spinner + messaggio.
- `./components/ErrorView.tsx` — errore con CTA `Riprova` (se `onRetry`).
- `./components/EmptyState.tsx` — messaggio vuoto (italic).
- `./components/InsightsList.tsx`
  - Ordina gli insight portando prima `increase` e poi `decrease`.
  - Render con bordo sinistro colorato (success/danger).
- `./components/MatchCard.tsx`
  - Mostra match e risultato (solo se `FT`).
  - Se `clickable` e `FT` naviga a `/match/${match.id}` via `expo-router`.
- `./components/NextMatchCard.tsx`
  - Card “prossima partita”, naviga a `/match/${match.id}`.

Riferimenti:

- `./components/*`

### `hooks/`

- `./hooks/useTeamOverview.ts`
  - 4 query TanStack Query:
    - `matchesQ` → `getTeamMatches(teamId, 5)` (forma)
    - `performanceQ` → `getPerformanceHighlights(teamId, leagueId)` (**solo se** `leagueId` truthy)
    - `leadersQ` → `getTeamLeaders(teamId, leagueId?)`
    - `insightsQ` → `getTeamInsights(teamId, teamName?)`
  - Derivazioni:
    - `computeFormSummary(matches, teamId)` produce `FormSummary` con risultati `W/D/L` su max 5.
    - `leaders` viene derivato da array `PlayerLeader[]` e mappato in `{goals, assists, rating}`.
  - Aggregazione stati:
    - `loading` = OR dei `isLoading`
    - `error` = primo errore trovato
  - `refetchAll()` fa `Promise.all` sui `refetch()` delle 4 query.
  - Policy cache:
    - form: `staleTime: 60s`, `gcTime: 10m`
    - performance/leaders/insights: `staleTime: 5m`, `gcTime: 30m`

Riferimento: `./hooks/useTeamOverview.ts`

### `services/`

- `./services/queryKeys.ts`
  - `form(teamId)` → `['team','overview','form',teamId]`
  - `performance(teamId, leagueId)` → include `leagueId ?? 'none'`
  - `leaders(teamId, leagueId)` → include `leagueId ?? 'none'`
  - `insights(teamId)` → `['team','overview','insights',teamId]`

- `./services/schemas.ts`
  - Zod:
    - `FixtureRowSchema` + `FixtureListSchema`
      - `status`: union `FT | NS | LIVE | string` (aperta per robustezza)
      - `team.logo`: `nullable().optional()` → `undefined` via transform
    - `InsightItemSchema` + `InsightListSchema`

- `./services/getTeamMatches.ts`
  - Query su `fixtures` con join team mini (`teams!home_team_id` / `teams!away_team_id`).
  - Filtri: fixture concluse secondo il contratto canonico, `.order('date', descending)`, `.limit(limit)`.
  - Validazione: `FixtureListSchema.parse(data ?? [])`.
  - Error handling: catch → log e ritorna `[]`.

- `./services/getPerformanceHighlights.ts`
  - Dipende da `getTeamStatsByLeague(leagueId, 'generale')` (modulo leagues/performance).
  - Calcola posizione del team per un set fisso di campi `PERFORMANCE_FIELDS`.
  - Crea highlight se il team è tra **top 5** o **bottom 5**.

- `./services/getTeamLeaders.ts`
  - Query tabella `player_general_stats` + join `players`.
  - Soglia `MIN_MATCHES = 3`.
  - Restituisce array con (fino a) 3 leader: goals, assists, rating.

- `./services/getTeamInsights.ts`
  - Interroga 3 contesti: `general`, `home`, `away`.
  - Per ciascuno, legge:
    - stagione: `${base}_stats` (dove base = `team` o `team_home`/`team_away`)
    - `team_last10_${group}_stats`
    - `team_last5_${group}_stats`
  - Produce insight se `abs(sample - season) >= 2` (last10 e last5).
  - Validazione: `InsightListSchema.parse(flat)`.

- `./services/getNextMatch.ts`
  - Query su `fixtures` con `.in('status',['NS','LIVE'])`, `.order('date', ascending)`, `.limit(1)`.
  - Validazione: `FixtureRowSchema.parse(data)`.
  - Error handling: catch → log e ritorna `null`.

Riferimenti:

- `./services/*`

### `types/`

- `./types/index.ts`
  - Espone tipi di dominio del modulo:
    - `FixtureRow`, `InsightItem` (derivati dagli Zod schema)
    - `FormSummary`
    - `PerformanceHighlight`
    - `PlayerLeader` / `PlayerLeaders`

Riferimento: `./types/index.ts`

### `tests/`

Nel modulo sono presenti test dedicati sotto `./tests`.

- Hook:
  - `./tests/hooks/useTeamOverview.test.tsx`
    - Mocka i 4 services (`getTeamMatches`, `getPerformanceHighlights`, `getTeamLeaders`, `getTeamInsights`).
    - Verifica aggregazione + derivazioni (`form.results`, mapping leaders, ecc.).
    - Usa `QueryClientProvider`.

- Screen:
  - `./tests/screens/TeamOverviewTabScreen.test.tsx`
    - Mocka `useTeamOverview`.
    - Render smoke test con `react-test-renderer`.
    - Mocka `expo-image`.

- Services:
  - `./tests/services/getTeamMatches.test.ts` — mock supabase chain e `FixtureListSchema.parse`.
  - `./tests/services/getTeamInsights.test.ts` — mock supabase per tabelle season/last10/last5 e `InsightListSchema.parse`.
  - `./tests/services/getNextMatch.test.ts` — mock supabase e `FixtureRowSchema.parse`.

Riferimenti:

- `./tests/**/*`

---

## 5) Flusso dati (data flow)

Diagramma testuale (basato sul codice):

```
UI (TeamOverviewTabScreen)
→ Hook (useTeamOverview)
→ TanStack Query (4x useQuery)
  → queryKeys.*
  → Services:
    - getTeamMatches (fixtures FT)
    - getPerformanceHighlights (teamStatsByLeague → top/bottom)
    - getTeamLeaders (player_general_stats)
    - getTeamInsights (team*_stats + last10/last5)
→ Derivazioni (computeFormSummary + mapping leaders)
→ UI (PerformanceCard + LeadersCard + InsightsList)
```

### Caching & invalidation (TanStack Query)

- Chiavi: `queryKeys.*` in `./services/queryKeys.ts`.
- Policy principali (da hook):
  - Forma: `staleTime: 60s`, `gcTime: 10m`.
  - Performance / leaders / insights: `staleTime: 5m`, `gcTime: 30m`.

Invalidation: non presente nel modulo (nessuna mutate). Se altrove cambi dati rilevanti, invalida le chiavi `queryKeys.*` corrispondenti.

### Gestione loading / error / empty

- Loading: `loading === true` → `LoadingState`.
- Error: `error` truthy → `ErrorView` con `onRetry={refetchAll}`.
- Empty:
  - Forma: dots vuoti → `EmptyState`.
  - Performance: se manca `leagueId` mostra empty state “noLeague”, se `leagueId` presente ma highlights vuoti mostra empty standard.
  - Leaders: tile singolo mostra copy “Dato non disponibile”.
  - Insights: se `insights.length === 0` la lista non viene renderizzata.

Riferimenti:

- `./screens/TeamOverviewTabScreen.tsx`
- `./components/LoadingState.tsx`
- `./components/ErrorView.tsx`
- `./components/EmptyState.tsx`

---

## 6) Convenzioni & pattern del modulo

### Naming & struttura

- Barrel export in `./index.ts`.
- Query keys centralizzate in `./services/queryKeys.ts`.
- Schemi Zod in `./services/schemas.ts` con tipi TS derivati.

### Error handling

- Services: catch → `logger.error(...)` e fallback (`[]` / `null`).
- Screen: logga l’errore in `useEffect` e mostra `ErrorView` con retry.

Riferimenti:

- `./screens/TeamOverviewTabScreen.tsx`
- `./services/getTeamMatches.ts`
- `./services/getPerformanceHighlights.ts`
- `./services/getTeamLeaders.ts`
- `./services/getTeamInsights.ts`
- `./services/getNextMatch.ts`

### i18n

- Bundle locale registrato in `./i18n/register.ts` (namespace `team.overview`).
- Le stringhe UI usano `to(...)` con fallback.

Riferimenti:

- `./screens/TeamOverviewTabScreen.tsx`
- `./components/InsightsList.tsx`
- `./components/ErrorView.tsx`
- `./components/NextMatchCard.tsx`
- `./i18n/register.ts`

### Tokens / design system

- Il modulo usa il theme centralizzato (`useAppTheme`) e non definisce token locali.

### Logger

- `logger` usato in:
  - `TeamOverviewTabScreen` (log error)
  - `getTeamMatches`, `getPerformanceHighlights`, `getTeamLeaders`, `getTeamInsights`, `getNextMatch` (catch)

Riferimenti:

- `./screens/TeamOverviewTabScreen.tsx`
- `./services/*`

---

## 7) Testing

Nel modulo sono presenti test dedicati sotto `./tests`.

### Come eseguire i test

Non c’è un task workspace dedicato a `team/overview` (dalla lista task visibile in VS Code). In pratica i test vengono eseguiti tramite configurazione Jest del repo.

> Nota operativa: nel repo risultano presenti **due config jest** (`jest.config.js` e `jest.config.cjs`). In alcuni moduli questo può causare errori di run se uno script invoca Jest senza specificare esplicitamente quale config usare.

### Mappa test → feature

- `./tests/hooks/useTeamOverview.test.tsx`
  - “Happy path” aggregazione: form + highlights + leaders + insights.
  - Verifica presenza `refetchAll`.

- `./tests/screens/TeamOverviewTabScreen.test.tsx`
  - Smoke test render screen con hook mockato.

- `./tests/services/getTeamMatches.test.ts`
  - `success → parsed fixtures`
  - `error → []`

- `./tests/services/getTeamInsights.test.ts`
  - `diff >= 2 → crea insight`
  - `dataset mancante → []`

- `./tests/services/getNextMatch.test.ts`
  - `success → parsed match`
  - `no data → null`
  - `error → null`

### Suggerimenti per nuovi test utili

- `getPerformanceHighlights`:
  - caso “tutti valori uguali” → nessun highlight
  - top/bottom 5 con `total` piccolo
- UI:
  - test specifici per empty state “noLeague” nella `PerformanceCard`

---

## 8) Appendice

### File map (file → ruolo)

| File                                             | Ruolo                                                          |
| ------------------------------------------------ | -------------------------------------------------------------- |
| `./index.ts`                                     | API pubblica del modulo (barrel export)                        |
| `./screens/TeamOverviewTabScreen.tsx`            | Screen principale: compone hook + card, gestisce loading/error |
| `./hooks/useTeamOverview.ts`                     | Hook orchestratore: 4 query + derivazioni + `refetchAll`       |
| `./services/queryKeys.ts`                        | Factory query keys TanStack Query                              |
| `./services/schemas.ts`                          | Schemi Zod per fixtures e insights                             |
| `./services/getTeamMatches.ts`                   | Fetch fixtures FT (forma) + validazione                        |
| `./services/getPerformanceHighlights.ts`         | Calcolo highlight top/bottom 5 su stats di lega                |
| `./services/getTeamLeaders.ts`                   | Leader (gol/assist/rating) da `player_general_stats`           |
| `./services/getTeamInsights.ts`                  | Insight last10/last5 vs season (general/home/away)             |
| `./services/getNextMatch.ts`                     | Prossimo match `NS`/`LIVE`                                     |
| `./components/LoadingState.tsx`                  | Stato loading                                                  |
| `./components/ErrorView.tsx`                     | Stato error + retry                                            |
| `./components/EmptyState.tsx`                    | Stato empty                                                    |
| `./components/InsightsList.tsx`                  | Lista insight con ordinamento e bordo colorato                 |
| `./components/MatchCard.tsx`                     | Card match con bordo risultato e navigazione condizionata      |
| `./components/NextMatchCard.tsx`                 | Card prossima partita + navigazione                            |
| `./tests/hooks/useTeamOverview.test.tsx`         | Test hook (QueryClientProvider + mocks)                        |
| `./tests/screens/TeamOverviewTabScreen.test.tsx` | Smoke UI test screen                                           |
| `./tests/services/getTeamMatches.test.ts`        | Test service fixtures                                          |
| `./tests/services/getTeamInsights.test.ts`       | Test service insights                                          |
| `./tests/services/getNextMatch.test.ts`          | Test service next match                                        |

### Assunzioni

- Le tabelle Supabase interrogate nei services esistono e rispettano i campi selezionati:
  - `fixtures`
  - `player_general_stats` + join `players`
  - `team_stats`, `team_home_stats`, `team_away_stats`
  - `team_last10_{group}_stats`, `team_last5_{group}_stats`
- L’app dispone di TanStack Query configurato globalmente.

### Informazioni mancanti

- Il modulo non mostra direttamente dove venga usato `NextMatchCard`/`MatchCard` (sono componenti presenti nel modulo, ma non importati nella `TeamOverviewTabScreen` in questo file). Questo README ne documenta il ruolo basandosi sui file `./components/*.tsx`.
