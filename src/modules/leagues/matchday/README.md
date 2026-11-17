# Leagues · Matchday (Giornata) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/leagues/matchday`  
**Scopo:** mostrare le partite di una **giornata (round)** per una lega: toolbar con frecce ‹ › +
griglia giornate (bottom-sheet), lista sempre espansa raggruppata per giorno e card premium con
punteggio evidenziato (vincitrice accent).

Cosa offre, in breve:

- Screen pronta: `MatchdayScreen` (export pubblico del modulo).
- Componenti: `MatchdayMatches` (lista + card),
  `RoundGridSheet` (griglia giornate con stato giocata/corrente/futura; lista verticale per le coppe).
- Hook TanStack Query:
  - `useLeagueMatchdayReadModel(leagueId, round?)` → read model composito (rounds+default+fixtures)
  - `useRounds` / `useDefaultRound` / `useFixtures` (building block storici)
- Servizi Supabase (`fixtures`) con validazione **Zod** e adapter “safe”.
- Stato UI di caricamento riusabile: `LoadingState` (skeleton). Gli stati empty/error vengono gestiti tramite i componenti condivisi `AppEmptyState` / `AppErrorState` nel wrapper `QueryState`.

**Quando usarlo**

- Quando vuoi mostrare le partite di una giornata per una lega.
- Quando il backend è Supabase con tabella `fixtures` (con `round`, `date`, `status` e join alle squadre).
- Quando vuoi una UX più fluida grazie al prefetch di prev/next round.

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- UI selezione round: frecce prev/next + griglia giornate in bottom-sheet (sottotitolo con
  range date confermate del turno).
- Caricamento round disponibili, round di default e fixtures per round.
- Raggruppamento UI delle partite per giorno (sempre espanso, header data leggeri).
- Nessuna quota o dato bookmaker nell'intero modulo APP-09.
- Stati `POST`/`POSTPONED` visibili come “Rinviata”; la data memorizzata non è mostrata come confermata.
- Shell Recuperi collegata nel codice locale al read model dello stesso turno: `POST`/`POSTPONED`
  restano segnali diretti; fixture terminali temporalmente anomale, con identità canonica esatta,
  possono essere mostrate come «Recupero di giornata». La provenienza resta parziale e la UI avvisa
  che il calendario può essere incompleto. Identità mancanti o discordanti bloccano l'inferenza
  temporale; eventi mostrati sono rimossi dalla lista ordinaria e deduplicati.
- D-05 approvata dal responsabile: un recupero temporale concluso di un altro round resta nella sua
  giornata d'origine e compare anche nel pannello Recuperi del round selezionato quando entrambi
  hanno almeno una partita nella stessa data di calendario locale. Il recupero non entra nella
  lista ordinaria né nel conteggio del round consultato; la card conserva data reale e round d'origine.
- Per applicare D-05, il modulo trova i candidati nell'indice stagionale leggero e richiede i dettagli
  soltanto per gli ID corrispondenti. Prima della visualizzazione ricontrolla stagione/fase/round,
  status concluso e data; casi mancanti o incoerenti restano non verificabili e non vengono mostrati.
  Il pannello resta aperto di default quando contiene eventi.
- Il read model e la UI locali sono verificati con dati sintetici; l'integrazione PostgreSQL reale
  resta aperta perché la migrazione V2 non è applicata e il progetto Supabase non mostra ancora le
  colonne canoniche richieste. Nessuna verifica locale viene presentata come prova del backend reale.
- Il rilevatore di turni interi fuori sequenza (S3) resta separato nel prototipo
  `./prototypes/recoveryClassifier.ts` e non è attivato: richiede una sequenza canonica affidabile.
  Le soglie numeriche temporali restano sperimentali e non sono calibrate sui calendari reali.
- Prefetch automatico delle fixtures prev/next round.
- Gestione stati loading/error/empty via `QueryState` + componenti condivisi.
- Feature flag gate (`isLeaguesMatchdayEnabled`).

Non include:

- Mutazioni/scrittura su fixture (solo read).

### Entry point (API pubblica)

Export disponibili dal barrel `./index.ts`:

- `MatchdayScreen` (`./screens/MatchdayScreen.tsx`)
- `MatchdayMatches` (`./components/MatchdayMatches.tsx`)
- `LoadingState` (`./components/LoadingState.tsx`)
- Tutti gli export di `./hooks/useMatchdayMatches` (`useRounds`, `useDefaultRound`, `useFixtures`, `useMatchdayMatches`)

Esempio import:

```ts
import { MatchdayScreen } from '@/src/modules/leagues/matchday';
```

Per i soli tipi: `import type { Fixture, Round } from './types/schemas';` (non esposti dal barrel).

---

## 3) Come si usa

### Navigazione / Screen

La screen principale è `MatchdayScreen`.

Props richieste:

- `leagueId: string`

Esempio coerente con la signature:

```tsx
import { MatchdayScreen } from '@/src/modules/leagues/matchday';

export function LeagueMatchdayRoute({ leagueId }: { leagueId: string }) {
  return <MatchdayScreen leagueId={leagueId} />;
}
```

Riferimento: `./screens/MatchdayScreen.tsx`

### Esempio d’uso dei componenti principali

Se vuoi usare solo la lista partite (senza dropdown round) puoi usare `MatchdayMatches` direttamente:

```tsx
import { MatchdayMatches } from '@/src/modules/leagues/matchday';

export function SomeList({ fixtures }) {
  return (
    <MatchdayMatches
      matches={fixtures}
      onNavigate={(matchId) => {
        // navigazione custom opzionale
      }}
    />
  );
}
```

Nota: se `onNavigate` non è passato, `MatchdayMatches` usa `expo-router` (`router.push(`/match/${id}`)`).

### Requisiti: parametri, props, dipendenze di query

- `leagueId` deve essere truthy: i hook abilitano le query solo se `Boolean(leagueId)`.
- Per `useFixtures` serve anche un `round`: `enabled` diventa `Boolean(leagueId && round)`.
- Il Supabase client deve essere inizializzato (via `getSupabaseClient()`), altrimenti le query lanciano errore.
- Feature flag: se `isLeaguesMatchdayEnabled()` restituisce falsy, la screen mostra un `AppEmptyState` con testo `md('disabled', ...)` e non effettua query.

Riferimenti:

- `./hooks/useMatchdayMatches.ts`
- `./services/queries.ts`
- `./screens/MatchdayScreen.tsx`

---

## 4) Architettura interna

### `screens/`

- `./screens/MatchdayScreen.tsx`
  - Stato locale: `selectedRound`, `showDropdown`, `roundSearch`.
  - Hook dati: `useRounds`, `useDefaultRound`, `useFixtures` (con `roundsHint` per prefetch).
  - Scelta round iniziale: preferisce `defaultRound`; fallback primo round disponibile quando il default non è caricato o è null.
  - UI: toolbar prev/next round, dropdown con ricerca e sticky del round selezionato, lista partite con pull-to-refresh.
  - Accessibilità: label/hint per i pulsanti, state `disabled` su prev/next, dropdown con ruolo `menu` e option `selected`, header giorno con `accessibilityState.expanded`, testID per e2e/RTL.
  - Stati UI: `QueryState` avvolge `LoadingState`, `AppErrorState` (debug message in dev), `AppEmptyState` (messaggio contestuale col round selezionato).
  - Feature flag: gate iniziale con `isLeaguesMatchdayEnabled()`.
  - Tracking: `Leagues.Matchday.Opened`, `Leagues.Matchday.Navigate.Match`.
  - Quality-of-life: prefisso "Giornata" per round numerici; `RefreshControl` caricato via `require` per evitare problemi di typing.

### `components/`

- `./components/MatchdayMatches.tsx`
  - Raggruppa le partite per giorno usando `formatMatchdayHeader(date)`.
  - Header di ogni giorno è collassabile/espandibile.
  - Card partita: mostra squadre/score o orario kickoff; se `onNavigate` manca, usa `expo-router`.

- `./components/LoadingState.tsx`
  - Skeleton list con messaggio i18n di default (`md('loading', ...)`).

### `hooks/`

- `./hooks/useMatchdayMatches.ts`
  - `useRounds(leagueId, opt)`
    - caching 24h; logging `logger.info/error`.
  - `useDefaultRound(leagueId, opt)`
    - caching 20 min; calcolo round default via `getNextFixtureRoundForLeague` con filtro status finali centralizzato e gestione status ignoti/data mancante.
  - `useFixtures(leagueId, round, opt)`
    - caching 7 min; prefetch automatico prev/next round quando `fixturesQ.isSuccess` e `roundsHint` è disponibile, con debounce e skip se la cache è ancora fresh; cleanup cancella i prefetch pendenti.
  - `useMatchdayMatches(leagueId, round?, opt)`
    - compone rounds/default/fixtures; espone `refetch()` coordinato.

### `services/`

- `./services/queryKeys.ts`
  - `matchdayQueryKeys.rounds(leagueId)`
  - `matchdayQueryKeys.fixtures(leagueId, round)`
  - `matchdayQueryKeys.defaultRound(leagueId)`

- `./services/schemas.ts`
  - Schemi Zod: `RoundSchema` (string non vuota); `FixtureSchema` con join opzionali per team/referee.
  - Tipi TS: `Fixture`, `Round` (riesposti in `./types/schemas.ts`).

- `./services/adapters.ts`
  - Round: `normalizeRoundValue` (parse + log warn); `normalizeRounds` (dedup + sort per numero estratto).
  - Fixture “safe”: `toFixture` (parse Zod → `null` se invalida); `mapFixturesSafe` (filtra righe invalide senza rompere la lista) con contatore valid/invalid e reason sintetico loggato.

- `./services/queries.ts`
  - Supabase read-only:
    - `getRoundsByLeague`: legge `fixtures.round`, normalizza, traccia success/error/timeout.
    - `getFixturesByLeagueAndRound`: select con join `teams` (home/away) e `referee`, order per `date` asc, valida via `mapFixturesSafe`.
    - `getNextFixtureRoundForLeague`: round di default → prima partita non finale (status != FT/AET/PEN) con helper `isFinalStatus` centralizzato; fallback prossima partita futura rispetto a `nowISO`; log/analytics Missed/UnknownStatus per osservabilità.
  - Tracking: `Leagues.Matchday.Fetch.Success|Empty|Error|Timeout`, `Leagues.Matchday.DefaultRound.Resolved|Missed|Error`.

### `types/`

- `./types/schemas.ts` riesporta `Fixture` e `Round` dai services per uso esterno.

### `utils/`

- `./utils/format.ts`
  - `formatMatchdayHeader(dateISO, locale = 'it-IT')`
  - `formatKickoffTime(dateISO, locale = 'it-IT')`
  - Cache bounded (~500) per ridurre ricalcoli.

### `constants/`

- `./constants/layout.ts` contiene costanti UI (dropdown width/height/top).

### `i18n/`

- `./i18n/{it,en}.json` dizionari del modulo.
- `./i18n/register.ts` registrazione lazy (namespace `leagues.matchday`, helper `md`).

### `__tests__/`

- `./__tests__/adapters.test.ts` — normalizeRounds/toFixture/mapFixturesSafe.
- `./__tests__/LoadingState.test.tsx` — skeleton + messaggio default.
- `./__tests__/MatchdayMatches.test.tsx` — UI smoke (espansione gruppi giorno, render team).
- `./__tests__/useMatchdayMatches.test.ts` — smoke hooks `useRounds` e `useFixtures`.
- `./__tests__/useMatchdayMatches.prefetch.test.ts` — prefetch prev/next round.
- `./__tests__/useMatchdayMatches.errors.test.ts` — error handling dei hook.

---

## 5) Flusso dati (data flow)

Diagramma testuale:

```
UI (MatchdayScreen)
→ Hook (useRounds / useDefaultRound / useFixtures)
→ Service (getRoundsByLeague / getNextFixtureRoundForLeague / getFixturesByLeagueAndRound)
→ Supabase (fixtures + join teams/referees)
→ Validazione (FixtureSchema / RoundSchema)
→ Adapter (normalizeRounds / mapFixturesSafe)
→ ritorno al Hook
→ UI (MatchdayMatches / QueryState con LoadingState / AppErrorState / AppEmptyState)
```

### Caching e invalidation (TanStack Query)

- `useRounds`: staleTime/gcTime 24h, `refetchOnReconnect: true`, `refetchOnWindowFocus: false`.
- `useDefaultRound`: staleTime/gcTime 20 min, `refetchOnReconnect: true`, `refetchOnWindowFocus: false`, `refetchInterval: 15 min` per mantenere il round corrente aggiornato.
- `useFixtures`: staleTime/gcTime 7 min, `refetchOnReconnect: true`, `refetchOnWindowFocus: false`, `refetchInterval: 5 min` per mantenere le partite fresche durante la sessione. È possibile disattivare/overridare l’intervallo passando `refetchIntervalMs` nell’opzione del hook (utile in test).

In questo modulo non c’è invalidation esplicita; si usa `refetch()` (pull-to-refresh e retry error) e refetch periodico sugli hook sopra.

### Prefetch

- `useFixtures` (in `./hooks/useMatchdayMatches.ts`) prefetch-a automaticamente:
  - fixtures del round precedente
  - fixtures del round successivo

Condizione: serve `roundsHint` (lista rounds nota) e `fixturesQ.isSuccess`; è presente un debounce leggero e il prefetch viene saltato se la cache non è stantia, con cancel in cleanup.

### Gestione error/loading/empty

- Feature disabilitata: `AppEmptyState` con stringhe i18n del modulo (`md('disabled', ...)`).
- Loading fixtures: `LoadingState` (skeleton).
- Error fixtures: `AppErrorState` con retry coordinato (`onRefresh`).
- Empty fixtures: `AppEmptyState` con messaggio che include il round selezionato.

---

## 6) Convenzioni & pattern del modulo

### Naming

- Query keys centralizzate: `matchdayQueryKeys.*` in `./services/queryKeys.ts`.
- Service layer in `./services/queries.ts`.
- Validazione Zod in `./services/schemas.ts`.
- Adapters “safe” in `./services/adapters.ts` (non rompe l’intera lista se una riga è invalida).

### Error handling / logger / analytics

- Logger: `logger.info/warn/error` nei servizi/hook.
- Analytics: `track(...)` nei services e nello screen.

Osservabilità:

- Fixtures: conteggio valid/invalid e reason sintetico nei log (DEV: warn visibili nei test); errori query tracciati.
- Default round: log/analytics `Resolved|Missed|Error` e gestione status sconosciuti.

Eventi visibili dal codice:

- `Leagues.Matchday.Opened`
- `Leagues.Matchday.Navigate.Match`
- `Leagues.Matchday.Fetch.Success|Empty|Error|Timeout`
- `Leagues.Matchday.DefaultRound.Resolved|Missed|Error`

### i18n

- Dizionari del modulo in `./i18n/{it,en,de,es,fr,pt}.json` (namespace `leagues.matchday`).
- Registrazione lazy tramite `./i18n/register.ts` e helper `md(...)`.

### Tokens/design system

- UI allineata al tema centralizzato (`useAppTheme`).
- Costanti UI esplicite (dropdown) in `./constants/layout.ts` per evitare “magic numbers”.

---

## 7) Testing

### Come eseguire i test

In generale:

- `npm test`
- oppure eventuali comandi scoped (vedi `package.json`).

### Mappa test → feature

- `./__tests__/adapters.test.ts`
  - normalizeRounds: filtra/ordina/uniq
  - toFixture: null su input invalido
  - mapFixturesSafe: filtra fixture invalide

- `./__tests__/useMatchdayMatches.test.ts`
  - useRounds: ritorna data
  - useFixtures: ritorna lista (anche vuota)

- `./__tests__/useMatchdayMatches.errors.test.ts`
  - i hook espongono error quando il service fallisce

- `./__tests__/useMatchdayMatches.prefetch.test.ts`
  - prefetch prev/next basato su roundsHint

- `./__tests__/MatchdayMatches.test.tsx`
  - UI: espansione header giorno, render team

- `./__tests__/LoadingState.test.tsx`
  - default message e spinner

### Suggerimenti per nuovi test utili

- `getNextFixtureRoundForLeague`: casi con fixture non finali, fallback su prossima futura, round mancante/invalid.
- Screen-level: selezione round prev/next, ricerca dropdown e selezione.

---

## 8) Appendice

### File map (tabella: file → ruolo)

| File                               | Ruolo                                                         |
| ---------------------------------- | ------------------------------------------------------------- |
| `./index.ts`                       | Export pubblici: screen, componenti, hook                     |
| `./screens/MatchdayScreen.tsx`     | Screen principale: selezione round + lista fixtures + refresh |
| `./hooks/useMatchdayMatches.ts`    | Hook TanStack Query (rounds/default/fixtures) + prefetch      |
| `./services/queryKeys.ts`          | Factory query keys                                            |
| `./services/queries.ts`            | Query Supabase + tracking + error/timeout                     |
| `./services/schemas.ts`            | Schemi Zod e tipi `Fixture`/`Round`                           |
| `./services/adapters.ts`           | Normalizzazione (rounds) e parsing safe fixtures              |
| `./types/schemas.ts`               | Re-export tipi per consumo esterno                            |
| `./components/MatchdayMatches.tsx` | Lista partite raggruppate per giorno, con navigazione         |
| `./components/LoadingState.tsx`    | Skeleton/stato loading                                        |
| `./constants/layout.ts`            | Costanti UI (dropdown)                                        |
| `./utils/format.ts`                | Formatter data/orario con cache                               |
| `./i18n/register.ts`               | Registrazione namespace i18n + helper `md`                    |
| `./i18n/{it,en,de,es,fr,pt}.json`  | Dizionari i18n del modulo                                     |
| `./__tests__/*`                    | Test hook/component/adapters                                  |

### Assunzioni

- Esiste in Supabase la tabella `fixtures` con:
  - `league_id`, `round`, `date`, `status`, `score_home`, `score_away`
  - campi/relazioni coerenti con la select in `./services/queries.ts`.
- L’app monta un `QueryClientProvider` (TanStack Query) a livello root.
- `expo-router` è disponibile quando `MatchdayMatches` viene usato senza `onNavigate`.

### Informazioni mancanti

Nessun file del modulo risulta mancante rispetto alla struttura allegata.

Per documentare “come si naviga” in modo assoluto (route esatta), servirebbe vedere la route che monta `MatchdayScreen` e l’eventuale struttura `app/` di expo-router.

### Note tecniche

- `MatchdayScreen` usa un `RefreshControl` caricato via `require('react-native')` per evitare problemi di typing: scelta pratica ma da ricordare se si refactorizza.
- La stringa round può essere numerica o testuale: lo screen applica un helper per mostrare `Giornata <n>` quando è solo numero.
- `mapFixturesSafe` scarta righe invalide senza fallire l’intera lista (buono per resilienza, ma occhio: alcuni bug di mapping potrebbero “silenziosamente” ridurre i risultati).
