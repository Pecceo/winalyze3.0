# Leagues Predictions v2.4 - Historical Quality-First Runtime

## Stato corrente (2026-08-29)

Questo documento conserva il contratto del runtime mobile `leagues/predictions` implementato e validato nell'aprile 2026. Non descrive una superficie applicativa corrente: la route `app/league/[id]/(tabs)/predictions.tsx` e il modulo `src/modules/leagues/predictions/**` sono stati rimossi il 16 luglio 2026 durante il consolidamento del codebase.

Le superfici prediction ancora attive sono distinte dal runtime storico descritto sotto:

- `src/modules/homepage/winai/**` consuma i read model WinAI correnti;
- `scripts/train-calibrators.js` resta un entrypoint ops esplicito;
- schema, migrazioni e test Supabase mantengono la pipeline prediction lato database.

Nel source applicativo corrente non risultano caller dei legacy RPC `get_prediction_fixture_team_packs` e `get_prediction_fixture_player_packs`. La loro presenza nello schema o nei tipi generati non prova un uso runtime. Tutti i path, hook, test e comandi nelle sezioni seguenti sono quindi evidenza storica e non devono essere usati come istruzioni di validazione corrente. Non si assume parita uno-a-uno tra il vecchio modulo Leagues Predictions e WinAI.

## 1) Obiettivo runtime

Il runtime `leagues/predictions` e stato riallineato a una logica quality-first:

1. catalogo mercati centralizzato in un registry tipizzato
2. scope separati tra `team`, `player`, `referee`, `match`
3. line selection non triviale e coerente con il tipo di mercato
4. shortlist finale diversificata da `3-5` pick per fixture
5. nessun auto-backfill massivo al mount del hook mobile

Il modulo continua a lavorare senza odds come motore di insights/predictions, ma ora evita sia i mercati compressi sempre sugli stessi output sia le linee troppo facili.

## 2) Registry come source of truth runtime

La semantica dei mercati vive in:

- `src/modules/leagues/predictions/services/marketRegistry.ts`

Ogni market definition espone:

- `scope`
- `key`
- `label`
- `model`
- `statKey`
- `lines`
- `directionPolicy`
- `targetProb`
- `targetTolerance`
- `minLine`
- `minSampleMatches`
- `minExpectedMinutes` per i player market
- `playerAffinities` per i player market
- `marketDeveloperName` opzionale come reference layer verso `markets.developer_name`

La tabella `markets` resta una fonte di coerenza naming e mapping, non il posto in cui codificare la logica runtime di linee, soglie, ruoli o distribuzioni.

## 3) Scope semantics

### `team`

Mercati squadra alimentati da dati team-side:

- `team_shots`
- `team_shots_on_target`
- `team_corners`
- `team_fouls`
- `team_offsides`
- `team_cards_yellow`
- `team_cards_red`
- `team_possession_pct`
- `team_xg`

### `player`

Mercati player con affinita per ruolo e floor espliciti:

- `player_shots`
- `player_shots_on_target`
- `player_tackles`
- `player_fouls_committed`
- `player_passes`
- `player_yellow_card`
- `player_saves`
- `player_key_passes`
- `player_interceptions`
- `player_fouls_drawn`
- `player_successful_dribbles`
- `player_duels_won`
- `player_aerials_won`
- `player_offsides`
- `player_xg`
- `player_xa`

### `referee`

`referee` e riservato solo a mercati veramente arbitro-driven:

- `ref_match_fouls`
- `ref_match_yellow_cards`
- `ref_match_red_cards`

Questi mercati usano `referee_statistics` e `referee_team_statistics`. Non devono piu rappresentare i vecchi match totals aggregati dalle squadre.

### `match`

I totali partita vivono ora in uno scope dedicato:

- `match_total_shots`
- `match_total_shots_on_target`
- `match_total_corners`
- `match_total_fouls`
- `match_total_offsides`
- `match_total_cards`
- `match_total_tackles`

I record storici `match_total_*` sono stati riclassificati da `scope='referee'` a `scope='match'` tramite:

- `supabase/migrations/20260403_0004_predictions_match_scope.sql`

Nota operativa: la migration e gia stata applicata live il `2026-04-03`.

## 4) Line selection e shortlist

### 4.1 Policy per-market

La selezione linea non usa piu solo il vecchio schema:

- `minLine = max(1.5, floor(expected)-0.5)`
- target unico vicino al `50%`

Ora ogni mercato definisce nel registry:

- floor minimo esplicito
- `targetProb`
- `targetTolerance`
- `directionPolicy`

Questo evita linee banali come `player_saves 0.5` e permette mercati piu credibili anche quando l'atteso e alto.

### 4.1 Bis Copy delle motivazioni

Le motivazioni mostrate nelle card non usano piu un elenco di metriche grezze.

Ogni pick espone ora una frase standard narrativa che:

- sintetizza base stagionale e trend recente
- richiama la stima del modello
- spiega in linguaggio naturale perche la linea proposta e coerente

### 4.2 Affinita ruolo-aware

La shortlist player filtra i mercati in base al ruolo:

- `gk`: soprattutto `player_saves`
- `def` e `mid`: `player_tackles`, `player_interceptions`, `player_passes`, `player_fouls_committed`
- `mid` e `att`: `player_key_passes`, `player_fouls_drawn`, `player_successful_dribbles`, `player_xa`
- `att`: `player_shots`, `player_shots_on_target`, `player_offsides`, `player_xg`
- `def`, `mid`, `att`: `player_duels_won` dove semanticamente sensato

### 4.3 Selector finale

Il selector finale e stato riallineato a una shortlist quality-first:

- `minProb: 0.57`
- `minConfidence: 58`
- `minScore: 0.58`
- `deltaFromBest: 0.16`
- `diversityLambda: 0.22`
- `maxSafety: 5`
- `softMaxByScope: { team: 2, player: 2, referee: 1, match: 2 }`

Obiettivo prodotto:

- `3-5` pick finali per fixture
- varieta reale di famiglie e scope
- no dump di decine di card quasi duplicate

## 5) Runtime vs offline prediction tables

### Runtime-core

Queste tabelle restano parte del runtime mobile:

- `prediction_calibrators`
- `prediction_emissions`
- `prediction_settlements`

### Offline / non-core runtime mobile

Queste tabelle restano supportate ma sono classificate come pipeline/offline:

- `odds_snapshots`
- `prediction_calibration_buckets`
- `dispersion_factors`
- `model_params`
- `processed_fixtures`
- `prediction_ai`

In questo pass non viene droppata nessuna tabella prediction. La linea guida e classificare e documentare prima di eliminare.

### 5.1 Read model SQL per fixture team packs

Dal refactor SQL successivo ai bundle initiali, il runtime fixture-level usa anche:

- `public.get_prediction_fixture_team_packs(fixture_id)`

Questa RPC restituisce in un solo read model:

- contesto fixture minimo
- `home_team_pack` e `away_team_pack` con medie `prior` e `recent` gia side-aware
- summary referee e fattori `home/away` per foul/card markets

Confine intenzionale del bundle:

- team packs e referee summary passano da SQL
- player candidates e player packs sono fuori scope per questa RPC dedicata
- nessun backfill o cambio di semantics dei mercati viene introdotto da questa RPC

### 5.2 Read model SQL per fixture player candidate packs

Il runtime fixture-level usa inoltre:

- `public.get_prediction_fixture_player_packs(fixture_id, recent_limit, prior_limit)`

Questa RPC restituisce in un solo read model:

- candidati player per team con source `lineup|fallback`
- metadata minima player compatibile con l'engine runtime
- metriche `prior` e `recent` gia aggregate per i player packs

Confine intenzionale del bundle:

- lineups/fallback candidates e player recent/prior passano da SQL
- team packs, referee summary, scoring, selector, copy e card mapping restano separati
- nessun backfill o cambio di semantics dei mercati viene introdotto da questa RPC

## 6) Hook e backfill

`src/modules/leagues/predictions/hooks/useLeaguePredictions.ts` non avvia piu:

- `backfillCompletedPredictionsGlobal()` on mount
- `backfillCompletedLeaguePredictions()` on mount

Il hook deve limitarsi a rounds/fixtures/refetch UI.

Il bulk backfill resta nel perimetro ops/script:

- `scripts/train-calibrators.js`
- `scripts/backtest.js`
- funzioni esplicite di backfill chiamate solo quando richiesto dal flusso operativo

## 7) Validazione storica del bundle

I comandi seguenti registrano la validazione eseguita per `BUNDLE-24`; i path del modulo non esistono piu e i comandi non sono una validation corrente:

```bash
npm run -s module:typecheck -- leagues-predictions
npx jest --coverage=false --runInBand src/modules/leagues/predictions/__tests__/engine.test.ts src/modules/leagues/predictions/__tests__/engine.internals.test.ts src/modules/leagues/predictions/__tests__/marketRegistry.test.ts src/modules/leagues/predictions/__tests__/selector.test.ts src/modules/leagues/predictions/__tests__/queries.fixture-flow.test.ts src/modules/leagues/predictions/__tests__/queries.backfill.test.ts src/modules/leagues/predictions/__tests__/queries.helpers.test.ts src/modules/leagues/predictions/__tests__/queries.internals.test.ts src/modules/leagues/predictions/__tests__/useLeaguePredictions.test.tsx src/modules/leagues/predictions/__tests__/calibratorStore.test.ts
```

## 8) Follow-up operativo storico

Questo follow-up apparteneva al runtime successivamente rimosso e non e piu un'azione corrente. Dopo il restore locale del bundle, il controllo allora consigliato era uno smoke test su fixture reali per verificare:

- distribuzione reale dei mercati nelle `3-5` pick finali
- assenza di linee triviali su mercati critici
- labeling corretto `match` vs `referee`
- qualita percepita del ranking finale su partite reali
