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

## Avanzamento BUNDLE-54 - 2026-05-10

Decisione operativa:

- usare Flashlight solo come pilot manuale release-like, non come gate CI;
- misurare prima uno o due flow stabili, partendo da Duels warm e poi Today
  cold/warm o un flow leagues pesante;
- mantenere i log app-specific `perf:*:summary` come metrica principale di
  readiness e usare Flashlight per CPU, memoria, FPS e jank;
- salvare artifact locali solo sotto `.tmp/performance/flashlight/**`.

Tooling aggiunto:

- `scripts/android-perf-flashlight-runner.cjs`;
- `scripts/android-perf-flashlight-runner.test.cjs`;
- script npm `android:perf:flashlight`.

Il runner costruisce un comando `flashlight test` con il flow Maestro come
`testCommand` indiretto. Ogni iterazione invoca il runner Maestro performance
gia' esistente, quindi se i marker `perf:*:summary` non sono leggibili il run
fallisce invece di produrre una baseline ambigua.

Comando pilot warm consigliato, con setup autenticato fuori dalla finestra
misurata:

```powershell
npm run android:perf:flashlight -- --setup-flow .maestro/performance/setup-authenticated-home.yml --flow .maestro/performance/homepage-duels.yml --scope duels --module homepage.duels --run-type warm --duration-ms 15000 --iteration-count 3 --out-dir .tmp/performance/flashlight/duels-warm-auth
```

Comando pilot cold con login fuori dalla finestra misurata:

```powershell
npm run android:perf:flashlight -- --setup-flow .maestro/performance/setup-authenticated-home.yml --flow .maestro/performance/homepage-today.yml --scope today --module homepage.today --run-type cold --duration-ms 15000 --iteration-count 3 --out-dir .tmp/performance/flashlight/today-cold
```

Esito pilot locale dopo installazione CLI:

- `flashlight --help`, `maestro --help` e `npm run android:doctor` rispondono;
- lo smoke del setup autenticato arriva a `screen.home.leagues`;
- il pilot Duels con `--setup-flow` guida correttamente il flow Maestro fino a
  `duelsTeams.scroll`;
- Flashlight genera un JSON degradato in
  `.tmp/performance/flashlight/duels-warm-auth/homepage-duels-warm-20260510T100946Z-flashlight-results.json`;
- il runner genera i report app-specific per iterazione, ma ognuno contiene
  `Parsed records: 0` perche' in modalita release-like i marker
  `perf:*:summary` passano da `logger.info`, che non scrive su console quando
  `isProd` e' vero.

Blocco locale corrente:

- il toolchain Flashlight + Maestro funziona;
- la build/variante release-like installata non espone i marker app-specific
  necessari a validare la readiness;
- il pilot resta bloccato finche' non esiste una variante release-like
  osservabile per i soli marker performance, oppure una decisione esplicita su
  un canale log alternativo non sensibile.

Raccomandazione:

- rimandare l'estensione Flashlight finche' un pilot locale release-like produce
  sia JSON Flashlight sia report app-specific con almeno un record parseabile;
- non ottimizzare runtime sulla base del solo primo report Flashlight;
- tenere Flashlight come profiling manuale finche' non ci sono almeno due run
  locali coerenti sullo stesso flow.

Validazioni locali eseguite:

```powershell
node --check scripts\android-perf-flashlight-runner.cjs
node --test scripts\android-perf-flashlight-runner.test.cjs
npm run android:perf:flashlight -- --help
npm run android:perf:flashlight -- --flow .maestro/performance/homepage-duels.yml --scope duels --module homepage.duels --run-type warm --duration-ms 10000 --iteration-count 2 --out-dir .tmp/performance/flashlight/dry-run-duels --dry-run
npm run android:perf:flashlight -- --flow .maestro/performance/homepage-duels.yml --scope duels --module homepage.duels --run-type warm --duration-ms 10000 --iteration-count 1 --out-dir .tmp/performance/flashlight/local-block-duels-2
flashlight --help
maestro --help
npm run android:doctor
maestro --no-ansi check-syntax .maestro/performance/homepage-duels.yml
maestro --no-ansi check-syntax .maestro/performance/setup-authenticated-home.yml
node scripts/android-perf-flashlight-runner.cjs --run-maestro-setup --setup-flow .maestro/performance/setup-authenticated-home.yml --maestro-bin maestro
npm run android:perf:flashlight -- --setup-flow .maestro/performance/setup-authenticated-home.yml --flow .maestro/performance/homepage-duels.yml --scope duels --module homepage.duels --run-type warm --duration-ms 15000 --iteration-count 3 --out-dir .tmp/performance/flashlight/duels-warm-auth
```
