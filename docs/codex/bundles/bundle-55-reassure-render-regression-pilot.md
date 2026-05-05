# BUNDLE-55 Reassure Render Regression Pilot

## Findings

- Reassure misura regressioni di rendering React Native a livello componente.
- Non sostituisce Maestro, log Android o Flashlight.
- Ha senso solo dopo avere identificato componenti caldi o fragili, per esempio liste/card pesanti.
- Introdurlo app-wide troppo presto aumenterebbe manutenzione senza migliorare subito la baseline moduli.

## Goal

Valutare Reassure su pochi componenti ad alto rischio, solo se i bundle precedenti individuano render costosi o regressioni frequenti.

## Allowed files

- componenti/test dei moduli scelti dal pilot
- eventuale configurazione Reassure minima
- `package.json`
- `package-lock.json` se viene aggiunta una dipendenza
- `docs/Performance.md`
- `docs/codex/performance-automation-roadmap.md`
- `docs/codex/bundles/bundle-55-reassure-render-regression-pilot.md`
- documentazione testing se serve spiegare il nuovo gate

## Forbidden files

- copertura Reassure su tutti i moduli
- sostituzione dei test modulo esistenti
- modifiche runtime non necessarie al test
- Flashlight/Maestro/release-like
- threshold rigide non validate

## Expected outcomes

1. Decisione documentata: Reassure serve davvero o va rimandato.
2. Se introdotto, esiste un pilot piccolo su uno o due componenti caldi.
3. Il comando locale e' documentato.
4. I risultati sono interpretati come regressione render, non come performance completa dell'app.
5. Nessun gate CI obbligatorio viene aggiunto senza stabilita' locale.

## Non-goals

- misurare cold start
- misurare FPS, CPU o memoria
- coprire flow utente end-to-end
- ottimizzare componenti senza baseline

## Validation

- install/config minima verificata se viene aggiunta Reassure.
- test Reassure pilot eseguito localmente o blocco documentato.
- test modulo/lint mirati per file runtime toccati.
- `npx prettier --check` sui file docs/config/test toccati.

## Completion rule

Questo bundle e' completo solo quando esiste una decisione motivata su Reassure e, se adottato, un pilot piccolo e sostenibile.
