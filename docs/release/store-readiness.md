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
