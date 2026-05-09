# BUNDLE-52 Team Player Performance Coverage

## Findings

- Team e Player sono domini collegati: spesso il percorso utente passa da team roster a player detail.
- I moduli team/player hanno liste, immagini, statistiche e tab che possono incidere sul render iniziale.
- I flow E2E P0 gia' coprono team overview, statistics, formations, roster e player synopsis/statistics/form.
- Non esiste ancora una baseline performance automatizzata per questi moduli.

## Goal

Aggiungere telemetria e flow performance per Team e Player, mantenendo il lavoro in un bundle unico perche' i percorsi utente sono strettamente collegati.

## Allowed files

- `src/modules/team/**`
- `src/modules/player/**`
- `app/team/**`
- `app/player/**`
- `.maestro/**` solo per flow performance team/player
- script performance creati nei bundle precedenti
- `package.json`
- `docs/Performance.md`
- `docs/Android_Performance_Workflow.md`
- `docs/codex/performance-automation-roadmap.md`
- `docs/codex/bundles/bundle-52-team-player-performance-coverage.md`
- test mirati dei moduli team/player toccati

## Forbidden files

- ottimizzazioni non misurate
- modifica logica sportiva o ranking
- cambio dataset E2E o credenziali
- modifiche leagues/match fuori dalla navigazione minima
- Flashlight/Reassure

## Expected outcomes

1. Team overview, matches, statistics, roster e formations hanno metriche apertura o prontezza coerenti.
2. Player synopsis, statistics e form hanno metriche apertura o prontezza coerenti.
3. I log includono conteggi utili, per esempio roster rows, statistics rows, matches count o form rows.
4. Esiste almeno un flow Maestro performance che attraversa Team -> Player.
5. Il report automatico puo' produrre riepilogo per i moduli team/player coperti.
6. `docs/Performance.md` viene aggiornato con stato e prossima azione.

## Non-goals

- riscrivere UI team/player
- ottimizzare immagini o liste prima della baseline
- aggiungere nuovi E2E P0
- coprire match detail

## Validation

- test modulo mirati per i file runtime toccati.
- lint mirato sui file team/player toccati.
- `maestro check-syntax` sui flow nuovi, se disponibile.
- report performance generato per almeno un flow team/player.
- `npx prettier --check` sui file docs/YAML/script toccati.

## Completion rule

Questo bundle e' completo solo quando Team e Player hanno una prima copertura performance automatizzabile e documentata, senza introdurre ottimizzazioni premature.

## Chiusura BUNDLE-52 - 2026-05-09

- Copertura `perf:open:summary` aggiunta per Team Overview, Team Matches, Team Statistics, Team Roster, Team Formations, Player Synopsis, Player Statistics e Player Form.
- I log includono conteggi utili per report automatici: `matchesCount`, `statisticsRowsCount`, `rosterRowsCount`, `playersCount`, `overviewRowsCount`, `ratingsCount`, `superpowersCount` e `formRowsCount`, oltre a status `success`, `empty`, `error` o `disabled` quando applicabile.
- Parser/report/logcat estesi con scope `team`, `player`, `team-player` e scope dedicati per i sotto-moduli principali.
- Flow Maestro performance aggiunto: `.maestro/performance/team-player-details.yml`, separato dai P0 release gate e basato sugli stessi selector/variabili E2E del percorso Team -> Player.
- Report automatico verificato con log sintetico tramite `node ./scripts/android-perf-report.cjs --input - --scope team-player --run-type warm --out .tmp/performance/team-player-synthetic.md`.
- Maestro CLI non e' disponibile sul PATH in questa sessione, quindi `maestro check-syntax .maestro/performance/team-player-details.yml` e il run Android reale restano bloccati dall'ambiente locale, non dal repo.
- Typecheck modulare mirato passato per `team-overview`, `team-statistics`, `team-roster`, `team-formations`, `player-synopsis`, `player-statistics` e `player-form`; `team-matches` resta bloccato da dichiarazioni asset mancanti in `src/shared/assets/images.ts`, fuori dagli allowed files del bundle.

Comandi di riferimento usati per chiudere il bundle:

```powershell
node --check scripts\android-logcat-perf.cjs
node --check scripts\android-perf-log-parser.cjs
node --check scripts\android-perf-report.cjs
node --check scripts\android-perf-maestro-runner.cjs
node --test scripts\android-perf-log-parser.test.cjs
node --test scripts\android-perf-maestro-runner.test.cjs
npx jest --config jest.config.cjs --runInBand src/modules/team/performance/__tests__/useTeamPerfOpen.test.ts src/modules/player/performance/__tests__/usePlayerPerfOpen.test.ts
npx jest --config jest.config.cjs --runInBand src/modules/team/overview/tests/screens/TeamOverviewTabScreen.test.tsx src/modules/team/matches/tests/screens/TeamMatchesTabScreen.test.tsx src/modules/team/statistics/__tests__/TeamStatisticsTabScreen.test.tsx src/modules/team/roster/tests/RosterTabScreen.test.tsx src/modules/team/formations/__tests__/IdealFormationsTabScreen.test.tsx src/modules/player/synopsis/__tests__/PlayerSynopsisTabScreen.test.tsx src/modules/player/statistics/__tests__/PlayerStatisticsTabScreen.test.tsx src/modules/player/form/__tests__/screens.PlayerFormTabScreen.test.tsx
npx eslint src/modules/team/performance/useTeamPerfOpen.ts src/modules/team/performance/__tests__/useTeamPerfOpen.test.ts src/modules/player/performance/usePlayerPerfOpen.ts src/modules/player/performance/__tests__/usePlayerPerfOpen.test.ts src/modules/team/overview/screens/TeamOverviewTabScreen.tsx src/modules/team/matches/screens/TeamMatchesTabScreen.tsx src/modules/team/statistics/screens/TeamStatisticsTabScreen.tsx src/modules/team/roster/screens/RosterTabScreen.tsx src/modules/team/formations/screens/IdealFormationsTabScreen.tsx src/modules/player/synopsis/screens/PlayerSynopsisTabScreen.tsx src/modules/player/statistics/screens/PlayerStatisticsTabScreen.tsx src/modules/player/form/screens/PlayerFormTabScreen.tsx
npm run android:perf:report -- --help
npm run android:perf:maestro -- --help
npm run android:perf:maestro -- --flow .maestro/performance/team-player-details.yml --scope team-player --run-type warm --dry-run
```
