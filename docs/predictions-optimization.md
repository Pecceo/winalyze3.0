# Leagues Predictions v2.1 - Operativita Runtime

## 1) Stato attuale

Pipeline runtime attiva (insights-only, senza odds):

1. generazione card raw (`engine.ts`)
2. calibrazione runtime da `prediction_calibrators` (`calibratorStore.ts`)
3. selezione quality-adaptive (`selector.ts`, nessun minimo forzato)
4. persistenza emissioni su `prediction_emissions`
5. settlement push-aware su `prediction_settlements` (`actual == line -> void`)

Policy market-like attiva su tutti i mercati:

- `minLine` non fissa per mercato: `minLine = max(1.5, floor(expected)-0.5)`
- `targetTolerance` globale: `0.12`
- `targetProb` default: `0.50`
- override `targetProb`:
  - `player_fouls_committed`: `0.55`
  - `player_saves`: `0.55`
  - `match_total_offsides`: `0.45`

Se nessuna linea è entro tolleranza, il mercato viene saltato (`skip`, no fallback legacy).

## 2) Parametri runtime selector (default)

- `minProb`: `0.58`
- `minConfidence`: `60`
- `minScore`: `0.62`
- `deltaFromBest`: `0.08`
- `diversityLambda`: `0.35`
- `maxSafety`: `50` (guard-rail tecnico)
- `softMaxByScope`: attivo via penalita, non blocco rigido

## 3) Runbook manuale calibrazione

### 3.1 Training calibratori

```bash
# dry-run
npm run predictions:train-calibrators -- --from YYYY-MM-DD --to YYYY-MM-DD --min-sample 120 --dry-run

# apply
npm run predictions:train-calibrators -- --from YYYY-MM-DD --to YYYY-MM-DD --min-sample 120
```

### 3.2 Check modello peggiorato

```sql
select count(*) as worse_models
from prediction_calibrators
where brier_after > brier_before;
```

Target operativo: `worse_models = 0` (o molto vicino a zero).

### 3.3 Coverage calibrazione su nuove emissions

```sql
select
  count(*) as emissions,
  count(*) filter (where calibrator_id is not null and prob_cal is not null) as calibrated_rows,
  round(
    100.0 * count(*) filter (where calibrator_id is not null and prob_cal is not null)
    / nullif(count(*), 0),
    2
  ) as calibrated_pct
from prediction_emissions
where created_at >= now() - interval '24 hours';
```

### 3.4 Backtest rapido (diagnostica)

```bash
node scripts/backtest.js --from YYYY-MM-DD --to YYYY-MM-DD
```

Controlli minimi:

- `brier` vs `brier_raw` (atteso: `brier <= brier_raw` sui nuovi batch)
- `hit_rate` solo diagnostico
- `diagnostics.emissions_in_range` coerente col periodo

## 4) Monitoraggio post-deploy

Metriche da controllare 7-14 giorni:

- Brier globale e per `(scope, market_key)`
- push-rate (`outcome = void`) per mercati line-based
- distribuzione picks per fixture (output variabile, non ridondante)
- telemetria market-like:
  - `marketLikeSkippedByTolerance`
  - `marketLikeSelectedLineDistribution`

Se skip-rate dei mercati critici è troppo alto:

1. aumentare solo `targetTolerance` (es. `0.12 -> 0.18`)
2. non abbassare `minLine` nei mercati critici

## 5) Comandi utili

```bash
# typecheck modulo
npm run -s module:typecheck -- leagues-predictions

# test principali del modulo
TMPDIR=/tmp npx jest src/modules/leagues/predictions/__tests__/engine.test.ts --config jest.config.cjs --coverage=false
TMPDIR=/tmp npx jest src/modules/leagues/predictions/services/selector.test.ts --config jest.config.cjs --coverage=false
TMPDIR=/tmp npx jest src/modules/leagues/predictions/services/calibratorStore.test.ts --config jest.config.cjs --coverage=false
TMPDIR=/tmp npx jest src/modules/leagues/predictions/services/queries.settlement.test.ts --config jest.config.cjs --coverage=false
```
