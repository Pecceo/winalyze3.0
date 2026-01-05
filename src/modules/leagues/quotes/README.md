# Leagues · Quotes — React Native (Expo) + TypeScript

**Modulo:** `src/modules/leagues/quotes`  
**Scopo:** wizard a 7 step per arrivare alla visualizzazione di **quote bookmaker** (mock) partendo da match/contesto/statistica, con stato persistito opzionale, ranking delle quote e fetch dati via **TanStack Query** + **Supabase**.

Perché usarlo

- UX guidata “configuratore” per Partita/Squadra/Giocatore.
- Tipi e payload validati (Zod) e tracking privacy-safe (hash ID).
- Stato e memorie persistite per lega (AsyncStorage) e filtro/ruolo ricordato.

## API pubblica

Entry point `./index.ts`:

- `QuotesScreen` (`./screens/QuotesScreen`)
- Namespace: `QuotesComponents`, `QuotesHooks`, `QuotesServices`, `QuotesUtils`

Import tipico:

```tsx
import { QuotesScreen } from '@/src/modules/leagues/quotes';

export function LeagueTabQuotes({ leagueId }: { leagueId: string }) {
  return <QuotesScreen leagueId={leagueId} />;
}
```

## UX e flusso (7 step)

1. Seleziona **match** (fixtures “DA GIOCARE” del prossimo round disponibile).
2. Seleziona **categoria**: Partita / Squadra / Giocatore.
3. Seleziona **squadra** (solo Squadra/Giocatore, derivata da home/away del match scelto).
4. Seleziona **giocatore** (solo Giocatore) con filtro per ruolo.
5. Seleziona **statistica** (lista dipendente dalla categoria).
6. Seleziona **bet type** (solo Partita/Squadra: 1X2 o Under/Over).
7. Scegli **filtro quota** (1/X/2 o Under/Over) e vedi ranking bookmaker.

Altri comportamenti UX:

- **Breadcrumbs** per tornare indietro; se il salto è >1 step mostra conferma.
- **Barra reset** sempre visibile: azzera stato e sessione persistita con conferma.
- **Messaggi loading** step-specific: 1 (match), 4 (giocatori), 7 (bookmakers).

## Stato & logica (hook `useQuotesFlow`)

- Stato centrale: `step`, selezioni (match/category/team/player/stat/betType/filter), `positionFilter` e `memories` (`positionByTeam`, `filterByScope`).
- **Reset a cascata**: cambiare un campo pulisce i successivi (`FIELD_RESET_RULES`) e, se cambi match, resetta anche le memorie.
- **Memorie**:
  - `positionByTeam`: ricorda il filtro ruolo per team.
  - `filterByScope`: ricorda il filtro Under/Over o 1X2 per combinazione match+category+stat+betType(+team/+player).
- **Persistenza opzionale** (`persistSession: true` + `leagueId`): salva/idrata via AsyncStorage con chiave `${SCOPE_KEY}.flow:${leagueId}`.
- **Guards**: ogni step verifica dipendenze; se una guard fallisce `canProceed` è false e `getStepError()` ritorna la reason (usato per log/test).
- **availableFilters**: logica centralizzata:
  - Categoria Giocatore → sempre `['Under','Over']`.
  - BetType 1X2 → `['1','X','2']`; altrimenti Under/Over.
- **Sanificazione hydrate**: lo stato persistito viene ripulito/rollback al primo step incoerente; filtri incompatibili vengono rimossi.
- **Dati mutati**: se il match persistito non è più disponibile o il player non è più nel team, la screen azzera o riporta allo step giocatore quando arrivano i dati fetchati.

## Data fetching & servizi

React Query (`@tanstack/react-query`) con chiavi in `services/queryKeys.ts`:

- `matchesQ`: `getUpcomingMatchesForNextRound(leagueId)` → Supabase `fixtures` (round “DA GIOCARE” più vicino) con join team; ritorna [] se nessun round. Valida con `FixturesListSchema`.
- `playersQ`: `getPlayersByTeam(teamId)` → Supabase `players` + join posizione, valida con `PlayersListSchema`. Abilitata solo in categoria Giocatore e team selezionato.
- `bookmakersQ`: `getMockBookmakers(category)` → mock validato con `BookmakersListSchema`, tracciato via `quotesEvent`. Abilitata solo a step 7.

Tracking/logging in servizi: su error/empty/success vengono emessi `track(FETCH_SCOPE.*)` e log `logger.*`; fallimento validazione genera `Error` esplicito. Input non numerici su `leagueId`/`teamId` producono evento `Leagues.Quotes.Input.InvalidId` e falliscono la query (no falsi “empty”).

## UI & componenti

- `QuotesScreen`: orchestration + logging + gestione reset/alerts + messaggi loading.
- Step components (`components/steps/*`): presenter puri con `QueryState` (`LoadingState`, `AppErrorState`, `AppEmptyState`) e pickers/liste dedicate (`MatchList`, `CategoryPicker`, `TeamList`, `PlayerList` con filtro ruolo, `StatPicker`, `BetTypePicker`, `BookmakersList`).
- `BookmakersList` mostra badge “Miglior quota” per il primo elemento già ordinato (ranking applicato in `Step7` via `rankBookmakers`).
- Styling via token locali `constants/tokens.ts`; niente hard-coded colori fuori dai token.
- I18n: `registerQuotesI18n()` aggiunge bundle `it`/`en` nel namespace `leagues.quotes`; helper `lq(key, fallback, params)`.

Loading/abort UX: messaggi di caricamento step-specific (1: match, 4: giocatori, 7: bookmakers) e nessun errore/empty per query disabilitate/interrotte.

## Analytics, logging, privacy

- All’avvio screen: `track(Leagues.Quotes.Opened, buildAnalyticsRefs({ leagueId }))`.
- Log lato UI: `${SCREEN_SCOPE}.<entity>.selected` per match/category/team/player/stat/betType/filter; log di empty/error per le query.
- Supabase e mock: eventi `FETCH_SCOPE.*` + `quotesEvent('Bookmakers.Fetch.*')`. Input invalidi: `Leagues.Quotes.Input.InvalidId`.
- Privacy: `buildAnalyticsRefs` hash-a ID (league/match/team/player) prima di inviare.

## Test & comandi

Script modulare via `scripts/module-runner.js` (ci sono configurazioni dedicate):

- Lint: `npm run module:lint -- leagues-quotes`
- Typecheck: `npm run module:typecheck -- leagues-quotes`
- Test: `npm run module:test -- leagues-quotes`
- All-in-one: `npm run module:verify -- leagues-quotes`

Copertura test presente in `__tests__/` su: Step UI (1/3/4/7 + ui-states), picker/liste (match/team/player/stat/betType/bookmakers), utility (`sortBookmakers`, `positions`), hook (`useQuotesFlow`), integrazione (`QuotesScreen.int`).

## Assunzioni & note

- `leagueId`/`teamId` devono essere numerici (stringa/number coerente): in caso contrario la query fallisce con errore e tracking `Input.InvalidId`.
- Stato “upcoming” per i match è `DA GIOCARE` (`MATCH_STATUS_UPCOMING`).
- Nessun endpoint reale bookmaker: `getMockBookmakers` è placeholder validato.
- Il modulo non gestisce routing: la screen è standalone e si appoggia a un `QueryClientProvider` già configurato a livello app.
- Il filtro ruolo è memorizzato per team; il filtro quote è memorizzato per combinazione scope (match/category/stat/betType/team/player).
