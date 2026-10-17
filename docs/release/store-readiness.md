# Store readiness — WinAlyze

## Posizionamento verificabile

WinAlyze è un prodotto informativo sul calcio. Non accetta scommesse, non opera
come bookmaker, non gestisce depositi o trasferimenti di denaro e non promette
risultati. Le quote, quando presenti, sono contenuto informativo.

Questa descrizione deve rimanere coerente nell'app, nelle pagine legali e in
entrambi gli store. Non aggiungere link diretti a bookmaker o call-to-action di
scommessa senza una nuova valutazione legale e delle policy degli store.

## Asset versionati

- Icona Google Play: `assets/store/google-play/icon-512.png`
- Feature graphic Google Play: `assets/store/google-play/feature-graphic-1024x500.png`
- Screenshot Google Play: `assets/store/google-play/phone-screenshots/`
- Screenshot iPhone 6.9 pollici: `assets/store/apple/iphone-6.9/`
- Sorgenti vettoriali: `assets/store/source/`
- Metadata Google Play: `assets/store/metadata/google-play-it.json`
- Metadata Apple: `store.config.json`
- Mappatura privacy e dichiarazioni store: `docs/release/store-privacy-declarations.md`

L'app dichiara `supportsTablet: false`: non è stata validata come esperienza
iPad e quindi non deve richiedere screenshot iPad. Qualsiasi riattivazione del
supporto tablet richiede test dedicati e nuovi asset.

## Google Play — percorso obbligatorio per il nuovo account personale

1. Completare scheda dello store e dichiarazioni obbligatorie.
2. Pubblicare la build definitiva nel track chiuso `Tester`.
3. Verificare che almeno 12 tester reali abbiano effettuato l'opt-in.
4. Mantenere almeno 12 tester in opt-in continuo per 14 giorni.
5. Solo dopo, presentare la richiesta di accesso alla produzione.

Il test interno non sostituisce il test chiuso. Il conteggio dei membri del
Google Group e l'opt-in effettivo devono essere verificati in Play Console o
Google Groups; la Publishing API non espone il numero di membri che hanno
effettuato l'opt-in.

## Dichiarazioni da completare manualmente

### Google Play Console

- Accesso all'app e credenziali di revisione dedicate.
- Presenza di annunci: **No**, finché l'app non integra annunci.
- Target audience e contenuti.
- Data safety, verificata contro SDK, permessi e flussi effettivi.
- Classificazione dei contenuti.
- Dichiarazione app di notizie, se proposta dalla console.
- Privacy policy e URL eliminazione account.

### App Store Connect

- App Privacy, verificata contro SDK, backend e flussi effettivi.
- Informazioni di contatto per App Review.
- Account demo dedicato e stabile, se il login è richiesto.
- Note di revisione che chiariscono la natura informativa delle quote.
- Screenshot e selezione della build candidata.

Non salvare credenziali demo, numeri di telefono o chiavi nei file versionati.

## Strategia di rilascio

- Apple usa rilascio manuale (`automaticRelease: false`).
- EAS Metadata è usato solo per Apple ed è ancora beta: eseguire sempre
  `eas metadata:lint` e rivedere il diff remoto prima di `metadata:push`.
- Le modifiche a icona e supporto dispositivo richiedono nuove build native.
- Prima di ogni invio: verificare App Links/Universal Links, login, recupero
  password, eliminazione account e assenza di segreti nel bundle.

## Stato candidato definitivo — 2026-08-25

Entrambi gli artefatti derivano dal commit `57546ce8` e sono versione
`1.0.1 (26)`.

- Android: build EAS `e8fa9af9-5fc7-47b5-874c-0f9fb8696db4`, SHA-256 AAB
  `58AF847B878F14F9C1EB421FA4779BD726AE049039D7087515504BAD1FAAFDA9`.
  La submission EAS `619bbfd9-f2f5-44ad-b74e-9818544b5d7f` è `FINISHED` e
  il track `internal` espone versionCode `26` con stato `completed`. Il track
  chiuso `Tester` contiene la stessa build con stato `draft`: non va completato
  finché dichiarazioni e pubblico tester non sono configurati.
- iOS: build EAS `3b8c3040-5087-491b-91dd-5e7ee446e45a`, SHA-256 IPA
  `522395102ED70FAF938BADA8447F08D13AB2A889EDC40BADB9DC8274022503D9`.
  La submission EAS `c909259e-0579-4f3e-a030-40d4517b950d` è `FINISHED`;
  App Store Connect riporta processing `VALID`, stato interno
  `IN_BETA_TESTING` ed esterno `READY_FOR_BETA_SUBMISSION`.
- La pagina pubblica `https://winalyze.it/privacy` espone la disclosure
  aggiornata per dati account e diagnostica Sentry.
- Nessuna release pubblica o richiesta di review pubblica è stata avviata.

Blocchi operativi residui:

1. Google Play non ha ancora gruppi o liste tester configurati per `Tester`.
2. Le dichiarazioni che Play Console e App Store Connect espongono solo via UI
   devono essere completate e riesaminate prima di rendere attiva la closed
   release o selezionare la build per App Review.
3. Servono account demo store dedicato e test reali dei link di conferma email
   e recupero password sulle build `26`.
