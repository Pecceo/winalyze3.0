## Scopo

Questo file spiega in modo semplice come usare Android emulator per misurare le performance dell'app e chiarisce la differenza tra:

- misure manuali ordinate
- percorso Android "release-like"
- E2E Detox

## Strategia consigliata

### Cosa fare adesso

Per questo progetto, il percorso migliore oggi e:

1. misurare le performance di tutti i moduli
2. farlo prima con misure manuali ordinate
3. usare i test modulo Jest come rete di sicurezza funzionale
4. rimandare gli E2E per modulo a una passata successiva, piu mirata

### Perche non fare subito performance + E2E per ogni singolo modulo

Sulla carta sembra efficiente, ma nella pratica mescola due problemi diversi:

- **performance**: capire se qualcosa e lento, pesante o scattoso
- **E2E**: verificare che un flusso utente funzioni dall'inizio alla fine

Farli insieme, modulo per modulo, oggi avrebbe questi svantaggi:

- rallenta molto la passata iniziale
- rischia di farci perdere tempo sul tooling invece che sulle misure
- non migliora davvero la qualita delle metriche performance
- crea una quantita enorme di manutenzione se lo facciamo per tutti i moduli subito

### Decisione consigliata

- **Si** a una passata performance su tutti i moduli
- **No, non adesso** a E2E per ogni singolo modulo
- **Si, piu avanti** a E2E smoke per i flussi piu importanti

## Come pensare agli E2E in questo repo

Quando arrivera il momento degli E2E, la strada consigliata non e:

- un test E2E per ogni modulo

La strada migliore e:

- pochi E2E ad alto valore
- uno per ogni flusso importante

Esempi di gruppi sensati:

- homepage navigation
- apertura lega
- apertura team / player
- apertura match
- account / auth
- eventuali flussi premium o sensibili

Quindi in futuro ha piu senso avere `6-10` smoke flow ben scelti che `30` E2E separati solo per seguire la struttura dei moduli.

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

### Log performance filtrati

Per leggere solo i log utili senza rumore:

```bash
npm run android:logs:perf
npm run android:logs:perf:home
npm run android:logs:perf:today
```

Se vuoi partire da log puliti:

```bash
node ./scripts/android-logcat-perf.cjs all --clear
```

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
3. entra nel modulo
4. misura

### Per un warm run

1. lascia l'app installata e gia avviata
2. rientra nel modulo o riaprilo senza pulire dati
3. misura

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
