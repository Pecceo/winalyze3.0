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
  esplicitamente `sendDefaultPii: false`; l'app non assegna a Sentry UID o email.
- Il wrapper analytics interno non ha un client configurato: gli eventi
  applicativi sono un no-op in production. PostHog non è installato né attivo.
- Preferiti, ricerche recenti, filtri, tema e preferenze biometriche restano sul
  dispositivo. I dati biometrici grezzi non sono accessibili all'app.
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
| Informazioni personali → Indirizzo email                      | Sì       | No        | Sì        | Funzionalità dell'app; gestione dell'account                                 |
| Informazioni personali → ID utente                            | Sì       | No        | Sì        | Funzionalità dell'app; gestione dell'account                                 |
| Informazioni personali → Altre informazioni                   | Sì       | No        | Sì        | Funzionalità dell'app; gestione dell'account; personalizzazione della lingua |
| Informazioni su app e prestazioni → Log degli arresti anomali | Sì       | No        | Sì        | Funzionalità dell'app; analisi tecnica                                       |
| Informazioni su app e prestazioni → Diagnostica               | Sì       | No        | Sì        | Funzionalità dell'app; analisi tecnica                                       |

`Altre informazioni` copre data di nascita, Paese/nazionalità indicata, lingua
e consenso ai documenti legali. I dati non sono trattati solo in modo effimero:
account e diagnostica vengono conservati secondo l'informativa privacy.

Non selezionare: posizione, informazioni finanziarie, salute, messaggi, foto o
video, audio, file, calendario, contatti, cronologia web, app installate, ID
dispositivo/pubblicitari, interazioni o ricerche in-app. Questa esclusione resta
valida finché il client analytics rimane non configurato e Sentry resta limitato
alla diagnostica senza PII predefinita.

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

| Tipo Apple                    | Finalità                                   |
| ----------------------------- | ------------------------------------------ |
| Contact Info → Email Address  | App Functionality                          |
| Identifiers → User ID         | App Functionality                          |
| Other Data → Other Data Types | App Functionality; Product Personalization |

`User ID` copre UID e username. `Other Data Types` copre data di nascita,
Paese/nazionalità, lingua, piano e consensi legali. Questi dati non sono usati
per pubblicità o tracking.

### Dati non collegati all'utente

| Tipo Apple                          | Finalità          |
| ----------------------------------- | ----------------- |
| Diagnostics → Crash Data            | App Functionality |
| Diagnostics → Other Diagnostic Data | App Functionality |

La classificazione della diagnostica come non collegata si basa sul fatto che
WinAlyze non chiama `logger.setUser`, imposta `sendDefaultPii: false` e non usa
ID pubblicitari o un identificatore dispositivo proprio. Se Sentry viene in
futuro collegato all'account utente, entrambe le righe vanno dichiarate come
collegate all'identità.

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
