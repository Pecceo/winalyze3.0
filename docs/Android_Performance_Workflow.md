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
```

Se vuoi partire da log puliti:

```bash
node ./scripts/android-logcat-perf.cjs all --clear
```

Puoi anche usare uno scope specifico:

```bash
node ./scripts/android-logcat-perf.cjs duels --clear
node ./scripts/android-logcat-perf.cjs price --clear
node ./scripts/android-logcat-perf.cjs account --clear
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
