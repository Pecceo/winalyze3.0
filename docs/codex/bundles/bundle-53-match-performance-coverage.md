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
