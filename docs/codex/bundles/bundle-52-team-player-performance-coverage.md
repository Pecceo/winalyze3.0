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
