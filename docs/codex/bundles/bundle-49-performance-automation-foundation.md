# BUNDLE-49 Performance Automation Foundation

## Findings

- La raccolta manuale dei log performance funziona, ma non scala a tutti i moduli.
- `scripts/android-logcat-perf.cjs` filtra i log utili, ma non calcola automaticamente media, mediana e range.
- Cold/warm run oggi dipendono da disciplina manuale e possono essere annotati in modo incoerente.
- I log sintetici `perf:*:summary` e `search:summary` sono gia' abbastanza strutturati per essere parsati.
- Prima di aggiungere nuovi flow Maestro o Flashlight serve una base di report affidabile.

## Goal

Creare la fondazione automatizzata per raccogliere, parsare e riassumere i log performance Android gia' emessi dall'app, senza modificare il comportamento runtime del prodotto.

## Allowed files

- `scripts/android-logcat-perf.cjs`
- nuovi script performance sotto `scripts/**`
- eventuali test parser sotto `scripts/**` o struttura test gia' supportata dal repo
- `package.json`
- `package-lock.json` solo se strettamente necessario
- `docs/Performance.md`
- `docs/Android_Performance_Workflow.md`
- `docs/codex/performance-automation-roadmap.md`
- `docs/codex/performance-bundle-thread-prompt.md`
- `docs/codex/bundles/bundle-49-performance-automation-foundation.md`

## Forbidden files

- runtime app sotto `app/**` o `src/**`
- flow Maestro sotto `.maestro/**`
- configurazione EAS/release
- integrazione Flashlight
- integrazione Reassure
- credenziali, segreti o artifact locali committati

## Expected outcomes

1. Esiste un parser riusabile per righe log tipo `perf:open:summary`, `perf:tti:summary` e `search:summary`.
2. Esiste un comando documentato per trasformare log raccolti o stream logcat in record strutturati.
3. Il report calcola almeno valori grezzi, media, mediana, range, numero run e stato.
4. Il report distingue o accetta esplicitamente `cold` e `warm`.
5. Gli output temporanei finiscono in un percorso non tracciato, per esempio `.tmp/performance/`.
6. La documentazione spiega come usare il comando senza leggere i log a mano.
7. Nessun comportamento prodotto cambia in questo bundle.

## Non-goals

- automatizzare tap e navigazione con Maestro
- coprire tutti i moduli
- introdurre Flashlight o release-like build
- aggiungere nuove metriche runtime
- ottimizzare moduli lenti

## Validation

- `node --check` sugli script nuovi o modificati.
- test mirati del parser, se viene introdotto un parser separato.
- comando `--help` o dry-run del nuovo runner/parser.
- `npx prettier --check` sui file docs/script toccati.
- se un device Android e' disponibile, una raccolta locale su uno scope gia' tracciato, per esempio `duels`, con output report generato.

## Completion rule

Questo bundle e' completo solo quando un modulo gia' strumentato puo' produrre un riepilogo performance leggibile senza calcoli manuali.
