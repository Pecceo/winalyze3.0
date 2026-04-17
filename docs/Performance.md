## Scopo del file

Usare questo file come guida pratica per controllare le performance dell'app in modo coerente, capire dove sono i colli di bottiglia e decidere piccoli interventi misurabili.

Questo file non serve a "indovinare" se qualcosa e lento.
Serve a:

1. misurare un punto di partenza credibile
2. annotare cosa abbiamo osservato davvero
3. scegliere una sola azione utile per volta
4. rimisurare e confrontare prima/dopo

## Principi base

- Prima si misura, poi si ottimizza.
- Una misura singola non basta: servono almeno 3 run.
- Non confrontare numeri presi in ambienti diversi senza dirlo chiaramente.
- Separare sempre test "cold" e test "warm".
- I test automatici servono a non rompere il comportamento, non a misurare FPS o fluidita.

## Ambiente consigliato

Per il setup pratico Android e per capire bene la differenza tra misure manuali, release-like ed E2E, vedi anche `docs/Android_Performance_Workflow.md`.

### Ordine consigliato

1. **Emulatore Android**: ambiente consigliato di default per il primo giro serio.
2. **Dispositivo reale Android**: ancora meglio quando vuoi confermare un problema importante.
3. **Web**: utile per raccolta rapida di log e debugging, ma non come riferimento finale per performance native.

### Perche Android emulator e la scelta migliore qui

- L'app e principalmente React Native / Expo.
- Ti permette di misurare comportamento piu vicino all'app reale rispetto al web.
- E piu comodo del device fisico per ripetere i test, pulire stato, riavviare e osservare i log.

### Limiti da ricordare

- L'emulatore non rappresenta perfettamente un telefono reale.
- Il web puo risultare piu veloce o piu lento per motivi diversi dal runtime mobile.
- Un test in dev e utile per orientarsi, ma non e una misura "finale" da release.

## Cosa significano le metriche

### Cold start

Tempo dal lancio dell'app a quando la prima schermata utile e davvero utilizzabile.

### Tempo apertura schermata

Tempo da quando entri in una schermata a quando il contenuto utile e visibile e stabile.

### TTI

In questo repo, oggi, il `TTI` della Home e un tempo **di schermata**, non il cold start completo dell'intera app.

### Tempo ricerca

Tempo tra l'avvio reale della ricerca e la risposta.

Nota importante: nella Home il log attuale della ricerca non include il debounce iniziale di `250ms`.
Quindi il tempo percepito dall'utente e circa:

- `durationMs` del log
- piu circa `250ms`

### Jank / fluidita scroll

Scatti, rallentamenti o sensazione di animazione non fluida durante scroll, tap, apertura sezioni o cambi schermata.

### CPU / memoria

Servono quando sospetti lavoro eccessivo, render troppo pesanti, liste grandi, immagini pesanti o possibili leak.

### Bundle size / peso asset

Misura il peso di JS, immagini, font e altri asset critici.
Nel repo, oggi, non c'e ancora una pipeline pronta da usare come riferimento stabile per questa parte.

## Regole per misure credibili

Per ogni sessione di misura annotare sempre:

- piattaforma: `android emulator`, `android device`, `web`
- modalita: `dev`, `release-like` o altra variante usata
- cache: `cold` o `warm`
- rete: stessa connessione per tutti i run
- numero di run: minimo `3`
- schermata/modulo misurato

### Definizioni operative

- **Cold run**: app chiusa davvero e stato locale pulito per quanto possibile.
- **Warm run**: app gia avviata o schermata gia visitata, con cache/stato gia presenti.

## Cosa e gia verificato nel repo

### HOMEPAGE-HOME

Esiste gia una strumentazione minima utile:

- `HomeScreen` logga `perf:tti`
- la ricerca logga `search:success`
- sul web i log vengono salvati anche in `localStorage`

Quindi la Home e il punto migliore da cui partire.

### Cosa non va interpretato male

- Il `TTI ~0ms` visto in passato non va trattato come misura affidabile di cold start reale.
- La query della Home usa cache in memoria e non fa `refetchOnMount` automatico.
- La persistenza globale React Query del repo oggi non sembra includere la query `home/leagues`.

Conclusione pratica:

- un `TTI` molto basso puo essere normale in sessione gia calda
- non vuol dire automaticamente che il cold start reale sia ottimo

### HOMEPAGE-TODAY

Oggi non ha ancora una telemetria di performance equivalente alla Home.

I rischi piu realistici, leggendo il codice attuale, sono:

- `ScrollView` con rendering di molto contenuto
- grouping e sorting in memoria
- molte card con immagini
- `BlurView` nelle card
- tracking su `onLayout`

Non ho trovato prove chiare di polling automatico attivo nella schermata.
Quindi quel rischio va considerato possibile in generale, ma non ancora confermato qui.

### E2E / Detox

Gli E2E non sono il tool principale per misurare performance.

Nel repo valgono queste regole pratiche:

- i test modulo Jest sono il controllo principale per evitare regressioni funzionali
- gli E2E Detox sono da considerare eventuali smoke test secondari
- non sono la metrica giusta per FPS, jank, CPU o tempi di render reali

## Workflow consigliato

### Fase 1 - Sicurezza tecnica

Prima di misurare performance:

1. eseguire i test del modulo interessato
2. verificare che la schermata funzioni davvero
3. evitare di attribuire a "performance" un bug funzionale

Comandi utili:

```bash
npm run module:test -- homepage-home
npm run module:test -- homepage-today
```

### Fase 2 - Baseline

Per ogni modulo:

1. fare `3` run cold
2. fare `3` run warm
3. annotare media e note visive

### Fase 3 - Analisi

Annotare:

- dove si percepisce lentezza
- se il problema sembra dati, UI, immagini, liste o rendering
- se il problema e costante o occasionale

### Fase 4 - Intervento piccolo

Fare una sola modifica per ciclo, per esempio:

- ridurre render inutili
- virtualizzare una lista
- alleggerire immagini
- spostare lavoro fuori dal render
- migliorare cache/fetch

### Fase 5 - Rimisura

Ripetere gli stessi run nello stesso ambiente e confrontare.

## Procedura pratica - HOMEPAGE-HOME

### Stato attuale

- la Home ha gia log utili
- e il modulo migliore da cui partire

### Cosa controllare

- `ttiMs`
- `leaguesCount`
- fluidita scroll
- shimmer troppo lungo
- tempo percepito della ricerca

### Procedura minima

1. avvia l'app su Android emulator
2. entra in Home
3. annota il valore di `perf:tti`
4. scorri la schermata e nota eventuali scatti
5. prova una ricerca con `3-4` caratteri
6. annota `search:success`
7. ricorda di aggiungere circa `250ms` al tempo loggato per stimare il tempo percepito totale
8. ripeti per `3` run cold e `3` warm

### Soglie pratiche iniziali

Non usare queste soglie come verita assoluta: servono solo come semaforo iniziale.

- Home apribile senza lag evidente: ok
- ricerca percepita sotto `1s`: buona
- ricerca percepita tra `1s` e `1.5s`: da osservare
- ricerca percepita oltre `1.5s`: da approfondire

## Procedura pratica - HOMEPAGE-TODAY

### Stato attuale

- non c'e ancora una baseline automatica chiara
- prima del profiling avanzato conviene una misura manuale ordinata

### Cosa controllare

- tempo percepito di apertura schermata
- fluidita scroll
- fluidita quando apri/chiudi le leghe
- eventuali rallentamenti nel rendering delle card

### Procedura minima

1. avvia l'app su Android emulator
2. entra in `Today`
3. osserva quanto tempo impiega la schermata a diventare davvero leggibile
4. scorri tutto il contenuto
5. apri e chiudi alcune sezioni
6. annota eventuali scatti, ritardi o blocchi
7. ripeti per `3` run

### Prossima azione consigliata

Prima di ottimizzare davvero `Today`, aggiungere una telemetria minima simile alla Home per:

- tempo apertura schermata
- numero match caricati
- numero leghe renderizzate

## Raccolta automatica sul web

Solo come supporto rapido, non come riferimento finale mobile.

In web:

- i log Home vengono salvati in `localStorage` come `homePerfMetrics`
- sono disponibili anche in `window.__HOME_PERF_METRICS__`

Helper disponibili:

- `getHomePerfMetrics()`
- `clearHomePerfMetrics()`

## Tool utili oggi

### Gia disponibili o gia presenti nel repo

- test modulo Jest
- Android SDK locale
- `adb`
- `emulator`
- progetto Android generato nel repo

### Da usare con cautela o da preparare meglio

- Flipper
- React Profiler
- monitor CPU/memoria
- analisi bundle size

Questi strumenti sono utili, ma oggi non fanno ancora parte di un flusso documentato e pronto nel repo.

## Cosa e dentro scope e cosa no

### Dentro scope

- misure manuali ordinate
- telemetria leggera in codice
- test modulo per proteggere il comportamento
- analisi di liste, render, immagini, fetch e cache

### Fuori scope per il primo giro

- nuovi E2E come strumento principale di performance
- benchmark sofisticati troppo presto
- ottimizzazioni grandi senza baseline
- giudizi basati solo sul web

## Tabella di monitoraggio

Aggiornare con dati sintetici e reali.
Meglio pochi numeri credibili che tanti numeri poco chiari.

| Modulo                             | Baseline attuale                                                                                | Colli di bottiglia / note                                                                                            | Prossima azione                                                                                         | Stato |
| ---------------------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ----- |
| HOMEPAGE-HOME                      | Strumentazione presente. TTI attuale valido come tempo schermata, non come cold start completo. | Possibili differenze forti tra cold e warm. Ricerca: aggiungere `250ms` circa al log per stimare il tempo percepito. | Eseguire `3` run cold e `3` warm su Android emulator e aggiornare media, note scroll e tempi ricerca.   | 🟡    |
| HOMEPAGE-TODAY                     | Nessuna baseline automatica affidabile oggi.                                                    | Rischi principali: `ScrollView`, grouping/sorting in memoria, immagini, `BlurView`, tracking `onLayout`.             | Raccogliere baseline manuale; poi valutare aggiunta telemetria minima prima di fare profiling avanzato. | 🟡    |
| HOMEPAGE-DUELS                     | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale e verificare se esiste gia telemetria utile nel modulo.                     | ⏳    |
| HOMEPAGE-PRICE                     | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale e tenere separato il tema E2E dal tema performance.                         | ⏳    |
| HOMEPAGE-ACCOUNT                   | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| LEAGUES-MATCHDAY                   | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| LEAGUES-STANDINGS                  | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| LEAGUES-TEAMS                      | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| LEAGUES-STATISTICS                 | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| LEAGUES-PERFORMANCE                | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| LEAGUES-REFEREE                    | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| LEAGUES-QUOTES                     | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| TEAM-OVERVIEW                      | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| TEAM-MATCHES                       | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| TEAM-STATISTICS                    | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| TEAM-ROSTER                        | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| TEAM-FORMATIONS                    | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| PLAYER-SYNOPSIS                    | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| PLAYER-STATISTICS                  | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| PLAYER-FORM                        | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| MATCH-COMPLETED-EVENTS             | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| MATCH-COMPLETED-STATISTICS         | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| MATCH-COMPLETED-FORMATIONS         | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| MATCH-COMPLETED-BALL-COORDINATES   | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| MATCH-UPCOMING-COMPARE             | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| MATCH-UPCOMING-ANALYSIS            | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| MATCH-UPCOMING-OFFICIALS           | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |
| MATCH-UPCOMING-COMBINED-FORMATIONS | N/A                                                                                             | Non ancora analizzato in questo file.                                                                                | Partire da baseline manuale.                                                                            | ⏳    |

## Template rapido per ogni sessione

Puoi copiare questo blocco quando fai una misura:

```text
Modulo:
Ambiente:
Modalita:
Run type: cold / warm
Run 1:
Run 2:
Run 3:
Media:
Note visive:
Ipotesi collo di bottiglia:
Prossima azione:
```

## Regola finale

Una ottimizzazione e considerata utile solo se:

1. il comportamento resta corretto
2. il prima/dopo e stato misurato nello stesso ambiente
3. il beneficio e leggibile, anche con una misura semplice
