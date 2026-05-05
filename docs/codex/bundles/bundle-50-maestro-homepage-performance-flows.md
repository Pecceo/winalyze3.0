# BUNDLE-50 Maestro Homepage Performance Flows

## Findings

- I moduli homepage sono il terreno migliore per validare l'automazione completa.
- Home, Today e Duels hanno gia' baseline Android emulator.
- Duels, Price e Account hanno telemetria `perf:open` pronta.
- Maestro e' gia' presente nel repo per i flow E2E P0, ma non esiste ancora una suite performance dedicata.
- Gli E2E P0 non vanno trasformati in benchmark: servono flow performance separati, piu piccoli e ripetibili.

## Goal

Creare flow Maestro performance per i moduli homepage gia' tracciati e collegarli alla fondazione di raccolta/report creata da `BUNDLE-49`.

## Allowed files

- `.maestro/**` solo per flow performance dedicati
- `scripts/android-logcat-perf.cjs`
- script performance creati da `BUNDLE-49`
- `package.json`
- `package-lock.json` solo se strettamente necessario
- `docs/Performance.md`
- `docs/Android_Performance_Workflow.md`
- `docs/codex/performance-automation-roadmap.md`
- `.maestro/README.md`
- `docs/codex/bundles/bundle-50-maestro-homepage-performance-flows.md`
- `app/homepage/**` solo per selettori/testID minimi
- `src/modules/homepage/**` solo per selettori/testID minimi o fix di test strettamente necessari ai selettori

## Forbidden files

- ottimizzazioni performance runtime
- nuove feature homepage
- cambio contratti auth o dati E2E
- modifica dei flow E2E P0 se non serve documentare la separazione
- Flashlight o release-like build
- segreti o credenziali nel repo

## Expected outcomes

1. Esistono flow Maestro performance per Home, Today, Duels, Price e Account.
2. I flow sono separati dai P0 E2E release gate.
3. I flow usano selettori stabili quando disponibili.
4. La procedura supporta almeno una raccolta `cold` e una `warm` per uno scope homepage.
5. Il runner/report di `BUNDLE-49` puo' consumare i log generati dai flow.
6. La documentazione spiega quali precondizioni servono, per esempio app installata, login gia' completato o credenziali runner-only.

## Non-goals

- coprire moduli leagues/team/player/match
- sostituire gli E2E P0 esistenti
- misurare CPU, RAM o FPS
- ottimizzare Today o altri moduli

## Validation

- `maestro check-syntax` sui flow nuovi, se Maestro CLI e' disponibile.
- almeno un run locale Android su un modulo homepage, preferibilmente Duels o Price.
- report generato tramite tooling di `BUNDLE-49`.
- lint/test mirati se vengono aggiunti selettori in codice runtime.
- `npx prettier --check` sui file docs/YAML/script toccati.

## Completion rule

Questo bundle e' completo solo quando almeno un flow homepage viene guidato da Maestro e produce un report performance con il tooling del bundle precedente, e tutti i flow homepage creati sono sintatticamente validi.
