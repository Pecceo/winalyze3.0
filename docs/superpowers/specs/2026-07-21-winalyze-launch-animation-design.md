# WinAlyze — Launch animation “Decision Channel Refined”

**Data:** 2026-07-21

**Stato:** direzione visiva e specifica scritta approvate dall’utente il 2026-07-21

**Canvas:** [Superdesign — WinAlyze launch identity](https://superdesign.dev/teams/6fea0353-a06c-4bfc-a779-7b8714da8916/projects/2b04ae23-2293-4325-b885-6d7e959163be)

## 1. Supersessione

Questa specifica sostituisce integralmente:

- `docs/superpowers/specs/2026-07-17-brand-splash-redesign-design.md`;
- `docs/superpowers/specs/2026-07-21-app-opening-rebrand-design.md`;
- `docs/superpowers/plans/2026-07-21-app-opening-rebrand.md`.

Il vecchio marchio “Signal Fold”, l’area chart, la freccia separata, i terminali arrotondati,
la semantica “Victory Draw” e la sequenza unica da circa 1,32 secondi sono ritirati. Il codice
parzialmente implementato resta materiale di migrazione, non una restrizione progettuale.

## 2. Obiettivo e perimetro

L’opening deve raccontare, in modo proprietario e senza iconografia da bookmaker:

`dato grezzo → analisi → individuazione dell’intervallo → decisione WinAlyze`.

Il lavoro comprende:

- nuovo monogramma vettoriale e relative riduzioni;
- Full Launch, Compact Launch e Reduced Motion;
- splash nativo statico coerente con il primo frame React Native;
- coordinamento con bootstrap, font, autenticazione e route finale;
- aggiornamento di app icon, adaptive icon, favicon e superfici che usano il vecchio logo;
- migrazione dei componenti brand già presenti.

Non comprende il redesign delle schermate di autenticazione o della homepage. L’opening deve
consegnare l’utente all’interfaccia esistente, già montata e correttamente risolta.

## 3. Direzione creativa approvata

### 3.1 Concetto

Il marchio si chiama **Decision Channel Refined**. La W non deriva da un font: è costruita da
due masse asimmetriche separate da un intervallo controllato.

- Massa sinistra: evidenza/modello.
- Intervallo centrale: differenza misurata tra modello e mercato.
- Massa destra: decisione/mercato.
- Terminale destro: l’asta parte a pieno peso dalla valle, si rastrema progressivamente da circa
  20,6 a 11,7 unità e si risolve nella freccia piena, senza scavi, sovrapposizioni o triangoli
  applicati.

La prima asta è intenzionalmente più bassa. Il suo taglio termina circa 5,5 unità sopra il nodo
centrale: il modello entra in scena come informazione, mentre la massa destra possiede la
direzione finale.

La freccia significa qualità decisionale, individuazione dell’edge e progressione dell’analisi.
Non significa profitto garantito.

### 3.2 Geometria canonica

Master: `viewBox="0 0 160 100"`. Le due forme sono riempimenti pieni nello stesso colore.

```svg
<!-- Evidenza / modello -->
<path d="M17 38 L31 34 L48 68 L68 40 L80 43 L53 88 L39 89 L36 84 Z" />

<!-- Decisione / mercato + freccia integrata -->
<path d="M84 45 L102 70 L129.2 29.2 L127 27.8 L145 14
         L141.3 36.4 L139.1 35 L110 89 L96 89 L93 84 L77 57 Z" />
```

Master versionato:
`docs/superpowers/specs/assets/2026-07-21-decision-channel-refined.svg`.

Vincoli ottici:

- intervallo minimo tra le masse: circa 4 unità nel master;
- taglio della prima asta: `y=34–38`, circa 5,5 unità sopra il nodo centrale;
- asta destra: circa 20,6 unità alla valle e 11,7 unità subito prima della testa;
- testa della freccia: circa `1,43×` la larghezza terminale dell’asta;
- terminali netti e micro-smussi geometrici; nessun round cap o round join nel marchio risolto;
- a 128, 48 e 24 px la W, il gap e la freccia devono restare leggibili in monocromia;
- a 24 px si usa la geometria canonica approvata, senza dettagli aggiuntivi;
- a 16 px si usa un master ottico dedicato solo per favicon/fallback, non uno scale meccanico.

Sono vietati: canale negativo a forma di freccia, chevron, arrowhead separato, area chart,
gradienti, glow permanenti, effetto crypto, simboli monetari e semantica di vincita certa.

### 3.3 Palette e tipografia

| Token          | Valore                   | Uso                                        |
| -------------- | ------------------------ | ------------------------------------------ |
| Absolute Black | `#030604`                | splash nativo, overlay e primo frame       |
| Obsidian       | `#07100D`                | profondità statica minima                  |
| Win Green      | `#19C37D`                | marchio risolto e accento persistente      |
| Signal Lime    | `#B8F35A`                | punto, tracer, scan e value-gap temporanei |
| Chalk          | `#F5F7FA`                | wordmark                                   |
| Chalk 62       | `rgba(245,247,250,0.62)` | payoff                                     |
| Chalk 12       | `rgba(245,247,250,0.12)` | geometrie dormienti                        |

Il marchio finale è interamente Win Green; il lime appartiene soltanto al dato in movimento.
Il wordmark è `WinAlyze` in Sora SemiBold, Chalk, senza “A” verde. Il payoff è esattamente
`L’analisi prima della giocata.` in Sora Regular, Chalk 62, più piccolo e con tracking moderato.
Nessun font sci-fi, gaming o racing.

## 4. Splash nativo e asset statici

Il frame nativo deve essere un campo uniforme `#030604` senza anticipare il marchio finale.
La configurazione `expo-splash-screen` usa uno splash background-only; l’immagine viene rimossa.
Se una piattaforma richiede un drawable per l’icona animata di sistema, il drawable è trasparente.
Il primo frame React Native usa lo stesso colore esatto.

Il native splash viene nascosto soltanto dopo che `LaunchAnimationScreen` ha montato e disposto
il frame nero iniziale. Non aspetta bootstrap, font o auth. Il vecchio `MIN_LOADING_MS` viene
eliminato.

Asset da aggiornare:

- `assets/images/icon.png`: mark Win Green su Absolute Black, margine sicuro minimo 18%;
- `assets/images/adaptive-icon.png`: foreground trasparente con il mark;
- `assets/images/favicon.png`: master ottico ridotto;
- `assets/images/splash-icon.png`: non più referenziato e rimosso dopo la rigenerazione delle
  risorse native;
- `app.json`: splash e adaptive background `#030604`;
- risorse Android native tracciate: `colors.xml`, temi, status bar e splash background devono
  usare `#030604`, senza valori bianchi residui.

## 5. Storyboard Full Launch

Durata attiva massima: **3,78 secondi**. Se l’app non è pronta, la motion termina e il lockup
statico resta in hold; il tempo di attesa non riavvia né allunga la sequenza attiva.

| Tempo       | Stato    | Azione                                                                                                                                  |
| ----------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `0.00–0.08` | idle     | Absolute Black, nessun elemento.                                                                                                        |
| `0.08–0.22` | signal   | Punto lime da 1,5 a 3 px, opacity controllata.                                                                                          |
| `0.16–0.42` | signal   | Un solo anello di scansione, sottile e senza blur.                                                                                      |
| `0.45–0.72` | analysis | Arco parziale e tick radiale suggeriscono precisione/target.                                                                            |
| `0.72–1.02` | analysis | Cinque segmenti incernierati suggeriscono una cucitura del pallone; mai un’icona completa.                                              |
| `1.02–1.32` | analysis | La stessa topologia si distende in due traiettorie: modello e riferimento mercato.                                                      |
| `1.32–1.56` | analysis | Gli endpoint divergono; un misuratore minimo evidenzia il value gap.                                                                    |
| `1.56–1.82` | collapse | Geometrie e tracer si ritraggono nel punto originario.                                                                                  |
| `1.82–2.00` | silence  | Pausa intenzionale di 180 ms, punto quasi spento.                                                                                       |
| `2.00–2.10` | monogram | Il punto si riaccende nel futuro intervallo centrale della W.                                                                           |
| `2.10–2.50` | monogram | Il rail evidenza si disegna verso sinistra e acquista massa nella forma approvata.                                                      |
| `2.14–2.72` | monogram | Il rail decisione attraversa la seconda valle; nell’ultimo terzo l’asta si rastrema fino a 11,7 unità e si risolve nella freccia piena. |
| `2.67–2.80` | monogram | Tre micro-segmenti quadrati continuano il vettore e scompaiono.                                                                         |
| `2.78–3.08` | brand    | Wordmark: opacity e translateY `4→0`, come blocco unico.                                                                                |
| `3.02–3.25` | brand    | Payoff in dissolvenza, sempre secondario.                                                                                               |
| `3.25–3.47` | hold     | Lockup nitido e fermo.                                                                                                                  |
| `3.47–3.78` | exit     | Payoff sparisce per primo; lockup sale 8–12 px e l’overlay crossfada sulla route risolta.                                               |

Il punto lime è l’unico protagonista continuo. Target, cuciture e grafico sono letture momentanee
delle stesse primitive, non tre illustrazioni in sequenza.

Il passaggio dalla centerline al mark pieno deve far percepire che l’asta **diventa** la freccia.
Non deve esistere alcun frame con un triangolo staccato o una freccia scavata.

## 6. Compact Launch e Reduced Motion

### 6.1 Compact Launch

Durata nominale: **1,35 secondi**.

| Tempo       | Azione                                         |
| ----------- | ---------------------------------------------- |
| `0.00–0.12` | Punto e singolo scan ring.                     |
| `0.10–0.62` | Evidenza e decisione nascono dal gap centrale. |
| `0.54–0.72` | L’asta si risolve nella freccia; micro-trail.  |
| `0.64–0.88` | Wordmark; payoff omesso.                       |
| `0.88–1.02` | Hold minimo del lockup.                        |
| `1.02–1.35` | Handoff alla route già risolta.                |

La Compact non riproduce target, pallone, doppia traiettoria o pausa narrativa. Se la readiness
arriva dopo `1.02`, il lockup resta statico finché può uscire; nessuna animazione loop o ritardo
aggiuntivo artificiale.

### 6.2 Reduced Motion

La preferenza OS è tri-state: `{ resolved, reduceMotion }`. Nessuna timeline parte finché
`resolved` non è vero; l’hook non assume più `false` come stato iniziale.

Quando Reduce Motion è attivo:

- mark statico: fade di 120 ms;
- wordmark: sola opacity per 140 ms;
- crossfade alla route: 180 ms;
- niente path travel, morph percettivo, scan, trail, luminance pulse, scale, translate o haptic;
- durata attiva normale: 440 ms; sempre inferiore a 900 ms.

Se la route non è pronta, rimane un lockup statico accessibile, senza movimento.
Se la lettura OS fallisce o supera il timeout previsto, il fallback conservativo è
`reduceMotion=true`. Se Reduce Motion viene attivato mentre una Full/Compact è in corso, la
macchina cancella playhead e trail, risolve immediatamente nel lockup statico e usa l’exit breve
appena la route è pronta. Disattivarlo durante lo stesso avvio non riavvia la storia.

## 7. Selezione Full/Compact

Un hook dedicato legge una chiave AsyncStorage versionata:

```ts
export const OPENING_STORY_VERSION = 'decision-channel-refined-v1';
export const OPENING_STORAGE_KEY = 'winalyze.opening.story';
```

- valore assente o diverso: Full;
- valore uguale: Compact;
- errore di lettura: Compact, per evitare replay lunghi ripetuti;
- scrittura del valore: soltanto dopo il completamento corretto della Full;
- unmount/interruzione prima del completamento: nessuna scrittura;
- major rebrand/onboarding futuro: bump della costante o trigger esplicito;
- ritorno dal background senza remount: nessun replay.

La modalità e la preferenza Reduce Motion devono essere risolte prima di avviare la timeline.
Durante questa brevissima risoluzione il frame resta Absolute Black.

## 8. Readiness, autenticazione e handoff

La motion inizia indipendentemente dalla readiness; soltanto l’uscita è gated. Il contratto è:

```ts
ready =
  bootstrapReady &&
  fontsLoaded &&
  openingModeResolved &&
  reduceMotionResolved &&
  navigationAuthReady &&
  routeGuardState === 'settled' &&
  destinationFrameReady;
```

`navigationAuthReady` significa sessione Supabase risolta e preferenze biometriche risolte.
Il caricamento del profilo non ne fa parte: una fetch profilo lenta non deve trattenere l’opening.
Le schermate destinazione gestiscono autonomamente i propri dati e skeleton.

`useAuthNavigationGuard` espone `waiting | redirecting | settled`. `router.replace()` non rende
subito la route pronta: lo stato diventa `settled` soltanto quando i segmenti osservati coincidono
con la destinazione finale.

`destinationFrameReady` diventa vero dopo almeno un frame renderizzato dalla destinazione finale.
Un resolver puro condiviso da `app/index.tsx` e dal guard evita il giro attuale
`/homepage → /auth/login`.

Regole di destinazione:

- utente anonimo: `/auth/login`;
- sessione valida e biometria sbloccata: `/homepage/`;
- deep link di conferma/reset e route anonime già consentite: vengono preservati;
- nessuna homepage intermedia deve diventare visibile prima del redirect al login.

La route finale e i provider sono montati sotto l’overlay prima dell’exit. L’handoff è route-
agnostic: payoff out, lockup lift, overlay opacity `1→0`. Non richiede animazioni specifiche della
login o della homepage.

Il prompt biometrico post-login viene differito fino a `openingCompleted`, così un alert di sistema
non interrompe il racconto.

In caso di bootstrap error, la macchina cancella le animazioni e mostra subito
`BootstrapErrorScreen` sullo stesso fondo scuro. Il retry nella stessa sessione non riproduce la
Full dall’inizio; usa lo stato statico/Compact fino alla readiness.

## 9. Architettura e state machine

### 9.1 Componenti

- `LaunchCoordinator`: integra bootstrap, font, modalità, accessibilità, auth e route guard;
  controlla splash hide e callback exactly-once.
- `LaunchAnimationScreen`: overlay responsive e composizione del lockup; nessuna logica auth.
- `AnimatedDataSequence`: signal, scan, precisione, cuciture, doppia traiettoria, value gap e
  collapse.
- `WinalyzeMark`: SVG statico puro con i due path canonici; riutilizzabile fuori dall’opening.
- `AnimatedWinalyzeMark`: componente opening-specifico per tracer, acquisizione di massa e
  risoluzione della freccia; vive in `src/app-lib/root-layout/opening/**`.
- `AnimatedWordmark`: wordmark, payoff e uscita coordinata.
- `useOpeningMode`: persistenza versionata Full/Compact.
- `useReducedMotionPreference`: preferenza OS tri-state.
- `launchMachine.ts`: reducer puro ed eventi della state machine.
- `launchTimings.ts`: timing, easing e lunghezze dei path centralizzati.

`app/_layout.tsx` resta un composer sottile. La logica vive in
`src/app-lib/root-layout/opening/**`; i primitive brand restano in `src/shared/brand/**` e non
dipendono da auth, router o feature.

L’overlay è un sibling persistente del sottoalbero provider/app, non il contenuto alternativo dei
rami bootstrap `pending/ready`. In questo modo non rimonta quando il bootstrap diventa ready. Il
sottoalbero destinazione viene montato appena le sue dipendenze minime sono disponibili e resta
coperto fino a `destinationFrameReady`.

### 9.2 Stati ed eventi

```text
booting → idle → signal → analysis → collapse → silence
        → monogram → brand → hold → exit → completed
```

Eventi minimi: `RESOLVE_MODE`, `RESOLVE_MOTION`, `START`, `APP_READY`, `STORY_FINISHED`,
`EXIT_FINISHED`, `ERROR`, `CANCEL`.

`APP_READY` può arrivare in qualunque momento. Se arriva prima di `hold`, viene memorizzato; se
arriva dopo, avvia l’exit. `onAnimationComplete` è protetto da un ref one-shot e viene chiamato
solo dopo `EXIT_FINISHED`.

## 10. Strategia motion e performance

Non si interpolano stringhe SVG `d` frame per frame. Target, cuciture, traiettorie e centerline
sono path/segmenti fissi; si animano soltanto:

- `strokeDashoffset` con lunghezze precalcolate;
- opacity;
- transform/matrix;
- clip width o segment reveal;
- stroke width limitatamente alla transizione tracer→massa.

Il mark finale è sempre composto dai due path pieni canonici. Durante gli ultimi 60–90 ms del
disegno, le centerline allineate acquistano peso e crossfadano sui path pieni. L’arrowhead può
avere primitive tecniche interne all’animazione, ma non deve mai apparire separato e il frame
risolto resta una singola massa destra.

Budget:

- massimo circa 24 nodi SVG nella scena attiva;
- massimo 8–10 proprietà animate simultaneamente;
- nessun filtro SVG, blur, gradiente, shadow animata o particellare;
- Reanimated shared values sul thread UI;
- un shared value narrativo e uno per l’exit; callback JS soltanto ai boundary necessari;
- tutte le animazioni cancellate su unmount.

Easing:

- detection: `cubic-bezier(0.20, 0.70, 0.20, 1)`;
- trasformazione/analisi: `cubic-bezier(0.55, 0, 0.20, 1)`;
- collapse: `cubic-bezier(0.70, 0, 0.30, 1)`;
- mark draw: `cubic-bezier(0.33, 0, 0.15, 1)`;
- fades/exit: `cubic-bezier(0.40, 0, 0.20, 1)`.

Nessuna spring, bounce, elasticità o overshoot. Nessun haptic nella prima release: il momento è
una decisione analitica, non una celebrazione.

## 11. Lifecycle e accessibilità

- Cleanup di shared values, listener AccessibilityInfo, listener AppState e callback pendenti.
- Nessun `setState`, navigation replace o callback dopo unmount.
- `SplashScreen.hideAsync()` idempotente e protetto dagli errori.
- Un solo elemento accessibile per il lockup finale: label `WinAlyze`.
- Le primitive narrative sono nascoste allo screen reader.
- Il payoff non duplica l’annuncio del brand.
- Nessun flash rapido; un solo scan ring a bassa frequenza.
- Il layout usa un viewBox scalabile, portrait, safe area e dimensione mark massima controllata;
  nessun layout shift quando Sora diventa disponibile.
- Se Sora non è pronta all’inizio della fase brand, il mark statico resta in hold e il wordmark
  entra solo dopo `fontsLoaded`.

## 12. Migrazione del codice esistente

I file brand già implementati contengono ancora Signal Fold e vanno modificati, non duplicati:

- `markGeometry.ts`: viewBox 128, polyline, area e arrow helpers vengono sostituiti dai due path
  Decision Channel e dalle centerline/lunghezze necessarie;
- `WinalyzeMark.tsx`: rimuove area chart, round polyline, Mint arrow e pulse celebrativo;
- `src/shared/brand/AnimatedWinalyzeMark.tsx`: viene ritirato; il nuovo animatore opening-specifico
  sostituisce Victory Draw/spring con reveal dei due rail e freccia positiva integrata;
- `WinalyzeWordmark.tsx`: wordmark tutto Chalk; niente “A” verde;
- test esistenti: aggiornati sui nuovi path e sul nuovo contratto;
- `useReducedMotionPreference.ts`: ritorno tri-state;
- `useInitialLayoutLoading`: rimozione di `MIN_LOADING_MS` e dello splash hide;
- `LoadingScreen`: ritirato dopo audit importers;
- auth context/guard: aggiunta dei segnali `navigationAuthReady` e guard state;
- `app/index.tsx`: usa il resolver di destinazione condiviso, senza redirect intermedio;
- `AuthShell` e `HomeHeader`: sostituiscono il raster storico con il nuovo mark/wordmark senza
  modifiche di layout o contenuto; il raster non viene eliminato finché non restano consumer;
- app icon/splash e risorse native: sostituiti e sincronizzati.

## 13. Verifica

Test automatici:

- path canonici, viewBox, palette e master statico;
- state machine e mapping dei timing Full/Compact/Reduced;
- modalità Full al primo avvio, Compact ai successivi, bump versione, errori storage;
- preferenza Reduce Motion non risolta: nessuna timeline avviata;
- `ready=false`: hold; `ready=true`: exit una sola volta;
- callback exactly-once e nessuna callback dopo unmount;
- profile fetch lenta non blocca `navigationAuthReady`;
- route anonima, autenticata, confirm/reset e redirect intermedio coperto;
- bootstrap error e retry;
- splash hide soltanto dopo il layout dell’overlay;
- nessun haptic e nessun vecchio spinner.

Gates repository: `npm run lint`, `npm run typecheck`, test Jest focalizzati, quindi
`npm run verify` quando il workspace è stabile.

Verifica manuale:

- cold start iOS e Android; warm resume;
- Android meno performante con profilo frame/60 FPS;
- Full, Compact e Reduce Motion;
- sessione anonima, sessione valida e deep link auth;
- bootstrap/auth lenti e bootstrap error;
- 128/48/24 px, monocromia e app icon adaptive mask;
- nessun frame bianco in splash, status bar, navigation bar o handoff;
- nessun salto tipografico o route intermedia visibile.

## 14. Criteri di accettazione

Il lavoro è completo soltanto se:

- il marchio coincide con il master Decision Channel Refined approvato;
- la prima asta è accorciata e l’asta destra, rastremata fino a 11,7 unità, diventa la freccia
  piena;
- il punto lime resta il filo narrativo dell’intera Full;
- target, calcio e analisi non sembrano icone indipendenti;
- Full ≤3,78 s attivi, Compact nominale 1,35 s, Reduced Motion <0,90 s;
- Full/Compact sono selezionate e persistite correttamente;
- la route finale è già risolta prima dell’exit;
- un profilo lento non blocca l’opening;
- non esistono flash bianchi, layout shift, callback post-unmount o loop;
- il risultato regge in monocromia e a 24 px;
- nessun simbolo monetario, promessa di profitto o gesto celebrativo;
- 60 FPS sui dispositivi supportati e codice modulare, tipizzato e verificato.
