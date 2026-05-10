# BUNDLE-53 Match Performance Coverage

## Findings

- Match e' il dominio piu delicato perche' ha superfici completed e upcoming con dati molto diversi.
- I moduli completed includono events, statistics, formations e ball coordinates.
- I moduli upcoming includono compare, analysis, officials e combined formations.
- Alcune schermate possono essere pesanti per grafici, coordinate, immagini, grouping o query multiple.
- Non esiste ancora una baseline performance automatizzata per match detail.

## Goal

Aggiungere telemetria e flow performance per match completed/upcoming, separando chiaramente le metriche di apertura schermata dalle verifiche funzionali E2E.

## Allowed files

- `src/modules/match/**`
- `app/match/**`
- `.maestro/**` solo per flow performance match
- script performance creati nei bundle precedenti
- `package.json`
- `docs/Performance.md`
- `docs/Android_Performance_Workflow.md`
- `docs/codex/performance-automation-roadmap.md`
- `docs/codex/bundles/bundle-53-match-performance-coverage.md`
- test mirati dei moduli match toccati

## Forbidden files

- riscrittura route match
- cambio contratti dati Supabase
- ottimizzazioni complesse prima della baseline
- modifica leagues/team/player fuori dalla navigazione minima
- Flashlight/Reassure

## Expected outcomes

1. Le schermate match completed principali hanno log performance coerenti.
2. Le schermate match upcoming principali hanno log performance coerenti.
3. I log includono conteggi utili, per esempio events count, statistics rows, formation sections, officials count o coordinate points.
4. Esiste almeno un flow Maestro performance completed e almeno un flow upcoming, se i dati E2E lo consentono.
5. Il report automatico produce riepilogo per il dominio match.
6. `docs/Performance.md` viene aggiornato con baseline, blocchi o prossima azione.

## Non-goals

- correggere bug funzionali match non collegati alla telemetria
- ottimizzare grafici o query prima della misura
- cambiare il contratto E2E P0
- introdurre release-like profiling

## Validation

- test modulo mirati per i file runtime toccati.
- lint mirato sui file match toccati.
- `maestro check-syntax` sui flow nuovi, se disponibile.
- report performance generato per almeno un flow match completed o upcoming.
- `npx prettier --check` sui file docs/YAML/script toccati.

## Completion rule

Questo bundle e' completo solo quando il dominio match ha una prima copertura performance automatizzabile o un blocco dati/ambiente chiaramente documentato.

## Chiusura BUNDLE-53 - 2026-05-09

Il bundle chiude la prima copertura performance automatizzabile del dominio
Match senza introdurre ottimizzazioni:

- aggiunto hook condiviso `useMatchPerfOpen` per emettere
  `perf:open:summary` con `status=success|empty|error|disabled`;
- aggiunta telemetria sui moduli completed: events, statistics, formations e
  ball coordinates;
- aggiunta telemetria sui moduli upcoming: compare, analysis, officials e
  combined formations;
- estesi parser, logcat helper, report e runner Maestro con scope `match`,
  `match-completed`, `match-upcoming` e scope per singola superficie;
- aggiunti script `android:logs:perf:match*` in `package.json`;
- aggiunti i flow `.maestro/performance/match-completed-detail.yml` e
  `.maestro/performance/match-upcoming-detail.yml`;
- aggiornati `docs/Performance.md`, `docs/Android_Performance_Workflow.md` e
  la roadmap performance.

Metriche principali coperte:

- completed events: `eventsCount`, `visibleEventsCount`, conteggi per periodo e
  `sectionsCount`;
- completed statistics: `statisticsRowsCount`;
- completed formations: `lineupsRowsCount`, `statisticsRowsCount`,
  `playersCount`, `substitutionsCount` e formazioni home/away;
- completed coordinates: `coordinatePointsCount`, `shotsCount`, `tableMissing`
  e `teamFilter`;
- upcoming compare/analysis: mode mercato/statistiche, conteggi match e
  conteggi card/outcome/categorie;
- upcoming officials: `officialsCount`, conteggi player, unavailable player e
  `isOfficialLineup`;
- upcoming combined formations: conteggi player/sections e readiness stats.

Validazioni locali eseguite:

- `node --check scripts/android-logcat-perf.cjs`
- `node --check scripts/android-perf-log-parser.cjs`
- `node --check scripts/android-perf-report.cjs`
- `node --check scripts/android-perf-maestro-runner.cjs`
- `node --test scripts/android-perf-log-parser.test.cjs`
- `npx jest --config jest.config.cjs --runInBand src/modules/match/performance/__tests__/useMatchPerfOpen.test.ts`
- `npx eslint` sui file runtime match toccati
- `npm run module:test -- match-completed-events`
- `npm run module:test -- match-completed-statistics`
- `npm run module:test -- match-completed-formations`
- `npm run module:test -- match-completed-ball-coordinates`
- `npm run module:test -- match-upcoming-compare`
- `npm run module:test -- match-upcoming-analysis`
- `npm run module:test -- match-upcoming-officials`
- `npm run module:test -- match-upcoming-combined-formations`
- `npm run android:perf:report -- --help`
- `npm run android:perf:maestro -- --help`
- `npm run android:perf:maestro -- --flow .maestro/performance/match-upcoming-detail.yml --scope match-upcoming --run-type warm --dry-run`
- `npm run android:perf:maestro -- --flow .maestro/performance/match-completed-detail.yml --scope match-completed --run-type warm --dry-run`
- `node scripts/android-perf-report.cjs --input - --scope match --run-type warm`
  con log sintetici completed/upcoming.

Aggiornamento validazione reale - 2026-05-10:

- con emulator `detox_api35`, app `com.tempo.testtempo` e Maestro CLI locale
  via `--maestro-bin`, sono stati generati report reali sotto
  `.tmp/performance/baseline-51-52-53/`;
- `.maestro/performance/match-completed-detail.yml` e' stato eseguito in tre
  warm run: mediane events `411ms`, statistics `500ms`, formations `960ms`,
  coordinates `1253ms` (`status=empty`);
- `.maestro/performance/match-upcoming-detail.yml` e' stato eseguito in
  cold-smoke: compare `297ms`, analysis `1007ms`, officials `1142ms`,
  combined formations `1776ms`;
- i report sono baseline dev/cached-path, non release-like.

Nota ambiente residua:

- `maestro` non e' ancora nel `PATH` locale (`Get-Command maestro` non
  restituisce un binario), ma il runner puo' eseguire la prova reale passando
  il binario esplicito con `--maestro-bin`.

Nota di validazione extra:

- `npm run module:typecheck -- match-completed-events` si ferma su
  dichiarazioni asset PNG gia esistenti in `src/shared/assets/images.ts`,
  fuori dagli `Allowed files` di questo bundle. Il bundle non modifica quel
  contratto condiviso.
