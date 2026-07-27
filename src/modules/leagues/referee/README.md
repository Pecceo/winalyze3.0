# Leagues · Referee (Arbitri) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/leagues/referee`
**Scopo:** mostrare la tab **Arbitri** di una lega come **ranking premium** con due lenti — **Disciplina** (falli/gialli/rossi a partita) e **Risultati** (% vittoria casa/pareggio/trasferta) — dove ogni arbitro è confrontato con la **media di lega** (barra + marker baseline + scarto % vs media) e, in disciplina, con lo **split casa/trasferta**.

Cosa offre, in breve:

- Una screen pronta: `RefereeScreen` (unico export pubblico del modulo).
- Un hook `useReferees(leagueId, view, seasonId)` che gestisce fetch (TanStack Query), medie di lega e **ordinamento guidato dalla metrica attiva**.
- Servizi `getRefereesByLeague` / `getRefereeResultsByLeague` via RPC Supabase, validazione **Zod**, adapter raw→domain, timeout e abort.
- UI a **card di ranking**: `ViewModeToggle` (pill), `MetricChips`, `LeagueAverageBand`, `RefereeRanking`; stati loading/error/empty via `QueryState` + shared states.
- i18n locale (namespace `leagues.referee`) in 6 lingue.

**Angolo scommesse:** il confronto vs media evidenzia gli arbitri "caldi" su una metrica — chi fischia/ammonisce più della media (over cartellini) e chi tende a pareggi o vittorie in trasferta oltre la baseline di lega.

---

## 2) Panoramica

### Dati e valore

- **Disciplina** (`referees_by_league`): per ogni arbitro medie a partita di falli/gialli/rossi + **split casa/trasferta** (`avg_*_home`/`avg_*_away`, aggiunti alla RPC con migrazione additiva; somma casa+trasferta ≈ totale). La media di lega è calcolata pesata sulle partite (`calculateLeagueAverages`).
- **Risultati** (`referee_results_by_league`): per ogni arbitro % vittoria casa/pareggio/trasferta + la **baseline di lega** (media campionato), usata come riferimento del confronto.

### Interazione

- **Pill vista**: Disciplina / Risultati (default Disciplina).
- **Chip metrica**: Disciplina → Falli (default) / Gialli / Rossi; Risultati → Casa / Pareggio (default) / Trasferta. Il chip **ordina** il ranking in modo decrescente; un tap sul chip attivo **inverte** la direzione (freccia sul chip).
- **Minimo partite**: slider da 1 al massimo realmente arbitrato nella stagione; il filtro è
  inclusivo (`matchesCount >= minimo`) e si adatta se il massimo cambia.
- **Banda media di lega** per la metrica attiva.
- **Card arbitro**: rank, nome, partite, valore; barra con **marker della media** e riempimento colorato (sopra media = warning, sotto = success); **chip scarto % vs media**; in disciplina la riga **Casa/Trasf** dello split.

Feature gate: se `isLeaguesOfficialsEnabled()` è false lo screen mostra il testo "disabled".

### Entry point (API pubblica)

`./index.ts` esporta solo `RefereeScreen`.

```tsx
import { RefereeScreen } from '@/modules/leagues/referee';

export function LeagueTabReferee({ leagueId }: { leagueId: string }) {
  return <RefereeScreen leagueId={leagueId} />;
}
```

---

## 3) Architettura interna

### `screens/RefereeScreen.tsx`

Orchestratore: feature gate, registrazione i18n, stato `viewMode`, guardia anti-flicker sulla metrica attiva (se non appartiene alla vista usa il default), stati `QueryState` e composizione `ViewModeToggle` + `MetricChips` + `LeagueAverageBand` + `RefereeRanking`. Tracking `Leagues.Referee.Opened` + `Leagues.Referee.Perf.Open`.

### `components/`

- `ViewModeToggle.tsx` — pill Disciplina/Risultati.
- `MetricChips.tsx` — chip metrica della vista; il chip attivo ordina e mostra la direzione (freccia).
- `MinimumMatchesFilter.tsx` — slider con massimo derivato dai dati e clamp al cambio stagione.
- `LeagueAverageBand.tsx` — banda con la media di lega per la metrica attiva.
- `RefereeRanking.tsx` — `FlatList` di card: valore, barra vs baseline media, chip scarto % vs media, split casa/trasferta (disciplina). testID `referee-ranking`, righe `referee-row-${id}`.
- `LoadingState.tsx` — skeleton.

Stati empty/error da `AppEmptyState`/`AppErrorState` (shared) tramite `QueryState`, con copy "no stats" quando i referee esistono ma senza partite.

### `hooks/useReferees.ts`

Incapsula due `useQuery` (arbitri sempre; risultati solo in vista Risultati). Espone `sortedReferees`, `averages`, `resultsByReferee`, `resultsAverages`, `activeMetric`, `sortDirection`, `selectMetric`, stati e `refetch`.

- Stato locale: `activeMetric` (default per vista via `DEFAULT_METRIC_BY_VIEW`), `sortDirection` (`desc`).
- `selectMetric`: stessa metrica → inverte direzione; metrica diversa → imposta + `desc`.
- Cambio vista → reset alla metrica di default della vista.
- Cache: `staleTime` 10 min, `gcTime` 60 min, no refetch on focus, refetch on reconnect.

### `services/`

- `queryKeys.ts` — `refereeKeys.byLeague` / `refereeKeys.resultsByLeague`.
- `schemas.ts` — `RawRefereeSchema` (join `referee_statistics` object|array|null, con split casa/trasferta) + `RefereeSchema` dominio (include gli split) + schemi risultati RPC.
- `adapters.ts` — `adaptReferees` (pick stats, split, filtro `matchesCount > 0`) e `adaptRefereeResults` (percentuali + medie di lega).
- `queries.ts` — RPC `referees_by_league` / `referee_results_by_league` con `AbortController` + timeout 8s (timeout distinto da abort), validazione Zod, tracking success/error/abort/timeout/schema-drift.

### `utils/`

- `refereeMetrics.ts` — modello metriche (disciplina/risultati): `getValue`, `getLeagueAvg`, `getSplit`, `format`, più `computeDeltaPct` e `deltaTone` per lo scarto vs media. `getRefereeMetrics(view)` e `getRefereeMetric(key)`.
- `averages.ts` — `calculateLeagueAverages` (medie pesate sulle partite).
- `sorting.ts` — `sortRefereesByMetric` (ordina per la metrica attiva, tie-break sul nome).

### `types/index.ts`

`Referee` (con gli split casa/trasferta), `LeagueAverages`, `RefereeResults`, `RefereeViewMode`, `SortDirection`.

### `i18n/`

`register.ts` (namespace `leagues.referee`, helper `rf`) + bundle 6 lingue. Chiavi principali: `view.*`, `metrics.*` (fouls/yellow/red/home/draw/away), `averages.leaguePrefix`, `vsAvg.*` (equal/suffix), `ranking.*` (matches/splitHome/splitAway), `error.*`.

---

## 4) Flusso dati

```
UI (RefereeScreen: viewMode + activeMetric)
→ Hook (useReferees)
→ TanStack Query (arbitri + risultati)
→ Service (getRefereesByLeague / getRefereeResultsByLeague, RPC)
→ Validazione Zod → Adapter (Referee[] con split, resultsByReferee)
→ utils/refereeMetrics (valore + media + split + scarto) e sortRefereesByMetric
→ UI (ViewModeToggle + MetricChips + LeagueAverageBand + RefereeRanking)
```

### Migrazione DB

- `referees_by_league` è stata estesa in modo **additivo** per includere nel jsonb `avg_fouls_home/away`, `avg_yellow_cards_home/away`, `avg_red_cards_home/away` (medie pesate su `matches_count`). La firma della funzione (colonne `TABLE`) non cambia → nessun impatto sui tipi generati.

---

## 5) Convenzioni & analytics

- Colori solo da `useAppTheme`; stili via `useMemo` (tipizzati) o `StyleSheet.create` con token del tema.
- Eventi: `Leagues.Referee.Opened`, `Leagues.Referee.Perf.Open`, `Leagues.Referee.Fetch.*` (Success/Error/Abort/Timeout), `Leagues.Referee.SchemaDrift`, e gli equivalenti `Results.*`.

### Comandi

- `npm run module:lint -- leagues-referee`
- `npm run module:typecheck -- leagues-referee`
- `npm run module:test -- leagues-referee`
- `npm run module:verify -- leagues-referee`

---

## 6) Appendice — file map

| File                                 | Ruolo                                                      |
| ------------------------------------ | ---------------------------------------------------------- |
| `./index.ts`                         | API pubblica (barrel: `RefereeScreen`)                     |
| `./screens/RefereeScreen.tsx`        | Screen: gate, stati, pill+chip+banda+ranking               |
| `./hooks/useReferees.ts`             | Fetch + medie + ordinamento per metrica                    |
| `./services/queryKeys.ts`            | Factory query keys                                         |
| `./services/schemas.ts`              | Schemi Zod raw (con split) + domain + risultati            |
| `./services/adapters.ts`             | Adapter raw → domain                                       |
| `./services/queries.ts`              | RPC Supabase + timeout/abort + tracking                    |
| `./components/ViewModeToggle.tsx`    | Pill Disciplina/Risultati                                  |
| `./components/MetricChips.tsx`       | Chip metrica (ordina + direzione)                          |
| `./components/LeagueAverageBand.tsx` | Banda media di lega                                        |
| `./components/RefereeRanking.tsx`    | Ranking a card (barra vs media + scarto + split)           |
| `./components/LoadingState.tsx`      | Stato loading                                              |
| `./utils/refereeMetrics.ts`          | Modello metriche + scarto vs media                         |
| `./utils/averages.ts`                | Medie pesate di lega                                       |
| `./utils/sorting.ts`                 | Ordinamento per metrica                                    |
| `./types/index.ts`                   | Tipi dominio (Referee con split, ecc.)                     |
| `./i18n/*`                           | Bundle i18n (6 lingue) + helper `rf`                       |
| `./__tests__/*`                      | Suite test (queries/adapters/hook/screen/components/utils) |

### Note tecniche

- Le medie sono pesate su `matchesCount`: evita che arbitri con poche partite distorcano la baseline.
- Lo split casa/trasferta somma ≈ media totale a partita (è la ripartizione del totale tra squadre di casa e ospiti nelle gare dell'arbitro).
- `getRefereesByLeague` applica `abortSignal` alle richieste Supabase solo se il builder lo espone (feature-detection); altrimenti l'abort resta best-effort (timeout + check dopo await).
