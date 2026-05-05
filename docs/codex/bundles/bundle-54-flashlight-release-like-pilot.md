# BUNDLE-54 Flashlight Release-like Pilot

## Findings

- Le metriche app-specific dicono quando una schermata e' pronta, ma non misurano CPU, RAM, FPS o jank.
- Flashlight puo' integrare Maestro e produrre report piu ricchi per app React Native.
- Usare Flashlight troppo presto rischia di aggiungere complessita' prima di avere flow stabili.
- La misura release-like richiede attenzione: logger, build installabile, ambiente e device/emulator devono essere coerenti.

## Goal

Eseguire un pilot controllato Flashlight + Maestro su pochi flussi importanti, preferibilmente dopo che i bundle 49-53 hanno reso stabile la raccolta app-specific.

## Allowed files

- script performance dedicati a Flashlight sotto `scripts/**`
- `.maestro/**` solo per riuso o piccoli flow pilot performance
- `package.json`
- `package-lock.json` solo se strettamente necessario
- `eas.json` solo se serve documentare o usare un profilo gia' coerente
- `.eas/workflows/**` solo se il bundle decide esplicitamente un workflow manuale
- `docs/Performance.md`
- `docs/Android_Performance_Workflow.md`
- `docs/codex/performance-automation-roadmap.md`
- `docs/codex/bundles/bundle-54-flashlight-release-like-pilot.md`

## Forbidden files

- estendere Flashlight a tutti i moduli
- ottimizzare runtime durante il pilot
- cambiare Auth/Supabase/data contract
- introdurre segreti
- rendere Flashlight un gate obbligatorio CI senza prova locale stabile

## Expected outcomes

1. Decisione documentata su come lanciare Flashlight localmente con un flow Maestro.
2. Pilot su uno o due flussi, per esempio Duels e Today o un flow leagues pesante.
3. Report Flashlight generato localmente o blocco ambientale documentato.
4. Verifica che i marker performance app-specific siano ancora leggibili nella modalita scelta.
5. Raccomandazione chiara: estendere, rimandare o tenere Flashlight solo come profiling manuale.

## Non-goals

- copertura completa di tutti i moduli
- tuning performance basato su un solo report
- sostituire la raccolta app-specific
- rendere EAS remoto obbligatorio

## Validation

- comando Flashlight documentato e, se possibile, eseguito localmente.
- `maestro check-syntax` sui flow usati, se disponibili.
- verifica presenza report o spiegazione del blocco.
- `npx prettier --check` sui file docs/script/YAML toccati.
- se vengono toccate configurazioni build, eseguire il comando di validazione piu piccolo e sicuro disponibile.

## Completion rule

Questo bundle e' completo solo quando sappiamo, con prova locale o blocco esplicito, se Flashlight e' utile e sostenibile per WinAlyze in modalita release-like.
