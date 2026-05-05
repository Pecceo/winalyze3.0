# BUNDLE-51 Leagues Performance Coverage

## Findings

- La tabella performance elenca molti moduli leagues ancora senza baseline.
- Leagues e' un dominio ampio con tab, dati sportivi variabili, liste e schermate pesanti.
- I flow E2E P0 gia' attraversano league, matchday, standings, statistics, performance, referee, predictions e quotes.
- La performance deve restare separata dal successo funzionale E2E: un flow che passa non significa che il modulo sia veloce.

## Goal

Aggiungere copertura performance automatizzabile per i moduli leagues release-facing, usando telemetria leggera e flow Maestro dedicati.

## Allowed files

- `src/modules/leagues/**`
- `app/league/**`
- `.maestro/**` solo per flow performance leagues
- script performance creati nei bundle precedenti
- `package.json`
- `docs/Performance.md`
- `docs/Android_Performance_Workflow.md`
- `docs/codex/performance-automation-roadmap.md`
- `docs/codex/bundles/bundle-51-leagues-performance-coverage.md`
- test mirati dei moduli leagues toccati

## Forbidden files

- ottimizzazioni profonde di query o UI non necessarie alla telemetria
- riscrittura navigazione leagues
- cambio dataset E2E o seed Supabase
- nuove feature leagues
- modifiche match/team/player fuori dal minimo necessario alla navigazione
- Flashlight/Reassure

## Expected outcomes

1. I moduli leagues principali emettono log `perf:open:summary` o metrica equivalente quando la schermata e' pronta.
2. I log includono conteggi utili, per esempio righe, fixture, team, player, quote o prediction cards quando applicabile.
3. Esistono flow Maestro performance per attraversare i moduli leagues scelti.
4. Il report automatico calcola cold/warm per almeno un sottoinsieme rappresentativo.
5. `docs/Performance.md` viene aggiornato con stato e istruzioni sintetiche.

## Non-goals

- completare ottimizzazioni leagues
- garantire baseline finale release-like
- coprire match detail in questo bundle
- rendere obbligatori E2E per ogni tab

## Validation

- test modulo mirati per i file runtime toccati.
- lint mirato sui file leagues toccati.
- `maestro check-syntax` sui flow nuovi, se disponibile.
- report performance generato per almeno un flow leagues.
- `npx prettier --check` sui file docs/YAML/script toccati.

## Completion rule

Questo bundle e' completo solo quando il dominio leagues ha una prima copertura performance automatizzabile, con almeno un report reale o un blocco ambientale documentato.
