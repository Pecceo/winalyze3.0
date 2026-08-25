# Dichiarazioni privacy store — WinAlyze

Stato verificato: 2026-08-25. Questo documento descrive la build production
generata dal repository corrente. Va rivalidato prima di ogni release che
introduca SDK, analytics, pubblicità, notifiche, pagamenti o nuovi permessi.

## Evidenze applicative

- L'account richiede email, username, data di nascita e Paese/nazionalità; il
  profilo remoto conserva anche UID, piano e lingua.
- Supabase gestisce autenticazione e database. La password viene consegnata a
  Supabase Auth tramite TLS e non viene salvata in chiaro dall'app.
- Sentry è attivo in production per errori e crash. La configurazione imposta
  esplicitamente `sendDefaultPii: false` e l'app non assegna a Sentry UID o email;
  tuttavia l'SDK nativo Sentry 8.31.0 genera e trasmette un identificativo
  pseudonimo dell'installazione insieme al contesto tecnico del dispositivo.
- Il wrapper analytics interno non ha un client configurato: gli eventi
  applicativi sono un no-op in production. PostHog non è installato né attivo.
- Preferiti, cronologia locale delle ricerche, filtri, tema e preferenze
  biometriche restano sul dispositivo. Il testo di una ricerca viene però
  trasmesso a Supabase tramite la RPC `home_search_entities` per restituire i
  risultati. I dati biometrici grezzi non sono accessibili all'app.
- Non sono presenti pubblicità, tracking pubblicitario, push token, posizione,
  contatti, calendario, fotocamera, microfono o accesso alla libreria foto.
- L'utente può eliminare account e dati dall'app; è disponibile anche
  `https://winalyze.it/delete-account`.
- Gli endpoint production usano HTTPS/TLS.

Riferimenti principali nel repository:

- `src/modules/auth/screens/RegisterScreen.tsx`
- `src/core/auth/SupabaseAuthProvider.tsx`
- `supabase/functions/delete-account/index.ts`
- `src/core/logger/logger.ts`
- `src/core/analytics/index.ts`
- `app.json`

## Google Play — Data safety

### Risposte generali

- L'app raccoglie o condivide dati: **Sì, raccoglie dati**.
- Dati condivisi: **No**, purché Supabase e Sentry restino fornitori che
  trattano i dati per conto del titolare e secondo le sue istruzioni. Se il loro
  ruolo contrattuale cambia, la dichiarazione va aggiornata.
- Tutti i dati raccolti sono cifrati in transito: **Sì**.
- L'utente può richiedere la cancellazione: **Sì**.
- URL privacy: `https://winalyze.it/privacy`.
- URL cancellazione account: `https://winalyze.it/delete-account`.

### Tipi di dati

| Tipo Play                                                     | Raccolto | Condiviso | Richiesto | Finalità                                                                     |
| ------------------------------------------------------------- | -------- | --------- | --------- | ---------------------------------------------------------------------------- |
| Informazioni personali → Nome                                 | Sì       | No        | Sì        | Funzionalità dell'app; gestione dell'account                                 |
| Informazioni personali → Indirizzo email                      | Sì       | No        | Sì        | Funzionalità dell'app; gestione dell'account                                 |
| Informazioni personali → ID utente                            | Sì       | No        | Sì        | Funzionalità dell'app; gestione dell'account                                 |
| Informazioni personali → Altre informazioni                   | Sì       | No        | Sì        | Funzionalità dell'app; gestione dell'account; personalizzazione della lingua |
| Informazioni su app e prestazioni → Log degli arresti anomali | Sì       | No        | Sì        | Funzionalità dell'app; analisi tecnica                                       |
| Informazioni su app e prestazioni → Diagnostica               | Sì       | No        | Sì        | Funzionalità dell'app; analisi tecnica                                       |
| Attività nell'app → Interazioni con l'app                     | Sì       | No        | Sì        | Funzionalità dell'app; analisi tecnica                                       |
| Attività nell'app → Cronologia delle ricerche in-app          | Sì       | No        | Sì        | Funzionalità dell'app; analisi tecnica                                       |
| Attività nell'app → Altre azioni                              | Sì       | No        | Sì        | Funzionalità dell'app; analisi tecnica                                       |
| ID dispositivo o altri ID → ID dispositivo o altri ID         | Sì       | No        | Sì        | Funzionalità dell'app; analisi tecnica                                       |

`Nome` copre lo username/nickname. `Altre informazioni` copre data di nascita,
Paese/nazionalità indicata, lingua e consenso ai documenti legali. La cronologia
visualizzata nell'app resta locale, ma ogni termine cercato viene trasmesso al
backend per eseguire la ricerca. `ID dispositivo o altri ID` copre
l'identificativo pseudonimo di installazione generato automaticamente da Sentry:
`sendDefaultPii: false` impedisce l'invio della PII predefinita, ma non sopprime
questo identificativo dell'SDK nativo. Interazioni e altre azioni coprono i
metadati delle richieste necessari al funzionamento e alla diagnostica; non sono
presenti analytics comportamentali personalizzati.

Non selezionare: posizione, informazioni finanziarie, salute, messaggi, foto o
video, audio, file, calendario, contatti, cronologia web, app installate o altri
contenuti generati dagli utenti. Non selezionare ID pubblicitario: l'ID Sentry
qui dichiarato non è l'Advertising ID e non viene usato per tracking o annunci.

## Google Play — altre dichiarazioni

- Contiene annunci: **No**.
- Accesso all'app: **tutte o parte delle funzionalità sono limitate**; fornire a
  Google un account demo dedicato, stabile e non personale.
- Pubblico di destinazione consigliato: **18 anni e oltre**. È una scelta
  prudenziale dovuta alla presenza di quote sportive informative, non perché
  l'app consenta gioco d'azzardo.
- App di notizie: **No**.
- Gioco d'azzardo: **No**. WinAlyze non accetta giocate, depositi o trasferimenti
  e non collega a bookmaker.
- Acquisti in-app: **No** nella release corrente.

## Apple — App Privacy

### Dati collegati all'utente

| Tipo Apple                          | Finalità                                   |
| ----------------------------------- | ------------------------------------------ |
| Contact Info → Email Address        | App Functionality                          |
| Identifiers → User ID               | App Functionality                          |
| Identifiers → Device ID             | App Functionality                          |
| Search History → Search History     | App Functionality                          |
| Usage Data → Product Interaction    | App Functionality                          |
| Usage Data → Other Usage Data       | App Functionality                          |
| Diagnostics → Crash Data            | App Functionality                          |
| Diagnostics → Other Diagnostic Data | App Functionality                          |
| Other Data → Other Data Types       | App Functionality; Product Personalization |

`User ID` copre UID e username. `Other Data Types` copre data di nascita,
Paese/nazionalità, lingua, piano e consensi legali. Questi dati non sono usati
per pubblicità o tracking.

### Dati non collegati all'utente

Nessuno per la configurazione corrente. Sebbene WinAlyze non chiami
`logger.setUser`, imposti `sendDefaultPii: false` e non associ l'ID Sentry
all'account applicativo, Apple considera collegati all'utente anche i dati
associati all'identità tramite il dispositivo. L'identificativo persistente
dell'installazione permette di collegare tra loro gli eventi diagnostici dello
stesso dispositivo; diagnostica, ID dispositivo e relativi metadati d'uso vanno
quindi dichiarati come collegati. I termini di ricerca sono inviati al backend
durante una sessione autenticata e vanno anch'essi dichiarati come collegati.

- Dati usati per tracking: **No**.
- Privacy Policy URL: `https://winalyze.it/privacy`.
- Privacy Choices URL: `https://winalyze.it/delete-account`.

## Dati da non versionare

Le credenziali dell'account demo e i contatti personali di App Review devono
essere inseriti direttamente nelle console. Non salvarli nel repository, nelle
GitHub Actions o nelle variabili `EXPO_PUBLIC_*`.

## Fonti ufficiali

- Google Play, Data safety:
  `https://support.google.com/googleplay/android-developer/answer/10787469`
- Google Play, eliminazione account:
  `https://support.google.com/googleplay/android-developer/answer/13327111`
- Apple, App Privacy Details:
  `https://developer.apple.com/app-store/app-privacy-details/`
