# Release Readiness Checklist

Ultimo aggiornamento: 2026-08-20

Questa checklist raccoglie i passaggi operativi per preparare WinAlyze alla prima pubblicazione con Expo EAS e Sentry.

## Identita App

- Display name: `WinAlyze`
- Slug Expo: `winalyze`
- Scheme deep link: `winalyze`
- iOS bundle identifier: `com.winalyze.app`
- Android package/application id: `com.winalyze.app`
- EAS project id: `0c39fd3b-9e77-47a7-98fe-521b6551002d`

Prima della submission agli store, confermare che `com.winalyze.app` sia l'identificativo definitivo scelto anche in App Store Connect e Google Play Console.

## EAS Environment

Configurare gli environment EAS senza committare valori reali:

- `EXPO_PUBLIC_APP_ENV=production`
- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `EXPO_PUBLIC_SENTRY_DSN`
- `EXPO_PUBLIC_POSTHOG_API_KEY`, se PostHog resta attivo in release
- `SENTRY_AUTH_TOKEN`, come secret EAS o CI, solo per upload sourcemap/native artifacts

Stato verificato il 2026-06-02:

- `eas env:list --environment production` mostra le variabili remote richieste, con `SENTRY_AUTH_TOKEN` configurato come secret.
- I build production del 2026-05-10 sono falliti entrambi per upload Sentry senza auth token:
  - Android build `38bf968c-173c-48a5-bed4-3b01fe1e800d`
  - iOS build `14da12ea-7984-4847-a7e4-b4851b59ad1e`
- Le build production del 2026-06-02 sono riuscite con Sentry attivo:
  - Android build `06d0f74f-2a25-4dbe-abdf-9608b1eb083e`, app build `4`, AAB `https://expo.dev/artifacts/eas/QPugi7LVdW8eNLgMhsDj7.aab`
  - iOS build `740321fc-23da-49d7-b2c8-e26fc7bc3eaf`, app build `3`, IPA `https://expo.dev/artifacts/eas/fjTBbnaFKMDKPCtof3G6PV.ipa`
- La build iOS ha caricato correttamente i debug symbols Sentry (`Uploaded 5 missing debug information files`).

Comandi usati per configurare/aggiornare EAS con valori reali:

```bash
eas env:create production --name EXPO_PUBLIC_SUPABASE_URL --value "https://..." --visibility plaintext --non-interactive
eas env:create production --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value "sb_publishable_..." --visibility plaintext --non-interactive
eas env:create production --name EXPO_PUBLIC_SENTRY_DSN --value "https://..." --visibility plaintext --non-interactive
eas env:create production --name SENTRY_AUTH_TOKEN --value "sntrys_..." --visibility secret --non-interactive
```

`EXPO_PUBLIC_APP_ENV=production` resta anche nel profilo `production` di `eas.json`.

## Sentry

- Il plugin Expo `@sentry/react-native` e' configurato in `app.json`.
- `android/sentry.properties` usa `defaults.org=winalyze` e `defaults.project=winalyze`.
- La DSN viene letta da `EXPO_PUBLIC_SENTRY_DSN`.
- L'ambiente Sentry viene letto da `EXPO_PUBLIC_APP_ENV`, con fallback a `NODE_ENV`.
- Non committare `SENTRY_AUTH_TOKEN`.

## Build E Submit

Configurazione supportata:

```bash
npx eas build --platform ios --profile production
npx eas submit --platform ios --latest
npx eas build --platform android --profile production
npx eas submit --platform android --latest
```

Prima di eseguire `eas submit`, confermare:

- App Store Connect: app record `WinAlyze` creato con bundle id `com.winalyze.app` e Apple ID `6776729655`.
- Google Play Console: app record `WinAlyze` creato con package `com.winalyze.app`.
- Google Play: service account JSON configurato per EAS Submit oppure upload manuale dell'AAB.
- Store listing: nome, descrizione breve/lunga, categoria, privacy policy URL, screenshot, icone e classificazione contenuti.
- Test interno: installare almeno una build store-like o TestFlight/Play internal testing prima della review pubblica.

Stato submit verificato il 2026-06-06:

- iOS submission `351d78da-798d-4810-a3f8-d4002949c737` completata con successo via EAS Submit.
- Build iOS `1.0.0 (3)` caricata su App Store Connect/TestFlight.
- Apple sta elaborando la build; App Store Connect inviera' una email quando il processing sara' finito.
- Link TestFlight: `https://appstoreconnect.apple.com/apps/6776729655/testflight/ios`
- Prossimo step iOS: quando la build compare come processata, aggiungere tester interni e installare via TestFlight prima di App Review.
- Google Play Console: app `WinAlyze` creata con package `com.winalyze.app`.
- Android internal testing: primo upload manuale dell'AAB `1.0.0 (4)` completato.
- Prossimo step Android: installare la build dal link di internal testing, poi configurare la Google Service Account Key per EAS Submit.

Aggiornamento iOS verificato il 2026-06-12:

- Controlli pre-build completati con successo:
  - `npm run typecheck`
  - `npm run lint`
  - `npm test -- --runInBand`
- Commit buildato: `e9dee220a2a62eda1619da5bcf2d11f7a149a625` (`Prepare iOS TestFlight update`).
- iOS build EAS `09a4b457-ee7e-468c-a443-a05492dce8c3` completata con successo.
- Build iOS caricata: `1.0.0 (4)`.
- IPA: `https://expo.dev/artifacts/eas/D60v2TPod-jJO7JZ9tgsKOT2s0761szgY95OQ11fcuE.ipa`.
- iOS submission `7336c2a4-b6da-48b0-89c0-200849c526bb` completata con successo via EAS Submit.
- Apple sta elaborando la build; App Store Connect inviera' una email quando il processing sara' finito.
- Link TestFlight: `https://appstoreconnect.apple.com/apps/6776729655/testflight/ios`.

Aggiornamento iOS verificato il 2026-06-16:

- Controlli pre-build completati con successo:
  - `npm run typecheck`
  - `npm run lint`
  - `npx expo install --check`
  - `npm test -- --runInBand`
  - `npx expo config --type public --json`
- Commit buildato: `2acaf13e2bff95a33ebde886570d40c3769fd787` (`Prepare iOS TestFlight update 2026-06-16`).
- iOS build EAS `6aef088a-ad3f-496f-9592-07ad27d31ac9` completata con successo.
- Build iOS caricata: `1.0.0 (5)`.
- IPA: `https://expo.dev/artifacts/eas/vIezTLLouCMNM6QJZCHHa5RS0n0JXd5FGJnWoXbFhh0.ipa`.
- iOS submission `c0d579a3-0cdf-4937-bcab-3b1503139cb0` completata con successo via EAS Submit.
- Apple sta elaborando la build; App Store Connect inviera' una email quando il processing sara' finito.
- Link TestFlight: `https://appstoreconnect.apple.com/apps/6776729655/testflight/ios`.

Aggiornamento iOS verificato il 2026-06-23:

- Controlli pre-build completati con successo:
  - `npm run typecheck`
  - `npm run lint`
  - `npx expo install --check`
  - `npm test -- --runInBand`
  - `npx expo config --type public --json`
- Commit buildato: `825b1582b85e71eb4e8195d2463d3fa8c13cc03b` (`Fix player statistics highlight count typing`).
- iOS build EAS `0ec2a76a-5b66-4383-b468-59055bd9f403` completata con successo.
- Build iOS caricata: `1.0.0 (6)`.
- IPA: `https://expo.dev/artifacts/eas/6vo9Cseb6gHJCFoII0Uk6Jvoe413V0cnoAEwd9iZQSg.ipa`.
- I primi submit sono stati bloccati da Apple per accordo mancante/scaduto (`FORBIDDEN.REQUIRED_AGREEMENTS_MISSING_OR_EXPIRED`); l'accordo e' stato accettato e il retry successivo e' riuscito.
- iOS submission `aac3c11e-8c4f-4fe7-a9bd-786722ebcc0b` completata con successo via EAS Submit.
- Apple sta elaborando la build; App Store Connect inviera' una email quando il processing sara' finito.
- Link TestFlight: `https://appstoreconnect.apple.com/apps/6776729655/testflight/ios`.

Aggiornamento iOS verificato il 2026-06-25:

- Controlli pre-build completati con successo:
  - `npm run typecheck`
  - `npm run lint`
  - `npx expo install --check`
  - `npm test -- --runInBand`
  - `npx expo config --type public --json`
- Commit buildato: `8c752837e318fd3d71fe826de7c10d76eb6fe324` (`Prepare iOS TestFlight update 2026-06-25`).
- iOS build EAS `0c36107d-78ba-46d0-8394-cf4adef8d59d` completata con successo.
- Build iOS caricata: `1.0.0 (7)`.
- IPA: `https://expo.dev/artifacts/eas/RYRmvOm2V5lyGWEe2Iw8TeGiS4BZT5PcgImTYQLg6BU.ipa`.
- Durante l'avvio build EAS ha mostrato un warning Apple 401 sulla validazione remota dei provisioning profile, ma ha proseguito con credenziali locali valide e la build e' riuscita.
- iOS submission `8167f8a3-90ae-4c08-b600-f2027a18ca6c` completata con successo via EAS Submit.
- Apple sta elaborando la build; App Store Connect inviera' una email quando il processing sara' finito.
- Link TestFlight: `https://appstoreconnect.apple.com/apps/6776729655/testflight/ios`.

Aggiornamento iOS verificato il 2026-06-29:

- Controlli pre-build completati con successo:
  - `npm run typecheck`
  - `npm run lint`
  - `npx expo install --check`
  - `npm test -- --runInBand`
  - `npx expo config --type public --json`
- Commit buildato: `558cf68788f6d11029079b9a7a86fc0db50e17a9` (`Prepare iOS TestFlight update 2026-06-29`).
- iOS build EAS `223dbde0-1cfc-42e0-963c-24c795d67b7d` completata con successo.
- Build iOS caricata: `1.0.0 (8)`.
- IPA: `https://expo.dev/artifacts/eas/D3nUxjsVj3QiT3VjMZjgBddAGYxRbVGbIZcmii2TQeE.ipa`.
- Durante l'avvio build EAS ha mostrato un warning Apple 401 sulla validazione remota dei provisioning profile, ma ha proseguito con credenziali locali valide e la build e' riuscita.
- iOS submission `76362b45-f693-4633-b5e6-8b43f9875bf2` completata con successo via EAS Submit.
- Apple sta elaborando la build; App Store Connect inviera' una email quando il processing sara' finito.
- Link TestFlight: `https://appstoreconnect.apple.com/apps/6776729655/testflight/ios`.

Aggiornamento Android verificato il 2026-06-29:

- Controlli pre-build gia' completati con successo sul commit corrente:
  - `npm run typecheck`
  - `npm run lint`
  - `npx expo install --check`
  - `npm test -- --runInBand`
  - `npx expo config --type public --json`
- Verifiche Android release:
  - package nativo: `com.winalyze.app`
  - deep link nativo: `winalyze`
  - manifest release con soli permessi `INTERNET` e `VIBRATE`
  - keystore remota EAS disponibile (`Build Credentials 9ZoBa28cYs`)
- Commit buildato: `3ed01720adfff0e51488b29175fcd86c9b56cfdb` (`Record iOS TestFlight update 2026-06-29`).
- Android build EAS `58fe808c-e20e-45d3-8d0f-1adb5e1ad538` completata con successo.
- Build Android generata: `1.0.0 (5)`.
- AAB: `https://expo.dev/artifacts/eas/5lW9mxdFQsRPtmJ_RqOGJ2joPwYNI69kfc2brYZp76Y.aab`.
- Submit automatico inizialmente bloccato dalla Google Service Account Key mancante; la key e' stata creata fuori repository e il retry e' riuscito.
- Android submission `c888e016-e319-4844-8633-147b04633a8a` completata con successo via EAS Submit.
- Build Android caricata su Google Play Store track `internal` con release status `COMPLETED`.
- `eas.json` configura il submit Android production sul track `internal`; la service account key resta fuori dal repository in `google-service-account.json`.

Aggiornamento store verificato il 2026-07-07:

- Controlli pre-build completati con successo:
  - `npm run typecheck`
  - `npm run lint`
  - `npx expo install --check`
  - `npm test -- --runInBand`
  - `npx expo config --type public --json`
- Verifiche release aggiuntive:
  - scansione anti-secret su app, sorgenti, script, Supabase, docs e configurazioni principali senza segreti reali trovati
  - rimossi dal manifest Android release i permessi storage `READ_EXTERNAL_STORAGE` e `WRITE_EXTERNAL_STORAGE`
  - `google-service-account.json` resta locale e fuori dal repository
- Commit buildato: `cf479c2873ec7f7d730329fca84b04658cb8a328` (`Prepare store update 2026-07-07`).
- iOS build EAS `72d00c9d-839c-476b-817c-737e5f785aa8` completata con successo.
- Build iOS caricata: `1.0.0 (10)`.
- IPA: `https://expo.dev/artifacts/eas/BQAFz4WP6EWEAJi0fML8BtXHDnCmqAQ2Ayi258Mgl1E.ipa`.
- Durante l'avvio build EAS ha mostrato un warning Apple 401 sulla validazione remota dei provisioning profile, ma ha proseguito con credenziali locali valide e la build e' riuscita.
- Il build number iOS `9` risulta consumato dal primo tentativo multi-platform terminato per timeout locale; la build pubblicata correttamente e' la `1.0.0 (10)`.
- iOS submission `37940cdc-cce6-420f-aa07-b5c7a045b9ec` completata con successo via EAS Submit.
- Apple sta elaborando la build; App Store Connect inviera' una email quando il processing sara' finito.
- Link TestFlight: `https://appstoreconnect.apple.com/apps/6776729655/testflight/ios`.
- Android build EAS `304888ad-66d1-40ed-8444-86953ac0caf4` completata con successo.
- Build Android generata: `1.0.0 (6)`.
- AAB: `https://expo.dev/artifacts/eas/Lijts_7UIrqtoc_tHwiza3mdq64vhIUQ644BQ617bQY.aab`.
- Android submission `b61007d9-16e1-4e94-9c31-8be41d22b18a` completata con successo via EAS Submit.
- Build Android caricata su Google Play Store track `internal` con release status `COMPLETED`.

Aggiornamento store verificato il 2026-07-09:

- Controlli pre-build completati con successo:
  - `npm run typecheck`
  - `npm run lint`
  - `npx expo install --check`
  - `npm test -- --runInBand`
  - `npx expo config --type public --json`
  - `npm run verify:supabase-types` contro il progetto Supabase production
- Verifiche release aggiuntive:
  - tipi Supabase rigenerati dal database production reale e payload RPC allineati al contratto opzionale `undefined`
  - scansione anti-secret su app, sorgenti, script, Supabase, docs e configurazioni principali senza segreti reali trovati
  - manifest Android release senza permessi storage; `RECORD_AUDIO` resta bloccato/rimosso nel manifest nativo
  - `google-service-account.json` resta locale e fuori dal repository
- Commit buildato: `ed66fb0d1af0b3fd5c004821790d6e87ecced688` (`Prepare store update 2026-07-09`).
- iOS build EAS `043588aa-2cc9-4875-ae7b-75b723ccec4d` completata con successo.
- Build iOS caricata: `1.0.0 (11)`.
- IPA: `https://expo.dev/artifacts/eas/2qg2r3RfpF1yG7FpLKbyzOFfFCY8TEIFZDdZfeAIZd0.ipa`.
- Durante l'avvio build EAS ha mostrato il warning Apple 401 sulla validazione remota dei provisioning profile, ma ha proseguito con credenziali locali valide e la build e' riuscita.
- iOS submission `0173b521-bf17-4e27-8fe3-2b67b3c32cef` completata con successo via EAS Submit.
- Apple sta elaborando la build; App Store Connect inviera' una email quando il processing sara' finito.
- Link TestFlight: `https://appstoreconnect.apple.com/apps/6776729655/testflight/ios`.
- Android build EAS `b44b106c-4c31-4d23-be82-5593d9b339b4` completata con successo.
- Build Android generata: `1.0.0 (7)`.
- AAB: `https://expo.dev/artifacts/eas/xHxyXyv5Mz1nRuGXyGI_SFthBToybSC18uz8wv3d_kU.aab`.
- Android submission `36dbe691-1b08-4cf7-822f-cb910a28ba14` completata con successo via EAS Submit.
- Build Android caricata su Google Play Store track `internal` con release status `COMPLETED`.

Aggiornamento store verificato il 2026-07-15:

- Controlli pre-build completati con successo:
  - `npm run typecheck`
  - `npm run lint`
  - `npx expo install --check`
  - suite Jest completa: 391 suite e 1396 test passati, 1 suite e 1 test saltati
  - `npx expo config --type public --json`
  - `npm run verify:supabase-types` contro il progetto Supabase production
- Verifiche release aggiuntive:
  - tipi Supabase rigenerati dal database production reale
  - smoke query production riuscite per `get_match_header` e `get_league_header_season_read_model`
  - scansione anti-secret senza credenziali reali nei sorgenti; `google-service-account.json` resta locale, ignorato e non tracciato
  - advisor Supabase registrati come debito separato non incluso in questo aggiornamento interno: 53 errori e 170 warning di sicurezza, 9 warning di performance
- Commit buildato: `7d551dd1fa78919a09208060be0979965268a61d` (`Prepare store update 2026-07-15`).
- iOS build EAS `3faa4ae5-db81-48de-b862-eaabf0fae91d` completata con successo.
- Build iOS caricata: `1.0.0 (12)`.
- IPA: `https://expo.dev/artifacts/eas/212nQp4t3_maHFxauh47M7IvHeT8OMMQB2xpED9B2-4.ipa`.
- Durante l'avvio build EAS ha mostrato il warning Apple 401 sulla validazione remota dei provisioning profile, ma ha proseguito con credenziali locali valide e la build e' riuscita.
- iOS submission `46a1adc7-0fba-49d9-a8dd-b2cbad6706bc` completata con stato EAS `FINISHED` e senza errori.
- Apple sta elaborando la build; App Store Connect inviera' una email quando il processing sara' finito.
- Link TestFlight: `https://appstoreconnect.apple.com/apps/6776729655/testflight/ios`.
- Android build EAS `cd64b9c0-17d2-4ccc-977b-d124bcf16d99` completata con successo.
- Build Android generata: `1.0.0 (8)`.
- AAB: `https://expo.dev/artifacts/eas/QqqK5xAw2_n1UZcLVNmC64W9eX1ZaJnaTODrjNHyyOc.aab`.
- Android submission `1826113f-3979-42aa-aa25-68e7b7d8892d` completata con successo via EAS Submit.
- Build Android caricata su Google Play Store track `internal` con release status `COMPLETED`.

Aggiornamento store verificato il 2026-08-13:

- Controlli pre-build completati con successo:
  - `npm run typecheck`
  - `npm run lint`
  - `npx expo install --check`
  - suite Jest completa: 422 suite e 1826 test passati, 1 suite e 1 test saltati, 3 snapshot passati
  - export bundle release locale riuscito per Android e iOS
  - `npx expo config --type public --json`
  - tipi Supabase rigenerati e verificati contro il progetto production
  - smoke query production riuscite per `get_player_rank_facts` e `search_research_players`
- Verifiche e hardening release:
  - archivio EAS ridotto a `36.3 MB`; esclusi credenziali locali, cartelle degli assistenti e output temporanei
  - `npm audit --omit=dev --audit-level=critical` senza vulnerabilità critiche; restano 20 segnalazioni high nell'albero Expo/Metro, la cui correzione automatica richiederebbe upgrade major incompatibili con questa release
  - aggiornati `expo` a `~54.0.36`, `expo-updates` a `~29.0.19` e override `tar` a `7.5.22`
  - corretto il casing Git dell'asset `assets/images/winalyze-logo.png` per i runner Linux EAS
  - aggiornato `react-native-mmkv` da `2.12.2` a `3.3.3`, risolvendo l'errore Xcode 26 su `memset_s`; build native iOS e Android completate
  - `google-service-account.json` resta locale, ignorato e non tracciato
- Commit buildato: `a41c40ef754bf56fb34663aef10f6b5aec34f1ca` (`Upgrade MMKV for Xcode 26 compatibility`).
- iOS build EAS `e3947482-213e-4034-9d58-7d65585c0a9e` completata con successo.
- Build iOS caricata: `1.0.0 (16)`.
- IPA: `https://expo.dev/artifacts/eas/LhiOsBWMjyf0cHxuTUUXtcnz6ORvNOdlNoff6wTUhWI.ipa`.
- Durante l'avvio build EAS ha mostrato il warning Apple 401 sulla validazione remota dei provisioning profile, ma ha proseguito con certificato e profilo locali validi fino al 2027 e la build è riuscita.
- iOS submission `ccda2918-323c-4c03-a14c-10b8217883a6` completata con stato EAS `FINISHED`; il binario è stato caricato su App Store Connect ed è in processing per TestFlight.
- Link TestFlight: `https://appstoreconnect.apple.com/apps/6776729655/testflight/ios`.
- Android build EAS `5bffd65d-f70d-45e5-bbb9-8dd5cd79293d` completata con successo.
- Build Android generata: `1.0.0 (14)`.
- AAB: `https://expo.dev/artifacts/eas/xnDY7EX_0H473uM_-GrdUNf5ZmPlwCTJlUm7SuSNc0U.aab`.
- Android submission `60cd2479-7c30-45ea-8bf3-285d8d52aba1` completata con stato EAS `FINISHED`.
- Build Android caricata su Google Play Store track `internal` con release status `COMPLETED`.
- Numeri build consumati durante la diagnosi e non pubblicati:
  - iOS `13` (preflight senza build), `14` (asset casing), `15` (MMKV 2 / Xcode 26)
  - Android `9` (preflight senza build), `10` (asset casing), `11` (upload interrotto), `12` (build riuscita ma scartata perché precedente all'upgrade MMKV), `13` (preflight senza build)

Preparazione candidato `1.0.1` verificata il 2026-08-20:

- Il candidato corrente usa Expo SDK 57, React Native `0.86.2` e versione pubblica `1.0.1`.
- Le patch Expo richieste da SDK 57 sono state allineate; `npx expo install --check` passa.
- `npx expo-doctor` passa 20 controlli su 21; resta solo il warning non-CNG atteso per la cartella `android/` nativa mantenuta nel repository.
- Controlli completati:
  - `npm run lint`
  - `npm run typecheck`
  - suite Jest completa: 422 suite e 1826 test passati, 1 suite e 1 test saltati, 3 snapshot passati
  - export Expo Android, iOS e web riuscito
  - `:app:assembleRelease` Android riuscito con target/compile SDK 36
- La versione nativa Android e' stata sincronizzata a `1.0.1`; il manifest release risultante non contiene `CAMERA`, `RECORD_AUDIO` o permessi storage legacy.
- Aggiornamento 2026-08-25: il selettore immagini Expo inutilizzato e il relativo mock Jest sono stati rimossi; la configurazione iOS non dichiara più l'accesso alla libreria foto.
- `npm audit --omit=dev` non segnala vulnerabilita critiche; restano 8 segnalazioni high transitive nell'albero Expo/Metro basate su `image-size`. Non usare `npm audit fix --force`, perche' la correzione proposta cambia la linea Expo in modo incompatibile.
- I profili EAS production risolvono correttamente versione `1.0.1`, runtime, package/bundle id e variabili production.
- Il release gate E2E basato su fixture statiche e sul progetto Supabase dedicato inattivo e' stato ritirato. La release richiede ora uno smoke test manuale sulle build TestFlight e Google Play internal; i flow Maestro rimasti sono esclusivamente strumenti performance.
- Commit EAS buildato: `e6a63d36c3731adb12689d5905fe0d302ae580fe` (`chore: stabilize EAS native sync`).
- iOS build EAS `d3bc32bd-a341-492c-be9a-4e12ade874c9` completata con successo:
  - versione `1.0.1 (17)`
  - SDK Expo `57.0.0`
  - IPA `https://expo.dev/artifacts/eas/NGJVcuCwExdoesqmodstKyXMcD9OW6UWVrXP6cpz0xQ.ipa`
- Android build EAS `7f896d15-6660-4604-848c-2c1dc0ef001a` completata con successo:
  - versione `1.0.1 (17)`
  - SDK Expo `57.0.0`
  - AAB `https://expo.dev/artifacts/eas/GmobX2fwnhyRYglUTp7FVex8uWGFo3WFFPWjLlk-L-k.aab`
- I versionCode Android `15` e `16` sono stati consumati da due preflight senza build durante la diagnosi della normalizzazione XML/Git su Windows.
- Il 2026-08-21 i binari `1.0.1 (17)` sono stati inviati agli store:
  - iOS submission EAS `5c32e660-04bb-40ef-bb58-34d36174b825` completata; il binario e' stato caricato su App Store Connect ed e' entrato nel processing TestFlight;
  - Android submission EAS `2e23168e-d772-4ac1-b382-17151cf85fdf` completata sul track Google Play `internal` con release status `COMPLETED`.
- Prima dell'invio alle review pubbliche resta obbligatorio installare entrambi gli artefatti interni su dispositivi reali e registrare l'esito dello smoke test e della verifica Sentry.

Correzione del blocco emerso nello smoke reale del 2026-08-21:

- Lo smoke iPhone sulla build `1.0.1 (17)` ha fallito il gate: i tap su leghe e partite da Leghe, Oggi, Duello e WinAI aprivano le route fallback generiche invece del dettaglio selezionato. La build `17` non deve essere promossa a review pubblica.
- Il progetto E2E Supabase non era coinvolto e le route dinamiche risultavano presenti nell'IPA. Tutti gli ingressi affetti dipendevano pero' da una route indice dinamica intermedia e da un redirect successivo verso la tab concreta; l'esatto trigger nativo SDK 57 non e' stato riprodotto localmente.
- Commit correttivo buildato: `592273e5471c0e1e77264a03e9c41effcf97613f` (`fix: route league and match cards to concrete tabs`). Gli ingressi interni puntano ora direttamente a `matchday`, `compare` o `events`.
- Verifiche completate con successo:
  - `npm run typecheck`
  - `npm run lint`
  - suite Jest completa: 424 suite e 1837 test passati, 1 suite e 1 test saltati, 3 snapshot passati
  - export Expo Android, iOS e web riuscito
  - `git diff --check`
- iOS replacement:
  - build EAS `491bcef0-aeb2-46e0-880d-c1223d06d44e`, versione `1.0.1 (19)`
  - IPA `https://expo.dev/artifacts/eas/JuJi24_sc3wn31fhkFiRRfMkVvuB70K46ga7Yl4WacY.ipa`
  - submission `28d81651-ff53-4f6c-b4b9-a1aaa15dc379` completata con stato EAS `FINISHED`; binario caricato su App Store Connect, disponibilita' TestFlight subordinata al processing Apple
  - build number `18` consumato da un launcher EAS locale interrotto prima della creazione di un artefatto remoto
- Android replacement:
  - build EAS `2496f97a-2a87-41ff-a07c-5feb5da93876`, versione `1.0.1 (18)`
  - AAB `https://expo.dev/artifacts/eas/lRptqe0XZm38LHcbqUBBX2R_bjVVCtWltNEQ5FeXR-I.aab`
  - submission `f035ae72-7631-4d1a-b5e9-2492fcebf7d0` completata con stato EAS `FINISHED` sul track `internal`, release status `COMPLETED`
- Gate ancora aperto: ripetere su dispositivo reale i tap da Leghe, Oggi, Duello e WinAI e verificare che il dettaglio corretto si apra senza fallback; poi completare lo smoke generale e la verifica Sentry prima di qualsiasi review pubblica.

Prima dei build production:

- eseguire `npm run lint`
- eseguire `npm run typecheck`
- eseguire `npx expo install --check`
- eseguire i test mirati sulle superfici cambiate
- verificare `npx expo config --type public --json`
- verificare che la pagina pricing non sia esposta nella tab bar
- verificare che Account sia raggiungibile dalla tab bar
- verificare che Sentry riceva un evento di test su una build non-dev prima della submission definitiva
- controllare che `.easignore` stia escludendo `node_modules/`, `.tmp/`, `coverage/` e build output native; il primo upload EAS era circa `1.2 GB`

Nota Expo Doctor:

- Al 2026-06-02 `npx expo install --check` e' pulito.
- `npx expo-doctor` resta rosso solo per il warning non-CNG: con `android/` presente, Expo non sincronizza automaticamente alcune proprieta native da `app.json`. Per Android, manifest/package/deep link vanno quindi verificati anche nei file nativi.
- `npx expo config --type public --json` espone solo `INTERNET` e `VIBRATE` come permessi Android espliciti. `app.json` e il manifest nativo bloccano inoltre `CAMERA`, `RECORD_AUDIO` e i permessi storage legacy; il manifest release fuso va comunque ricontrollato a ogni aggiornamento nativo.

## Pricing

La prima release e' gratuita. Il modulo pricing resta nel repository, ma:

- il tab `price` non e' nella navigazione primaria
- `isPriceEnabled()` parte da default `false`
- la tab visibile al quinto slot e' `account`

Quando il checkout sara' reale, riabilitare la feature flag `price`, ripristinare il tab visibile e aggiornare i flow Maestro/performance.

## Candidato store definitivo `1.0.1 (26)` — 2026-08-25

- Commit buildato: `57546ce8fd2cef6fdf663724f018ffb19f682a29`
  (`chore(privacy): remove unused photo access`).
- Verifica completa superata: lint, typecheck, 430 suite e 1893 test Jest
  passati (1 suite e 1 test saltati), `expo install --check`, `npm audit` e
  `npm audit --omit=dev` senza vulnerabilita' note.
- Android:
  - build EAS `e8fa9af9-5fc7-47b5-874c-0f9fb8696db4`, versionCode `26`;
  - AAB validato con bundletool, target SDK 36 e signer SHA-256
    `87:C4:14:4E:13:60:AA:3B:9F:25:0C:4C:4F:81:C8:B9:0F:9C:DA:A7:AF:86:D9:E7:75:25:32:95:7B:CA:47:4D`;
  - SHA-256 AAB
    `58AF847B878F14F9C1EB421FA4779BD726AE049039D7087515504BAD1FAAFDA9`;
  - submission EAS `619bbfd9-f2f5-44ad-b74e-9818544b5d7f` completata sul
    track `internal`, versione `26` con release `completed`;
  - track chiuso `Tester` aggiornato alla versione `26` ma mantenuto `draft`;
    nessun gruppo o elenco tester risulta ancora configurato.
- iOS:
  - build EAS `3b8c3040-5087-491b-91dd-5e7ee446e45a`, build number `26`;
  - IPA verificato come iPhone-only; unica usage description nativa: Face ID;
    Associated Domains firmato: `applinks:winalyze.it`;
  - SHA-256 IPA
    `522395102ED70FAF938BADA8447F08D13AB2A889EDC40BADB9DC8274022503D9`;
  - submission EAS `c909259e-0579-4f3e-a030-40d4517b950d` completata;
    App Store Connect riporta `VALID`, `IN_BETA_TESTING` e
    `READY_FOR_BETA_SUBMISSION`.
- I callback di autenticazione usano esclusivamente HTTPS verificato su
  `winalyze.it`; il custom scheme resta registrato per routing applicativo, ma
  non e' piu' autorizzato da Supabase come destinazione di token o codici.
- La privacy policy pubblica aggiornata e' raggiungibile e dichiara i dati
  account e la diagnostica Sentry. Nessuna review pubblica e nessuna release in
  produzione sono state avviate.
- Gate ancora aperti: dichiarazioni UI degli store, pubblico tester Google,
  account demo, test fisici dei link autenticazione e smoke finale build `26`.
