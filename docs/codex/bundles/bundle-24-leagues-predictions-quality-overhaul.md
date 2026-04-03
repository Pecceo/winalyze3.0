# BUNDLE-24 Leagues Predictions Quality Overhaul

## Findings

- user-directed `leagues/predictions` follow-up:
  - il runtime produce troppo spesso solo `over parate` e `over falli commessi`, quindi il catalogo mercati reale e il ranking finale stanno comprimendo eccessivamente la varietà
  - le linee selezionate possono diventare troppo banali per essere pronostici utili, specialmente su mercati come `player_saves`
  - il perimetro prediction usa diverse tabelle Supabase, ma il runtime mobile non distingue ancora bene tra dati core online e pipeline/offline support tables

## Goal

Chiudere il follow-up `leagues/predictions` con un diff stretto ma completo: registry tipizzato dei mercati, scope `match` separato da `referee`, line selection quality-first con shortlist coerenti ai ruoli, e runtime mobile ripulito dagli auto-backfill aggressivi senza eliminare tabelle finché non c'è prova che siano inutili.

## Allowed files

- `src/modules/leagues/predictions/**/*`
- `scripts/train-calibrators.js`
- `scripts/backtest.js`
- `supabase/migrations/**/*`
- `docs/predictions-optimization.md`
- minimal docs updates under `docs/codex/*`

## Forbidden files

- hidden-league / referee / research surfaces già chiuse in `BUNDLE-23`
- auth/account/legal/billing surfaces
- broad UI redesigns outside copy/ordering/labeling del modulo predictions
- destructive database cleanup o drop di tabelle prediction in questo primo pass

## Workstreams

### 1. Market registry e semantica scope

- sostituire i cataloghi hardcoded di `engine.ts` con un registry tipizzato unico
- introdurre `scope: 'match'` per i match totals e lasciare `referee` solo per mercati davvero arbitro-driven
- estendere il catalogo con team/player/referee markets già supportati dai dati presenti nel repo
- mantenere `markets` come reference layer di naming/coerenza, non come unica fonte logica del runtime

### 2. Quality-first line selection e ranking

- rimuovere il conflitto tra linee scelte vicino al 50% e selector finale con minimi più alti
- definire target band e floor per-market espliciti, inclusi floor anti-trivialità
- introdurre shortlist player market-aware in base al ruolo
- limitare l'output finale a 3-5 pick diversificate per fixture

### 3. Prediction DB runtime boundary

- confermare `prediction_calibrators`, `prediction_emissions`, `prediction_settlements` come runtime-core
- classificare le altre tabelle prediction come offline/non-core runtime mobile
- rimuovere dal hook gli auto-trigger di backfill globale/per-league on mount
- lasciare il bulk backfill nel perimetro script/ops esistente

## Expected outcomes

1. I pronostici finali mostrano varietà reale di mercati, non solo `player_saves` / `player_fouls_committed`.
2. Le linee proposte evitano default triviali sui mercati critici.
3. I match totals sono persistiti/allenati come `scope='match'`, non più come falso `referee`.
4. I veri mercati `referee` derivano solo da dati arbitro (`fouls`, `yellow_cards`, `red_cards`).
5. Il runtime mobile non avvia più backfill massivi appena si apre la schermata.
6. `docs/codex/plan.md` e `docs/codex/status.md` riflettono `BUNDLE-24` come active write bundle.

## Validation

- `npm run -s module:typecheck -- leagues-predictions`
- `npx jest --coverage=false --runInBand --runTestsByPath src/modules/leagues/predictions/__tests__/engine.test.ts src/modules/leagues/predictions/__tests__/selector.test.ts src/modules/leagues/predictions/__tests__/queries.fixture-flow.test.ts src/modules/leagues/predictions/__tests__/queries.backfill.test.ts src/modules/leagues/predictions/__tests__/useLeaguePredictions.test.tsx src/modules/leagues/predictions/__tests__/calibratorStore.test.ts`
- aggiornare `docs/predictions-optimization.md`
- aggiornare `docs/codex/plan.md`
- aggiornare `docs/codex/status.md`

## Completion rule

Questo bundle è completo solo quando il modulo predictions usa il nuovo catalogo/semantica `team | player | referee | match`, il selector finale produce un set quality-first e realmente diversificato da 3-5 pick, gli auto-backfill on mount sono rimossi, la migration di scope storico è presente, e le validazioni bundle passano oppure ogni failure pre-esistente non correlata è documentata in `status.md`.
