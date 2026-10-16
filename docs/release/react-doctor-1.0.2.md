# WinAlyze 1.0.2: candidata di release, non ancora caricata

Checkpoint del 16 ottobre 2026. Questo documento non certifica la chiusura di tutti i rilievi React Doctor o di sicurezza.

## Sorgente e perimetro

- Branch isolato: `codex/react-doctor-store-release`, base `03d62c04954732e22ee804f38485ceda6f7f85e5`.
- Cleanup mobile recuperato dal checkout principale senza modificarlo.
- Conservato il frontend Compare V2 gia distribuito: commit `6c1f6120`, `c0b8aa71`, `cdf8fca7`, `d27da78d`. Ultimo gruppo OTA verificato: `57f1fdad-58ee-48c1-8d02-0fc8e9489f3e`, runtime `1.0.1`.
- Versione app e runtime della candidata: `1.0.2` su iOS e Android. I numeri di build saranno incrementati da EAS solo quando si avviera una build.
- Nessuna migrazione, deploy backend, modifica del database, scheduler o nuova OTA.
- La modifica separata alla policy dei loghi remoti non e inclusa: `SafeImage` e la policy media restano invariati rispetto alla base.

## Correzioni effettuate durante il preflight

- I test che ispezionano il baseline SQL normalizzano CRLF/LF prima del confronto; SQL invariato.
- Esclusione cross-platform dell'helper `styleTestUtils.ts` dalla discovery Jest; nessuna suite reale esclusa.
- Compare V2: liste orizzontali virtualizzate, schema Zod strict aggiornato, componenti dedicati per C22 e combo. Conservati selettori, valori RPC e stato delle selezioni.
- Redirect auth pendente cancellato allo smontaggio o al cambio di sessione/rotta. Tre test fallivano prima della correzione; tutti e quattro i test del lifecycle passano dopo.
- Aggiornamenti compatibili delle dipendenze transitive: `shell-quote`, `@xmldom/xmldom`, `brace-expansion`, `compression`, `js-yaml`, `source-map-js`. Nessun upgrade major di Expo o React Native.

## Verifiche

| Controllo                                                            | Risultato                                                                                      |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `npm run lint` e lint mirato sulle ultime modifiche                  | PASS                                                                                           |
| `npm run typecheck`                                                  | PASS                                                                                           |
| `npm run test:ci`                                                    | PASS: 457 suite, 2086 test, 3 snapshot; 1 suite/test preesistente escluso                      |
| Coverage CI                                                          | Statements 67.36%, branches 58.16%, functions 70.75%, lines 68.91%; soglie rispettate          |
| Test mirati finali auth + Compare V2                                 | PASS: 3 suite, 27 test                                                                         |
| React Doctor completo, versione 0.9.17                               | NON CLEAN: vedere il file dei rilievi allegato                                                 |
| `npm audit --omit=dev`                                               | NON CLEAN: 19 segnalazioni aggregate, 0 critical; 3 advisories distinti                        |
| `expo install --check` online                                        | Segnala patch SDK piu recenti; non superato                                                    |
| Compatibilita con il manifest locale Expo 57.0.16, controllo offline | PASS con il limite esplicito della verifica offline; non prova aggiornamento alle ultime patch |
| Build native / upload / smoke su dispositivi fisici                  | NON ESEGUITI                                                                                   |

Il test escluso e `src/modules/team/roster/tests/RosterTabScreen.branching.test.tsx`, gia marcato deprecated nella base. Non sono stati aggiunti skip. Jest emette anche warning di test relativi agli aggiornamenti asincroni delle liste; il risultato numerico non significa log privi di warning.

## Correzione del precedente risultato React Doctor

Il report precedente da 100/100 era in modalita diff rispetto a `master`, con 793 file analizzati. Non copriva l'intero repository e ometteva nuovi file ancora non tracciati. Non va usato come prova di assenza globale di problemi.

Sulla candidata, il confronto con `master` includendo i nuovi file rileva 28 warning, 0 errori, score 84/100 su 878 file. La scansione completa e riportata separatamente in `react-doctor-1.0.2-findings.json`: non sono perimetri confrontabili. L'unico errore residuo della scansione completa riguarda un file SQL storico sotto `supabase/migrations_legacy`; non e una prova dello stato RLS effettivo della produzione e non autorizza una modifica SQL.

## Rischi aperti e decisione di rilascio

- `braces` 3.0.3 e `node-forge` 1.4.0: advisories high, nessuna versione corretta disponibile al controllo. Catene principali: tooling Metro/Expo e certificati. Non e stata certificata l'assenza di esposizione in tutti gli ambienti.
- `decode-uri-component` 0.2.2, tramite `query-string` 7.1.3 / Expo Router: advisory moderate relativo al decoding di input malformato. La patch 0.5.0 e ESM e non e una sostituzione compatibile automatica del consumer CommonJS. Il rischio runtime non e dichiarato risolto.
- `npm audit fix --force` non e stato eseguito: propone anche cambi di major/downgrade incompatibili con questa candidata.
- Restano rilievi React Doctor, incluse parti del cleanup appena trasferite. Occorre completarli o concordare esplicitamente una candidata limitata ai canali di test con tali limiti documentati.

Prima degli upload serve la scelta dell'utente tra chiusura dei rilievi residui e caricamento della sola candidata di test. Destinazioni gia configurate: Apple TestFlight, Google Play `internal`, progetto EAS `0c39fd3b-9e77-47a7-98fe-521b6551002d`, application ID `com.winalyze.app`. Nessuna pubblicazione pubblica automatica.

Quando autorizzato: ricontrollare commit pulito, credenziali e ambiente EAS; costruire entrambe le piattaforme dal medesimo commit; inviare gli ID esatti delle build; verificare l'esito separatamente per Apple e Android. I test fisici restano necessari prima della promozione pubblica. Non sostituire gli artefatti distribuiti precedenti finche la candidata non e verificata.

Fonti degli advisories e rilievi puntuali sono conservati nel JSON allegato; i log locali delle verifiche sono sotto `.tmp/` e non vengono caricati negli archivi EAS.
