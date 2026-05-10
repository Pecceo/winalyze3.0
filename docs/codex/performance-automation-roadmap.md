# Performance Automation Roadmap

Data creazione: 2026-05-05
Ultimo aggiornamento: 2026-05-10

Questo documento e' la fonte di verita' per trasformare le misure performance da raccolta manuale a flusso automatizzato, mantenendo la regola operativa:

**un thread, un bundle, uno scope chiaro.**

## Scopo

L'obiettivo non e' inseguire numeri perfetti subito.
L'obiettivo e':

1. rendere ripetibile la raccolta delle metriche gia' presenti nei log;
2. usare Maestro per guidare l'app al posto dell'utente;
3. produrre report leggibili senza calcoli manuali;
4. estendere la copertura a tutti i moduli in bundle piccoli;
5. arrivare solo dopo a misure piu avanzate con Flashlight e build release-like.

## Contesto attuale

- `docs/Performance.md` contiene le regole base, le baseline manuali e la tabella moduli.
- `docs/Android_Performance_Workflow.md` spiega il flusso Android emulator e cold/warm.
- `scripts/android-tooling.cjs` gestisce doctor, emulator, device wait e clear app data.
- `scripts/android-logcat-perf.cjs` filtra i log performance Android.
- Homepage Home, Today e Duels hanno gia' baseline Android emulator.
- Duels, Price e Account hanno telemetria `perf:open` pronta.
- Maestro e' gia' presente come strategia E2E P0 in `.maestro/` e `docs/codex/e2e-release-roadmap.md`.
- La raccolta manuale dei log funziona, ma non scala a tutti i moduli.
- I report reali dev Android per BUNDLE-51/52/53 sono stati raccolti sotto
  `.tmp/performance/baseline-51-52-53/`; restano smoke dev/cached-path, non
  baseline release-like.
- BUNDLE-54 ha preparato il runner `android:perf:flashlight` per pilot
  Flashlight + Maestro. Il pilot reale arriva fino al flow Duels autenticato e
  genera JSON Flashlight degradato, ma resta bloccato perche' la variante
  release-like installata non espone i marker app-specific `perf:*:summary`.

## Decisioni operative

- Android first: il primo target resta Android emulator.
- Manuale solo come fallback: non proseguire modulo per modulo facendo conti a mano se possiamo automatizzare.
- Maestro guida i flussi, ma non diventa la metrica performance principale.
- Le metriche app-specific restano i log `perf:*:summary`, perche' dicono quando la schermata e' pronta secondo il nostro codice.
- Flashlight arriva dopo la base, per misurare CPU, memoria, FPS e report piu vicini a Lighthouse mobile.
- Reassure e' opzionale e va usato solo per componenti React Native caldi, non per misurare l'app intera.
- Ogni bundle deve essere eseguibile in un thread separato senza richiedere memoria del thread precedente.

## Definizioni semplici

- **Cold run**: l'app viene avviata dopo pulizia dati o stato il piu freddo possibile. Il login, se compare, non va contato nel tempo del modulo.
- **Warm run**: l'app e' gia' avviata o la schermata e' gia' stata visitata. Serve a capire quanto e' veloce un rientro con cache/stato gia' presenti.
- **Perf log app-specific**: log emesso dal codice dell'app, per esempio `perf:open:summary openMs=...`.
- **Flow Maestro**: script YAML che fa tap e navigazione al posto nostro.
- **Report performance**: output generato da script, con run, media, mediana, range, stato e note.
- **Release-like**: build installabile piu vicina alla release rispetto alla modalita dev.

## Modello thread per bundle

Ogni thread futuro deve:

1. partire dal prompt in `docs/codex/performance-bundle-thread-prompt.md`;
2. leggere questo documento;
3. leggere il file bundle scelto in `docs/codex/bundles/`;
4. leggere `docs/Performance.md` e `docs/Android_Performance_Workflow.md`;
5. leggere i documenti E2E solo se il bundle tocca Maestro, EAS o release gate;
6. controllare `git status --short` prima di modificare file;
7. lavorare solo nei file consentiti dal bundle;
8. evitare segreti, credenziali o dati sensibili nel repo;
9. validare con i comandi richiesti dal bundle;
10. aggiornare lo stato in questo documento solo quando il bundle e' davvero chiuso o bloccato.

## Skill e strumenti

Non esiste una skill obbligatoria per questa roadmap.

Se un thread dispone di una skill generica per eseguire bundle con scope stretto, puo' usarla solo come disciplina operativa.
La fonte di verita' resta sempre il file bundle specifico.

Strumenti locali richiesti o utili:

- Node/npm del repo.
- Android SDK, `adb` ed emulator, verificabili con `npm run android:doctor`.
- Maestro CLI per i bundle che guidano l'app.
- Flashlight CLI solo nel bundle release-like dedicato.
- Credenziali E2E solo fuori repo, mai in YAML, `.env` tracciati o log committati.

## Stato bundle

Stati ammessi:

- `Da fare`: non ancora iniziato.
- `In corso`: bundle preso in carico dal thread corrente.
- `Bloccato`: impossibile chiudere senza decisione o ambiente esterno.
- `Completato`: expected outcomes e validation soddisfatti.
- `No-op`: rivalutato e chiuso senza modifiche operative, con motivazione.

| Bundle                                       | Stato      | Owner thread    | Ultimo aggiornamento | Note                                                                                                                                                                                                             |
| -------------------------------------------- | ---------- | --------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| BUNDLE-49 Performance Automation Foundation  | Completato | Codex BUNDLE-49 | 2026-05-05           | Parser/CLI/report Markdown+JSON disponibili; prossimo: BUNDLE-50.                                                                                                                                                |
| BUNDLE-50 Maestro Homepage Performance Flows | Completato | Codex BUNDLE-50 | 2026-05-07           | Runner/report e flow homepage completati; smoke Android warm autenticati OK per Home, Today, Duels, Price e Account dopo fallback query persistence dev-client.                                                  |
| BUNDLE-51 Leagues Performance Coverage       | Completato | Codex BUNDLE-51 | 2026-05-10           | Telemetria `perf:open:summary`, scope/parser/report e flow Maestro performance leagues pronti; Maestro CLI 2.5.1 verificata via binario locale; report reali matchday warm e value-surfaces cold-smoke generati. |
| BUNDLE-52 Team Player Performance Coverage   | Completato | Codex BUNDLE-52 | 2026-05-10           | Telemetria `perf:open:summary`, scope/parser/report e flow Maestro performance Team -> Player pronti; report reali warm x3 generati con Maestro locale sotto `.tmp/performance/baseline-51-52-53/`.              |
| BUNDLE-53 Match Performance Coverage         | Completato | Codex BUNDLE-53 | 2026-05-10           | Telemetria `perf:open:summary`, scope/parser/report e flow Maestro performance match completed/upcoming pronti; report reali completed warm x3 e upcoming cold-smoke generati con Maestro locale.                |
| BUNDLE-54 Flashlight Release-like Pilot      | Bloccato   | Codex BUNDLE-54 | 2026-05-10           | Runner/report pilot `android:perf:flashlight` pronti; Flashlight e Maestro locali OK, flow Duels autenticato OK, ma release-like non espone marker `perf:*:summary`, quindi niente baseline estendibile.         |
| BUNDLE-55 Reassure Render Regression Pilot   | Da fare    |                 | 2026-05-05           | Opzionale: render regression su componenti caldi, non app-wide.                                                                                                                                                  |

## Sequenza consigliata

### 1. BUNDLE-49 Performance Automation Foundation

Costruisce la base: parser dei log, runner o comando di raccolta, output JSON/Markdown, calcolo automatico media/mediana/range.

Perche' prima:

- elimina il lavoro manuale;
- riduce errori umani;
- permette di riusare la stessa raccolta nei bundle successivi.

### 2. BUNDLE-50 Maestro Homepage Performance Flows

Usa Maestro per automatizzare i moduli homepage gia' pronti o quasi pronti.

Perche' secondo:

- valida il modello completo su un perimetro piccolo;
- riusa telemetria gia' esistente;
- evita di estendere errori a tutti i moduli.

### 3. BUNDLE-51, BUNDLE-52, BUNDLE-53 Coverage per dominio

Estendono la copertura a tutti i moduli, ma per aree:

- Leagues;
- Team/Player;
- Match.

Perche' separati:

- ogni dominio ha navigazione e dati diversi;
- i rischi sono diversi;
- un thread non deve diventare una maratona fragile.

### 4. BUNDLE-54 Flashlight Release-like Pilot

Introduce Flashlight solo quando abbiamo gia' flow ripetibili.

Perche' non subito:

- Flashlight misura piu cose, ma richiede piu setup;
- senza flow stabili produrrebbe report belli ma poco governabili;
- meglio provarlo su pochi flussi importanti prima di estenderlo.

Aggiornamento 2026-05-10: il runner locale `npm run android:perf:flashlight`
e' disponibile e riusa i flow Maestro performance come `testCommand` Flashlight,
producendo anche report app-specific per iterazione. Dopo l'installazione delle
CLI, il pilot Duels warm con setup autenticato guida correttamente Maestro e
produce JSON Flashlight degradato, ma i report app-specific restano vuoti
perche' i marker `perf:*:summary` passano dal logger production-suppressed nella
variante release-like. La raccomandazione resta di non estendere Flashlight e di
non trasformarlo in gate CI finche' non esiste una variante release-like con
marker performance osservabili e non sensibili.

### 5. BUNDLE-55 Reassure Render Regression Pilot

Opzionale.
Serve solo se troviamo componenti che renderizzano troppo o rischiano regressioni frequenti.

## Regole sui report

Ogni report deve indicare almeno:

- modulo o flow;
- ambiente;
- modalita dev o release-like;
- cold o warm;
- numero run;
- valori grezzi;
- media;
- mediana;
- range;
- stato app-specific (`success`, `empty`, `error`, `disabled`);
- note su outlier o comportamento visivo.

Gli output temporanei devono finire sotto `.tmp/performance/` o percorso equivalente ignorato dal repo.
Nei documenti tracciati vanno salvati solo risultati sintetici e utili.

## Rischi principali

- **Selettori fragili**: se Maestro clicca testi tradotti o elementi instabili, i flow diventano fragili.
- **Auth e dati live**: login, sessione e dati sportivi possono falsare le misure se non sono controllati.
- **Dev vs release-like**: i numeri dev sono utili per regressioni, ma non sono la misura finale di release.
- **Logger in produzione**: prima del pilot release-like va verificato che i marker performance siano ancora osservabili.
- **Outlier di rete/backend**: un singolo run lento non basta per decidere una ottimizzazione UI.
- **Bundle troppo grandi**: se un bundle tocca troppi moduli, va spezzato prima di implementare.

## Regola finale

La roadmap e' riuscita solo se, alla fine, possiamo misurare ogni modulo con un comando o una sequenza automatizzata chiara, senza leggere log a mano e senza confondere test funzionali E2E con metriche performance.
