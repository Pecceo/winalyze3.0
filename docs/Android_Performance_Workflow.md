## Scopo

Questo file spiega in modo semplice come usare Android emulator per misurare le performance dell'app e chiarisce la differenza tra:

- misure manuali ordinate
- percorso Android "release-like"
- E2E / Maestro
- automazione performance dedicata

## Strategia consigliata

### Cosa fare adesso

Per questo progetto, il percorso migliore oggi e:

1. consolidare la base di automazione performance
2. usare Android emulator come ambiente iniziale
3. usare i test modulo Jest come rete di sicurezza funzionale
4. usare Maestro per guidare i flussi solo dopo avere un parser/report stabile
5. rimandare Flashlight e release-like ai flussi piu importanti

La roadmap operativa vive in `docs/codex/performance-automation-roadmap.md`.

### Perche non usare subito gli E2E release gate come benchmark

Sulla carta sembra efficiente, ma nella pratica mescola due problemi diversi:

- **performance**: capire se qualcosa e lento, pesante o scattoso
- **E2E release gate**: verificare che un flusso utente funzioni dall'inizio alla fine

Usare gli E2E release gate come benchmark avrebbe questi svantaggi:

- rallenta molto la passata iniziale
- rischia di farci perdere tempo sul tooling invece che sulle misure
- non migliora davvero la qualita delle metriche performance
- crea una quantita enorme di manutenzione se lo facciamo per tutti i moduli subito

### Decisione consigliata

- **Si** ad automatizzare la raccolta performance su tutti i moduli
- **Si** a Maestro come pilota automatico dei flow performance
- **No** a trasformare gli E2E P0 release gate in benchmark performance
- **Si, piu avanti** a Flashlight/release-like sui flussi piu importanti

## Come pensare agli E2E in questo repo

Nel repo gli E2E P0 esistono gia' con Maestro e restano orientati alla release.
La strada consigliata per la performance non e:

- un test E2E per ogni modulo

La strada migliore e:

- flow Maestro performance dedicati
- report app-specific basati sui log `perf:*:summary`
- pochi E2E release gate ad alto valore, separati dai benchmark

Esempi di gruppi sensati:

- homepage navigation
- apertura lega
- apertura team / player
- apertura match
- account / auth
- eventuali flussi premium o sensibili

Quindi ha piu senso avere flow performance guidati da Maestro e `6-10` smoke E2E release gate ben scelti, invece di `30` E2E separati solo per seguire la struttura dei moduli.

## Cosa significa "misure manuali ordinate"

Vuol dire:

- usi Android emulator
- apri la schermata
- osservi e annoti i tempi e la fluidita
- ripeti i test in modo coerente
- fai almeno `3` run cold e `3` warm quando serve

Esempio:

1. pulisci i dati dell'app
2. apri il modulo
3. annota quanto ci mette a diventare utilizzabile
4. scorri
5. prova le azioni principali
6. scrivi note brevi ma chiare

Questo approccio e il migliore per partire, perche:

- e semplice
- e ripetibile
- non dipende da tooling complicato
- ti fa trovare subito i problemi grossi

## Cosa significa "release-like Android"

Vuol dire misurare l'app in una condizione piu vicina possibile a quella reale di uso o rilascio, e non solo in dev.

In pratica:

- meno rumore da strumenti di sviluppo
- comportamento piu vicino a una build reale
- numeri piu credibili per il confronto finale

### Importante

Non serve partire subito da qui.

Il percorso consigliato e:

1. prima passata con misure manuali ordinate su emulator
2. troviamo i moduli problematici
3. solo dopo facciamo una seconda verifica "release-like" sui casi davvero importanti

### Tradotto in modo semplice

Se oggi sei all'inizio del lavoro:

- **manuale ordinato** = giusto adesso
- **release-like** = utile dopo, non come primo passo

## Script disponibili nel repo

### Controllo ambiente Android

```bash
npm run android:doctor
```

Ti mostra:

- Java
- SDK Android
- `adb`
- `emulator`
- AVD disponibili
- AVD che verra usato di default
- package name dell'app

### Lista emulatori disponibili

```bash
npm run android:avd:list
```

### Avvio emulator

```bash
npm run android:emulator:start
```

### Attesa boot completo del device

```bash
npm run android:device:wait
```

### Pulizia dati app

Utile prima di un test cold:

```bash
npm run android:app:clear
```

Se il comando risponde solo:

```text
Success
```

va bene: e la risposta normale di Android quando `pm clear` riesce.

Nota importante: `clear` serve a rendere il run piu freddo possibile, ma non dobbiamo usarlo come prova assoluta che ogni sessione/auth token sia sparito in ogni situazione.
In questo progetto l'auth usa storage sicuro e alcune cache sono persistenti; quindi il login puo comparire in una run e non comparire in un'altra.

Per misurare performance dei moduli, il login non va incluso nel tempo del modulo:

- se appare il login, completalo e poi misura il modulo
- se non appare il login, misura direttamente il modulo
- se vogliamo misurare login/session restore, lo faremo come test separato del modulo Account/Auth

### Log performance filtrati

Per leggere solo i log utili senza rumore:

```bash
npm run android:logs:perf
npm run android:logs:perf:home
npm run android:logs:perf:today
npm run android:logs:perf:duels
npm run android:logs:perf:price
npm run android:logs:perf:account
npm run android:logs:perf:leagues
npm run android:logs:perf:leagues:matchday
npm run android:logs:perf:leagues:standings
npm run android:logs:perf:leagues:teams
npm run android:logs:perf:leagues:statistics
npm run android:logs:perf:leagues:performance
npm run android:logs:perf:leagues:referee
npm run android:logs:perf:leagues:quotes
npm run android:logs:perf:leagues:predictions
npm run android:logs:perf:team-player
npm run android:logs:perf:team
npm run android:logs:perf:team:overview
npm run android:logs:perf:team:matches
npm run android:logs:perf:team:statistics
npm run android:logs:perf:team:roster
npm run android:logs:perf:team:formations
npm run android:logs:perf:player
npm run android:logs:perf:player:synopsis
npm run android:logs:perf:player:statistics
npm run android:logs:perf:player:form
npm run android:logs:perf:match
npm run android:logs:perf:match:completed
npm run android:logs:perf:match:completed:events
npm run android:logs:perf:match:completed:statistics
npm run android:logs:perf:match:completed:formations
npm run android:logs:perf:match:completed:coordinates
npm run android:logs:perf:match:upcoming
npm run android:logs:perf:match:upcoming:compare
npm run android:logs:perf:match:upcoming:analysis
npm run android:logs:perf:match:upcoming:officials
npm run android:logs:perf:match:upcoming:combined-formations
```

Se vuoi partire da log puliti:

```bash
node ./scripts/android-logcat-perf.cjs all --clear
node ./scripts/android-logcat-perf.cjs leagues --clear
node ./scripts/android-logcat-perf.cjs team-player --clear
node ./scripts/android-logcat-perf.cjs match --clear
```

Puoi anche usare uno scope specifico:

```bash
node ./scripts/android-logcat-perf.cjs duels --clear
node ./scripts/android-logcat-perf.cjs price --clear
node ./scripts/android-logcat-perf.cjs account --clear
node ./scripts/android-logcat-perf.cjs match-completed --clear
node ./scripts/android-logcat-perf.cjs match-upcoming --clear
```

### Report performance automatico

Per evitare calcoli manuali, usa il comando:

```bash
npm run android:perf:report -- --help
```

Il comando riconosce le righe sintetiche `perf:open:summary`, `perf:tti:summary` e `search:summary`.
Accetta log gia salvati oppure uno stream Android live.

Esempio da file:

```bash
npm run android:perf:report -- --input .tmp/performance/today-cold.log --scope today --module homepage.today --run-type cold --out .tmp/performance/today-cold.md
```

Esempio live da logcat:

```bash
npm run android:perf:report -- --stream --scope today --clear --module homepage.today --run-type warm --max-records 3 --out .tmp/performance/today-warm.md
```

Usa sempre `--run-type cold` o `--run-type warm` quando stai preparando una baseline.
Il report Markdown e' comodo per lettura rapida; `--format json` e' utile per confronti futuri o automazioni.
Gli output temporanei vanno salvati sotto `.tmp/performance/`.

### Runner Maestro performance homepage

I flow performance homepage vivono in `.maestro/performance/` e sono separati
dagli E2E P0 release gate. Il runner dedicato avvia Maestro e raccoglie logcat
nello stesso comando:

```bash
npm run android:perf:maestro -- --flow .maestro/performance/homepage-duels.yml --scope duels --module homepage.duels --run-type warm --out .tmp/performance/homepage-duels-warm.md
```

Per una sessione cold che richiede login, usa il setup flow prima della raccolta.
Il login resta fuori dal report perche' il runner avvia logcat solo dopo il
setup:

```bash
npm run android:perf:maestro -- --setup-flow .maestro/performance/setup-authenticated-home.yml --flow .maestro/performance/homepage-price.yml --scope price --module homepage.price --run-type cold --out .tmp/performance/homepage-price-cold.md
```

Precondizioni:

- app installata sul device/emulator;
- Metro/dev server attivo se stai misurando una build dev;
- Maestro CLI disponibile su `PATH`, oppure passata al runner con `--maestro-bin <path>`;
- sessione gia' autenticata per i warm run;
- credenziali E2E nel solo ambiente runner se usi `setup-authenticated-home.yml`;
- nessun token, password o log locale committato.

Se il dev-client mostra un React Native LogBox durante il flow, non registrare
quel report come baseline: risolvi prima l'errore runtime o usa un ambiente che
non mostri l'overlay, perche' Maestro potrebbe non raggiungere la schermata
misurata.

Il runner usa i log `perf:*:summary` come metrica principale, supporta
`--format json`, `--notes`, `--pre-flow-wait-ms`, `--post-flow-wait-ms` e
salva output locali sotto `.tmp/performance/`.

### Runner Maestro performance leagues

Da BUNDLE-51 esistono flow performance dedicati al dominio leagues:

- `.maestro/performance/leagues-matchday.yml`
- `.maestro/performance/leagues-value-surfaces.yml`

I flow usano la stessa league E2E dei P0 (`MAESTRO_E2E_LEAGUE_ID`,
`MAESTRO_E2E_LEAGUE_COUNTRY_ID` e valori collegati), ma restano separati dai
release gate. La metrica principale resta il log app-specific
`perf:open:summary` emesso dai moduli leagues.

Warm example:

```bash
npm run android:perf:maestro -- --flow .maestro/performance/leagues-value-surfaces.yml --scope leagues --run-type warm --out .tmp/performance/leagues-value-surfaces-warm.md
```

Cold setup example, con login fuori dalla finestra misurata:

```bash
npm run android:perf:maestro -- --setup-flow .maestro/performance/setup-authenticated-home.yml --flow .maestro/performance/leagues-matchday.yml --scope leagues-matchday --module leagues.matchday --run-type cold --out .tmp/performance/leagues-matchday-cold.md
```

Expo Go/dev example, quando il package nativo locale non raggiunge la Home ma
Metro e' gia attivo:

```powershell
$env:E2E_LEAGUE_COUNTRY_ID = '<country-id-visibile>'
$env:E2E_LEAGUE_ID = '<league-id-visibile>'
npm run android:perf:maestro -- --flow .maestro/performance/leagues-matchday.yml --scope leagues-matchday --module leagues.matchday --run-type cold --app-id host.exp.exponent --open-url exp://<metro-host>:8081 --skip-app-relaunch --pre-flow-wait-ms 25000 --out .tmp/performance/leagues-matchday-cold.md
npm run android:perf:maestro -- --flow .maestro/performance/leagues-matchday.yml --scope leagues-matchday --module leagues.matchday --run-type warm --app-id host.exp.exponent --skip-app-relaunch --out .tmp/performance/leagues-matchday-warm.md
```

`--app-id` riscrive solo la copia temporanea del flow, `--skip-app-relaunch`
mantiene la sessione Expo Go gia aperta e `--open-url` usa `adb` per aprire il
deep link prima del flow target. Il runner espone automaticamente le variabili
`E2E_*` anche come `MAESTRO_E2E_*` e rimuove le credenziali dai target flow che
non sono setup di login.

Il report `--scope leagues` raggruppa automaticamente i moduli
`leagues.matchday`, `leagues.standings`, `leagues.teams`,
`leagues.statistics`, `leagues.performance`, `leagues.referee`,
`leagues.quotes` e `leagues.predictions`.

### Runner Maestro performance team/player

Da BUNDLE-52 esiste un flow performance dedicato al percorso Team -> Player:

- `.maestro/performance/team-player-details.yml`

Il flow usa gli stessi selector e dati E2E del P0 team/player account, ma resta
separato dal release gate. Parte dalla Home autenticata, cerca il team
configurato, attraversa le tab team principali, apre il player dal roster e
visita le tab player principali. La metrica principale resta il log
app-specific `perf:open:summary`.

Warm example:

```bash
npm run android:perf:maestro -- --flow .maestro/performance/team-player-details.yml --scope team-player --run-type warm --out .tmp/performance/team-player-details-warm.md
```

Cold setup example, con login fuori dalla finestra misurata:

```bash
npm run android:perf:maestro -- --setup-flow .maestro/performance/setup-authenticated-home.yml --flow .maestro/performance/team-player-details.yml --scope team-player --run-type cold --out .tmp/performance/team-player-details-cold.md
```

Il report `--scope team-player` raggruppa automaticamente
`team.overview`, `team.matches`, `team.statistics`, `team.roster`,
`team.formations`, `player.synopsis`, `player.statistics` e `player.form`.

### Runner Maestro performance match

Da BUNDLE-53 esistono flow performance dedicati al dominio Match:

- `.maestro/performance/match-completed-detail.yml`
- `.maestro/performance/match-upcoming-detail.yml`

I flow usano gli stessi selector e dati E2E dei P0 match, ma restano separati
dai release gate. Il flow completed apre un fixture completato e visita
Events, Statistics, Formations e Ball Coordinates. Il flow upcoming apre un
fixture futuro e visita Compare, Analysis, Officials e Combined Formations.
La metrica principale resta il log app-specific `perf:open:summary`.

Warm examples:

```bash
npm run android:perf:maestro -- --flow .maestro/performance/match-completed-detail.yml --scope match-completed --run-type warm --out .tmp/performance/match-completed-detail-warm.md
npm run android:perf:maestro -- --flow .maestro/performance/match-upcoming-detail.yml --scope match-upcoming --run-type warm --out .tmp/performance/match-upcoming-detail-warm.md
```

Cold setup examples, con login fuori dalla finestra misurata:

```bash
npm run android:perf:maestro -- --setup-flow .maestro/performance/setup-authenticated-home.yml --flow .maestro/performance/match-completed-detail.yml --scope match-completed --run-type cold --out .tmp/performance/match-completed-detail-cold.md
npm run android:perf:maestro -- --setup-flow .maestro/performance/setup-authenticated-home.yml --flow .maestro/performance/match-upcoming-detail.yml --scope match-upcoming --run-type cold --out .tmp/performance/match-upcoming-detail-cold.md
```

Il report `--scope match` raggruppa automaticamente
`match.completed.events`, `match.completed.statistics`,
`match.completed.formations`, `match.completed.coordinates`,
`match.upcoming.compare`, `match.upcoming.analysis`,
`match.upcoming.officials` e `match.upcoming.combinedFormations`.
Usare `--scope match-completed` o `--scope match-upcoming` per separare i due
stati del fixture durante raccolte mirate.

### Pilot Flashlight release-like

Da BUNDLE-54 esiste un runner locale per provare Flashlight senza sostituire i
report app-specific:

```bash
npm run android:perf:flashlight -- --help
```

Il runner usa il modello ufficiale `flashlight test`: Flashlight misura il
package Android mentre il `testCommand` esegue il runner Maestro performance
gia' presente. In questo modo ogni iterazione puo' produrre:

- un JSON Flashlight sotto `.tmp/performance/flashlight/**`;
- un report app-specific per i marker `perf:*:summary`;
- un summary Markdown del pilot con comando, artifact e blocchi.

Prerequisiti locali:

- APK release-like o dev-client installabile gia' installato sul device;
- device/emulator Android booted e raggiungibile via `adb`;
- Flashlight CLI disponibile su `PATH`;
- Maestro CLI su `PATH`, oppure percorso esplicito con `--maestro-bin`;
- sessione gia' autenticata per warm run, o setup flow con credenziali solo
  nell'ambiente runner.

Pilot warm consigliato, piccolo e ripetibile, con setup autenticato fuori dalla
finestra misurata:

```bash
npm run android:perf:flashlight -- --setup-flow .maestro/performance/setup-authenticated-home.yml --flow .maestro/performance/homepage-duels.yml --scope duels --module homepage.duels --run-type warm --duration-ms 15000 --iteration-count 3 --out-dir .tmp/performance/flashlight/duels-warm-auth
```

Pilot cold con login fuori dalla finestra misurata:

```bash
npm run android:perf:flashlight -- --setup-flow .maestro/performance/setup-authenticated-home.yml --flow .maestro/performance/homepage-today.yml --scope today --module homepage.today --run-type cold --duration-ms 15000 --iteration-count 3 --out-dir .tmp/performance/flashlight/today-cold
```

Se Maestro non e' nel `PATH`, usare il binario locale esplicito:

```bash
npm run android:perf:flashlight -- --flow .maestro/performance/homepage-duels.yml --scope duels --module homepage.duels --run-type warm --maestro-bin <percorso-maestro> --out-dir .tmp/performance/flashlight/duels-warm
```

Dopo un run riuscito, aprire il report Flashlight con il comando indicato nel
summary Markdown, per esempio:

```bash
flashlight report .tmp/performance/flashlight/duels-warm/<results-file>.json
```

Nota ambiente 2026-05-10: dopo aver reso disponibili `flashlight` e `maestro`
nel `PATH`, il pilot Duels con setup autenticato guida correttamente il flow e
genera il JSON Flashlight degradato sotto `.tmp/performance/flashlight/**`. Il
blocco corrente non e' il tooling: la variante release-like installata non
espone i marker app-specific `perf:*:summary`, perche' passano dal logger
production-suppressed. Non estendere Flashlight finche' non esiste una variante
release-like osservabile per i soli marker performance o un canale log
alternativo non sensibile.

### Avvio app

```bash
npm run android
```

## Flusso consigliato per una sessione performance

### Giro base

1. `npm run android:doctor`
2. `npm run android:emulator:start`
3. `npm run android:device:wait`
4. `npm run android`

### Per un cold run

1. `npm run android:app:clear`
2. apri l'app
3. se compare il login, completalo senza conteggiarlo nel tempo del modulo
4. pulisci o separa mentalmente i log prima del flusso che vuoi misurare
5. entra nel modulo
6. misura il primo log utile del modulo

Non serve chiudere emulator, terminale del server e terminale dei log a ogni cold run.
Puoi farlo se vuoi ripartire da zero, ma aggiunge rumore e richiede piu tempo.
Per una baseline ordinata e meglio tenere fisso l'ambiente e cambiare solo lo stato dell'app con `android:app:clear`.

### Per un warm run

1. lascia l'app installata e gia avviata
2. rientra nel modulo o riaprilo senza pulire dati
3. misura

Se vedi piu log dello stesso tipo nella stessa warm run, non e per forza un errore: spesso significa che la schermata e stata rimontata o visitata piu volte.
Per la tabella principale usa il primo log coerente del flusso, e conserva gli altri come note.

## Quando fare la passata release-like

Ha senso farla:

- dopo la baseline iniziale
- dopo i primi fix
- prima di dichiarare davvero chiuso un problema importante

Non ha senso farla:

- prima ancora di sapere quali moduli sono lenti
- su tutti i moduli subito
- se non hai ancora una baseline semplice

## Quando fare gli E2E

Ha senso farli:

- dopo la passata performance iniziale
- quando hai chiaro quali flussi sono davvero importanti
- quando vuoi proteggere i percorsi principali da regressioni future

Non ha senso farli:

- come primo passo per misurare performance
- uno per ogni modulo solo per completezza formale

## Cosa potrebbe servirti fare tu

Nella maggior parte dei casi posso preparare io il lato repo.

Tu potresti dover intervenire solo se:

- Android Studio chiede di creare o aggiornare un emulator
- manca una system image
- il PC ha problemi di virtualizzazione
- l'emulator non parte proprio a livello macchina

Se uno di questi casi succede, fermiamoci e lo affrontiamo in modo guidato.

## Riassunto finale

- Android emulator e la scelta giusta per iniziare
- non conviene rifare tutto da zero se il setup di base esiste gia
- conviene fare adesso la passata performance su tutti i moduli
- non conviene fare ora E2E per ogni modulo
- il percorso "release-like" e utile, ma come seconda passata, non come primo step
