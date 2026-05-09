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

## Chiusura BUNDLE-51 - 2026-05-09

- Copertura `perf:open:summary` aggiunta per Matchday, Standings, Teams, Statistics, Performance, Referee, Quotes e Predictions.
- Parser/report/logcat estesi con scope `leagues` e scope dedicati per i sotto-moduli principali.
- Flow Maestro performance aggiunti per `leagues-matchday` e `leagues-value-surfaces`, separati dai P0 release gate.
- Report parser verificato con log leagues da stdin; Maestro CLI 2.5.1 e' stata resa disponibile localmente e i flow passano `maestro check-syntax`.
- Report Maestro Android reali generati per `leagues.matchday` su emulator `detox_api35` con Expo Go appId override, Metro dev attivo e dataset locale `country=1578`, `league=444`:
  - cold smoke: `.tmp/performance/leagues-matchday-cold.md`, `openMs=969`, `status=success`;
  - warm smoke: `.tmp/performance/leagues-matchday-warm.md`, `openMs=6104`, `status=success`.
- Il package nativo `com.tempo.testtempo` resta non utilizzabile come target locale in questo ambiente perche' apre una view nativa vuota/splash; il runner supporta quindi `--app-id host.exp.exponent`, `--open-url exp://<metro-host>:8081`, `--skip-app-relaunch` e `--pre-flow-wait-ms` per ottenere report dev ripetibili via Expo Go. La baseline package-level/release-like resta fuori scope e va affrontata nel bundle dedicato.
- Comandi di riferimento usati per chiudere il bundle:

```powershell
maestro check-syntax .maestro/performance/leagues-matchday.yml
maestro check-syntax .maestro/performance/leagues-value-surfaces.yml
$env:E2E_LEAGUE_COUNTRY_ID = '1578'
$env:E2E_LEAGUE_ID = '444'
npm run android:perf:maestro -- --flow .maestro/performance/leagues-matchday.yml --scope leagues-matchday --module leagues.matchday --run-type cold --app-id host.exp.exponent --open-url exp://<metro-host>:8081 --skip-app-relaunch --pre-flow-wait-ms 25000 --out .tmp/performance/leagues-matchday-cold.md
npm run android:perf:maestro -- --flow .maestro/performance/leagues-matchday.yml --scope leagues-matchday --module leagues.matchday --run-type warm --app-id host.exp.exponent --skip-app-relaunch --out .tmp/performance/leagues-matchday-warm.md
```
