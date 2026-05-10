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

Nota pratica: su Android `npm run android:app:clear` puo stampare solo `Success`. E normale.
Questo comando pulisce i dati dell'app tramite `adb shell pm clear`, ma non va interpretato come garanzia assoluta di "logout completo" in ogni scenario, perche l'app usa storage sicuro (`expo-secure-store`) e cache persistente per alcune parti.

Per le misure dei moduli, la cosa importante e misurare sempre lo stesso flusso:

- se il login appare, completare il login prima di iniziare a misurare il modulo
- se il login non appare, misurare direttamente il modulo
- non mescolare il tempo di login dentro la metrica di Home, Today o altri moduli
- trattare una futura misura di login/session restore come test separato del modulo Account/Auth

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

### Baseline Android emulator - 2026-05-03

Raccolta manuale su Android emulator, ambiente dev, con log filtrati Android.
Sono stati considerati come riferimento principale i primi valori utili di ogni run.

Home TTI:

- cold: media `741ms`, mediana `742ms`, range `638-844ms`, `3` run
- warm: media primo ingresso `507ms`, mediana `501ms`, range `490-529ms`, `3` run
- warm con tutti i remount annotati: media `436ms`, mediana `412ms`, range `246-730ms`, `10` log

Ricerca Home:

- cold: media grezza `1893ms`, mediana `536ms`, range `472-4670ms`, `3` run
- cold tipico senza outlier iniziale: media `504ms`, range `472-536ms`
- warm: media `1066ms`, mediana `817ms`, range `459-1921ms`, `3` run finali a `4` caratteri
- ricordare che il tempo percepito utente aggiunge circa `250ms` di debounce al valore `durationMs`

Lettura pratica:

- la Home e in una situazione buona come TTI iniziale
- la ricerca e buona nella maggior parte dei run, ma ha outlier evidenti
- prima di ottimizzare UI, conviene capire se gli outlier ricerca dipendono da rete, backend/query o cache
- nei warm run compaiono piu log `perf:tti`; non e un errore di raccolta, ma segnala remount/rientri multipli da annotare

### HOMEPAGE-TODAY

Ha ora una telemetria minima utile:

- `TodayScreen` logga `perf:open`
- il log include tempo apertura, numero match, numero leghe e stato

I rischi piu realistici, leggendo il codice attuale, sono:

- `ScrollView` con rendering di molto contenuto
- grouping e sorting in memoria
- molte card con immagini
- `BlurView` nelle card
- tracking su `onLayout`

Non ho trovato prove chiare di polling automatico attivo nella schermata.
Quindi quel rischio va considerato possibile in generale, ma non ancora confermato qui.

### Baseline Android emulator - 2026-05-03

Today open:

- cold: media `1895ms`, mediana `1870ms`, range `1853-1963ms`, `3` run
- warm: media `1509ms`, mediana `1489ms`, range `1439-1598ms`, `3` run
- carico osservato: `72` match e `20` leghe

Lettura pratica:

- Today e piu pesante della Home, come previsto
- il tempo e abbastanza stabile tra i run
- non sembra un problema casuale: e probabilmente costo reale di fetch, grouping/rendering e contenuto a schermo
- prima ottimizzazione da valutare: ridurre lavoro/render iniziale o virtualizzare meglio il contenuto, solo dopo avere una seconda misura di conferma

### E2E / Maestro

Gli E2E non sono il tool principale per misurare performance.

Nel repo valgono queste regole pratiche:

- i test modulo Jest sono il controllo principale per evitare regressioni funzionali
- gli E2E Maestro release gate sono smoke test funzionali, non benchmark
- non sono la metrica giusta per FPS, jank, CPU o tempi di render reali

### Flow Maestro performance homepage

Da BUNDLE-50 esiste una suite Maestro separata dai P0 release gate:

- `.maestro/performance/homepage-home.yml`
- `.maestro/performance/homepage-today.yml`
- `.maestro/performance/homepage-duels.yml`
- `.maestro/performance/homepage-price.yml`
- `.maestro/performance/homepage-account.yml`

Il comando consigliato e':

```bash
npm run android:perf:maestro -- --flow .maestro/performance/homepage-duels.yml --scope duels --module homepage.duels --run-type warm --out .tmp/performance/homepage-duels-warm.md
```

Per i cold run che richiedono login, usare il setup flow dedicato:

```bash
npm run android:perf:maestro -- --setup-flow .maestro/performance/setup-authenticated-home.yml --flow .maestro/performance/homepage-duels.yml --scope duels --module homepage.duels --run-type cold --out .tmp/performance/homepage-duels-cold.md
```

Il setup flow legge le credenziali solo dall'ambiente runner e non viene incluso
nella finestra di raccolta log. I report continuano a usare come metrica
principale i log app-specific `perf:*:summary` e `search:summary`.
Se un React Native LogBox e' visibile nel dev-client, il run non e' valido per
baseline: va risolto il warning/errore runtime prima di confrontare i tempi.

### Flow Maestro performance leagues

Da BUNDLE-51 esiste una prima suite Maestro separata dai P0 release gate:

- `.maestro/performance/leagues-matchday.yml`
- `.maestro/performance/leagues-value-surfaces.yml`

I flow partono dalla Home autenticata, aprono la league configurata con le
variabili E2E gia usate dai P0 e attraversano Matchday, Standings, Teams,
Statistics, Performance, Referee, Quotes e Predictions quando disponibili.

Esempio warm:

```bash
npm run android:perf:maestro -- --flow .maestro/performance/leagues-value-surfaces.yml --scope leagues --run-type warm --out .tmp/performance/leagues-value-surfaces-warm.md
```

Esempio cold con login fuori dalla finestra misurata:

```bash
npm run android:perf:maestro -- --setup-flow .maestro/performance/setup-authenticated-home.yml --flow .maestro/performance/leagues-matchday.yml --scope leagues-matchday --module leagues.matchday --run-type cold --out .tmp/performance/leagues-matchday-cold.md
```

Esempio Expo Go/dev, utile se il package nativo locale non raggiunge la Home ma
Metro e' attivo:

```powershell
$env:E2E_LEAGUE_COUNTRY_ID = '<country-id-visibile>'
$env:E2E_LEAGUE_ID = '<league-id-visibile>'
npm run android:perf:maestro -- --flow .maestro/performance/leagues-matchday.yml --scope leagues-matchday --module leagues.matchday --run-type cold --app-id host.exp.exponent --open-url exp://<metro-host>:8081 --skip-app-relaunch --pre-flow-wait-ms 25000 --out .tmp/performance/leagues-matchday-cold.md
npm run android:perf:maestro -- --flow .maestro/performance/leagues-matchday.yml --scope leagues-matchday --module leagues.matchday --run-type warm --app-id host.exp.exponent --skip-app-relaunch --out .tmp/performance/leagues-matchday-warm.md
```

BUNDLE-51 ha generato report reali iniziali per `leagues.matchday` su Android
emulator dev via Expo Go appId override: cold smoke `969ms`, warm smoke
`6104ms`, entrambi con `status=success` e dataset locale `country=1578`,
`league=444`. Questi numeri chiudono la copertura automatizzabile iniziale; non
sono ancora baseline release-like.

Aggiornamento baseline automatizzata 2026-05-10: con dev-client Android
autenticato e Maestro CLI locale via `--maestro-bin`, i report BUNDLE-51 sono
stati raccolti in `.tmp/performance/baseline-51-52-53/`. Il full flow
`leagues-value-surfaces-cold-smoke.md` attraversa Matchday, Standings,
Statistics, Teams, Performance, Referee, Quotes e Predictions; nel report
prodotto i riepiloghi parsati includono Matchday, Standings, Statistics, Teams,
Performance, Referee e Quotes. Nel run cold-smoke molte surface gia' idratate
riportano `0-1ms` con `status=success`; `leagues.quotes` riporta mean
`18473.4ms`, median `21601ms`, range `10716-24018ms` per la selezione quote
reale (`fixture=19427218`, `market=11`). Questi numeri sono smoke
dev/cached-path, non baseline release-like.

Le metriche app-specific emesse dai moduli leagues usano
`perf:open:summary` e includono conteggi utili come `fixturesCount`,
`rowsCount`, `teamsCount`, `itemsCount`, `refereesCount`, `matchesCount`,
`oddsCount` o `completedFixturesCount`, in base al modulo.

### Flow Maestro performance team/player

Da BUNDLE-52 esiste un flow performance dedicato al percorso Team -> Player:

- `.maestro/performance/team-player-details.yml`

Il flow parte dalla Home autenticata, cerca il team configurato dalle variabili
E2E gia usate dai P0, attraversa Overview, Matches, Statistics, Formations e
Roster, poi apre il player configurato e visita Synopsis, Statistics e Form.

Esempio warm:

```bash
npm run android:perf:maestro -- --flow .maestro/performance/team-player-details.yml --scope team-player --run-type warm --out .tmp/performance/team-player-details-warm.md
```

Esempio cold con login fuori dalla finestra misurata:

```bash
npm run android:perf:maestro -- --setup-flow .maestro/performance/setup-authenticated-home.yml --flow .maestro/performance/team-player-details.yml --scope team-player --run-type cold --out .tmp/performance/team-player-details-cold.md
```

Le metriche app-specific emesse dai moduli team/player usano
`perf:open:summary` e includono conteggi utili come
`matchesCount`, `statisticsRowsCount`, `rosterRowsCount`, `playersCount`,
`overviewRowsCount`, `ratingsCount`, `superpowersCount` e `formRowsCount`, in
base al modulo.

Baseline automatizzata 2026-05-10: tre warm run Android dev sono disponibili in
`.tmp/performance/baseline-51-52-53/team-player-details-warm-*.md`. Mediane
principali: team overview `490ms`, matches `917ms`, statistics `409ms`,
formations `986ms`, roster `980ms`; player synopsis `767ms`, statistics
`409ms`, form `720ms`.

### Flow Maestro performance match

Da BUNDLE-53 esistono flow performance dedicati al dominio Match:

- `.maestro/performance/match-completed-detail.yml`
- `.maestro/performance/match-upcoming-detail.yml`

I flow usano gli stessi selector e dati E2E dei P0 match, ma restano separati
dai release gate. Il flow completed apre un fixture completato e visita
Events, Statistics, Formations e Ball Coordinates. Il flow upcoming apre un
fixture futuro e visita Compare, Analysis, Officials e Combined Formations.
La metrica principale resta il log app-specific `perf:open:summary`.

Esempi warm:

```bash
npm run android:perf:maestro -- --flow .maestro/performance/match-completed-detail.yml --scope match-completed --run-type warm --out .tmp/performance/match-completed-detail-warm.md
npm run android:perf:maestro -- --flow .maestro/performance/match-upcoming-detail.yml --scope match-upcoming --run-type warm --out .tmp/performance/match-upcoming-detail-warm.md
```

Esempi cold con login fuori dalla finestra misurata:

```bash
npm run android:perf:maestro -- --setup-flow .maestro/performance/setup-authenticated-home.yml --flow .maestro/performance/match-completed-detail.yml --scope match-completed --run-type cold --out .tmp/performance/match-completed-detail-cold.md
npm run android:perf:maestro -- --setup-flow .maestro/performance/setup-authenticated-home.yml --flow .maestro/performance/match-upcoming-detail.yml --scope match-upcoming --run-type cold --out .tmp/performance/match-upcoming-detail-cold.md
```

Il report `--scope match` raggruppa automaticamente i moduli
`match.completed.events`, `match.completed.statistics`,
`match.completed.formations`, `match.completed.coordinates`,
`match.upcoming.compare`, `match.upcoming.analysis`,
`match.upcoming.officials` e `match.upcoming.combinedFormations`.
Usare `--scope match-completed` o `--scope match-upcoming` quando vuoi
separare i due stati del fixture.

Baseline automatizzata 2026-05-10: i report
`match-completed-detail-warm-1..3.md` e
`match-upcoming-detail-cold-smoke.md` sono disponibili in
`.tmp/performance/baseline-51-52-53/`. Mediane completed: events `411ms`,
statistics `500ms`, formations `960ms`, coordinates `1253ms` (`status=empty`).
Cold-smoke upcoming: compare `297ms`, analysis `1007ms`, officials `1142ms`,
combined formations `1776ms`.

### Pilot Flashlight release-like

Da BUNDLE-54 il repo ha un runner dedicato per provare Flashlight sui flow
Maestro performance gia' stabilizzati:

```bash
npm run android:perf:flashlight -- --setup-flow .maestro/performance/setup-authenticated-home.yml --flow .maestro/performance/homepage-duels.yml --scope duels --module homepage.duels --run-type warm --duration-ms 15000 --iteration-count 3 --out-dir .tmp/performance/flashlight/duels-warm-auth
```

Il runner mantiene separate le metriche:

- Flashlight produce il JSON da aprire con `flashlight report`;
- il runner Maestro interno continua a generare report Markdown app-specific
  dai marker `perf:*:summary`;
- il summary del pilot documenta comando, artifact e blocchi.

Decisione BUNDLE-54: non estendere Flashlight a tutti i moduli e non usarlo
come gate CI finche' un pilot locale release-like non produce sia JSON
Flashlight sia almeno un record app-specific `perf:*:summary` parseabile.
Usarlo prima su Duels warm, poi Today cold/warm o un flow leagues pesante.

Esito locale 2026-05-10: `flashlight --help`, `maestro --help` e
`npm run android:doctor` sono verdi. Il pilot Duels con setup autenticato arriva
fino a `duelsTeams.scroll` e genera JSON Flashlight degradato in
`.tmp/performance/flashlight/duels-warm-auth/`, ma i report app-specific hanno
`Parsed records: 0`. La causa osservata e' che in variante release-like i marker
`perf:*:summary` passano da `logger.info`, che non scrive su console quando il
logger e' in modalita produzione. Il blocco corrente e' quindi la mancanza di
un canale release-like osservabile per i marker performance, non Flashlight o
Maestro.

## Workflow consigliato

### Roadmap automazione

La raccolta manuale resta utile per controlli rapidi, ma non deve essere il metodo principale per tutti i moduli.
La roadmap operativa per automatizzare raccolta log, report e flow Maestro vive in:

- `docs/codex/performance-automation-roadmap.md`
- `docs/codex/performance-bundle-thread-prompt.md`
- `docs/codex/bundles/bundle-49-performance-automation-foundation.md`

Regola pratica: da qui in avanti ogni nuova automazione performance va affrontata con un bundle dedicato, preferibilmente un thread per bundle.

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
- baseline Android emulator raccolta il `2026-05-03`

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

- ha log `perf:open` e baseline Android emulator raccolta il `2026-05-03`
- prima del profiling avanzato conviene confermare i numeri con una seconda sessione ordinata

### Cosa controllare

- `openMs`
- `matchesCount`
- `leaguesCount`
- fluidita scroll
- fluidita quando apri/chiudi le leghe
- eventuali rallentamenti nel rendering delle card

### Procedura minima

1. avvia l'app su Android emulator
2. entra in `Today`
3. annota il valore `perf:open:summary`
4. scorri tutto il contenuto
5. apri e chiudi alcune sezioni
6. annota eventuali scatti, ritardi o blocchi
7. ripeti per `3` run cold e `3` warm

### Prossima azione consigliata

Prima di ottimizzare davvero `Today`, fare una seconda sessione di conferma.
Se i numeri restano vicini a `1.5-1.9s`, iniziare da rendering/liste prima di fare interventi piu invasivi sul backend.

## Procedura pratica - HOMEPAGE-DUELS / PRICE / ACCOUNT

### Stato attuale

- telemetria minima `perf:open` aggiunta per Duels, Price e Account
- i log usano lo stesso formato sintetico degli altri moduli: `perf:open:summary`
- Duels ha una baseline cold iniziale raccolta il `2026-05-05`
- Price e Account non hanno ancora baseline Android emulator

### Baseline Duels Android emulator - 2026-05-05

Duels wizard open:

- cold: media `438ms`, mediana `366ms`, range `323-625ms`, `3` run
- warm: media `56ms`, mediana `45ms`, range `43-81ms`, `3` run
- carico osservato in apertura: `22` leghe, step iniziale `1`, `0` team caricati

Lettura pratica:

- l'apertura del wizard Duels e buona
- in warm e molto veloce e stabile
- i fetch team dopo la selezione lega sembrano rapidi nei log raccolti, circa `170-230ms`
- il tempo totale fino allo step `5` non va usato come metrica performance, perche include il tempo umano di scelta tra leghe e squadre
- la telemetria ora resetta il timer a ogni focus della schermata, quindi i warm run sono tracciabili correttamente
- prossima azione: chiudere Duels come baseline ok e passare a Price

### Comandi log consigliati

```bash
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

Oppure, se vuoi pulire i log prima di partire:

```bash
node ./scripts/android-logcat-perf.cjs duels --clear
node ./scripts/android-logcat-perf.cjs price --clear
node ./scripts/android-logcat-perf.cjs account --clear
node ./scripts/android-logcat-perf.cjs leagues --clear
node ./scripts/android-logcat-perf.cjs team-player --clear
node ./scripts/android-logcat-perf.cjs match --clear
node ./scripts/android-logcat-perf.cjs match-completed --clear
node ./scripts/android-logcat-perf.cjs match-upcoming --clear
```

### Report automatico dai log

Da BUNDLE-49 in poi i valori `perf:*:summary` e `search:summary` non vanno piu calcolati a mano.
Usare il report parser per trasformare log raccolti o logcat live in riepiloghi Markdown o JSON.

Per un file di log gia raccolto:

```bash
npm run android:perf:report -- --input .tmp/performance/duels-cold.log --scope duels --module homepage.duels --run-type cold --out .tmp/performance/duels-cold.md
```

Per leggere da `stdin`:

```bash
npm run android:perf:report -- --input - --scope duels --module homepage.duels --run-type warm --format json < .tmp/performance/duels-warm.log
```

Per raccogliere direttamente da Android logcat:

```bash
npm run android:perf:report -- --stream --scope duels --clear --module homepage.duels --run-type warm --out .tmp/performance/duels-warm.md
```

Lo stream termina con `Ctrl+C`, oppure con opzioni come `--duration-ms 30000` o `--max-records 3`.
Il report indica valori grezzi, numero run, media, mediana, range e conteggio degli stati.
Gli output locali devono restare sotto `.tmp/performance/` o altro percorso ignorato dal repo.

### Cosa annotare

- valore `openMs`
- `status`: `success`, `empty`, `error` o `disabled`
- conteggi specifici del modulo, per esempio `leaguesCount`, `teamsCount`, `plansCount`, `menuItemsCount`
- note visive: scroll fluido, caricamenti evidenti, tap lenti, schermata che cambia dopo il primo render

### Ordine consigliato

1. `HOMEPAGE-DUELS`
2. `HOMEPAGE-PRICE`
3. `HOMEPAGE-ACCOUNT`

Per ogni modulo fare `3` run cold e `3` run warm, come gia fatto per Home e Today.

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

- usare gli E2E release gate come metrica principale di performance
- benchmark sofisticati troppo presto
- ottimizzazioni grandi senza baseline
- giudizi basati solo sul web

## Tabella di monitoraggio

Aggiornare con dati sintetici e reali.
Meglio pochi numeri credibili che tanti numeri poco chiari.

| Modulo                             | Baseline attuale                                                                                                                     | Colli di bottiglia / note                                                                                                           | Prossima azione                                                                                             | Stato |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ----- |
| HOMEPAGE-HOME                      | Android emulator 2026-05-03: cold TTI media `741ms`; warm primo ingresso media `507ms`; ricerca tipica cold `504ms` senza outlier.   | Ricerca con outlier: `4670ms` cold iniziale e `1921ms` warm. Aggiungere `250ms` circa al log ricerca per stimare il percepito.      | Confermare con seconda sessione; se gli outlier restano, indagare query/rete/cache prima della UI.          | 🟢    |
| HOMEPAGE-TODAY                     | Android emulator 2026-05-03: cold open media `1895ms`; warm open media `1509ms`; `72` match e `20` leghe.                            | Schermata piu pesante della Home; possibili costi da `ScrollView`, grouping/sorting, immagini, `BlurView`, tracking `onLayout`.     | Confermare baseline; poi valutare render iniziale, lista/virtualizzazione e riduzione lavoro sopra la fold. | 🟡    |
| HOMEPAGE-DUELS                     | Android emulator 2026-05-05: cold open media `438ms`; warm open media `56ms`; `22` leghe.                                            | Apertura wizard buona; warm molto veloce. Il tempo fino allo step `5` include scelte umane e non va usato come metrica apertura.    | Baseline completata; passare a `HOMEPAGE-PRICE`.                                                            | 🟢    |
| HOMEPAGE-PRICE                     | Telemetria `perf:open` pronta; baseline Android emulator non ancora raccolta.                                                        | Il modulo puo essere `disabled`; in quel caso misurare comunque `status=disabled` come apertura tab.                                | Raccogliere `3` cold + `3` warm con `npm run android:logs:perf:price`.                                      | 🟡    |
| HOMEPAGE-ACCOUNT                   | Telemetria `perf:open` pronta; baseline Android emulator non ancora raccolta.                                                        | Dipende da profilo/account, preferenze, biometria e flag paese; non includere login nel tempo del modulo.                           | Raccogliere `3` cold + `3` warm con `npm run android:logs:perf:account`.                                    | 🟡    |
| LEAGUES-MATCHDAY                   | Android emulator dev 2026-05-09 via Expo Go: cold smoke `969ms`, warm smoke `6104ms`; dev cached cold-smoke 2026-05-10 median `0ms`. | Conteggi `fixturesCount` e `roundsCount`; i `0ms` del 2026-05-10 indicano stato gia' idratato/cached, non release-like.             | Confermare con BUNDLE-54 release-like o con cold dati piu pulito prima di ottimizzare.                      | 🟢    |
| LEAGUES-STANDINGS                  | Android emulator dev 2026-05-10 value-surfaces cold-smoke: median `0ms`, range `0-1ms`, `status=success`.                            | Conteggi `rowsCount` e `prefetchTeamsCount`; prefetch team resta fuori dalle ottimizzazioni di questo bundle.                       | Confermare con BUNDLE-54 release-like o con cold dati piu pulito prima di ottimizzare.                      | 🟢    |
| LEAGUES-TEAMS                      | Android emulator dev 2026-05-10 value-surfaces cold-smoke: median `0ms`, range `0-0ms`, `status=success`.                            | Conteggio `teamsCount`; tab assente per domestic cup o flag disabilitati.                                                           | Confermare con BUNDLE-54 release-like o con cold dati piu pulito prima di ottimizzare.                      | 🟢    |
| LEAGUES-STATISTICS                 | Android emulator dev 2026-05-10 value-surfaces cold-smoke: median `0ms`, range `0-0ms`, `status=success`.                            | Conteggi `itemsCount`, `categoriesCount`, `failedCategoriesCount`; il flow cambia da teams a players.                               | Confermare con BUNDLE-54 release-like o con cold dati piu pulito prima di ottimizzare.                      | 🟢    |
| LEAGUES-PERFORMANCE                | Android emulator dev 2026-05-10 value-surfaces cold-smoke: median `0ms`, range `0-0ms`, `status=success`.                            | Conteggio `rowsCount`; fullscreen/orientation fuori scope per questa baseline open.                                                 | Confermare con BUNDLE-54 release-like o con cold dati piu pulito prima di ottimizzare.                      | 🟢    |
| LEAGUES-REFEREE                    | Android emulator dev 2026-05-10 value-surfaces cold-smoke: median `0ms`, range `0-0ms`, `status=success`.                            | Conteggi `refereesCount` e `resultsRefereesCount`; dettaglio arbitro non release-facing.                                            | Confermare con BUNDLE-54 release-like o con cold dati piu pulito prima di ottimizzare.                      | 🟢    |
| LEAGUES-QUOTES                     | Android emulator dev 2026-05-10 value-surfaces cold-smoke: mean `18473.4ms`, median `21601ms`, range `10716-24018ms`.                | Conteggi `matchesCount`, `marketsCount`, `oddsCount`; run su fixture `19427218`, market `11`, odd reale disponibile.                | Confermare con altri mercati/fixture o BUNDLE-54 prima di dedurre ottimizzazioni.                           | 🟢    |
| LEAGUES-PREDICTIONS                | Flow attraversato nel cold-smoke 2026-05-10, ma il report non ha prodotto una riga parsata dedicata.                                 | Conteggi `fixturesCount`, `completedFixturesCount`, `roundsCount`; card prediction aperte dal flow sul fixture configurato.         | Verificare emissione/parsing `leagues.predictions` in un run mirato.                                        | 🟡    |
| TEAM-OVERVIEW                      | Android emulator dev 2026-05-10 warm x3: median `490ms`, range `361-680ms`, `status=success`.                                        | Conteggi `performanceHighlightsCount`, `leadersCount`, `insightsCount`; scope competizione incluso nelle metriche.                  | Confermare con cold/release-like prima di ottimizzare.                                                      | 🟢    |
| TEAM-MATCHES                       | Android emulator dev 2026-05-10 warm x3: median `917ms`, range `867-1248ms`, `status=success`.                                       | Conteggi `matchesCount`, `nextMatchIndex` e `seasonName`; non includere tempo di navigazione/search Home.                           | Confermare con cold/release-like prima di ottimizzare.                                                      | 🟢    |
| TEAM-STATISTICS                    | Android emulator dev 2026-05-10 warm x3: median `409ms`, range `382-413ms`, `status=success`.                                        | Conteggi `statisticsRowsCount`, `leagueRowsCount`, `shotRowsCount`; heatmap inclusa nella readiness iniziale.                       | Confermare con cold/release-like prima di ottimizzare.                                                      | 🟢    |
| TEAM-ROSTER                        | Android emulator dev 2026-05-10 warm x3: median `980ms`, range `617-1127ms`, `status=success`.                                       | Conteggi `rosterRowsCount`, `visiblePlayersCount`, `coachCount`; `status=disabled` se il flag roster e spento.                      | Confermare con cold/release-like prima di ottimizzare.                                                      | 🟢    |
| TEAM-FORMATIONS                    | Android emulator dev 2026-05-10 warm x3: median `986ms`, range `693-1063ms`, `status=success`.                                       | Conteggi `playersCount`, `rowsCount` e formazione; `status=disabled` se il flag formations e spento.                                | Confermare con cold/release-like prima di ottimizzare.                                                      | 🟢    |
| PLAYER-SYNOPSIS                    | Android emulator dev 2026-05-10 warm x3: median `767ms`, range `741-948ms`, `status=success`.                                        | Conteggi `overviewRowsCount`, `ratingsCount`, `superpowersCount`, `prosCount`, `consCount` e card sintetiche.                       | Confermare con cold/release-like prima di ottimizzare.                                                      | 🟢    |
| PLAYER-STATISTICS                  | Android emulator dev 2026-05-10 warm x3: median `409ms`, range `382-413ms`, `status=success`.                                        | Conteggi `statisticsRowsCount`, `highlightedKeysCount`, filtro, per90 e ruolo goalkeeper.                                           | Confermare con cold/release-like prima di ottimizzare.                                                      | 🟢    |
| PLAYER-FORM                        | Android emulator dev 2026-05-10 warm x3: median `720ms`, range `645-774ms`, `status=success`.                                        | Conteggio `formRowsCount`; se manca il team associato il log resta misurabile con `status=empty`.                                   | Confermare con cold/release-like prima di ottimizzare.                                                      | 🟢    |
| MATCH-COMPLETED-EVENTS             | Android emulator dev 2026-05-10 warm x3: median `411ms`, range `406-499ms`, `status=success`.                                        | Conteggi `eventsCount`, `visibleEventsCount`, eventi per periodo e `sectionsCount`; stato `success`, `empty`, `error` o `disabled`. | Confermare con cold/release-like prima di ottimizzare.                                                      | 🟢    |
| MATCH-COMPLETED-STATISTICS         | Android emulator dev 2026-05-10 warm x3: median `500ms`, range `457-550ms`, `status=success`.                                        | Conteggio `statisticsRowsCount`; schermata misurabile anche quando le statistiche sono vuote.                                       | Confermare con cold/release-like prima di ottimizzare.                                                      | 🟢    |
| MATCH-COMPLETED-FORMATIONS         | Android emulator dev 2026-05-10 warm x3: median `960ms`, range `814-1055ms`, `status=success`.                                       | Conteggi `lineupsRowsCount`, `statisticsRowsCount`, `playersCount`, `substitutionsCount` e formazioni home/away.                    | Confermare con cold/release-like prima di ottimizzare.                                                      | 🟢    |
| MATCH-COMPLETED-BALL-COORDINATES   | Android emulator dev 2026-05-10 warm x3: median `1253ms`, range `1094-1339ms`, `status=empty`.                                       | Conteggi `coordinatePointsCount` e `shotsCount`; include `tableMissing` e filtro team corrente.                                     | Confermare con fixture che abbia coordinate complete prima di ottimizzare.                                  | 🟡    |
| MATCH-UPCOMING-COMPARE             | Android emulator dev 2026-05-10 cold-smoke: `297ms`, `status=success`.                                                               | Conteggi per mode classic/statistics: `marketsCount`, `outcomesCount`, `statCardsCount`, `categoriesCount` e match giocati.         | Raccogliere warm x3 o release-like prima di ottimizzare.                                                    | 🟢    |
| MATCH-UPCOMING-ANALYSIS            | Android emulator dev 2026-05-10 cold-smoke: `1007ms`, `status=success`.                                                              | Conteggi `homeMatchesCount`, `awayMatchesCount`, `availableStatsCount`, `comboOptionsCount` e mercato/statistica selezionati.       | Raccogliere warm x3 o release-like prima di ottimizzare.                                                    | 🟢    |
| MATCH-UPCOMING-OFFICIALS           | Android emulator dev 2026-05-10 cold-smoke: `1142ms`, `status=success`.                                                              | Conteggi `officialsCount`, `homePlayersCount`, `awayPlayersCount`, `unavailablePlayersCount` e flag `isOfficialLineup`.             | Raccogliere warm x3 o release-like prima di ottimizzare.                                                    | 🟢    |
| MATCH-UPCOMING-COMBINED-FORMATIONS | Android emulator dev 2026-05-10 cold-smoke: `1776ms`, `status=success`.                                                              | Conteggi `playersCount`, `homePlayersCount`, `awayPlayersCount`, `formationSectionsCount`, `statsReady` e `hasStatsData`.           | Raccogliere warm x3 o release-like prima di ottimizzare.                                                    | 🟢    |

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
